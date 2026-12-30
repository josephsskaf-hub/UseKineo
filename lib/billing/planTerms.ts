import { INDIVIDUAL_PLAN_NAMES } from '../checkoutPricing'

export function planTerms(name: string, today: string, renewal: string, filmCredits?: number) {
  const heading = `${name} plan, monthly`
  const amount = `${today} today, then ${renewal}/month`
  const includes = filmCredits == null ? '' : `Includes this film and ${filmCredits} credits every month.`
  return { heading, amount, includes, line: [heading, amount, includes].filter(Boolean).join(' · ') }
}

export const starterTerms = (today: string, renewal: string, credits: number) =>
  planTerms(INDIVIDUAL_PLAN_NAMES.starter, today, renewal, credits)
