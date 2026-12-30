import { formatCheckoutMoney, getTierPrice, INDIVIDUAL_PLAN_NAMES, type CheckoutTier } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { validFilmDraftId } from '@/lib/create/homeFilmSignupReceipt'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import type { KidsCartoonDuration } from './kidsCartoon'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const CARTOON_PLAN_CAMPAIGN = 'cartoon_series'
const tiers: readonly CheckoutTier[] = ['starter', 'basic', 'pro']

/** One monthly allowance spent only on Standard cartoons of the selected duration. `percentOff` = this account's first month discount, as the server answered (0 = none). */
export function cartoonPlans(seconds: KidsCartoonDuration, currency: SettlementCurrency, regra: RegraDoCredito = 'filme', percentOff: number | ((tier: CheckoutTier) => number) = 0) {
  const cost = creditCostForDuration('cinematic_ai', true, seconds, regra)
  return tiers.map(tier => {
    const credits = creditosDoPlano(tier, regra)
    const usd = getTierPrice(tier, 'usd')
    const label = (first: (minor: number) => number) => currency === 'brl'
      ? formatSettlementMoney('brl', first(planSettlementAmountMinor(tier, 'monthly', currency, usd)))
      : formatCheckoutMoney('usd', first(usd))
    const price = label(minor => minor)
    /** The discounted first month. Paint it only with the server's yes for this account. */
    const firstMonth = label(minor => monthlyFirstMonthMinor(minor, typeof percentOff === 'function' ? percentOff(tier) : percentOff))
    const episodes = Number.isSafeInteger(cost) && cost > 0 ? Math.floor(credits / cost) : 0
    return { tier, name: INDIVIDUAL_PLAN_NAMES[tier], credits, cost, episodes, price, firstMonth }
  })
}

/** Only suggest a plan after the customer asks for a particular monthly output. */
export function cartoonGoals(plans: ReturnType<typeof cartoonPlans>) {
  return [1, 3, 7, 15].flatMap(count => {
    const plan = plans.find(p => p.episodes >= count)
    return plan ? [{ count, tier: plan.tier, spent: count * plan.cost, remaining: plan.credits - count * plan.cost }] : []
  })
}

// Explicit choices live only in the current editor. Recompute capacity on
// reopen, never cache a price or silently change tiers for a different duration.
export type CartoonPlanChoice = { tier: CheckoutTier; goal: number | null; at: number }

export function recentCartoonChoice(choice: CartoonPlanChoice | null, now: number): choice is CartoonPlanChoice {
  return !!choice && Number.isFinite(choice.at) && now >= choice.at && now - choice.at < 45 * 60 * 1000
}

export function reopenCartoonPlan(choice: CartoonPlanChoice | null, plans: ReturnType<typeof cartoonPlans>, now: number) {
  if (!recentCartoonChoice(choice, now)) {
    return { tier: 'basic' as const, goal: null }
  }
  const plan = plans.find(row => row.tier === choice.tier && row.episodes >= 1)
  if (!plan || (choice.goal !== null && !cartoonGoals(plans).some(row => row.count === choice.goal && row.tier === choice.tier))) {
    return { tier: null, goal: null }
  }
  return { tier: choice.tier, goal: choice.goal }
}

// Carry only a deliberate selection to the comparison. Never forward story
// content, arbitrary URL parameters or an old price into the pricing page.
export function cartoonCompareHref(href: string, selected: CheckoutTier | null) {
  const prefix = '/pricing?from=cartoon&draft='
  const draft = href.startsWith(prefix) ? href.slice(prefix.length) : null
  // Both valid comparison entries need the source, including the one before
  // the first checkout. A rejected input must not acquire an attribution.
  const target = validFilmDraftId(draft)
    ? prefix + draft + '&intent_campaign=' + CARTOON_PLAN_CAMPAIGN
    : href === '/pricing' ? '/pricing?intent_campaign=' + CARTOON_PLAN_CAMPAIGN : '/pricing'
  if (!selected || !tiers.includes(selected)) return target
  return target + (target === '/pricing' ? '?' : '&') + 'billing=monthly&tier=' + selected
}

export function cartoonCheckout(tier: CheckoutTier) {
  if (!tiers.includes(tier)) throw new Error('Unsupported cartoon plan')
  return '/api/stripe/checkout?tier=' + tier + '&billing=monthly&intent_campaign=' + CARTOON_PLAN_CAMPAIGN
}
