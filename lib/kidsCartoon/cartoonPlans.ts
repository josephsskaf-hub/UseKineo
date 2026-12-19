import { formatCheckoutMoney, getTierPrice, INDIVIDUAL_PLAN_NAMES, TIER_CREDITS, type CheckoutTier } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import type { KidsCartoonDuration } from './kidsCartoon'

export const CARTOON_PLAN_CAMPAIGN = 'cartoon_series'
const tiers: readonly CheckoutTier[] = ['starter', 'basic', 'pro']

/** One monthly allowance spent only on Standard cartoons of the selected duration. */
export function cartoonPlans(seconds: KidsCartoonDuration, currency: SettlementCurrency) {
  const cost = creditCostForDuration('cinematic_ai', true, seconds)
  return tiers.map(tier => {
    const credits = TIER_CREDITS[tier]
    const usd = getTierPrice(tier, 'usd')
    const price = currency === 'brl'
      ? formatSettlementMoney('brl', planSettlementAmountMinor(tier, 'monthly', currency, usd))
      : formatCheckoutMoney('usd', usd)
    const episodes = Number.isSafeInteger(cost) && cost > 0 ? Math.floor(credits / cost) : 0
    return { tier, name: INDIVIDUAL_PLAN_NAMES[tier], credits, cost, episodes, price }
  })
}

/** Only suggest a plan after the customer asks for a particular monthly output. */
export function cartoonGoals(plans: ReturnType<typeof cartoonPlans>) {
  return [1, 3, 7, 15].flatMap(count => {
    const plan = plans.find(p => p.episodes >= count)
    return plan ? [{ count, tier: plan.tier, spent: count * plan.cost, remaining: plan.credits - count * plan.cost }] : []
  })
}

export function cartoonCheckout(tier: CheckoutTier) {
  if (!tiers.includes(tier)) throw new Error('Unsupported cartoon plan')
  return '/api/stripe/checkout?tier=' + tier + '&billing=monthly&intent_campaign=' + CARTOON_PLAN_CAMPAIGN
}
