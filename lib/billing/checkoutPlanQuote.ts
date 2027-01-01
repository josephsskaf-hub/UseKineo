import { paidPayPalPlan } from './paypalPaidPeriod0101'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { affiliateDiscountEligible } from '@/lib/affiliateDiscount'
import { AFFILIATE_COUPON_PERCENT } from '@/lib/affiliateCoupon'
import { resolveAffiliateDisplayOffer } from '@/lib/affiliateLinkOffer'
import { ANNUAL_WELCOME_PRICES, formatCheckoutMoney, getAnnualPrice, hasIntroOffer, monthlyPriceMinor, resolveCheckoutCurrency, resolvePriceRegion } from '@/lib/checkoutPricing'
import { formatSettlementMoney, planSettlementAmountMinor, resolveSettlementCurrency } from '@/lib/settlementCurrency'
import { planoSemNome } from '@/lib/growth/checkoutConta2612'
import { annualEarlyOfferPriceMinor } from './annualEarlyOffer'
import { resolveAnnualOffer } from './annualWelcomeOffer'
import { BF2026_ENDS_AT, bf2026CheckoutEligible } from './blackFriday2026'
import { MONTHLY_FIRST_MONTH_3H_LIVE, monthlyFirstMonthDecision, monthlyFirstMonthMinor, monthlyFirstMonthUsedBy } from './monthlyFirstMonthOffer'

/** Read-only preview. Never provision a customer, attribute a referral or ensure a coupon here. */
export async function checkoutPlanQuote(req: NextRequest, priorFailure: (id: string) => Promise<boolean>) {
  const quote = await readPlanQuote(req, priorFailure)
  return typeof quote === 'string' ? { blocked: quote } : quote?.label
}

type QuoteRequest = Pick<NextRequest, 'headers' | 'cookies'> & { nextUrl: { searchParams: URLSearchParams } }

export async function checkoutPlanAmounts(req: QuoteRequest, priorFailure: (id: string) => Promise<boolean>, expectedOwner?: string) {
  const quote = await readPlanQuote(req, priorFailure, expectedOwner)
  return typeof quote === 'string' ? undefined : quote
}

async function readPlanQuote(req: QuoteRequest, priorFailure: (id: string) => Promise<boolean>, expectedOwner?: string) {
  try {
    const q = req.nextUrl.searchParams
    const tier = q.get('tier') ?? planoSemNome(q)
    if (tier !== 'starter' && tier !== 'basic' && tier !== 'pro') return
    const db = createClient()
    const { data: { user }, error } = await db.auth.getUser()
    if (error && error.name !== 'AuthSessionMissingError') return
    if (expectedOwner && user?.id !== expectedOwner) return
    let hasPaid: boolean | null = null
    let customer: string | null = null
    if (user) {
      const profile = await db.from('profiles').select('has_paid,stripe_customer_id,plan,paypal_subscription_id,plan_expires_at').eq('id', user.id).single()
      if (!profile.error && profile.data?.plan === tier && profile.data.paypal_subscription_id) {
        const paid = await paidPayPalPlan(profile.data, user.id)
        if (paid) return paid.message
      }
      if (profile.error || typeof profile.data?.has_paid !== 'boolean') return
      hasPaid = profile.data.has_paid
      customer = profile.data.stripe_customer_id
    }
    if (q.get('promo') || q.has('trial') || q.get('recovery') === '1' || q.has('pack')) return
    const isAnnual = q.get('billing') === 'annual'
    if (q.has('billing') && !isAnnual && q.get('billing') !== 'monthly') return
    const country = req.headers.get('x-vercel-ip-country') ?? 'US'
    const currency = resolveCheckoutCurrency(country), region = resolvePriceRegion(country)
    if (!isAnnual && tier !== 'pro' && q.get('intro') === '1' && hasIntroOffer(tier, currency, region)) return

    const settlement = resolveSettlementCurrency({
      ipCountry: country, acceptLanguage: req.headers.get('accept-language'), forced: q.get('currency'),
      priorBrazilianCardFailure: user ? await priorFailure(user.id) : false,
    }).currency
    const money = (n: number) => settlement === 'brl' ? formatSettlementMoney(settlement, n) : formatCheckoutMoney('usd', n)
    const monthly = monthlyPriceMinor(tier, currency, region)
    const account = { tier, isAnnual, signedIn: !!user, accountCreatedAt: user?.created_at ?? null, hasPaid, nowMs: Date.now() }
    if (isAnnual) {
      const annual = resolveAnnualOffer({ ...account, bfOpen: bf2026CheckoutEligible(account), bfEndsAtMs: Date.parse(BF2026_ENDS_AT) })
      const amount = annual ? ANNUAL_WELCOME_PRICES[tier].usd : annualEarlyOfferPriceMinor(getAnnualPrice(tier, currency, region), monthly)
      const total = planSettlementAmountMinor(tier, 'annual', settlement, amount, annual ? 'welcome' : 'regular')
      return { first: total, full: total, settlement, label: `${money(total)} today, then ${money(total)}/year.` }
    }
    const partner = tier !== 'starter' && await resolveAffiliateDisplayOffer(user?.id ?? null, req.cookies.get('sf_aff')?.value, req.cookies.get('sf_aff_click')?.value)
    const affiliateOfferWins = affiliateDiscountEligible({ tier, isAnnual, affiliatePresent: !!partner, discountApplied: false })
    const decision = monthlyFirstMonthDecision({ ...account, live: MONTHLY_FIRST_MONTH_3H_LIVE, affiliateOfferWins })
    let percent = affiliateOfferWins ? AFFILIATE_COUPON_PERCENT : decision.apply ? decision.percentOff : 0
    if (decision.apply && customer) {
      const { stripe } = await import('@/lib/stripe')
      const subs = await stripe.subscriptions.list({ customer, status: 'all', limit: 20 })
      if (monthlyFirstMonthUsedBy(subs.data)) percent = 0
    }
    const full = planSettlementAmountMinor(tier, 'monthly', settlement, monthly)
    const first = monthlyFirstMonthMinor(full, percent)
    return { first, full, settlement, label: `${money(first)} today, then ${money(full)}/month.` }
  } catch {
    return undefined
  }
}
