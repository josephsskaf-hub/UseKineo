import type { PlanFitQuality } from '@/lib/growth/planFit'

// KINEO-CONVERSAO-A-0112 — 'exit_question': a pergunta "What was missing?" só precisa saber se há checkout aberto e não pago.
// O "x" do banner e o adiamento do filme grátis calam o BANNER de compra; não calam uma pergunta de 1 clique.
export type CheckoutResumeSurface = 'pricing' | 'exit_question'

export type CheckoutResumePlanFit = {
  engine: PlanFitQuality
  engineLabel: string
  monthlyVideos: number
  seconds: number
  selectedTierMatches: boolean
}

export type CheckoutResumeOffer = {
  available: true
  resumeUrl: string
  dismissalKey?: string
  quoteLifetimeMs?: number | null
  destinationKind: 'open_session' | 'stripe_recovery' | 'internal_retry'
  planName: string
  tier: 'starter' | 'basic' | 'pro' | 'autopilot'
  billing: 'monthly' | 'annual'
  currency: string
  // An expired checkout requiring a new selection has no current quote.
  firstChargeAmount: number | null
  renewalAmount: number | null
  reviewFilm?: boolean
  filmComplete?: { id: string; sourceVideoId: string }
  planFit: CheckoutResumePlanFit | null
  reopenedAfterDeliveryDismissal: boolean
}

// A handoff from another film, campaign, coupon or terminal recovery screen
// must never compete with a saved checkout. A plain plan link may match.
export function matchesPricingSelection(search: string, offer: CheckoutResumeOffer): boolean {
  const params = new URLSearchParams(search)
  for (const key of ['tier', 'billing'] as const) {
    const values = params.getAll(key)
    if (values.length && (values.length !== 1 || values[0] !== offer[key])) return false
  }
  return !['checkout_resume', 'checkout_error', 'intent_campaign', 'promo', 'intro', 'trial', 'pack',
    'return', 'video_id', 'clean_copy_video', 'film_complete', 'm1_attempt', 'editor_attempt',
    'episode_return', 'episode_review', 'draft', 'checkout_origin', 'pf_video_id'].some(key => params.has(key))
}

export const CHECKOUT_RESUME_DISMISS_UNTIL_DELIVERY = 'until_delivery' as const

// Err on the side of hiding a stale quote. The interval from the server
// was computed during this request, so subtracting the whole round trip is
// conservative. A clock on another continent need not agree with Stripe.
export function timelyCheckoutOffer(offer: CheckoutResumeOffer, elapsedMs: number): CheckoutResumeOffer | null {
  if (offer.quoteLifetimeMs == null) return offer
  const remaining = offer.quoteLifetimeMs - Math.ceil(Math.max(0, elapsedMs))
  return Number.isSafeInteger(remaining) && remaining > 0 ? { ...offer, quoteLifetimeMs: remaining } : null
}

// A hosted tab can expire or finish while this card is still mounted.
// Revalidate on return or once at the provider's deadline. Never poll.
export function onSavedCheckoutRestore(refresh: () => void, quoteLifetimeMs?: number | null) {
  let fired = false
  let hidden = document.visibilityState === 'hidden'
  const recheck = () => {
    if (fired) return
    fired = true
    refresh()
  }
  const restore = (event: PageTransitionEvent) => {
    if (event.persisted) recheck()
  }
  const visibility = () => {
    if (document.visibilityState === 'hidden') hidden = true
    else if (hidden && document.visibilityState === 'visible') recheck()
  }
  window.addEventListener('pageshow', restore)
  document.addEventListener('visibilitychange', visibility)
  // Intervals beyond the browser timer limit wrap to zero. Long recovery
  // links are still checked on return to the tab and on every click.
  const timer = typeof quoteLifetimeMs === 'number' && Number.isSafeInteger(quoteLifetimeMs) &&
    quoteLifetimeMs > 0 && quoteLifetimeMs <= 2_147_483_647
    ? window.setTimeout(() => {
        if (document.visibilityState === 'visible') recheck()
      }, quoteLifetimeMs)
    : null
  return () => {
    fired = true
    if (timer !== null) window.clearTimeout(timer)
    window.removeEventListener('pageshow', restore)
    document.removeEventListener('visibilitychange', visibility)
  }
}

export type CheckoutResumeDismissalMode = 'none' | 'until_delivery' | 'persistent'

export function parseCheckoutResumeDismissalMode(value: unknown): CheckoutResumeDismissalMode {
  if (value === null || value === undefined || value === '') return 'none'
  if (value === CHECKOUT_RESUME_DISMISS_UNTIL_DELIVERY) return 'until_delivery'
  // Existing `1` cookies and any unknown non-empty value keep the buyer's
  // dismissal. New code must never turn a malformed cookie into more prompts.
  return 'persistent'
}

export function shouldResolveDismissalAgainstDelivery(input: {
  go: boolean
  surface: CheckoutResumeSurface | null
  dismissalMode: CheckoutResumeDismissalMode
}): boolean {
  return !input.go
    && input.surface === null
    && input.dismissalMode === 'until_delivery'
}

export function shouldReleaseDismissalAfterDelivery(input: {
  dismissalMode: CheckoutResumeDismissalMode
  historyReliable: boolean
  completedCount: number | null
}): boolean {
  return input.dismissalMode === 'until_delivery'
    && input.historyReliable
    && Number.isInteger(input.completedCount)
    && (input.completedCount ?? 0) >= 1
}

export function checkoutResumeDismissalCookieValue(input: {
  historyReliable: boolean
  completedCount: number | null
}): '1' | typeof CHECKOUT_RESUME_DISMISS_UNTIL_DELIVERY {
  return input.historyReliable
    && input.completedCount === 0
    ? CHECKOUT_RESUME_DISMISS_UNTIL_DELIVERY
    : '1'
}

export function parseCheckoutResumeSurface(value: unknown): CheckoutResumeSurface | null {
  return value === 'pricing' ? 'pricing' : value === 'exit_question' ? 'exit_question' : null
}

export function shouldBlockDismissedCheckoutResume(input: {
  go: boolean
  dismissed: boolean
  surface: CheckoutResumeSurface | null
}): boolean {
  if (input.go || !input.dismissed) return false
  return input.surface !== 'pricing' && input.surface !== 'exit_question'
}

/**
 * A passive checkout reminder must not compete with the included first film.
 * An explicit resume remains stronger: the user already chose to continue
 * paying, so this policy never intercepts go=1.
 */
export function shouldDeferPassiveCheckoutResumeForTrial(input: {
  go: boolean
  firstDeliveryEligible: boolean
  surface?: CheckoutResumeSurface | null
}): boolean {
  return !input.go && input.firstDeliveryEligible && input.surface !== 'exit_question'
}

export function formatCheckoutResumeMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100)
  } catch {
    return `${currency.toUpperCase()} ${(amount / 100).toFixed(2)}`
  }
}

export function formatCheckoutResumePlanFitGoal(planFit: CheckoutResumePlanFit): string {
  return `${planFit.monthlyVideos} × ${planFit.seconds}s ${planFit.engineLabel} video${planFit.monthlyVideos === 1 ? '' : 's'}/month`
}
