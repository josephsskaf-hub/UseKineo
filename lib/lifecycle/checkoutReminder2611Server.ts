import 'server-only'
import { checkoutReminderAuthority } from './checkoutReminderCutover2611'
import { createHmac, randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { resolveCheckoutFilmProof0912 } from '@/lib/growth/checkoutFilmProof0912' // KINEO-LEMBRETE-1H-0912
import { claimEmailSlot, recordResendResponse } from '@/lib/email/quota'
import { isInternalEmail } from '@/lib/internalAccounts'
import { stripe } from '@/lib/stripe'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import { writeServerEvent } from '@/lib/serverEvents'
import {
  CHECKOUT_REMINDER_DELAY, reminderBilling, reminderTier, stripeRecoveryUrl,
  runCheckoutReminder, type ReminderCandidate, type ReminderFacts, type ReminderPorts,
} from './checkoutReminder2611'
import { savedPaymentChargesMore } from '@/lib/billing/pagamentoGuardado3012'

const KIND = 'checkout_reminder_24h_2611'
const FAMILY_CAP = 3
const DISPOSABLE = new Set([
  'example.com', 'example.net', 'example.org', 'yopmail.com', 'gmeenramy.com', 'kinws.com',
  'doefy.com', 'x-box.in', 'mailinator.com', 'guerrillamail.com', 'sharklasers.com', 'tempmail.com',
  '10minutemail.com', 'trashmail.com', 'getnada.com', 'dispostable.com', 'maildrop.cc',
  'mohmal.com', 'temp-mail.org', 'fakeinbox.com',
])

function isSafeMailbox(email: string): boolean {
  const [local, domain] = email.split('@')
  return /^[^\s@]+@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(email)
    && email.length <= 254 && local.length <= 64 && !local.startsWith('.') && !local.endsWith('.')
    && !local.includes('..') && domain !== 'usekineo.com' && !DISPOSABLE.has(domain) && !isInternalEmail(email)
}

type Snapshot = { mailbox: string; customer_id: string | null; started_at: string; tier: unknown; billing: unknown }

async function readLocal(admin: SupabaseClient, candidate: ReminderCandidate): Promise<Snapshot | null> {
  const { data, error } = await admin.rpc('checkout_reminder_snapshot_2611', {
    p_user: candidate.userId, p_session: candidate.sessionId,
  })
  if (error) throw new Error('checkout_reminder_snapshot_unavailable')
  if (!Array.isArray(data) || data.length !== 1) return null
  const row = data[0] as Snapshot
  return typeof row.mailbox === 'string' && isSafeMailbox(row.mailbox) ? row : null
}

// The checkout route creates the Stripe Customer with the user's own client, and
// enforce_profile_client_guard silently drops that stripe_customer_id write
// (30/11: 0 of 299 free accounts with a checkout kept it). The Customer is read
// from the server-created session, whose metadata names this account. A profile
// that does carry a Customer must match it.
function sessionCustomer(value: unknown): string | null {
  const id = typeof value === 'string' ? value
    : value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string' ? (value as { id: string }).id : null
  return id && id.startsWith('cus_') ? id : null
}

// KINEO-LEMBRETE-CHECKOUT-0912 — the expired Session carries Stripe's own way back
// (after_expiration.recovery.url, live 30 days). The letter uses it while it still has
// at least an hour to live; otherwise it falls back to /pricing.
const RECOVERY_MIN_LIFE = 60 * 60 * 1000

export function liveRecoveryUrl(session: {
  status?: string | null
  after_expiration?: { recovery?: { enabled?: boolean; url?: string | null; expires_at?: number | null } | null } | null
}, now: number): string | null {
  const recovery = session.after_expiration?.recovery
  if (session.status !== 'expired' || !recovery?.enabled || typeof recovery.expires_at !== 'number' || !Number.isFinite(recovery.expires_at)
    || recovery.expires_at * 1000 - now < RECOVERY_MIN_LIFE) return null
  return stripeRecoveryUrl(recovery.url)
}

// A short open session may expire before the email is read. Use the plan
// review page throughout the last three hours, without extending the offer.
const OPEN_SESSION_MIN_LIFE = 3 * 60 * 60 * 1000
export function liveCheckoutUrl(session: {
  status?: string | null
  url?: string | null
  expires_at?: number | null
  after_expiration?: { recovery?: { enabled?: boolean; url?: string | null; expires_at?: number | null } | null } | null
}, now: number): string | null {
  if (session.status === 'open') {
    if (typeof session.expires_at !== 'number' || !Number.isFinite(session.expires_at) || session.expires_at * 1000 - now <= OPEN_SESSION_MIN_LIFE) return null
    return stripeRecoveryUrl(session.url)
  }
  return liveRecoveryUrl(session, now)
}

// KINEO-LEMBRETE-1H-0912 — the person's own newest finished film with a public thumbnail in OUR Supabase Storage (same rule
// as the Stripe page, lib/growth/checkoutFilmProof0912.ts). Any failure = no film; the letter still goes.
async function readOwnFilm(admin: SupabaseClient, userId: string): Promise<ReminderFacts['film']> {
  try {
    const { data, error } = await admin.from('videos').select('title, topic, thumbnail_url, thumb_url')
      .eq('user_id', userId).eq('status', 'completed').order('created_at', { ascending: false }).limit(5)
      .abortSignal(AbortSignal.timeout(3000))
    if (error) return null
    const proof = resolveCheckoutFilmProof0912(data, process.env.NEXT_PUBLIC_SUPABASE_URL)
    return proof ? { imageUrl: proof.imageUrl, label: proof.label } : null
  } catch {
    return null
  }
}

async function verifyCheckout(candidate: ReminderCandidate, local: Snapshot): Promise<{ recoveryUrl: string | null } | null> {
  const options = { timeout: 4000, maxNetworkRetries: 0 }
  const session = await stripe.checkout.sessions.retrieve(candidate.sessionId, {}, options)
  const customer = sessionCustomer(session.customer)
  const profileCustomer = typeof local.customer_id === 'string' && local.customer_id.trim() ? local.customer_id.trim() : null
  if (!customer || (profileCustomer !== null && profileCustomer !== customer)) return null
  if (session.id !== candidate.sessionId || session.livemode !== true || (session.status !== 'expired' && session.status !== 'open')
    || session.payment_status !== 'unpaid' || session.mode !== 'subscription'
    || session.metadata?.supabase_user_id !== candidate.userId
    || session.metadata?.tier !== local.tier || session.metadata?.billing !== local.billing
    || session.metadata?.card_trial === '1' || !Number.isFinite(session.created)
    || Date.parse(local.started_at) < session.created * 1000) return null

  // Stripe can see the purchase before the local event or profile update arrives.
  const [sessions, subscriptions, intents] = await Promise.all([
    stripe.checkout.sessions.list({ customer, created: { gte: session.created }, limit: 100 }, options),
    stripe.subscriptions.list({ customer, status: 'all', limit: 100 }, options),
    stripe.paymentIntents.list({ customer, created: { gte: session.created }, limit: 100 }, options),
  ])
  if (sessions.has_more || subscriptions.has_more || subscriptions.data.length || intents.has_more
    || intents.data.some(pi => !['requires_payment_method', 'canceled'].includes(pi.status))) return null
  // Use the fresh list result for the candidate as well, in case it changed after retrieve.
  const live = sessions.data.find(s => s.id === session.id)
  if (sessions.data.length !== 1 || !live || live.payment_status !== 'unpaid'
    || (live.status !== 'open' && live.status !== 'expired')) return null
  if (live.livemode !== true || live.mode !== 'subscription' || sessionCustomer(live.customer) !== customer
    || live.metadata?.supabase_user_id !== candidate.userId || live.metadata.tier !== local.tier
    || live.metadata.billing !== local.billing || live.metadata.card_trial === '1') return null
  // Use both snapshots to exclude short promotions, even across a status
  // transition. Only the last verified snapshot may supply a direct URL.
  if ([session, live].some(s => s.metadata?.monthly_first_month_3h === '1' || s.metadata?.annual_offer_ends_at)) {
    return { recoveryUrl: null }
  }
  // January 2027: nobody here has ever paid (no subscription and no payment above), so they pay half of the first month today.
  // A saved payment that asks for more sends them to the plans, by the checkout's own rule.
  if (live.currency && typeof live.amount_total === 'number' && savedPaymentChargesMore(
    { tier: String(local.tier), billing: local.billing === 'annual' ? 'annual' : 'monthly', currency: live.currency, firstChargeAmount: live.amount_total },
    { accountCreatedAt: null, hasPaid: false, nowMs: Date.now() })) return { recoveryUrl: null }
  return { recoveryUrl: liveCheckoutUrl(live, Date.now()) }
}

// KINEO-LEMBRETE-CHECKOUT-0812 — a fila do lembrete é a janela da abertura.
// De 30/11 a 08/12 o lote ficou preso no canário (CHECKOUT_REMINDER_CANARY_USER,
// uma conta com checkout de 17/09 que nunca passou dos vetos): 0 linhas no livro,
// 0 cartas. O canário saiu do código, e a fila sem idade
// (checkout_reminder_candidates_2611) deixa de ser lida. A fila vem só de
// aberturas entre 24 e 48 horas atrás, e nunca antes do marco abaixo. Quem abriu
// antes do marco (30/11 a 08/12) fica com a CEO, à mão; nada sai em massa.
// KINEO-LEMBRETE-1H-0912 — com a carta em ~1 h, a fila é a das aberturas entre 1 e 24 horas atrás (a vida da sessão). Com a
// rodada de hora em hora (vercel.json), cada abertura é vista ~23 vezes; o piso de 08/12 continua.
export const CHECKOUT_REMINDER_MAX_AGE = 24 * 60 * 60 * 1000
export const CHECKOUT_REMINDER_OPENED_AFTER = Date.parse('2026-12-08T13:30:00.000Z')
const CHECK_CAP = 10

export function reminderWindow(now: number) {
  return {
    from: Math.max(now - CHECKOUT_REMINDER_MAX_AGE, CHECKOUT_REMINDER_OPENED_AFTER),
    to: now - CHECKOUT_REMINDER_DELAY,
  }
}

export function insideReminderWindow(startedAt: number, now: number): boolean {
  const { from, to } = reminderWindow(now)
  return Number.isFinite(startedAt) && startedAt >= from && startedAt <= to
}

// New openings only. A delivery/activation notice can consume the entire first
// window. Allow two extra hourly ticks beyond the longest possible cooldown.
const RETRY_FROM = Date.parse('2026-12-15T01:00:00Z')
const RETRY_MAX = 50 * 60 * 60 * 1000
function retryWindow(now: number) {
  return { from: Math.max(RETRY_FROM, now - RETRY_MAX), to: now - CHECKOUT_REMINDER_MAX_AGE - 1 }
}

// Positive evidence only. This never replaces the full suppression check.
async function hadCompetingNotice(admin: SupabaseClient, owner: string, started: number, now: number) {
  const first = started - CHECKOUT_REMINDER_DELAY
  const last = Math.min(started + CHECKOUT_REMINDER_MAX_AGE, now - CHECKOUT_REMINDER_MAX_AGE)
  const notice = await admin.from('events').select('created_at').eq('user_id', owner)
    .in('name', ['video_ready_email_sent', 'stranded_ready_sent'])
    .gte('created_at', new Date(first).toISOString()).lte('created_at', new Date(last).toISOString()).limit(1)
  if (notice.error) return false
  if (notice.data?.length) return true
  const activation = await admin.from('profiles').select('activation_nudge_sent_at').eq('id', owner).maybeSingle()
  const time = Date.parse(activation.data?.activation_nudge_sent_at ?? '')
  return !activation.error && time >= first && time <= last
}

type WindowRow = { user_id: unknown; created_at: unknown; metadata: unknown }

async function windowCandidates(admin: SupabaseClient, now: number, retry = false) {
  const { from, to } = retry ? retryWindow(now) : reminderWindow(now)
  if (from > to) return { data: [], error: null }
  const { data, error } = await admin.from('events').select('user_id, created_at, metadata')
    .eq('name', 'checkout_started').eq('path', '/api/stripe/checkout').not('user_id', 'is', null)
    .gte('created_at', new Date(from).toISOString()).lte('created_at', new Date(to).toISOString())
    .order('created_at', { ascending: false }).limit(200)
  if (error || !Array.isArray(data)) return { data: null, error: error ?? new Error('window_unavailable') }
  // Latest opening of each account inside the window, then the oldest first: whoever
  // is about to leave the window is checked first. The snapshot still demands that
  // this session is the account's latest checkout overall.
  const latest = new Map<string, { user_id: string; stripe_session_id: unknown }>()
  for (const row of data as WindowRow[]) {
    if (typeof row.user_id !== 'string' || latest.has(row.user_id)) continue
    latest.set(row.user_id, {
      user_id: row.user_id,
      stripe_session_id: (row.metadata as { stripe_session_id?: unknown } | null)?.stripe_session_id,
    })
  }
  return { data: [...latest.values()].reverse(), error: null }
}

// The cron route answers only to Vercel; without this line a silent pause
// (canary, missing key, no marker) looks exactly like "nobody to remind".
function logged<T>(result: T): T {
  console.info('[checkout-reminder] ' + JSON.stringify(result))
  return result
}

export async function runCheckoutReminderBatch(admin: SupabaseClient, resendKey: string) {
  const mailboxKey = process.env.CHECKOUT_REMINDER_MAILBOX_KEY
  if (!resendKey || !process.env.STRIPE_SECRET_KEY || !mailboxKey || mailboxKey.length < 32) {
    return logged({ paused: true, reason: 'reminder_dependencies_unavailable', sent: 0 })
  }
  if (await checkoutReminderAuthority(admin) !== 'reminder') {
    return logged({ paused: true, reason: 'reminder_cutover_unconfirmed', sent: 0 })
  }
  const now = Date.now()
  const { data, error } = await windowCandidates(admin, now)
  if (error) return logged({ paused: true, reason: 'reminder_candidates_unavailable', sent: 0 })

  const delayed = new Set<string>()
  const mailboxHash = (mailbox: string) => createHmac('sha256', mailboxKey).update(mailbox).digest('hex')
  const read = async (candidate: ReminderCandidate): Promise<ReminderFacts | null> => {
    const local = await readLocal(admin, candidate)
    if (!local) return null
    if (delayed.has(candidate.sessionId)) {
      const start = Date.parse(local.started_at)
      const { from, to } = retryWindow(Date.now())
      if (!(start >= from && start <= to) || !await hadCompetingNotice(admin, candidate.userId, start, Date.now())) return null
    }
    const stripeCheck = await verifyCheckout(candidate, local)
    if (!stripeCheck) return null
    const suppression = await loadLifecycleSuppression(admin, [candidate.userId])
    if (suppression.degraded || suppression.isSuppressed(candidate.userId)) return null
    // Keep this database recheck after Stripe and the multi-source suppression read.
    const fresh = await readLocal(admin, candidate)
    if (!fresh || local.mailbox !== fresh.mailbox || local.customer_id !== fresh.customer_id
      || local.started_at !== fresh.started_at || local.tier !== fresh.tier || local.billing !== fresh.billing) return null

    // Age ceiling and floor, rechecked on the row that will be sealed.
    if (delayed.has(candidate.sessionId)) {
      const { from, to } = retryWindow(Date.now())
      const started = Date.parse(fresh.started_at)
      if (!(started >= from && started <= to)) return null
    } else {
      if (!insideReminderWindow(Date.parse(fresh.started_at), Date.now())) return null
    }
    const tier = reminderTier(fresh.tier)
    const billing = reminderBilling(fresh.billing)
    if (!tier || !billing) return null
    return {
      ...candidate, mailbox: fresh.mailbox, startedAt: Date.parse(fresh.started_at), tier, billing,
      consent: 'allowed', payment: 'unpaid', identity: 'verified', suppressed: false,
      recoveryUrl: stripeCheck.recoveryUrl,
      film: await readOwnFilm(admin, candidate.userId), // KINEO-LEMBRETE-1H-0912
    }
  }
  const ports: ReminderPorts = {
    now: Date.now,
    read,
    claim: async facts => {
      const token = randomUUID()
      const { data, error } = await admin.rpc('checkout_reminder_claim_2611', {
        p_user: facts.userId, p_hash: mailboxHash(facts.mailbox), p_token: token,
      })
      if (error) throw new Error('checkout_reminder_claim_unavailable')
      return data === true ? token : null
    },
    seal: async (facts, token) => {
      const { data, error } = await admin.rpc('checkout_reminder_seal_2611', {
        p_user: facts.userId, p_hash: mailboxHash(facts.mailbox), p_token: token,
        p_session: facts.sessionId, p_mailbox: facts.mailbox, p_started: new Date(facts.startedAt).toISOString(),
        p_tier: facts.tier, p_billing: facts.billing,
      })
      if (error) throw new Error('checkout_reminder_seal_unavailable')
      return data === true
    },
    send: async (facts, letter) => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + resendKey,
          'Content-Type': 'application/json',
          'Idempotency-Key': KIND + '/' + mailboxHash(facts.mailbox),
        },
        body: JSON.stringify({
          from: 'Kineo Team <hello@usekineo.com>', reply_to: 'support@usekineo.com', to: [letter.to], subject: letter.subject,
          text: letter.text + emailFooterText(facts.userId), headers: unsubscribeHeaders(facts.userId),
          ...(letter.html ? { html: letter.html + emailFooterHtml(facts.userId) } : {}), // KINEO-LEMBRETE-1H-0912
        }),
        signal: AbortSignal.timeout(6500),
      })
      await recordResendResponse({ kind: KIND, priority: 'growth', userId: facts.userId, res: response, admin })
      // KINEO-LEMBRETE-CHECKOUT-0912 — the measure: one row per letter Resend accepted.
      // checkout_recovered (Stripe webhook, recovered_from) closes the pair. Never throws.
      if (response.ok) {
        await writeServerEvent({
          name: 'checkout_reminder_sent', userId: facts.userId, path: '/api/cron/send-recovery',
          metadata: {
            kind: KIND, stripe_session_id: facts.sessionId, tier: facts.tier, billing: facts.billing,
            link: stripeRecoveryUrl(facts.recoveryUrl) ? 'stripe_recovery' : 'pricing',
            film: facts.film ? 1 : 0, delay: delayed.has(facts.sessionId) ? 'after_notice_1412' : '1h_0912', // KINEO-LEMBRETE-1H-0912
          },
        })
      }
      return response.ok
    },
  }

  const byUser = new Map<string, ReminderCandidate>()
  for (const row of data ?? []) {
    if (typeof row.user_id !== 'string' || typeof row.stripe_session_id !== 'string'
      || !row.stripe_session_id.startsWith('cs_live_') || byUser.has(row.user_id)) continue
    byUser.set(row.user_id, { userId: row.user_id, sessionId: row.stripe_session_id })
  }
  // Fresh sessions keep priority. Both groups share the same time, slot,
  // mailbox, claim, seal and sending limits. A retry never creates a new checkout.
  if (retryWindow(now).from <= retryWindow(now).to && byUser.size < CHECK_CAP) {
    const later = await windowCandidates(admin, now, true).catch(() => null)
    if (later && !later.error) for (const row of later.data ?? []) {
      if (typeof row.user_id !== 'string' || typeof row.stripe_session_id !== 'string'
        || !row.stripe_session_id.startsWith('cs_live_') || byUser.has(row.user_id)) continue
      delayed.add(row.stripe_session_id)
      byUser.set(row.user_id, { userId: row.user_id, sessionId: row.stripe_session_id })
    }
  }
  const result = { checked: 0, sent: 0, blocked: 0, busy: 0, deferred: 0, delivery_unknown: 0, off: 0 }
  for (const candidate of byUser.values()) {
    if (result.checked >= CHECK_CAP || result.sent + result.delivery_unknown >= FAMILY_CAP
      || Date.now() - now >= 30000) break
    const slot = await claimEmailSlot({ kind: KIND, priority: 'growth', admin })
    if (!slot.allowed || slot.degraded) break
    result.checked++
    result[await runCheckoutReminder(true, candidate, ports)]++
  }
  return logged({ ...result, window: byUser.size })
}
