import { formatCheckoutMoney, getAnnualPrice, getTierPrice, INDIVIDUAL_PLAN_NAMES } from '../checkoutPricing'
import { CAMINHO_DA_COMPRA_0312 } from './purchasePath0312'

/** Presentation only. The standard USD reference is distinct from the final localized charge. */
export function checkoutGatePlan(query: URLSearchParams, release: string = CAMINHO_DA_COMPRA_0312) {
  if (release !== 'on') return undefined
  if (query.get('pack') === 'season_2612') return { name: 'Your season', season: true as const } // TEMPORADA-2612: quem chega aqui já tem conta e não está vendo um plano
  const tier = query.get('tier')
  const billing = query.get('billing') ?? 'monthly'
  if (query.has('pack') || query.has('trial') || (tier !== 'starter' && tier !== 'basic' && tier !== 'pro') ||
      (billing !== 'monthly' && billing !== 'annual')) return {}
  const readPrice = billing === 'annual' ? getAnnualPrice : getTierPrice
  const price = formatCheckoutMoney('usd', readPrice(tier, 'usd', 'standard'))
  return { name: INDIVIDUAL_PLAN_NAMES[tier], reference: `Standard USD price: ${price} per ${billing === 'annual' ? 'year' : 'month'}.` }
}
