// KINEO-COMPRA-APPLE-2312 — liga o miolo (apply.ts) ao banco do site. Só servidor.
import { createHash } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppleCreditTransaction, AppleDeps } from '@/lib/payments/apple/apply'
import type { AppleProduct } from '@/lib/payments/apple/catalog'
import { appleVerifierFor } from '@/lib/payments/apple/verify'
import { contaNaCompra, porContaNaRegra, regraDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { cotaNaConta, regraNaCompra, VIRADA_DO_CREDITO_2701_MS, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = SupabaseClient<any, any, any>

export function appleAdmin(): Admin | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

export function sandboxUsers(raw: string | undefined = process.env.KINEO_APPLE_SANDBOX_USERS): ReadonlySet<string> {
  return new Set((raw ?? '').split(',').map((id) => id.trim().toLowerCase()).filter(Boolean))
}

export function eventId(seed: string): string {
  const h = createHash('sha256').update(seed).digest('hex').slice(0, 32)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// ═══ KINEO-CREDITO-POR-SEGUNDO-2612 — a cota de uma transação da Apple ═══
// A oferta que a pessoa viu vem dita na própria transação (readAccountToken, em apply.ts). O que a conta fez depois fica na linha da assinatura (apple_subscriptions.credit_rule), que é o que a
// renovação e a recarga do mês leem: 'filme' = foi vendida por filme e a conta passou para 'segundo' depois, por outra compra; vazia = a regra da conta. Só o banco escreve essa marca: na mesma
// gravação que muda a conta (set_credit_rule_2612), ou na que concede uma compra nova (apple_apply_transaction_2612). Compra atrasada, recusada ou repetida não mexe nela.
/** O app mostrou a conta por filme nesta compra. A oferta por segundo não existe antes da virada. */
const mostrouPorFilme = (t: AppleCreditTransaction): boolean => t.soldBy !== 'segundo' || Date.parse(t.started) < VIRADA_DO_CREDITO_2701_MS
const cotaRenovada = (product: AppleProduct, marca: unknown, conta: RegraDoCredito): number => cotaNaConta(product.tier, { credit_rule: marca === 'filme' ? 'filme' : conta }, product.credits, conta)
/** Renovação, e recarga do mês de quem pagou o ano: a cota da regra com que a assinatura foi vendida, na unidade da conta. Sem ler a conta, lança. */
export async function cotaDaRenovacaoApple(admin: Admin, userId: string, product: AppleProduct, marca: unknown): Promise<number> {
  const conta = await regraDaConta(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  return cotaRenovada(product, marca, conta)
}
/** Os créditos, e o que o banco confere e grava com eles: `p_unit` = a regra da conta em que foram contados; `p_sold_by` = como esta compra foi vendida (nulo na renovação, que não muda a marca). */
type CotaDaApple = { creditos: number; noBanco: { p_unit: RegraDoCredito; p_sold_by: RegraDoCredito | null } }
async function cotaDaApple(admin: Admin, userId: string, product: AppleProduct, t: AppleCreditTransaction): Promise<CotaDaApple> {
  const { data: linha, error } = await admin.from('apple_subscriptions').select('user_id, credit_rule, period_started_at').eq('environment', t.environment).eq('original_transaction_id', t.originalId).maybeSingle()
  if (error) throw new Error('credit_rule_unavailable')
  const conta = await contaNaCompra(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  if (conta === 'ausente') return { creditos: product.credits, noBanco: { p_unit: 'filme', p_sold_by: null } } // a função do banco responde 'orphan' e nada é concedido
  if (t.reason === 'RENEWAL' && linha) return { creditos: cotaRenovada(product, linha.credit_rule, conta.regra), noBanco: { p_unit: conta.regra, p_sold_by: null } }
  // A compra. Ou a renovação de uma assinatura que ainda não temos: o primeiro aviso se perdeu, e ela entra como a compra teria entrado.
  const regra: RegraDoCredito = mostrouPorFilme(t) ? 'filme' : regraNaCompra(conta, 'segundo')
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
  return { creditos: cotaNaConta(product.tier, { credit_rule: regra }, product.credits, naConta), noBanco: { p_unit: naConta, p_sold_by: regra } }
}

export function appleDeps(admin: Admin, path: string): AppleDeps {
  let noBanco: CotaDaApple['noBanco'] | undefined
  return {
    verifierFor: appleVerifierFor,
    sandboxUsers: sandboxUsers(),
    // KINEO-CREDITO-POR-SEGUNDO-2612
    async creditsFor(userId, product, transaction) {
      const cota = await cotaDaApple(admin, userId, product, transaction)
      noBanco = cota.noBanco
      return cota.creditos
    },
    async rpc(name, args) {
      // KINEO-CREDITO-POR-SEGUNDO-2612 — a concessão leva junto a unidade dos créditos e a oferta: o banco grava a marca com ela, ou nada, se a conta mudou de regra desde a leitura ('changed', que
      // quem chama trata como erro: a Apple ou o app avisa de novo).
      const compra = name === 'apple_apply_transaction'
      const { data, error } = await (compra ? admin.rpc('apple_apply_transaction_2612', { ...args, ...noBanco }) : admin.rpc(name, args))
      if (error) throw new Error(`${name}: ${error.code ?? ''} ${error.message}`)
      return (data ?? {}) as Record<string, unknown>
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
    async event(name, userId, key, metadata) {
      try {
        const row = { id: eventId(`${name}:apple:${key}`), name, user_id: userId, path, session_id: null, metadata }
        const { error } = await admin.from('events').insert(row)
        if (!error || error.code === '23505') return
        // Conta apagada entre a compra e o aviso: o registro fica, sem a pessoa.
        const semConta = userId && error.code === '23503' ? (await admin.from('events').insert({ ...row, user_id: null })).error : error
        if (semConta && semConta.code !== '23505') console.error('[apple] event insert failed:', name, semConta.code)
      } catch (error) {
        console.error('[apple] event insert threw:', name, error instanceof Error ? error.message : 'unknown')
      }
    },
  }
}
