import { INDIVIDUAL_PLAN_NAMES } from '@/lib/checkoutPricing'

type IndividualTier = keyof typeof INDIVIDUAL_PLAN_NAMES
export type PaidPayPalPlan = { tier: IndividualTier; message: string; owner: string }

export function paidPlanMessage(tier: IndividualTier, until: string) {
  const date = new Date(until).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'long' })
  return 'Your ' + INDIVIDUAL_PLAN_NAMES[tier] + ' plan is paid until ' + date + '. You can subscribe again after that day.'
}

// Read-only surfaces verify renewal separately. Session creation checks the provider again.
export async function paidPayPalPlan(data: { plan: string | null; paypal_subscription_id: string | null; plan_expires_at: string | null } | null, owner: string): Promise<PaidPayPalPlan | null> {
  try {
    if (!data?.paypal_subscription_id || !data.plan_expires_at || !(Date.parse(data.plan_expires_at) > Date.now())) return null
    const tier = data.plan
    if (tier !== 'starter' && tier !== 'basic' && tier !== 'pro') return null
    const { paypalFetch } = await import('@/lib/paypal')
    const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(data.paypal_subscription_id))
    if (sub?.status !== 'CANCELLED' && sub?.status !== 'EXPIRED') return null
    return { tier, owner, message: paidPlanMessage(tier, data.plan_expires_at) }
  } catch { return null }
}
