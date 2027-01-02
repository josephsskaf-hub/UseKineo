export type Mode = 'off' | 'internal' | 'public'
export const TAKE2_ASSINANTE_0201: Mode = 'internal'
export const take2Enabled = (house: boolean, mode: Mode = TAKE2_ASSINANTE_0201) => mode === 'public' || (mode === 'internal' && house)
export const MONTHLY: Readonly<Record<string, number>> = { starter: 1, creator: 3, studio: 5, business: 10 }
export const DAILY_CENTS = 1200
export const DAY = 86_400_000
export const categories = ['The person', 'The place', 'What happens', 'The style', 'The voice', 'The ending']
export const FULL = "Today's free remakes are full. Yours is saved until tomorrow."
export const limit = 300
export function changeText(raw: unknown) {
  if (typeof raw !== 'string' || Array.from(raw).length > limit) return ''
  const change = raw.trim()
  return categories.some(category => change === category + ':') ? '' : change
}

// Reserve a full production envelope, including finishing and retries.
export function reserveCents(seconds: number) {
  return Number.isInteger(seconds) && seconds > 0 ? 120 + 18 * seconds : Infinity
}

export function billingStart(anchor: number, now: number) {
  const d = new Date(anchor)
  const inMonth = (month: number) => {
    const a = new Date(now)
    const last = new Date(Date.UTC(a.getUTCFullYear(), month + 1, 0)).getUTCDate()
    return Date.UTC(a.getUTCFullYear(), month, Math.min(last, d.getUTCDate()), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds())
  }
  const m = new Date(now).getUTCMonth()
  return inMonth(m) > now ? inMonth(m - 1) : inMonth(m)
}

export function canRemake(a: {
  active: boolean; plan: string; owner: string; viewer: string; completed: boolean; ready: number; now: number
  extended: boolean; gift: boolean; quarantined: boolean; generation: string; debit: number; refunded: boolean
  free: boolean; used: boolean; count: number; seconds: number
}) {
  const age = a.now - a.ready
  return a.active && a.count < (MONTHLY[a.plan] || 0) && a.owner === a.viewer && a.completed &&
    age >= 0 && age <= DAY * (a.extended ? 2 : 1) && !a.free && !a.gift && !a.quarantined &&
    !!a.generation && !/^(take2-|serie-season-)/.test(a.generation) && a.debit > 0 && !a.refunded && !a.used &&
    reserveCents(a.seconds) <= DAILY_CENTS
}

export function rewrite(a: { idea: string; script: string; scene: string; change: string; language: string; seconds: number }) {
  return [
    'Remake this film. Change ONLY what the requested edit specifies. Keep everything else, including the cast and identities, place, style, language, voice, timing and duration.',
    'For visual-only edits keep the narration unchanged. Write the revised screenplay, never read out the edit instructions.',
    JSON.stringify({ requested_edit: a.change, original_idea: a.idea, screenplay: a.script, original_scene: a.scene, language: a.language, seconds: a.seconds }),
  ].join('\n')
}

export type TakeState = { state: 'hidden' | 'available' | 'full' | 'working' | 'ready' | 'version' | 'failed'; left?: number; total?: number; until?: number; video?: string }
