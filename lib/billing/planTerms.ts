import { INDIVIDUAL_PLAN_NAMES } from '../checkoutPricing'

export function monthlyCredits(credits: number, cost?: number) {
  return `${credits} credits every month.` + (cost == null ? '' : ` This film uses ${cost} of them.`)
}

export function planTerms(name: string, today: string, renewal: string, credits?: number, cost?: number) {
  const heading = `${name} plan, monthly`
  const amount = `${today} today, then ${renewal}/month`
  const includes = credits == null ? '' : monthlyCredits(credits, cost)
  return { heading, amount, includes, line: [heading, amount, includes].filter(Boolean).join(' · ') }
}

export const starterTerms = (today: string, renewal: string, credits: number, cost?: number) =>
  planTerms(INDIVIDUAL_PLAN_NAMES.starter, today, renewal, credits, cost)
