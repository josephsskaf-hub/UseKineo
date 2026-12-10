import { formatCheckoutMoney, getIntroPrice, getTierPrice, hasIntroOffer, type CheckoutCurrency, type PriceRegion } from '@/lib/checkoutPricing'

export const STUDIO_CHECKOUT_PLAN_STEP_1012 = false

export function downgradePlanStepPrice(tier: 'starter' | 'basic', currency: CheckoutCurrency | null, region: PriceRegion) {
  if (!currency) return null
  const monthly = `${formatCheckoutMoney(currency, getTierPrice(tier, currency, region))}/month`
  const first = hasIntroOffer(tier, currency, region) ? formatCheckoutMoney(currency, getIntroPrice(tier, currency, region)) : null
  return `${first ? `${first} for the first month, then ${monthly}` : monthly} · ${currency.toUpperCase()}`
}
