export type ReminderTier = 'starter' | 'basic' | 'pro'
export type ReminderBilling = 'monthly' | 'annual'

export const CHECKOUT_REMINDER_24H_ENABLED = true
// KINEO-LEMBRETE-1H-0912 — dono 09/12 17:45 ("fluxo ruim no pagamento") e pesquisa de concorrentes da CEO (item 8): a carta
// única sai ~1 hora depois da abertura não paga (era 24 h). A sessão da Stripe vive 24 h, então a carta leva a pessoa de volta
// à MESMA sessão aberta. O piso de 1 h também está na função SQL (migration 20261209210000_checkout_reminder_1h_0912).
export const CHECKOUT_REMINDER_DELAY = 60 * 60 * 1000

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
  // KINEO-LEMBRETE-1H-0912 — the person's own finished film (public thumbnail in our renders bucket), or null.
  film?: { imageUrl: string; label: string | null } | null
}

export type ReminderLetter = { to: string; subject: string; text: string; html?: string }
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

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// KINEO-LEMBRETE-1H-0912 — the person's own film thumbnail only if it is a public https image in Supabase Storage.
const FILM_THUMB = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/[^?#\s"'<>]+\.(?:jpe?g|png|webp)$/i

// KINEO-LEMBRETE-1H-0912 — the HTML version of the same letter: the person's own film on top (when there is one) and ONE
// button back to the saved checkout (or the plan page). No discount and no new promise: the same words as the text.
// The sender appends the unsubscribe footer.
export function reminderLetterHtml(facts: ReminderFacts, intro: string, href: string, button: string): string {
  const film = facts.film && FILM_THUMB.test(facts.film.imageUrl) ? facts.film : null
  const filmBlock = film
    ? '<a href="' + escapeHtml(href) + '" style="display:block;text-decoration:none"><img src="' + escapeHtml(film.imageUrl) + '" alt="' + escapeHtml(film.label ?? 'Your Kineo film') + '" width="280" style="display:block;width:280px;max-width:100%;border-radius:12px;margin:0 auto 12px"></a>'
      + (film.label ? '<p style="margin:0 0 16px;text-align:center;font-weight:bold;color:#0f172a">' + escapeHtml(film.label) + '</p>' : '')
    : ''
  return '<div style="max-width:560px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1e293b">'
    + filmBlock
    + '<p style="margin:0 0 20px">' + escapeHtml(intro) + '</p>'
    + '<p style="margin:0 0 8px;text-align:center"><a href="' + escapeHtml(href) + '" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">' + escapeHtml(button) + '</a></p>'
    + '</div>'
}

export function makeReminderLetter(facts: ReminderFacts): ReminderLetter {
  const plan = PLAN_NAMES[facts.tier]
  const recovery = stripeRecoveryUrl(facts.recoveryUrl)
  if (recovery) {
    return {
      to: facts.mailbox,
      subject: 'Still considering ' + plan + '?',
      text: 'You started checking out for Kineo ' + plan + ' (' + facts.billing + '). Your checkout is saved with the same plan and price you saw. You can finish it here:\n\n' + recovery,
      html: reminderLetterHtml(facts, 'You started checking out for Kineo ' + plan + ' (' + facts.billing + '). Your checkout is saved with the same plan and price you saw.', recovery, 'Finish checkout'), // KINEO-LEMBRETE-1H-0912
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
    html: reminderLetterHtml(facts, 'You started checking out for Kineo ' + plan + ' (' + facts.billing + '). If you’re still interested, you can review that plan here.', url.toString(), 'Review the plan'), // KINEO-LEMBRETE-1H-0912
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
