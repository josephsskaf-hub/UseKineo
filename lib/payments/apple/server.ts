// KINEO-COMPRA-APPLE-2312 — liga o miolo (apply.ts) ao banco do site. Só servidor.
import { createHash } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppleCreditTransaction, AppleDeps } from '@/lib/payments/apple/apply'
import type { AppleProduct } from '@/lib/payments/apple/catalog'
import { appleVerifierFor } from '@/lib/payments/apple/verify'
import { contaNaCompra, porContaNaRegra, regraDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { cotaNaConta, regraDeQuemChega, regraNaCompra, VIRADA_DO_CREDITO_2701_MS, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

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
// A Apple não guarda a regra com que a assinatura foi vendida. Quem guarda é a linha dela no nosso banco (apple_subscriptions.credit_rule): 'filme' = foi vendida por filme e a conta passou para
// 'segundo' depois, por outra compra; vazia = a regra da conta. O banco põe essa marca na mesma gravação que muda a conta (set_credit_rule_2612). Aqui ela só é corrigida numa compra nova.
type NaApple = Pick<AppleCreditTransaction, 'environment' | 'originalId'>
async function marcaDaApple(admin: Admin, a: NaApple, marca: 'filme' | null): Promise<void> {
  const { error } = await admin.from('apple_subscriptions').update({ credit_rule: marca }).eq('environment', a.environment).eq('original_transaction_id', a.originalId)
  if (error) throw new Error('credit_rule_unavailable')
}
/**
 * O que o app mostrava quando esta compra foi feita. Antes da virada, a conta por filme. Depois dela, a conta nova só valia com a versão nova no ar, e o aviso pode chegar bem depois da compra:
 * a prova é uma conta grátis nascida em 'segundo' até aquela hora (só a versão nova grava isso). Sem a prova vale a de antes.
 */
async function mostravaPorFilme(admin: Admin, comprada: string): Promise<boolean> {
  if (regraDeQuemChega(Date.parse(comprada)) === 'filme') return true
  const { data, error } = await admin.from('events').select('id').eq('name', 'trial_credits_granted').eq('metadata->>credit_rule', 'segundo')
    .gte('created_at', new Date(VIRADA_DO_CREDITO_2701_MS).toISOString()).lte('created_at', comprada).limit(1)
  if (error) throw new Error('credit_rule_unavailable')
  return !data?.length
}
/** Renovação, e recarga do mês de quem pagou o ano: a cota da regra com que a assinatura foi vendida, na unidade da conta. Sem ler a conta, lança. */
export async function cotaDaRenovacaoApple(admin: Admin, userId: string, product: AppleProduct, marca: unknown): Promise<number> {
  const conta = await regraDaConta(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  return cotaNaConta(product.tier, { credit_rule: marca === 'filme' ? 'filme' : conta }, product.credits, conta)
}
/** `depois` = o que falta gravar quando o banco confirmar a concessão. */
async function cotaDaApple(admin: Admin, userId: string, product: AppleProduct, t: AppleCreditTransaction): Promise<{ creditos: number; depois?: () => Promise<void> }> {
  const { data: linha, error } = await admin.from('apple_subscriptions').select('user_id, credit_rule').eq('environment', t.environment).eq('original_transaction_id', t.originalId).maybeSingle()
  if (error) throw new Error('credit_rule_unavailable')
  const conta = await contaNaCompra(admin, userId)
  if (!conta) throw new Error('credit_rule_unavailable')
  if (conta === 'ausente') return { creditos: product.credits } // a função do banco responde 'orphan' e nada é concedido
  if (t.reason === 'RENEWAL') return { creditos: await cotaDaRenovacaoApple(admin, userId, product, linha?.credit_rule) }
  const porFilme = await mostravaPorFilme(admin, t.started), regra: RegraDoCredito = porFilme ? 'filme' : regraNaCompra(conta, 'segundo')
  let naConta = conta.regra
  if (regra === 'segundo') {
    // Só muda a conta a transação que apple_apply_transaction ainda vai conceder a ela: no prazo, sem concessão nem bloqueio, e de assinatura que não é de outra conta.
    const { data: feita, error: semLer } = await admin.from('apple_grants').select('key').eq('key', `${t.environment}/${t.transactionId}/0`).maybeSingle()
    if (semLer) throw new Error('credit_rule_unavailable')
    if (!feita && Date.parse(t.expires) > Date.now() && (!linha || linha.user_id === userId)) {
      naConta = await porContaNaRegra(admin, userId, regra, { source: 'apple', reference: `${t.environment}/${t.transactionId}` })
      if (linha) await marcaDaApple(admin, t, null) // esta assinatura acaba de ser comprada por segundo
    }
  }
  return {
    creditos: cotaNaConta(product.tier, { credit_rule: regra }, product.credits, naConta),
    ...(porFilme && naConta === 'segundo' ? { depois: () => marcaDaApple(admin, t, 'filme') } : {}),
  }
}

export function appleDeps(admin: Admin, path: string): AppleDeps {
  let depois: (() => Promise<void>) | undefined
  return {
    verifierFor: appleVerifierFor,
    sandboxUsers: sandboxUsers(),
    // KINEO-CREDITO-POR-SEGUNDO-2612
    async creditsFor(userId, product, transaction) {
      const cota = await cotaDaApple(admin, userId, product, transaction)
      depois = cota.depois
      return cota.creditos
    },
    async rpc(name, args) {
      const { data, error } = await admin.rpc(name, args)
      if (error) throw new Error(`${name}: ${error.code ?? ''} ${error.message}`)
      if (name === 'apple_apply_transaction' && (data?.state === 'granted' || data?.state === 'already_granted')) await depois?.() // KINEO-CREDITO-POR-SEGUNDO-2612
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
