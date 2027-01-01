import {
  ANNUAL_PRICES,
  creditosDoTrilhoAlternativo0812, // KINEO-STUDIO39-OMNI16-0812
  PACK_CREDITS,
  PACK_PRICE_MINOR,
  TIER_CREDITS,
  TIER_PRICES,
} from '@/lib/checkoutPricing'

export type PayPalTier = 'starter' | 'basic' | 'pro'
export type PayPalBilling = 'monthly' | 'annual'

function usdValue(minor: number): string {
  return (minor / 100).toFixed(2)
}

export const PAYPAL_TIER_USD: Record<PayPalTier, { monthly: string; annual: string; name: string }> = {
  starter: {
    monthly: usdValue(TIER_PRICES.starter.usd),
    annual: usdValue(ANNUAL_PRICES.starter.usd),
    name: 'Kineo — Starter',
  },
  basic: {
    monthly: usdValue(TIER_PRICES.basic.usd),
    annual: usdValue(ANNUAL_PRICES.basic.usd),
    name: 'Kineo — Creator',
  },
  pro: {
    monthly: usdValue(TIER_PRICES.pro.usd),
    annual: usdValue(ANNUAL_PRICES.pro.usd),
    name: 'Kineo — Studio',
  },
}

export function paypalPlanMinor(tier: PayPalTier, billing: PayPalBilling): number {
  return Math.round(Number(PAYPAL_TIER_USD[tier][billing]) * 100)
}

export const PAYPAL_PLAN_CREDITS: Record<PayPalTier, number> = {
  starter: TIER_CREDITS.starter,
  basic: TIER_CREDITS.basic,
  pro: TIER_CREDITS.pro,
}

/** KINEO-STUDIO39-OMNI16-0812 — o grant de uma cobrança de assinatura no PayPal: o de hoje (PAYPAL_PLAN_CREDITS), e a cobrança do Studio de
 *  US$ 59 (o plano antigo, mensal ou anual) segue com 470 — a mesma regra de legado da Stripe. Valor ausente = o grant de hoje. */
export function paypalPlanCreditsFor(tier: PayPalTier, valorPagoUsdMinor: number | null | undefined): number {
  return creditosDoTrilhoAlternativo0812(tier, valorPagoUsdMinor)
}

export const PAYPAL_PACK = {
  credits: PACK_CREDITS.starter,
  usd: usdValue(PACK_PRICE_MINOR.usd),
  name: `Kineo — First Pack (${PACK_CREDITS.starter} credits)`,
} as const

/**
 * PayPal plans are immutable commercial objects. A canonical price or grant
 * change must create a new plan instead of silently reusing the old ID stored
 * in paypal_config. The key is also what tierFromPlanId uses to map webhooks.
 */
export function paypalPlanConfigKey(tier: PayPalTier, billing: PayPalBilling): string {
  const priceMinor = billing === 'annual'
    ? ANNUAL_PRICES[tier].usd
    : TIER_PRICES[tier].usd
  return `plan_${tier}_${billing}_usd${priceMinor}_c${PAYPAL_PLAN_CREDITS[tier]}_v2`
}

export function paypalScreenKey(tier: PayPalTier, billing: PayPalBilling, first: number, credits: number) {
  return `${paypalPlanConfigKey(tier, billing)}_first${first}_grant${credits}_0101`
}

export function paypalPlanRequestId(tier: PayPalTier, billing: PayPalBilling): string {
  return `kineo-${paypalPlanConfigKey(tier, billing).replace(/_/g, '-')}`
}
