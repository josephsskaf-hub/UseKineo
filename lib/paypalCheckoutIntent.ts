import type { PayPalBilling, PayPalTier } from '@/lib/paypalCatalog'

export type PayPalCheckoutIntent =
  | {
      kind: 'pack'
      pack: 'starter'
      resumed: boolean
      resumePath: string
    }
  | {
      kind: 'subscription'
      tier: PayPalTier
      billing: PayPalBilling
      resumed: boolean
      resumePath: string
    }

const PAYPAL_TIERS = new Set<PayPalTier>(['starter', 'basic', 'pro'])

/**
 * Keep only the commercial fields the PayPal route actually understands.
 * The returned path is safe to pass through the existing same-origin auth
 * redirect contract; arbitrary query parameters never cross the login hop.
 */
export function resolvePaypalCheckoutIntent(
  params: Pick<URLSearchParams, 'get'>
): PayPalCheckoutIntent | null {
  const resumed = params.get('resumed') === '1'

  if (params.get('pack') === 'starter') {
    return {
      kind: 'pack',
      pack: 'starter',
      resumed,
      resumePath: '/api/paypal/checkout?pack=starter&resumed=1',
    }
  }

  const rawTier = params.get('tier')
  if (!PAYPAL_TIERS.has(rawTier as PayPalTier)) return null

  const screen = params.get('screen')
  const first = params.get('first'), full = params.get('full')
  let extra = params.get('from') === 'card_recovery' ? '&from=card_recovery' : ''
  if (screen !== null) {
    if (screen !== '0101' || !first || !full || !/^\d{1,7}$/.test(first) || !/^\d{1,7}$/.test(full)) return null
    extra = `&screen=0101&first=${first}&full=${full}`
    for (const field of ['film_complete', 'video']) {
      const id = params.get(field)
      if (id === null) continue
      if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return null
      extra += `&${field}=${id}`
    }
  }
  const tier = rawTier as PayPalTier
  const billing: PayPalBilling = params.get('billing') === 'annual' ? 'annual' : 'monthly'
  const mostrada = params.get('cr'), conta = mostrada === 'segundo' || mostrada === 'filme' ? `&cr=${mostrada}` : '' // KINEO-CREDITO-POR-SEGUNDO-2612 — a conta de créditos que a página mostrou atravessa o login
  return {
    kind: 'subscription',
    tier,
    billing,
    resumed,
    resumePath: `/api/paypal/checkout?tier=${tier}&billing=${billing}${conta}&resumed=1` + extra,
  }
}

export function paypalCheckoutLoginPath(intent: PayPalCheckoutIntent): string {
  const params = new URLSearchParams({
    reason: 'checkout',
    redirect: intent.resumePath,
  })
  return `/login?${params.toString()}`
}
