// Dizeres e identificadores públicos. A consulta de elegibilidade só roda no servidor.
import { TIER_CREDITS } from '@/lib/checkoutPricing'

export const STUDIO50_CODE = 'STUDIO50'
export const STUDIO50_COUPON_ID = 'KINEO_STUDIO50'
export const STUDIO50_PERCENT = 50
export const STUDIO50_TIER = 'pro' as const
/** 'once' = só a primeira fatura (ver cabeçalho). */
export const STUDIO50_DURATION: 'once' | 'repeating' = 'once'
export const STUDIO50_REPEATING_MONTHS = 3
/** janela em que a intenção de compra ainda conta como viva para a CARTA (o banner não tem janela) */
export const STUDIO50_WARM_DAYS = 14

export const STUDIO50_CHECKOUT_EVENTS = ['checkout_attempted', 'checkout_started'] as const
export const STUDIO50_SHOWN_EVENT = 'studio50_offer_shown'
export const STUDIO50_CLICKED_EVENT = 'studio50_offer_clicked'
export const STUDIO50_SENT_STAMP = 'studio50_sent'

export function studio50CheckoutHref(surface: string): string {
  return `/api/stripe/checkout?tier=${STUDIO50_TIER}&billing=monthly&promo=${STUDIO50_CODE}&intent_campaign=studio50_${surface}`
}

/** Copy única (banner + carta), em função da oferta. Sem número de preço: quem diz o valor é a Stripe/pricing. */
export function studio50Copy(offer: { planName: string; credits: number }) {
  return {
    eyebrow: `For you · ${offer.planName} at half price`,
    headline: `You got as far as checkout. Take ${offer.planName} — the ${offer.credits}-credit plan — at 50% off your first month.`,
    sub: 'Applied automatically, no code to type. Month to month, cancel any time.',
    cta: `Get ${offer.planName} at 50% →`,
    subject: `${offer.planName}, half price for your first month — applied automatically`,
  }
}

export type Studio50Eligibility = {
  eligible: boolean
  reason: 'eligible' | 'paid' | 'no_checkout_attempt' | 'opted_out' | 'no_user'
  attempts: number
  lastAttemptAt: string | null
  /** plano em que a pessoa parou da última vez (metadata.tier do evento), se houver */
  lastTier: string | null
}

/**
 * KINEO-STUDIO50-DECISAO-2026-09-22 (fundador delegou: "você decide para quem e com que desconto"): a oferta segue
 * o plano em que a pessoa PAROU. Quem parou no Starter achou caro o menor preço — pedir o dobro (Studio) é perder;
 * essa pessoa recebe Creator a 50% (150 créditos pelo dinheiro do Starter). Todos os outros recebem Studio a 50%
 * (300 créditos pelo dinheiro do Creator). Os dois cupons já têm gate no checkout (CREATOR50 = só Creator mensal).
 */
export function studio50OfferFor(lastTier: string | null | undefined): { code: 'STUDIO50' | 'CREATOR50'; tier: 'pro' | 'basic'; planName: 'Studio' | 'Creator'; credits: number } {
  if (lastTier === 'starter') return { code: 'CREATOR50', tier: 'basic', planName: 'Creator', credits: TIER_CREDITS.basic }
  return { code: STUDIO50_CODE, tier: STUDIO50_TIER, planName: 'Studio', credits: TIER_CREDITS.pro }
}
export function offerCheckoutHref(offer: ReturnType<typeof studio50OfferFor>, surface: string): string {
  return `/api/stripe/checkout?tier=${offer.tier}&billing=monthly&promo=${offer.code}&intent_campaign=studio50_${surface}`
}
