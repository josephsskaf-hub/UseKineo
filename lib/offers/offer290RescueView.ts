// Dizeres e identificadores públicos. A consulta de elegibilidade só roda no servidor.
import { PACK290_PRICE_MINOR, PACK_ADVERTISED_SECONDS } from '@/lib/checkoutPricing'

export const OFFER290_RESCUE_VERSION = 'offer290_rescue_v1_0111'
export const OFFER290_RESCUE_SKU = 'starter290' as const
export const OFFER290_RESCUE_CHECKOUT_HREF = `/api/stripe/checkout?pack=${OFFER290_RESCUE_SKU}`
/** O evento de checkout que conta como "travou": gravado pelo servidor (recordCheckoutEvent) com user_id quando a sessão Stripe nasce. */
export const OFFER290_RESCUE_CHECKOUT_EVENT = 'checkout_started'
export const OFFER290_RESCUE_SHOWN_EVENT = 'offer290_rescue_shown'
export const OFFER290_RESCUE_CLICKED_EVENT = 'offer290_rescue_clicked'

/** "$2.90" — da MESMA linha que a Stripe cobra (PACK290_PRICE_MINOR). */
export function offer290RescuePriceLabel(): string {
  return `$${(PACK290_PRICE_MINOR.usd / 100).toFixed(2)}`
}

/** Copy única da oferta (inglês). Segundos e créditos sempre das fontes; nunca literal.
 *  KINEO-AVULSO-290-2CHECKOUT-0111 — `priceLabel` vem do servidor na moeda em que a Stripe VAI cobrar (Brasil = reais); sem ele, o USD de lista. */
export function offer290RescueCopy(priceLabel?: string) {
  const seconds = PACK_ADVERTISED_SECONDS.starter290
  const price = priceLabel || offer290RescuePriceLabel()
  return {
    eyebrow: 'No subscription needed',
    headline: 'Just want one film?',
    body: `${price} — one ${seconds}-second AI film, no subscription.`,
    cta: `Get one film for ${price} →`,
    fine: 'One-time payment · one per account · nothing renews',
  }
}
