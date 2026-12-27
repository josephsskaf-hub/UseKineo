// KINEO-COMPRA-APPLE-2312 — liga o miolo (apply.ts) ao banco do site. Só servidor.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppleCreditTransaction, AppleDeps } from '@/lib/payments/apple/apply'
import type { AppleProduct } from '@/lib/payments/apple/catalog'
import { anotaRecusaDeTeste, contaDeTeste } from '@/lib/payments/apple/contaDeTeste' // KINEO-COMPRA-APPLE-2712
import { gravaEventoApple } from '@/lib/payments/apple/evento'
import { appleVerifierFor } from '@/lib/payments/apple/verify'
import { contaNaCompra, porContaNaRegra, regraDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { cotaNaConta, regraNaApple, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = SupabaseClient<any, any, any>

export function appleAdmin(): Admin | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

// ═══ KINEO-CREDITO-POR-SEGUNDO-2612 — a cota de uma transação da Apple ═══
// A regra da venda sai da hora da compra, que a Apple assina, e da conta (regraNaApple). O que a conta fez depois fica na linha da assinatura (apple_subscriptions.credit_rule), que é o que a
// renovação e a recarga do mês leem: 'filme' = foi vendida por filme e a conta passou para 'segundo' depois, por outra compra; vazia = a regra da conta. Só o banco escreve essa marca: na mesma
// gravação que muda a conta (set_credit_rule_2612), ou na que concede uma compra nova (grant_apple_purchase_2612). Compra atrasada, recusada ou repetida não mexe nela.
// KINEO-COMPRA-APPLE-2712 — a conta se lê sempre ANTES da marca. A conta só anda para a frente e a marca entra na gravação que a muda: quem leu a conta já mudada lê a marca também, e quem a leu
// antes é recusado pelo banco, que confere a regra com a conta travada ('changed').
/** A regra com que a assinatura foi vendida: a marca dela, ou a da conta. */
const vendidaPor = (marca: unknown, conta: RegraDoCredito): RegraDoCredito => (marca === 'filme' ? 'filme' : conta)
const cotaVendida = (product: AppleProduct, regra: RegraDoCredito, conta: RegraDoCredito): number => cotaNaConta(product.tier, { credit_rule: regra }, product.credits, conta)
/** A recarga do mês de quem pagou o ano: a cota da regra com que a assinatura foi vendida, e a regra da conta em que ela foi contada, que o banco confere. Sem ler, lança. */
export async function cotaDaRenovacaoApple(admin: Admin, userId: string, product: AppleProduct, assinatura: { environment: string; original: string }): Promise<{ creditos: number; unidade: RegraDoCredito }> {
  const conta = await regraDaConta(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  const { data: linha, error } = await admin.from('apple_subscriptions').select('credit_rule').eq('environment', assinatura.environment).eq('original_transaction_id', assinatura.original).maybeSingle()
  if (error || !linha) throw new Error('credit_rule_unavailable')
  return { creditos: cotaVendida(product, vendidaPor(linha.credit_rule, conta), conta), unidade: conta }
}
/** Os créditos, a regra da venda, e o que o banco confere e grava com eles: `p_unit` = a regra da conta em que foram contados; `p_sold_by` = como esta compra foi vendida (nulo na renovação, que não
 *  muda a marca). */
type CotaDaApple = { creditos: number; regra: RegraDoCredito; noBanco: { p_unit: RegraDoCredito; p_sold_by: RegraDoCredito | null } }
/** `decidida` = a regra desta compra, quando ela já foi decidida e só a conta mudou no meio: a da hora da compra vale, e a cota é contada de novo na unidade nova. */
async function cotaDaApple(admin: Admin, userId: string, product: AppleProduct, t: AppleCreditTransaction, decidida?: RegraDoCredito): Promise<CotaDaApple> {
  const conta = await contaNaCompra(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  if (conta === 'ausente') return { creditos: product.credits, regra: 'filme', noBanco: { p_unit: 'filme', p_sold_by: null } } // a função do banco responde 'orphan' e nada é concedido
  const { data: linha, error } = await admin.from('apple_subscriptions').select('user_id, credit_rule, period_started_at').eq('environment', t.environment).eq('original_transaction_id', t.originalId).maybeSingle()
  if (error) throw new Error('credit_rule_unavailable')
  if (t.reason === 'RENEWAL' && linha) {
    const regra = vendidaPor(linha.credit_rule, conta.regra)
    return { creditos: cotaVendida(product, regra, conta.regra), regra, noBanco: { p_unit: conta.regra, p_sold_by: null } }
  }
  // A compra. Ou a renovação de uma assinatura que ainda não temos: o primeiro aviso se perdeu, e ela entra como a compra teria entrado.
  const regra = decidida ?? regraNaApple(conta, Date.parse(t.soldAt))
  let naConta = conta.regra
  if (regra === 'segundo') {
    // Só muda a conta a transação que apple_apply_transaction ainda vai conceder a ela: no prazo, sem concessão nem bloqueio, de assinatura que não é de outra conta, e de período que não é mais
    // velho que o de agora.
    const { data: feita, error: semLer } = await admin.from('apple_grants').select('key').eq('key', `${t.environment}/${t.transactionId}/0`).maybeSingle()
    if (semLer) throw new Error('credit_rule_unavailable')
    if (!feita && Date.parse(t.expires) > Date.now() && (!linha || (linha.user_id === userId && Date.parse(t.started) >= Date.parse(linha.period_started_at)))) {
      naConta = await porContaNaRegra(admin, userId, regra, { source: 'apple', reference: `${t.environment}/${t.transactionId}` })
    }
  }
  return { creditos: cotaVendida(product, regra, naConta), regra, noBanco: { p_unit: naConta, p_sold_by: regra } }
}

/** `doApp` = a porta do app, onde a pessoa está presente: é por ela que o revisor da Apple ocupa uma vaga da janela. Nos avisos da Apple não vai nada: valem as contas que já estão na lista. */
export function appleDeps(admin: Admin, path: string, doApp?: { redeDaApple: boolean }): AppleDeps {
  let cota: CotaDaApple | undefined
  let contar: ((decidida?: RegraDoCredito) => Promise<CotaDaApple>) | undefined
  const chamar = async (name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const { data, error } = await admin.rpc(name, args)
    if (error) throw new Error(`${name}: ${error.code ?? ''} ${error.message}`)
    return (data ?? {}) as Record<string, unknown>
  }
  return {
    verifierFor: appleVerifierFor,
    // KINEO-COMPRA-APPLE-2712
    async sandboxAllowed(userId) {
      const teste = await contaDeTeste(admin, userId, { redeDaApple: doApp?.redeDaApple ?? false, ocupa: doApp !== undefined })
      if (!teste) throw new Error('apple_sandbox_unavailable')
      if (!teste.allowed && doApp) await anotaRecusaDeTeste(admin, path, userId, teste, teste.reason, 'purchase')
      return teste.allowed
    },
    // KINEO-CREDITO-POR-SEGUNDO-2612
    async creditsFor(userId, product, transaction) {
      contar = (decidida) => cotaDaApple(admin, userId, product, transaction, decidida)
      cota = await contar()
      return { credits: cota.creditos, rule: cota.regra }
    },
    async rpc(name, args) {
      if (name !== 'apple_apply_transaction') return chamar(name, args)
      if (!cota || !contar) throw new Error('apple quota was not counted')
      // KINEO-CREDITO-POR-SEGUNDO-2612 — a concessão leva junto a unidade dos créditos e a regra da venda: o banco grava a marca com ela, ou nada, se a conta mudou de regra desde a leitura
      // ('changed'). As duas portas recebem a mesma compra quase juntas, e uma muda a conta que a outra leu. A conta só muda uma vez: contada de novo, entra.
      const concede = (c: CotaDaApple) => chamar('grant_apple_purchase_2612', { ...args, p_credits: c.creditos, ...c.noBanco })
      const feita = await concede(cota)
      if (feita.state !== 'changed') return feita
      cota = await contar(cota.regra)
      return concede(cota)
    },
    async noticeSeen(id) {
      const { data, error } = await admin.from('apple_events').select('id').eq('id', id).maybeSingle()
      if (error) throw new Error(`apple_events read: ${error.code}`)
      return Boolean(data)
    },
    async saveNotice(row) {
      const { error } = await admin.from('apple_events').insert(row)
      if (error && error.code !== '23505') throw new Error(`apple_events write: ${error.code}`)
    },
    event: (name, userId, key, metadata) => gravaEventoApple(admin, path, name, userId, key, metadata),
  }
}
