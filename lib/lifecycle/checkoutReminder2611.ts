export type ReminderTier = 'starter' | 'basic' | 'pro'
export type ReminderBilling = 'monthly' | 'annual'

export const CHECKOUT_REMINDER_24H_ENABLED = true
export const CHECKOUT_REMINDER_DELAY = 24 * 60 * 60 * 1000

export type ReminderCandidate = { userId: string; sessionId: string }

export type ReminderFacts = ReminderCandidate & {
  mailbox: string
  startedAt: number
  tier: ReminderTier
  billing: ReminderBilling
  consent: 'allowed' | 'blocked' | 'unknown'
  payment: 'unpaid' | 'paid' | 'unknown'
  identity: 'verified' | 'unknown'
  suppressed: boolean
  // KINEO-LEMBRETE-CHECKOUT-0912 — the Stripe recovery link of the expired Session
  // (after_expiration.recovery.url). It opens a copy of that exact checkout: same
  // plan, same price. null = no live link; the letter falls back to /pricing.
  recoveryUrl?: string | null
}

export type ReminderLetter = { to: string; subject: string; text: string }
export type ReminderResult = 'off' | 'blocked' | 'busy' | 'deferred' | 'sent' | 'delivery_unknown'

export type ReminderPorts = {
  now: () => number
  read: (candidate: ReminderCandidate) => Promise<ReminderFacts | null>
  claim: (facts: ReminderFacts) => Promise<string | null>
  seal: (facts: ReminderFacts, token: string) => Promise<boolean>
  send: (facts: ReminderFacts, letter: ReminderLetter) => Promise<boolean>
}

const PLAN_NAMES: Record<ReminderTier, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }

export function reminderTier(value: unknown): ReminderTier | null {
  return value === 'starter' || value === 'basic' || value === 'pro' ? value : null
}

export function reminderBilling(value: unknown): ReminderBilling | null {
  return value === 'monthly' || value === 'annual' ? value : null
}

function canSend(facts: ReminderFacts | null, candidate: ReminderCandidate, now: number): facts is ReminderFacts {
  return facts !== null
    && facts.userId === candidate.userId && facts.sessionId === candidate.sessionId
    && Number.isFinite(facts.startedAt) && now - facts.startedAt >= CHECKOUT_REMINDER_DELAY
    && facts.identity === 'verified' && facts.consent === 'allowed' && facts.payment === 'unpaid'
    && facts.suppressed === false && !!reminderTier(facts.tier) && !!reminderBilling(facts.billing)
}

// Only a Stripe-hosted https link is ever mailed as the way back.
export function stripeRecoveryUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
      && url.hostname.endsWith('.stripe.com') ? url.toString() : null
  } catch {
    return null
  }
}

export function makeReminderLetter(facts: ReminderFacts): ReminderLetter {
  const plan = PLAN_NAMES[facts.tier]
  const recovery = stripeRecoveryUrl(facts.recoveryUrl)
  if (recovery) {
    return {
      to: facts.mailbox,
      subject: 'Still considering ' + plan + '?',
      text: 'You started checking out for Kineo ' + plan + ' (' + facts.billing + '). Your checkout is saved with the same plan and price you saw. You can finish it here:\n\n' + recovery,
    }
  }
  const url = new URL('https://www.usekineo.com/pricing')
  url.search = new URLSearchParams({
    tier: facts.tier, billing: facts.billing, intent_campaign: 'checkout_reminder_24h_2611',
    utm_source: 'email', utm_campaign: 'checkout_reminder_24h_2611',
  }).toString()
  return {
    to: facts.mailbox,
    subject: 'Still considering ' + plan + '?',
    text: 'You started checking out for Kineo ' + plan + ' (' + facts.billing + '). If you’re still interested, you can review that plan here:\n\n' + url,
  }
}

export async function runCheckoutReminder(
  enabled: boolean,
  candidate: ReminderCandidate,
  ports: ReminderPorts,
): Promise<ReminderResult> {
  if (!enabled) return 'off'
  try {
    const first = await ports.read(candidate)
    if (!canSend(first, candidate, ports.now())) return 'blocked'
    const token = await ports.claim(first)
    if (!token) return 'busy'
    const latest = await ports.read(candidate)
    if (!canSend(latest, candidate, ports.now())) return 'blocked'
    if (latest.mailbox !== first.mailbox || latest.startedAt !== first.startedAt
      || latest.tier !== first.tier || latest.billing !== first.billing) return 'blocked'
    // Atomically recheck the current local snapshot and consume the grant.
    // A sealed grant is never reused after transport rejection, timeout or crash.
    if (!await ports.seal(latest, token)) return 'busy'
    try {
      return await ports.send(latest, makeReminderLetter(latest)) ? 'sent' : 'delivery_unknown'
    } catch {
      return 'delivery_unknown'
    }
  } catch {
    return 'deferred'
  }
}
