import { STANDARD_DURATIONS } from '@/lib/standardDurations'
import { mrrFilmCapacity } from './mrrRevenueFollowthrough'
import { getTierPrice, type CheckoutTier, type PriceRegion } from '@/lib/checkoutPricing'
import { planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { menorFilme } from '@/lib/credits/filmeNaCompra2612'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { filmCompleteStarterNumbers } from './filmCompleteCopy'
import { portaMoney } from './portaCheckout2912'

/** `percentOff` = the first month discount the server confirmed for this account, 0 when there is none. */
export function portaOferta(currency: SettlementCurrency, region: PriceRegion, percentOff: number, regra: RegraDoCredito) {
  const monthly = planSettlementAmountMinor('starter', 'monthly', currency, getTierPrice('starter', 'usd', region))
  const first = percentOff > 0 ? monthlyFirstMonthMinor(monthly, percentOff) : monthly
  const { credits, cost } = filmCompleteStarterNumbers(regra)
  const next = menorFilme(regra)
  return { credits, cost, today: portaMoney(currency, first), renewal: portaMoney(currency, monthly), first, monthly,
    extra: cost > 0 && next > 0 && credits - cost >= next }
}

export function monthlyFilms(tier: CheckoutTier, regra: RegraDoCredito) {
  return STANDARD_DURATIONS.slice(0, 2).map(seconds => {
    const plan = mrrFilmCapacity(tier, 'cinematic_ai', seconds, regra)
    return plan ? `${plan.films} × ${seconds} s` : '—'
  })
}

// Calendar month from the quote, clamped to the last day of the billing month.
// Billing runs on UTC. The reader sees that same instant in their own time zone.
export function nextMonthlyDate(nowMs: number | undefined, language: string, timeZone?: string) {
  if (!nowMs || !Number.isFinite(nowMs)) return null
  const date = new Date(nowMs)
  const day = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() + 2, 0)
  date.setUTCDate(Math.min(day, date.getUTCDate()))
  return date.toLocaleDateString(language, { timeZone, month: 'short', day: 'numeric', year: 'numeric' })
}

export function portaTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
