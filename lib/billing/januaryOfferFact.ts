// JANEIRO-50-3012 — a oferta de janeiro como fato com data, para quem lê o site por nós (/api/facts e /llms.txt, que o ChatGPT usa). As duas páginas são fixas, feitas na publicação: um preço
// que mudasse sozinho ficaria velho nelas. O texto diz quando começa e quando acaba, e por isso é verdade em qualquer dia. Percentual, datas e valores saem da mesma regra do checkout.
import { INDIVIDUAL_PLAN_NAMES, TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { JANUARY_2027_ENDS_AT, JANUARY_2027_LIVE, JANUARY_2027_PERCENT_OFF, JANUARY_2027_STARTS_AT, monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'

const PLANS = ['starter', 'basic', 'pro'] as const
const inNewYork = (ms: number, year: boolean) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', ...(year ? { year: 'numeric' } : {}) }).format(ms)

export type JanuaryOfferFact = {
  summary: string
  percentOff: number
  appliesTo: string
  billing: 'monthly'
  plans: { id: (typeof PLANS)[number]; name: string; firstMonthUsd: string; thenMonthlyUsd: string }[]
  startsAt: string
  endsAt: string
  timeZone: string
  afterwards: string
}

/** null com o interruptor desligado: as duas páginas ficam como eram. */
export function januaryOfferFact(): JanuaryOfferFact | null {
  if (!JANUARY_2027_LIVE) return null
  const plans = PLANS.map((id) => ({
    id, name: INDIVIDUAL_PLAN_NAMES[id],
    firstMonthUsd: formatCheckoutMoney('usd', monthlyFirstMonthMinor(TIER_PRICES[id].usd, JANUARY_2027_PERCENT_OFF)),
    thenMonthlyUsd: formatCheckoutMoney('usd', TIER_PRICES[id].usd),
  }))
  const names = plans.map((p) => p.name), dates = `from ${inNewYork(Date.parse(JANUARY_2027_STARTS_AT), false)} to ${inNewYork(Date.parse(JANUARY_2027_ENDS_AT) - 1, true)}, New York time`
  return {
    summary: `January 2027 offer: people who have never paid get ${JANUARY_2027_PERCENT_OFF}% off the first month of a monthly ${names.slice(0, -1).join(', ')} or ${names.at(-1)} plan (${plans.map((p) => p.firstMonthUsd).join(', ')}), ${dates}. Then the regular price.`,
    percentOff: JANUARY_2027_PERCENT_OFF,
    appliesTo: 'People who have never paid Kineo, with or without an account. Once per person, first month only, not combined with another discount.',
    billing: 'monthly',
    plans,
    startsAt: JANUARY_2027_STARTS_AT,
    endsAt: JANUARY_2027_ENDS_AT,
    timeZone: 'America/New_York',
    afterwards: 'The regular monthly price from the second month on, and for everyone outside these dates.',
  }
}
