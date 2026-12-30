import {
  ANNUAL_DISCOUNT_PERCENT, ANNUAL_REFUND_POLICY, ANNUAL_WELCOME_PRICES, INTRO_CREDITS,
  PACK_ADVERTISED_SECONDS, PACK_CREDITS, formatCheckoutMoney,
  getAnnualPrice, getIntroPrice, getTierPrice, hasIntroOffer, packPriceLabel,
  type CheckoutCurrency, type PriceRegion,
} from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { clipCreditCost } from '@/lib/clips/clipPricing'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export * from './mrrAttribution'
export type ConversionTier = 'starter' | 'basic' | 'pro'
export type ConversionBilling = 'monthly' | 'annual'
export const CONVERSION_TIERS = ['starter', 'basic', 'pro'] as const
export const CONVERSION_NAMES = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }
export const CONVERSION_CLIP_SECONDS = 5
export { ANNUAL_DISCOUNT_PERCENT, ANNUAL_REFUND_POLICY }

export function conversionCapacity(credits: number, regra?: RegraDoCredito) {
  return {
    films: Math.floor(credits / creditCostForDuration('cinematic_ai', true, PACK_ADVERTISED_SECONDS.starter, regra)),
    clips: Math.floor(credits / clipCreditCost('seedance', CONVERSION_CLIP_SECONDS)),
  }
}

export function conversionCapacityLabel(credits: number, regra?: RegraDoCredito) {
  const { films, clips } = conversionCapacity(credits, regra)
  return `${films} film${films === 1 ? '' : 's'} of ${PACK_ADVERTISED_SECONDS.starter}s OR ${clips} clips of ${CONVERSION_CLIP_SECONDS}s`
}

/** KINEO-DECISOES-PRECO-3110 — fundador 31/10 ("4 sim"): a economia do anual EM DINHEIRO, por plano — 12 × o mensal − o anual, das tabelas
 *  de lib/checkoutPricing.ts (nenhum número digitado). A MESMA conta do cartão do /pricing ("Save $X a year compared to monthly"). */
export function annualSavingMinor(tier: ConversionTier, currency: CheckoutCurrency, region: PriceRegion = 'standard'): number {
  return Math.max(0, getTierPrice(tier, currency, region) * 12 - getAnnualPrice(tier, currency, region))
}

export function conversionPlan(tier: ConversionTier, billing: ConversionBilling, currency: CheckoutCurrency, region: PriceRegion, regra: RegraDoCredito = 'filme', welcomeAnnual = false) {
  const monthly = getTierPrice(tier, currency, region)
  const annual = welcomeAnnual ? ANNUAL_WELCOME_PRICES[tier][currency] : getAnnualPrice(tier, currency, region)
  const intro = billing === 'monthly' && tier !== 'pro' && hasIntroOffer(tier, currency, region)
  const firstCredits = intro ? INTRO_CREDITS[tier] : creditosDoPlano(tier, regra)
  return {
    price: formatCheckoutMoney(currency, billing === 'annual' ? annual : intro ? getIntroPrice(tier, currency, region) : monthly),
    period: billing === 'annual' ? '/year' : intro ? 'first month' : '/month',
    /** KINEO-DECISOES-PRECO-3110 — "$X" que o anual economiza contra 12 mensalidades; null no mensal ou sem economia. */
    annualSaving: billing === 'annual' && (12 * monthly - annual) > 0 ? formatCheckoutMoney(currency, (12 * monthly - annual)) : null,
    capacity: `${conversionCapacityLabel(firstCredits, regra)} ${billing === 'annual' ? 'each month' : 'this month'}`,
    renewal: billing === 'annual'
      ? `${formatCheckoutMoney(currency, Math.round(annual / 12))}/mo equivalent. Full year charged now; allowance arrives monthly.`
      : `${formatCheckoutMoney(currency, monthly)}/mo on renewal · ${conversionCapacityLabel(creditosDoPlano(tier, regra), regra)} each month.`,
  }
}

export function conversionPass() {
  return { price: packPriceLabel(), capacity: conversionCapacityLabel(PACK_CREDITS.starter) }
}
