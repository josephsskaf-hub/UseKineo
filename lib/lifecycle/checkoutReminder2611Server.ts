import 'server-only'
import { checkoutReminderAuthority } from './checkoutReminderCutover2611'
import { createHmac, randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { claimEmailSlot, recordResendResponse } from '@/lib/email/quota'
import { isInternalEmail } from '@/lib/internalAccounts'
import { stripe } from '@/lib/stripe'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import {
  reminderBilling, reminderTier,
  runCheckoutReminder, type ReminderCandidate, type ReminderFacts, type ReminderPorts,
} from './checkoutReminder2611'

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

async function verifyCheckout(candidate: ReminderCandidate, local: Snapshot): Promise<boolean> {
  const options = { timeout: 4000, maxNetworkRetries: 0 }
  const session = await stripe.checkout.sessions.retrieve(candidate.sessionId, {}, options)
  const customer = sessionCustomer(session.customer)
  const profileCustomer = typeof local.customer_id === 'string' && local.customer_id.trim() ? local.customer_id.trim() : null
  if (!customer || (profileCustomer !== null && profileCustomer !== customer)) return false
  if (session.id !== candidate.sessionId || session.livemode !== true || (session.status !== 'expired' && session.status !== 'open')
    || session.payment_status !== 'unpaid' || session.mode !== 'subscription'
    || session.metadata?.supabase_user_id !== candidate.userId
    || session.metadata?.tier !== local.tier || session.metadata?.billing !== local.billing
    || session.metadata?.card_trial === '1' || !Number.isFinite(session.created)
    || Date.parse(local.started_at) < session.created * 1000) return false

  // Stripe can see the purchase before the local event or profile update arrives.
  const [sessions, subscriptions, intents] = await Promise.all([
    stripe.checkout.sessions.list({ customer, created: { gte: session.created }, limit: 100 }, options),
    stripe.subscriptions.list({ customer, status: 'all', limit: 100 }, options),
    stripe.paymentIntents.list({ customer, created: { gte: session.created }, limit: 100 }, options),
  ])
  if (sessions.has_more || subscriptions.has_more || subscriptions.data.length || intents.has_more
    || intents.data.some(pi => !['requires_payment_method', 'canceled'].includes(pi.status))) return false
  // Use the fresh list result for the candidate as well, in case it changed after retrieve.
  const live = sessions.data.find(s => s.id === session.id)
  return sessions.data.length === 1 && !!live && live.payment_status === 'unpaid'
    && (live.status === 'open' || live.status === 'expired')
}

async function canaryCandidate(admin: SupabaseClient, userId: string) {
  const { data, error } = await admin.from('events').select('user_id, metadata')
    .eq('user_id', userId).eq('name', 'checkout_started')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1)
  if (error || !Array.isArray(data)) return { data: null, error: error ?? new Error('canary_unavailable') }
  return {
    data: data.map(row => ({ user_id: row.user_id, stripe_session_id: (row.metadata as { stripe_session_id?: unknown } | null)?.stripe_session_id })),
    error: null,
  }
}

export async function runCheckoutReminderBatch(admin: SupabaseClient, resendKey: string) {
  const mailboxKey = process.env.CHECKOUT_REMINDER_MAILBOX_KEY
  if (!resendKey || !process.env.STRIPE_SECRET_KEY || !mailboxKey || mailboxKey.length < 32) {
    return { paused: true, reason: 'reminder_dependencies_unavailable', sent: 0 }
  }
  if (await checkoutReminderAuthority(admin) !== 'reminder') {
    return { paused: true, reason: 'reminder_cutover_unconfirmed', sent: 0 }
  }
  // Canary for the first production run: only this account is considered, read
  // straight from its own latest checkout. Every veto, the claim and the seal stay.
  const canary = (process.env.CHECKOUT_REMINDER_CANARY_USER ?? '').trim()
  if (canary && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(canary)) {
    return { paused: true, reason: 'reminder_canary_invalid', sent: 0 }
  }
  const now = Date.now()
  const { data, error } = canary
    ? await canaryCandidate(admin, canary)
    : await admin.rpc('checkout_reminder_candidates_2611')
  if (error) return { paused: true, reason: 'reminder_candidates_unavailable', sent: 0 }

  const mailboxHash = (mailbox: string) => createHmac('sha256', mailboxKey).update(mailbox).digest('hex')
  const read = async (candidate: ReminderCandidate): Promise<ReminderFacts | null> => {
    const local = await readLocal(admin, candidate)
    if (!local || !await verifyCheckout(candidate, local)) return null
    const suppression = await loadLifecycleSuppression(admin, [candidate.userId])
    if (suppression.degraded || suppression.isSuppressed(candidate.userId)) return null
    // Keep this database recheck after Stripe and the multi-source suppression read.
    const fresh = await readLocal(admin, candidate)
    if (!fresh || local.mailbox !== fresh.mailbox || local.customer_id !== fresh.customer_id
      || local.started_at !== fresh.started_at || local.tier !== fresh.tier || local.billing !== fresh.billing) return null

    const tier = reminderTier(fresh.tier)
    const billing = reminderBilling(fresh.billing)
    if (!tier || !billing) return null
    return {
      ...candidate, mailbox: fresh.mailbox, startedAt: Date.parse(fresh.started_at), tier, billing,
      consent: 'allowed', payment: 'unpaid', identity: 'verified', suppressed: false,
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
          from: 'Kineo Team <hello@usekineo.com>', to: [letter.to], subject: letter.subject,
          text: letter.text + emailFooterText(facts.userId), headers: unsubscribeHeaders(facts.userId),
        }),
        signal: AbortSignal.timeout(6500),
      })
      await recordResendResponse({ kind: KIND, priority: 'growth', userId: facts.userId, res: response, admin })
      return response.ok
    },
  }

  const byUser = new Map<string, ReminderCandidate>()
  for (const row of data ?? []) {
    if (typeof row.user_id !== 'string' || typeof row.stripe_session_id !== 'string'
      || !row.stripe_session_id.startsWith('cs_live_') || byUser.has(row.user_id)) continue
    byUser.set(row.user_id, { userId: row.user_id, sessionId: row.stripe_session_id })
  }
  const result = { checked: 0, sent: 0, blocked: 0, busy: 0, deferred: 0, delivery_unknown: 0, off: 0 }
  for (const candidate of byUser.values()) {
    if (result.checked >= FAMILY_CAP || Date.now() - now >= 30000) break
    const slot = await claimEmailSlot({ kind: KIND, priority: 'growth', admin })
    if (!slot.allowed || slot.degraded) break
    result.checked++
    result[await runCheckoutReminder(true, candidate, ports)]++
  }
  return result
}
