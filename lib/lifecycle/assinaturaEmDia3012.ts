// ASSINANTE-VOLTA-3012 — quem é assinante em dia, e desde quando, nos quatro caixas da casa: Stripe, PayPal, Dodo e Apple. A mesma régua para toda mensagem que vai a quem paga.
// O banco responde quase tudo: plano, vínculo, compras e as devoluções que o PayPal e a Apple avisam. O que ele não guarda (cobrança em atraso e devolução na Stripe, devolução na
// Dodo) é perguntado ao caixa na hora de enviar, pessoa por pessoa, só lendo. Caixa que não responde não vira "sim": a rodada seguinte pergunta de novo.
import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { isPayingPlan } from '@/app/api/admin/_shared/mrr'
import { isDeliverableEmail } from '@/lib/billing/renewalFailedEmail'
import { stripeSubscriptionIsCurrent } from '@/lib/billing/subscriptionAccess'
import { isInternalEmail } from '@/lib/internalAccounts'
import { appleSubAlive, type AppleSubState } from '@/lib/payments/apple/viva'
import { paymentEventId } from '@/lib/payments/alternative'
import { readAll } from '@/lib/supabase/readAll'
import { dinheiroDeVolta } from '@/lib/temporada2612/devolucao'

export const SUBSCRIBER_COLUMNS = 'id, email, plan, is_pro, has_paid, email_opted_out, last_country, signup_country, stripe_subscription_id, paypal_subscription_id, dodo_subscription_id'
export type SubscriberRow = {
  id: string; email: string | null; plan: string | null; is_pro: boolean | null; has_paid: boolean | null; email_opted_out: boolean | null
  last_country: string | null; signup_country: string | null
  stripe_subscription_id: string | null; paypal_subscription_id: string | null; dodo_subscription_id: string | null
}
export type PurchaseRow = { id: string; user_id: string | null; name: string; created_at: string; metadata: Record<string, unknown> | null }
/** Uma compra nova grava o primeiro nome; a renovação na Stripe grava o segundo. */
export const PURCHASE_EVENTS = ['payment_success', 'subscription_invoice_paid'] as const
export type Rail = 'stripe' | 'paypal' | 'dodo' | 'apple'

const LOTE = 150
/** Lê por conta, em lotes, até a última linha. Qualquer erro lança: meia lista nunca vira decisão de envio. */
export async function readByUser<T>(ids: readonly string[], context: { route: string; table: string; key?: string | readonly string[] }, build: (part: string[]) => unknown): Promise<T[]> {
  const rows: T[] = []
  for (let i = 0; i < ids.length; i += LOTE) {
    const part = ids.slice(i, i + LOTE)
    rows.push(...((await readAll<T>(() => build([...part]) as never, context)).data ?? []))
  }
  return rows
}

/** As contas com assinatura viva da Apple. A de teste (Sandbox) não é compra. */
export async function liveAppleAccounts(admin: SupabaseClient, ids: readonly string[], nowMs: number, route: string): Promise<Set<string>> {
  const rows = await readByUser<AppleSubState & { user_id: string }>(ids, { route, table: 'apple_subscriptions', key: ['environment', 'original_transaction_id'] }, (part) =>
    admin.from('apple_subscriptions').select('user_id, status, expires_at, grace_until').eq('environment', 'Production').in('user_id', part))
  return new Set(rows.filter((r) => appleSubAlive(r, nowMs)).map((r) => r.user_id))
}

/** Os caixas que cobram esta conta hoje. */
export function railsOf(p: SubscriberRow, appleAlive: boolean): Rail[] {
  return [...(p.stripe_subscription_id ? ['stripe' as const] : []), ...(p.paypal_subscription_id ? ['paypal' as const] : []), ...(p.dodo_subscription_id ? ['dodo' as const] : []), ...(appleAlive ? ['apple' as const] : [])]
}

export type NotReachable = 'nao_assina' | 'conta_da_casa' | 'saiu_da_lista' | 'sem_email'
/** null = assinante com quem se pode falar. Cortesia, teste de um dólar e assinatura encerrada não contam como assinatura paga. */
export function whyNotReachable(p: SubscriberRow, appleAlive: boolean): NotReachable | null {
  if (p.has_paid !== true || p.is_pro !== true || !isPayingPlan(p.plan) || railsOf(p, appleAlive).length === 0) return 'nao_assina'
  if (isInternalEmail(p.email)) return 'conta_da_casa'
  if (p.email_opted_out === true) return 'saiu_da_lista'
  return isDeliverableEmail(p.email) ? null : 'sem_email'
}

const verdade = (v: unknown): boolean => v === true || v === 'true' || v === '1'
/** Compra de assinatura. Fica fora só o que com certeza é outra coisa (pacote, temporada, pedido de empresa, teste de um dólar). Linha antiga, que não diz o que era, conta. */
export function isSubscriptionPurchase(e: Pick<PurchaseRow, 'name' | 'metadata'>): boolean {
  const m = e.metadata ?? {}
  if (e.name === 'subscription_invoice_paid') return m.billing_reason !== 'subscription_update'
  return e.name === 'payment_success' && m.checkout_mode !== 'payment' && !m.pack && m.kind !== 'dfy' && !verdade(m.card_trial)
}
const ehRenovacao = (e: Pick<PurchaseRow, 'name' | 'metadata'>): boolean => verdade(e.metadata?.renewal) || (e.name === 'subscription_invoice_paid' && !verdade(e.metadata?.trial_conversion))
/** A assinatura começou nesta linha: compra nova, ou o teste de um dólar que virou assinatura. Renovação não começa nada. */
export const isSubscriptionStart = (e: Pick<PurchaseRow, 'name' | 'metadata'>): boolean => isSubscriptionPurchase(e) && !ehRenovacao(e)

/** Quando esta conta comprou a primeira assinatura. null = nunca, ou a primeira linha que existe já é uma renovação: a compra é mais antiga que o registro. */
export function firstSubscriptionMs(purchases: readonly PurchaseRow[]): number | null {
  const primeira = purchases.filter(isSubscriptionPurchase).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))[0]
  const em = primeira ? Date.parse(primeira.created_at) : NaN
  return !primeira || !isSubscriptionStart(primeira) || !Number.isFinite(em) ? null : em
}

/** em_dia · parada = encerrada ou em atraso · devolvida = o dinheiro voltou, ou foi contestado no banco · sem_ler = o caixa não respondeu. */
type RailState = 'em_dia' | 'parada' | 'devolvida' | 'sem_ler'
const texto = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

async function naStripe(id: string): Promise<RailState> {
  if (!process.env.STRIPE_SECRET_KEY) return 'sem_ler'
  const { stripe } = await import('@/lib/stripe')
  const sub = await stripe.subscriptions.retrieve(id, { expand: ['latest_invoice.payment_intent.latest_charge'] }, { timeout: 8_000, maxNetworkRetries: 0 })
  if (!stripeSubscriptionIsCurrent(sub.status)) return 'parada'
  const fatura = sub.latest_invoice && typeof sub.latest_invoice === 'object' ? sub.latest_invoice : null
  if (!fatura) return 'sem_ler'
  if (fatura.amount_paid === 0) return 'em_dia' // fatura de valor zero não tem cobrança
  const volta = dinheiroDeVolta(fatura.payment_intent)
  return volta === null ? 'em_dia' : volta === 'nao_sei' ? 'sem_ler' : 'devolvida'
}

async function naDodo(id: string, payments: readonly string[]): Promise<RailState> {
  const { dodoApiKey, dodoBaseUrl } = await import('@/lib/dodo')
  const chave = dodoApiKey()
  if (!chave) return 'sem_ler'
  const ler = async (caminho: string): Promise<Record<string, unknown>> => {
    const r = await fetch(dodoBaseUrl() + caminho, { headers: { Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(8_000), cache: 'no-store' })
    if (!r.ok) throw new Error(`dodo ${r.status}`)
    return await r.json() as Record<string, unknown>
  }
  if ((await ler(`/subscriptions/${encodeURIComponent(id)}`)).status !== 'active') return 'parada'
  for (const pagamento of payments) {
    const p = await ler(`/payments/${encodeURIComponent(pagamento)}`)
    const voltou = Array.isArray(p.refunds) && p.refunds.some((r) => (r as { status?: unknown } | null)?.status !== 'failed')
    if (p.refund_status || voltou || (Array.isArray(p.disputes) && p.disputes.length > 0)) return 'devolvida'
  }
  return 'em_dia'
}

/** O PayPal avisa a devolução por compra, numa linha sem dono. O id dela sai do pagamento: é por ele que se procura. */
async function noPaypal(admin: SupabaseClient, id: string, payments: readonly string[], route: string): Promise<RailState> {
  const chaves = [`subscription:${id}`, ...payments].map((p) => paymentEventId('paypal', `reversal:${p}`))
  return (await readByUser<{ id: string }>(chaves, { route, table: 'events' }, (part) => admin.from('events').select('id').in('id', part))).length > 0 ? 'devolvida' : 'em_dia'
}

/**
 * O dinheiro desta assinatura está aqui? Um caixa em dia basta; uma devolução, em qualquer um, basta para não. `purchases` = as compras da conta; `appleRefunded` = a Apple avisou devolução.
 */
export async function subscriptionMoneyHere(admin: SupabaseClient, p: SubscriberRow, purchases: readonly PurchaseRow[], apple: { alive: boolean; refunded: boolean }, route: string): Promise<'sim' | 'nao' | 'sem_ler'> {
  const doCaixa = (campo: string): string[] => purchases.flatMap((e) => texto(e.metadata?.[campo]) ?? [])
  const pergunta: Record<Rail, () => Promise<RailState>> = {
    stripe: () => naStripe(p.stripe_subscription_id!),
    paypal: () => noPaypal(admin, p.paypal_subscription_id!, purchases.filter((e) => e.metadata?.provider === 'paypal').flatMap((e) => texto(e.metadata?.payment_id) ?? []), route),
    dodo: () => naDodo(p.dodo_subscription_id!, doCaixa('dodo_payment_id')),
    apple: async () => (apple.refunded ? 'devolvida' : 'em_dia'),
  }
  const respostas: RailState[] = []
  for (const caixa of railsOf(p, apple.alive)) respostas.push(await pergunta[caixa]().catch((): RailState => 'sem_ler'))
  if (respostas.includes('devolvida')) return 'nao'
  return respostas.includes('em_dia') ? 'sim' : respostas.includes('sem_ler') ? 'sem_ler' : 'nao'
}

/** O id da linha que só pode existir uma vez por `key`: a segunda gravação bate na chave primária. */
export function onceId(name: string, key: string): string {
  const h = createHash('sha256').update(`${name}:${key}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}
