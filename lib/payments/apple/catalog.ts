// KINEO-COMPRA-APPLE-2312 — o que o app do iPhone vende. Só código: crédito e preço vêm de lib/checkoutPricing.ts, nunca do aviso da Apple.
import { ANNUAL_PRICES, APPLE_MONTHLY_PRICES_USD_MINOR, TIER_CREDITS, type CheckoutTier } from '@/lib/checkoutPricing'

export const APPLE_BUNDLE_ID = 'com.usekineo.app'
export const APPLE_APP_ID = 6849405131

/** Nome do produto na Apple → plano no banco (Creator é `basic`, Studio é `pro`, como nos outros trilhos). */
const PLANOS: Readonly<Record<string, CheckoutTier>> = { starter: 'starter', creator: 'basic', studio: 'pro' }

export type AppleProduct = { productId: string; tier: CheckoutTier; yearly: boolean; credits: number; listUsdMinor: number }

// KINEO-COMPRA-APPLE-2712 — à venda hoje, só os três por mês. O anual não tem preço decidido nem produto na Apple: nada aqui depende dele. O código o entende para que ninguém pague e fique sem o
// plano se ele for criado lá um dia, e até então a referência dele é o preço do ano no site.

const CATALOGO: ReadonlyMap<string, AppleProduct> = new Map(
  Object.entries(PLANOS).flatMap(([nome, tier]) =>
    [false, true].map((yearly) => {
      const productId = `${APPLE_BUNDLE_ID}.${nome}.${yearly ? 'yearly' : 'monthly'}`
      const listUsdMinor = yearly ? ANNUAL_PRICES[tier].usd : APPLE_MONTHLY_PRICES_USD_MINOR[tier]
      return [productId, { productId, tier, yearly, credits: TIER_CREDITS[tier], listUsdMinor }] as const
    }),
  ),
)

export const APPLE_PRODUCT_IDS: readonly string[] = [...CATALOGO.keys()]

export function appleProduct(productId: unknown): AppleProduct | null {
  return typeof productId === 'string' ? CATALOGO.get(productId) ?? null : null
}

/**
 * Valor para as métricas da casa, que só convertem real: usd e brl entram como cobrados; outra moeda entra pelo preço de tabela em dólar,
 * com o valor cobrado ao lado. A Apple manda `price` em milésimos da moeda.
 */
export function applePaymentAmount(product: AppleProduct, price: unknown, currency: unknown): Record<string, unknown> {
  const moeda = typeof currency === 'string' ? currency.trim().toLowerCase() : ''
  const cobrado = typeof price === 'number' && Number.isFinite(price) && price >= 0 ? price : null
  if (cobrado !== null && (moeda === 'usd' || moeda === 'brl')) return { amount_total: Math.round(cobrado / 10), currency: moeda }
  return {
    amount_total: product.listUsdMinor,
    currency: 'usd',
    amount_source: 'list_price_usd',
    charged_amount: cobrado === null ? null : cobrado / 1000,
    charged_currency: moeda || null,
  }
}
