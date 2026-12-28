import { paisDaListaConfirmado } from '@/lib/freeFilmPolicy'
import { ehPousoFrioCadastro } from '@/lib/pousoFrioCadastro' // KINEO-VISITA-REAL-1012 (módulo puro)

export const COUNTRY_START = Date.parse('2026-12-03T16:11:00-03:00')
const dayMs = 86400000
const saoPaulo = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
const day = (time: number) => saoPaulo.format(time)
export function dayRange(cutoff: number) {
  const last = Date.parse(day(cutoff) + 'T00:00:00-03:00')
  return Array.from({length: 21}, (_, offset) => last - offset * dayMs)
}
export type Account = { id: string; created_at: string; signup_country: string | null }
export type Landing = { session_id: string | null; user_id: string | null; created_at: string; country: string | null; is_bot: string | null; path: string | null; source?: string | null; referrer_host?: string | null; utm_source?: string | null }

/** KINEO-VISITA-REAL-1012 — robô: is_bot gravado OU pouso frio no cadastro (vale também para as linhas antigas). */
export function pousoEhRobo(landing: Landing): boolean {
  return landing.is_bot === 'true' || ehPousoFrioCadastro(landing.path, landing)
}
export type Film = { id: string; user_id: string; created_at: string }
export type Action = { name: string; user_id: string; created_at: string; metadata: Record<string, unknown> | null }
export type CountryFunnelRow = { day: string; visits: number; observed: number; listedVisits: number | null; accounts: number; cohort: number; films: number; downloads: number; checkouts: number; subscriptions: number; rate: number | null }

function confirmedSubscription(event: Action, liveTrialStarts: Map<string,number>) {
  const {name,metadata:m} = event
  if (m?.source !== 'stripe_webhook' || !m.stripe_subscription_id) return false
  const trialStart = liveTrialStarts.get(event.user_id + '/' + m.stripe_subscription_id)
  const verifiedHistoricalInvoice = name === 'subscription_invoice_paid' && m.stripe_livemode == null &&
    trialStart !== undefined && trialStart <= Date.parse(event.created_at)
  if (m.stripe_livemode !== true && !verifiedHistoricalInvoice) return false
  if (name === 'subscription_invoice_paid') return m.trial_conversion === true && !!m.stripe_invoice_id && Number(m.amount_paid) > 0
  return name === 'payment_success' && m.checkout_mode === 'subscription' && m.stripe_payment_status === 'paid' &&
    m.card_trial !== true && !!m.stripe_session_id && Number(m.amount_total) > 0
}

/** VENDA-DA-APPLE-2812 — compra feita no app do iPhone. A Apple cobra por fora do Stripe, então o recibo é outro. Renovação não é venda nova e teste não é venda. */
export function vendaDaApple(event: Action): boolean {
  const m = event.metadata
  return event.name === 'payment_success' && m?.source === 'apple_webhook' && m.environment === 'Production' && m.checkout_mode === 'subscription' &&
    m.renewal !== true && !!m.apple_transaction_id && Number(m.amount_total) > 0
}

export function firstHumanLandings<T extends Landing>(cutoff: number, landings: T[], blockedSessions: Set<string>) {
  const first = new Map<string, T>()
  for (const landing of landings) {
    const id = landing.session_id
    if (!id || blockedSessions.has(id) || landing.is_bot !== 'false' || pousoEhRobo(landing) || /^\/(?:admin|api)(?:\/|$)/.test(landing.path || '')) continue
    const at = Date.parse(landing.created_at)
    if (!Number.isFinite(at) || at > cutoff) continue
    if (!first.has(id) || at < Date.parse(first.get(id)!.created_at)) first.set(id, landing)
  }
  return first
}

export function countryFunnel(cutoff: number, accounts: Account[], landings: Landing[], blockedSessions: Set<string>, films: Film[], events: Action[]) {
  const rows = new Map<string, CountryFunnelRow>()
  for (const start of dayRange(cutoff)) {
    const key = day(start)
    rows.set(key, { day:key, visits:0, observed:0, listedVisits:start + dayMs <= COUNTRY_START ? null : 0, accounts:0, cohort:0, films:0, downloads:0, checkouts:0, subscriptions:0, rate:null })
  }
  for (const l of firstHumanLandings(cutoff,landings,blockedSessions).values()) {
    const at = Date.parse(l.created_at), row = rows.get(day(at))
    if (!row) continue
    row.visits++
    if (at < COUNTRY_START || !l.country || !/^[A-Z]{2}$/i.test(l.country) || l.country.toUpperCase() === 'XX') continue
    row.observed++
    if (paisDaListaConfirmado(l.country) && row.listedVisits !== null) row.listedVisits++
  }
  const cohort = new Map<string, { since: number; row: CountryFunnelRow }>()
  for (const a of new Map(accounts.map(a => [a.id,a])).values()) {
    const since = Date.parse(a.created_at)
    if (!Number.isFinite(since) || since > cutoff) continue
    const row = rows.get(day(since))
    if (!row) continue
    row.accounts++
    if (paisDaListaConfirmado(a.signup_country)) { row.cohort++; cohort.set(a.id, {since,row}) }
  }
  const delivered = new Map<string,string>()
  for (const f of films) {
    const c = cohort.get(f.user_id), at = Date.parse(f.created_at)
    if (!c || !(at >= c.since && at <= cutoff) || delivered.has(f.id)) continue
    c.row.films++
    delivered.set(f.id,f.user_id)
  }
  const liveTrialStarts = new Map<string,number>()
  for (const e of events) {
    const m = e.metadata, at = Date.parse(e.created_at), c = cohort.get(e.user_id)
    if (!c || !(at >= c.since && at <= cutoff) || e.name !== 'payment_success' || m?.source !== 'stripe_webhook' ||
        m.stripe_livemode !== true || m.checkout_mode !== 'subscription' || !m.stripe_session_id ||
        !m.stripe_subscription_id || m.card_trial !== true) continue
    const key = e.user_id + '/' + m.stripe_subscription_id
    liveTrialStarts.set(key,Math.min(at,liveTrialStarts.get(key) ?? Infinity))
  }
  const seen = new Set<string>()
  for (const e of events) {
    const c = cohort.get(e.user_id), at = Date.parse(e.created_at), m = e.metadata
    if (!c || !(at >= c.since && at <= cutoff)) continue
    let metric: 'downloads' | 'checkouts' | 'subscriptions'
    if (e.name === 'video_downloaded' && delivered.get(String(m?.video_id)) === e.user_id) metric = 'downloads'
    else if (e.name === 'checkout_started' && m?.stripe_session_id && m.ua_class !== 'bot' && !m.prefetch) metric = 'checkouts'
    else if (confirmedSubscription(e,liveTrialStarts) || vendaDaApple(e)) metric = 'subscriptions'
    else continue
    const key = e.user_id + '/' + metric
    if (!seen.has(key)) { c.row[metric]++; seen.add(key) }
  }
  for (const row of rows.values()) {
    row.rate = row.visits ? 100 * row.accounts / row.visits : null
    if (row.visits && !row.observed) row.listedVisits = null
  }
  return [...rows.values()]
}

export const BASELINE_DAY = '2026-12-04'
export const BASELINE_END = Date.parse('2026-12-05T00:00:00-03:00')

export function buyerTrafficGoal(rows: CountryFunnelRow[], cutoff: number, historicalBase: number | null = null) {
  const baseline = cutoff < BASELINE_END ? null : rows.find(r => r.day === BASELINE_DAY)?.listedVisits ?? historicalBase
  const completed = rows.slice(1, 8)
  const measurable = completed.length === 7 && completed.every(r => r.day >= BASELINE_DAY && r.listedVisits !== null)
  const average = measurable ? completed.reduce((sum, row) => sum + (row.listedVisits ?? 0), 0) / 7 : null
  return { baseline, target:baseline === null ? null : baseline * 5, average }
}

// Only the first verified subscription charge per account counts as acquisition.
// Older trial invoices without a live flag need a matching live signup receipt.
export function firstPaidSubscriptions(events: Action[]) {
  const trials = new Map<string, number>()
  const paid = new Map<string, Action>()
  for (const e of events) {
    const m = e.metadata
    if (e.name !== 'payment_success' || m?.source !== 'stripe_webhook' || m.card_trial !== true ||
        m.stripe_livemode !== true || m.checkout_mode !== 'subscription' || !m.stripe_subscription_id || !m.stripe_session_id) continue
    const key = e.user_id + '/' + m.stripe_subscription_id
    trials.set(key, Math.min(trials.get(key) ?? Infinity, Date.parse(e.created_at)))
  }
  for (const e of events) {
    const m = e.metadata
    if (!e.user_id || !Number.isFinite(Date.parse(e.created_at)) || !(vendaDaApple(e) || confirmedSubscription(e,trials)) ||
        m?.pack || m?.kind === 'dfy' || (e.name === 'payment_success' &&
        ['subscription_cycle','subscription_update'].includes(String(m?.billing_reason)))) continue
    const prior = paid.get(e.user_id)
    if (!prior || Date.parse(e.created_at) < Date.parse(prior.created_at)) paid.set(e.user_id,e)
  }
  return [...paid.values()]
}
