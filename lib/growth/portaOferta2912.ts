import { getTierPrice, type PriceRegion } from '@/lib/checkoutPricing'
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

export function portaTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
