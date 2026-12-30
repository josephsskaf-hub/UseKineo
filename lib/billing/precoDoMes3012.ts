// JANEIRO-50-3012 — o preço mensal de um plano, do jeito que uma tela o escreve ao lado do botão que vende. Uma função para todas: sem desconto, "$9/month", como sempre foi; em janeiro, com o
// sim do servidor para esta pessoa, "$4.50 first month, then $9/month". A conta é a do checkout. Quem escreve preço mensal numa tela está listado em scripts/test-support/onde-tem-preco-3012.mjs.
import { formatCheckoutMoney, getTierPrice, type CheckoutCurrency, type CheckoutTier, type PriceRegion } from '@/lib/checkoutPricing'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'

export type PrecoDoMes = {
  /** "$9": o preço de todo mês. */
  full: string
  /** "$4.50" quando o 1º mês é outro; senão null. */
  first: string | null
  /** O que a compra cobra hoje, sozinho num botão: "$9" ou "$4.50 first month". */
  today: string
  /** Para escrever antes de "/month": "$9" ou "$4.50 first month, then $9". */
  label: string
}

/** `percentOff` = useMetadeDeJaneiro(): a resposta do servidor para esta pessoa, nunca a hora deste aparelho. 0 = o preço de sempre. */
export function precoDoMes(tier: CheckoutTier, percentOff: number, currency: CheckoutCurrency = 'usd', region: PriceRegion = 'standard'): PrecoDoMes {
  const minor = getTierPrice(tier, currency, region), full = formatCheckoutMoney(currency, minor)
  const first = percentOff > 0 ? formatCheckoutMoney(currency, monthlyFirstMonthMinor(minor, percentOff)) : null
  return { full, first, today: first ? `${first} first month` : full, label: first ? `${first} first month, then ${full}` : full }
}
