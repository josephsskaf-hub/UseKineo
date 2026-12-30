import { formatCheckoutMoney, INDIVIDUAL_PLAN_NAMES } from '../checkoutPricing'
import { planoSemNome } from './checkoutConta2612'
import { CAMINHO_DA_COMPRA_0312 } from './purchasePath0312'
import { RECARGA_ASSINANTE_1111, normalizeSliderCredits, sliderPriceUsdMinor } from '../credits/creditSlider'

export const PRICE_PENDING = "Your exact price is on the next page."
export function checkoutGatePlan(query: URLSearchParams, release: string = CAMINHO_DA_COMPRA_0312) {
  if (release !== 'on') return undefined
  if (query.get('pack') === 'season_2612') return { name: 'Your season', season: true as const } // TEMPORADA-2612: quem chega aqui já tem conta e não está vendo um plano
  if (query.get('pack') === 'recarga_assinante_1111') { // SEM-TELA-NO-MEIO-2812: quem compra créditos já assina
    const credits = query.get('credits') === null ? RECARGA_ASSINANTE_1111.credits : normalizeSliderCredits(query.get('credits'))
    const usd = query.has('credits') ? sliderPriceUsdMinor(credits) : RECARGA_ASSINANTE_1111.usdMinor
    return credits !== null && usd !== null ? { name: `+${credits.toLocaleString('en-US')} credits`, reference: `${formatCheckoutMoney('usd', usd)}, one payment.`, credits: true as const } : { credits: true as const, reference: PRICE_PENDING }
  }
  const tier = query.get('tier') ?? planoSemNome(query)
  const billing = query.get('billing') ?? 'monthly'
  if (query.has('pack') || query.has('trial') || (tier !== 'starter' && tier !== 'basic' && tier !== 'pro') ||
      (billing !== 'monthly' && billing !== 'annual')) return { reference: PRICE_PENDING }
  return { ...(query.has('film_complete') && { film: true as const }), name: `${INDIVIDUAL_PLAN_NAMES[tier]} plan, ${billing === 'annual' ? 'annual' : 'monthly'}`, reference: PRICE_PENDING }
}
