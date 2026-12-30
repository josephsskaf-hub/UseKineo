import type { SupabaseClient } from '@supabase/supabase-js'
import { formatCheckoutMoney, hasIntroOffer, type PriceRegion } from '@/lib/checkoutPricing'
import { formatSettlementMoney, type SettlementCurrency } from '@/lib/settlementCurrency'
import { starterMonthlyTerms } from '@/lib/offers/continuationCreditModal'
import { regraDeQuemChega } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import {
  MONTHLY_FIRST_MONTH_3H_LIVE, MONTHLY_FIRST_MONTH_COUPON_ID, monthlyFirstMonthCouponAccepts,
  monthlyFirstMonthDecision, monthlyFirstMonthMinor, monthlyFirstMonthUsedBy,
} from './monthlyFirstMonthOffer'

export type EpisodeStarterQuote = {
  actor: string; regular: string; firstCredits: number; renewalCredits: number
  promo: string | null; nowMs: number; endsAtMs: number | null
  /** The first month's discount behind `promo`. Sent only when there is one. */
  percentOff?: number
}

// This fixed Starter monthly link carries no private, partner or card-trial code.
// A quote only reads. The existing checkout rechecks the account and applies the coupon.
export async function episodeStarterQuote(db: Pick<SupabaseClient, 'from'>, user: { id: string; created_at: string },
  currency: SettlementCurrency, region: PriceRegion): Promise<EpisodeStarterQuote | null> {
  const { data: profile, error } = await db.from('profiles')
    .select('plan,has_paid,is_pro,stripe_customer_id,stripe_subscription_id,paypal_subscription_id,paddle_subscription_id').eq('id', user.id).single()
  if (error || !profile || profile.plan !== 'free' || profile.has_paid !== false ||
      profile.is_pro === true || profile.stripe_subscription_id || profile.paypal_subscription_id || profile.paddle_subscription_id || hasIntroOffer('starter', 'usd', region)) return null

  const terms = starterMonthlyTerms(currency, region, regraDeQuemChega(Date.now())) // KINEO-CREDITO-POR-SEGUNDO-2612 — quem lê este preço ainda vai comprar
  const quote: EpisodeStarterQuote = { actor: user.id, regular: terms.label, firstCredits: terms.firstCredits,
    renewalCredits: terms.renewalCredits, promo: null, nowMs: Date.now(), endsAtMs: null }
  const window = monthlyFirstMonthDecision({ live: MONTHLY_FIRST_MONTH_3H_LIVE, signedIn: true, isAnnual: false,
    tier: 'starter', hasPaid: profile.has_paid, accountCreatedAt: user.created_at, nowMs: quote.nowMs })
  if (!window.apply || window.endsAtMs === null) return quote
  try {
    const { stripe } = await import('@/lib/stripe')
    if (profile.stripe_customer_id) {
      const customer = await stripe.customers.retrieve(profile.stripe_customer_id)
      if (customer.deleted || customer.metadata?.supabase_user_id !== user.id) return null
      const subs = await stripe.subscriptions.list({ customer: customer.id, status: 'all', limit: 100 })
      if (subs.has_more || subs.data.some(s => (s.metadata?.supabase_user_id && s.metadata.supabase_user_id !== user.id) ||
          (s.status !== 'canceled' && s.status !== 'incomplete_expired'))) return null
      if (monthlyFirstMonthUsedBy(subs.data)) return quote
    }
    // In January the checkout creates its own coupon on the first purchase and never opens without it: there is none to look up here.
    const accepted = window.campaign === 'january' || monthlyFirstMonthCouponAccepts(await stripe.coupons.retrieve(MONTHLY_FIRST_MONTH_COUPON_ID), window.percentOff)
    const nowMs = Date.now()
    if (nowMs >= window.endsAtMs || !accepted) return quote
    const amount = monthlyFirstMonthMinor(terms.amount, window.percentOff)
    return { ...quote, promo: currency === 'brl' ? formatSettlementMoney(currency, amount) : formatCheckoutMoney('usd', amount),
      nowMs, endsAtMs: window.endsAtMs, ...(window.campaign === 'january' ? { percentOff: window.percentOff } : {}) }
  } catch {
    return quote
  }
}
