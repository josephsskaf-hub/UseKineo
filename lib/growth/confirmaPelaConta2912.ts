import { isAutopilotEntitlementReady, readCheckoutSuccessFlow } from './checkoutSuccessFlow'
import { isSelfServeEntitlementReady } from './checkoutSuccessEntitlement'
import type { CheckoutReceipt } from './checkoutReceipt2912'

/**
 * Dodo and PayPal never send a Stripe session, so there is no receipt to read:
 * the account itself confirms, as it did before the receipt. It carries no editor
 * or episode. A Stripe address without its number stays unconfirmed, on purpose.
 */
export function confirmaPelaConta(input: {
  q: URLSearchParams
  actor: string
  fetch: typeof fetch
  onReceipt: (receipt: CheckoutReceipt) => void
}): () => void {
  const semNumero = input.q.get('rail') === 'dodo' || input.q.get('via') === 'paypal' || input.q.get('provider') === 'paypal'
  if (!input.actor || !semNumero || input.q.has('session_id')) return () => {}
  const autopilot = readCheckoutSuccessFlow(input.q).kind === 'autopilot'
  const pack = !autopilot && input.q.has('pack')
  let done = false
  const timers = [0, 2_000, 5_000, 10_000, 20_000, 30_000, 45_000].map(delay => setTimeout(async () => {
    if (done) return
    try {
      const response = await input.fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(5_000) })
      if (!response.ok) return
      const data = await response.json() as { credits?: unknown; entitlementsResolved?: unknown; hasPaid?: unknown; plan?: unknown }
      if (done || typeof data.credits !== 'number' || !Number.isFinite(data.credits)) return
      if (data.hasPaid !== true || data.entitlementsResolved !== true) return
      const ready = pack || (autopilot ? isAutopilotEntitlementReady(data.plan)
        : isSelfServeEntitlementReady({ plan: data.plan, hasPaid: data.hasPaid, entitlementsResolved: data.entitlementsResolved }))
      if (!ready) return
      done = true
      input.onReceipt({
        sessionId: '', actor: input.actor, mode: pack ? 'payment' : 'subscription', credits: data.credits,
        plan: typeof data.plan === 'string' ? data.plan : null, hasPaid: true, entitlementsResolved: true,
        editor: '', episode: '', parent: '', sample: '',
      })
    } catch { /* the next bounded attempt, or the button, checks again */ }
  }, delay))
  return () => { done = true; timers.forEach(clearTimeout) }
}
