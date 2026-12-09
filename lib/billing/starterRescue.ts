// ═══ KINEO-RENOVACAO-RECUSADA-0812 — "plano menor em vez de perder o cliente" (Div. 4, 08/12) ═══════════════════════
//
// O NÚMERO (08/12, banco, 30 dias): 3 renovações pagas e 3 recusadas pelo banco do cliente — uma delas um Creator com
// `insufficient_funds`. Quem não tem saldo para o plano de hoje não resolve trocando o cartão: resolve pagando menos.
// A carta e o banner ganham um 2º botão, "Switch to Starter and keep going", SÓ quando o motivo é falta de saldo e o
// plano é Creator ou Studio mensal.
//
// O CAMINHO NA STRIPE (lido na doc em 08/12: subscriptions.update, pending updates, invoices.void):
//   1. `subscriptions.update` com o item no preço do Starter, `billing_cycle_anchor: 'now'`, `proration_behavior: 'none'`
//      e `payment_behavior: 'error_if_incomplete'` — a doc: "If payment fails, return an HTTP 402 status code and don't
//      update the subscription". Cobrança recusada = NADA muda (o mesmo desenho da troca para o anual e da subida para o
//      Business, que a casa já usa). A metadata (tier starter + carimbo) entra NO MESMO pedido, atômica.
//   2. Só DEPOIS da nova fatura paga, a fatura aberta da renovação recusada é anulada (`invoices.voidInvoice`). Anular é
//      irreversível; por isso é o último passo, nunca o primeiro: anular antes e falhar a cobrança deixaria a pessoa com o
//      plano antigo sem dívida — pela metade e sem volta.
//   3. Nenhuma mudança na configuração do portal da Stripe: tudo é API, com a chave do servidor.
// CRÉDITOS: a fatura da troca tem billing_reason 'subscription_update', que o webhook NÃO trata como renovação (só a
// subida do Business). O webhook passa a reconhecer ESTA fatura (starterRescueGrantDecision, abaixo) e concede a cota do
// Starter pela régua da renovação (renewalCreditsForInvoice('starter', …) + renewalBalance), idempotente por fatura
// (`renewal_granted:<fatura>`, a mesma chave da renovação). A rota não mexe no saldo.
//
// ESTE MÓDULO É PURO: sem rede, sem banco, sem import. Preço e cota moram em lib/checkoutPricing.ts e só o servidor
// (lib/billing/starterRescueServer.ts) os lê.

/** Interruptor de reversão: false = a carta e o banner não oferecem, e a rota recusa (409 switch_off). */
export const STARTER_RESCUE_LIVE = true
export const STARTER_RESCUE_VERSION = 'starter_rescue_v1_20261208'

/** A página logada do botão (o e-mail não faz POST; a página mostra preço e cota e confirma com um clique). */
export const STARTER_RESCUE_PAGE_PATH = '/account/keep-going'
/** A rota POST que troca (auth.getUser, nunca id de query string). */
export const STARTER_RESCUE_API_PATH = '/api/stripe/rescue-starter'
export const STARTER_RESCUE_CAMPAIGN = 'renewal_failed_starter'

/** Eventos: a página aberta, a troca (ok ou não) e o clique no banner. */
export const STARTER_RESCUE_OPENED_EVENT = 'renewal_starter_offer_opened'
export const STARTER_RESCUE_SWITCH_EVENT = 'renewal_starter_switch'
export const STARTER_RESCUE_BANNER_CLICKED_EVENT = 'renewal_starter_offer_clicked'

/** Carimbos na metadata da assinatura (gravados no MESMO update da troca). */
export const STARTER_RESCUE_AT_KEY = 'kineo_starter_rescue_at'
export const STARTER_RESCUE_FROM_KEY = 'kineo_starter_rescue_from'
export const STARTER_RESCUE_INVOICE_KEY = 'kineo_starter_rescue_invoice'

/** Só o motivo de falta de saldo oferece o Starter (os outros motivos não se resolvem pagando menos). */
export const STARTER_RESCUE_REASON = 'insufficient_funds'
/** De onde se desce: Creator (basic) e Studio (pro) mensais. Business, Autopilot e anual ficam de fora (regras próprias). */
export const STARTER_RESCUE_FROM_TIERS: readonly string[] = ['basic', 'pro']
export const STARTER_RESCUE_TARGET_TIER = 'starter'

/** A fatura da troca só concede se nasceu nesta janela em volta do carimbo (fatura de outra troca nunca herda). */
export const STARTER_RESCUE_GRANT_WINDOW_BEFORE_MS = 10 * 60_000
export const STARTER_RESCUE_GRANT_WINDOW_AFTER_MS = 60 * 60_000

/** O texto do 2º botão no banner logado (o banner é só em inglês, como o resto dele). */
export const STARTER_RESCUE_BANNER_CTA = 'Switch to Starter and keep going'

/** profiles.plan / metadata.tier → tier interno ('creator' = basic, 'studio' = pro; sufixo _trial ignorado). */
export function normalizeRescueTier(value: string | null | undefined): string | null {
  const raw = typeof value === 'string' ? value.trim().toLowerCase().replace(/_trial$/, '') : ''
  if (!raw) return null
  if (raw === 'creator') return 'basic'
  if (raw === 'studio') return 'pro'
  return raw
}

/** O tier da assinatura: o da metadata (o que o webhook lê) e, sem ele, o do perfil. Os dois discordando = null. */
export function resolveRescueTier(metadataTier: string | null | undefined, profilePlan: string | null | undefined): string | null {
  const fromMeta = normalizeRescueTier(metadataTier)
  const fromProfile = normalizeRescueTier(profilePlan)
  if (fromMeta && fromProfile && fromProfile !== 'free' && fromMeta !== fromProfile) return null
  return fromMeta ?? fromProfile
}

export interface StarterRescueFacts {
  live: boolean
  /** Tier resolvido (resolveRescueTier). */
  tier: string | null
  /** Status VIVO da assinatura. */
  subscriptionStatus: string | null | undefined
  /** A fatura mais recente da assinatura (a renovação recusada). */
  invoiceStatus: string | null | undefined
  invoiceBillingReason: string | null | undefined
  interval: string | null | undefined
  intervalCount: number | null | undefined
  itemCount: number
  quantity: number | null | undefined
  currency: string | null | undefined
  collectionMethod: string | null | undefined
  discountCount: number
  cancelScheduled: boolean
  hasSchedule: boolean
  paused: boolean
  /** O dono da assinatura (metadata.supabase_user_id e cliente) bate com a conta logada? (a carta/cron passam true) */
  ownerMatches: boolean
}

export type StarterRescueBlocker =
  | 'switch_off'
  | 'already_starter'
  | 'tier_not_eligible'
  | 'not_dunning'
  | 'no_open_renewal'
  | 'not_monthly'
  | 'multi_item'
  | 'currency_unsupported'
  | 'not_automatic'
  | 'has_discount'
  | 'cancel_scheduled'
  | 'has_schedule'
  | 'paused'
  | 'not_owner'

/** Por que a troca NÃO pode ser feita agora. Vazio = pode. Todas as portas falham FECHADAS. Puro. */
export function starterRescueBlockers(f: StarterRescueFacts): StarterRescueBlocker[] {
  const b: StarterRescueBlocker[] = []
  if (f.live !== true) b.push('switch_off')
  if (f.tier === STARTER_RESCUE_TARGET_TIER) b.push('already_starter')
  else if (!f.tier || !STARTER_RESCUE_FROM_TIERS.includes(f.tier)) b.push('tier_not_eligible')
  if (f.subscriptionStatus !== 'past_due') b.push('not_dunning')
  if (f.invoiceStatus !== 'open' || f.invoiceBillingReason !== 'subscription_cycle') b.push('no_open_renewal')
  if (f.interval !== 'month' || (f.intervalCount ?? 1) !== 1) b.push('not_monthly')
  if (f.itemCount !== 1 || (f.quantity ?? 1) !== 1) b.push('multi_item')
  const cur = typeof f.currency === 'string' ? f.currency.toLowerCase() : ''
  if (cur !== 'usd' && cur !== 'brl') b.push('currency_unsupported')
  if (f.collectionMethod !== 'charge_automatically') b.push('not_automatic')
  // Cupom no Starter mudaria o valor pago e a régua da renovação leria "preço legado" (cota errada): fora.
  if (f.discountCount !== 0) b.push('has_discount')
  if (f.cancelScheduled !== false) b.push('cancel_scheduled')
  if (f.hasSchedule) b.push('has_schedule')
  if (f.paused) b.push('paused')
  if (f.ownerMatches !== true) b.push('not_owner')
  return b
}

/** A carta e o banner mostram o 2º botão? Só com o motivo de falta de saldo E nenhum bloqueio. Puro. */
export function starterRescueOffered(f: StarterRescueFacts, reasonCategory: string | null | undefined): boolean {
  if (reasonCategory !== STARTER_RESCUE_REASON) return false
  return starterRescueBlockers(f).length === 0
}

// ── Fatos a partir da assinatura da Stripe (forma mínima; sem import do SDK) ──────────────────────────────────────────
type IdLike = string | { id?: string | null } | null | undefined
type SubscriptionLike = {
  status?: string | null
  metadata?: Record<string, string> | null
  collection_method?: string | null
  cancel_at_period_end?: boolean | null
  cancel_at?: number | null
  schedule?: IdLike
  pause_collection?: unknown
  discount?: IdLike | Record<string, unknown>
  discounts?: IdLike[] | null
  customer?: IdLike
  items?: { data?: Array<{ quantity?: number | null; discounts?: IdLike[] | null; price?: { currency?: string | null; recurring?: { interval?: string | null; interval_count?: number | null } | null } | null }> } | null
}

const idOf = (v: unknown): string | null =>
  typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string' ? (v as { id: string }).id : null

/** Quantos descontos a assinatura e o item carregam (por id, sem dobrar o legado `discount`). Puro. */
export function rescueDiscountCount(sub: SubscriptionLike): number {
  const item = sub.items?.data?.[0]
  const ids = new Set([idOf(sub.discount), ...(sub.discounts ?? []).map(idOf), ...(item?.discounts ?? []).map(idOf)].filter((x): x is string => Boolean(x)))
  return ids.size + (sub.discount && !idOf(sub.discount) ? 1 : 0)
}

export function starterRescueFactsFrom(input: {
  sub: SubscriptionLike
  invoice: { status?: string | null; billing_reason?: string | null } | null
  profilePlan?: string | null
  /** id da conta logada; ausente (carta/cron) = o dono já foi resolvido pela assinatura. */
  userId?: string | null
  profileCustomerId?: string | null
  live?: boolean
}): StarterRescueFacts {
  const { sub } = input
  const items = sub.items?.data ?? []
  const item = items[0]
  const metadata = sub.metadata ?? {}
  const ownerFromMeta = typeof metadata.supabase_user_id === 'string' ? metadata.supabase_user_id.trim() : ''
  const customerId = idOf(sub.customer)
  const ownerMatches = input.userId === undefined
    ? true
    : Boolean(input.userId) &&
      (ownerFromMeta === '' || ownerFromMeta === input.userId) &&
      (!input.profileCustomerId || !customerId || input.profileCustomerId === customerId)
  return {
    live: input.live ?? STARTER_RESCUE_LIVE,
    tier: resolveRescueTier(metadata.tier, input.profilePlan),
    subscriptionStatus: sub.status ?? null,
    invoiceStatus: input.invoice?.status ?? null,
    invoiceBillingReason: input.invoice?.billing_reason ?? null,
    interval: item?.price?.recurring?.interval ?? null,
    intervalCount: item?.price?.recurring?.interval_count ?? null,
    itemCount: items.length,
    quantity: item?.quantity ?? null,
    currency: item?.price?.currency ?? null,
    collectionMethod: sub.collection_method ?? null,
    discountCount: rescueDiscountCount(sub),
    cancelScheduled: sub.cancel_at_period_end === true || (typeof sub.cancel_at === 'number' && sub.cancel_at > 0),
    hasSchedule: Boolean(idOf(sub.schedule)),
    paused: Boolean(sub.pause_collection),
    ownerMatches,
  }
}

/** A metadata escrita NO MESMO update da troca: tier e cota do Starter + o carimbo que o webhook confere. */
export function starterRescueMetadata(input: {
  existing: Record<string, string> | null | undefined
  userId: string
  fromTier: string
  planCredits: number
  oldInvoiceId: string
  atIso: string
}): Record<string, string> {
  return {
    ...(input.existing ?? {}),
    supabase_user_id: input.userId,
    tier: STARTER_RESCUE_TARGET_TIER,
    plan_credits: String(input.planCredits),
    plan_changed_from: input.fromTier,
    plan_changed_at: input.atIso,
    [STARTER_RESCUE_AT_KEY]: input.atIso,
    [STARTER_RESCUE_FROM_KEY]: input.fromTier,
    [STARTER_RESCUE_INVOICE_KEY]: input.oldInvoiceId,
  }
}

/** Chave de idempotência da Stripe: janela de 10 min (o mesmo desenho da troca anual: um 402 guardado não prende o dia). */
export function starterRescueIdempotencyKey(subscriptionId: string, oldInvoiceId: string, amountMinor: number, nowMs: number): string {
  return `kineo-starter-rescue-v1:${subscriptionId}:${oldInvoiceId}:${amountMinor}:${Math.floor(nowMs / 600_000)}`
}

export type StarterRescueGrantDecision =
  | { grant: true; reason: 'starter_rescue_invoice' }
  | { grant: false; reason: 'not_subscription_update' | 'no_stamp' | 'not_starter' | 'nothing_paid' | 'outside_window' | 'other_subscription' }

/**
 * O webhook (invoice.payment_succeeded, billing_reason 'subscription_update'): esta fatura é a da troca para o Starter?
 * Lê a metadata VIVA da assinatura: tier starter + carimbo + fatura com cobrança, criada na janela do carimbo. Puro.
 */
export function starterRescueGrantDecision(input: {
  billingReason: string | null | undefined
  invoice: { amount_paid?: number | null; created?: number | null; subscription?: string | null }
  subscription: { id: string; metadata?: Record<string, string> | null }
}): StarterRescueGrantDecision {
  if (input.billingReason !== 'subscription_update') return { grant: false, reason: 'not_subscription_update' }
  const meta = input.subscription.metadata ?? {}
  const stampMs = Date.parse(String(meta[STARTER_RESCUE_AT_KEY] ?? ''))
  if (!Number.isFinite(stampMs)) return { grant: false, reason: 'no_stamp' }
  if (meta.tier !== STARTER_RESCUE_TARGET_TIER) return { grant: false, reason: 'not_starter' }
  if (input.invoice.subscription && input.invoice.subscription !== input.subscription.id) return { grant: false, reason: 'other_subscription' }
  if (!(typeof input.invoice.amount_paid === 'number' && input.invoice.amount_paid > 0)) return { grant: false, reason: 'nothing_paid' }
  const createdMs = typeof input.invoice.created === 'number' ? input.invoice.created * 1000 : NaN
  if (!Number.isFinite(createdMs)) return { grant: false, reason: 'outside_window' }
  if (createdMs < stampMs - STARTER_RESCUE_GRANT_WINDOW_BEFORE_MS || createdMs > stampMs + STARTER_RESCUE_GRANT_WINDOW_AFTER_MS) {
    return { grant: false, reason: 'outside_window' }
  }
  return { grant: true, reason: 'starter_rescue_invoice' }
}
