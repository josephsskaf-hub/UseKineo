import type { NextRequest } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { localMethodFor } from '@/lib/dodo'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { checkoutPlanAmounts } from '@/lib/billing/checkoutPlanQuote'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { isPaypalEnabled, paypalFetch, type PayPalBilling, type PayPalTier } from '@/lib/paypal'
import { paypalPlanMinor } from '@/lib/paypalCatalog'
import { applePurchaseEnabled, appleSubAlive } from './apple/viva'
import { paymentError, type PaymentDb } from './alternative'
import { parseConsentCookie } from '@/lib/consent'
import { resolveSettlementCurrency } from '@/lib/settlementCurrency'

type Mode = 'off' | 'internal' | 'public'
export const PAYPAL_NA_TELA_0101: Mode = 'internal'

export function paypalCountryAllowed(country: string, email?: string, mode: Mode = PAYPAL_NA_TELA_0101) {
  if (country === 'BR') return mode === 'internal' && contaDaCasaExata(email)
  return country !== 'IN' && !localMethodFor(country)
}

export async function paypalAudience(req: NextRequest, db: PaymentDb, user: User | null, mode: Mode = PAYPAL_NA_TELA_0101) {
  const country = req.headers.get('x-vercel-ip-country')?.toUpperCase() ?? ''
  const internal = mode === 'internal' && contaDaCasaExata(user?.email)
  const internalUsd = country === 'BR' && internal
  if (!isPaypalEnabled() || !/^[A-Z]{2}$/.test(country) || !paypalCountryAllowed(country, user?.email, mode) ||
      !(mode === 'public' || internal)) return null
  if (!internalUsd && resolveSettlementCurrency({ ipCountry: country, acceptLanguage: req.headers.get('accept-language') }).currency !== 'usd') return null
  if (!user) return { country, internalUsd, stripeAtCheckout: null, paid: false }
  const { data: p, error } = await db.from('profiles')
    .select('has_paid,plan,is_pro,stripe_subscription_id,paypal_subscription_id,dodo_subscription_id,paddle_subscription_id')
    .eq('id', user.id).maybeSingle()
  if (error || !p || typeof p.has_paid !== 'boolean' || p.is_pro !== false || p.plan !== 'free' ||
      (p.stripe_subscription_id && !internal) || p.paypal_subscription_id || p.dodo_subscription_id || p.paddle_subscription_id) return null
  if (applePurchaseEnabled()) {
    const apple = await db.from('apple_subscriptions').select('status,expires_at,grace_until').eq('user_id', user.id)
    if (apple.error || !apple.data || apple.data.some(row => appleSubAlive(row, Date.now()))) return null
  }
  const failed = await db.from('events').select('id').eq('user_id', user.id).eq('name', 'checkout_payment_failed')
    .eq('metadata->>card_country', 'BR').eq('metadata->>currency', 'usd').limit(1)
  if (failed.error || (!internalUsd && failed.data?.length)) return null
  const history = await db.from('events').select('id').eq('user_id', user.id)
    .in('name', ['payment_success', 'subscription_invoice_paid']).limit(1)
  if (history.error || !history.data) return null
  const paid = p.has_paid || history.data.length > 0
  if (paid && p.stripe_subscription_id) return null
  return { country, internalUsd, paid, stripeAtCheckout: p.stripe_subscription_id ?? null }
}

export function paypalQuote(req: NextRequest, owner: string, tier: PayPalTier, internalUsd: boolean) {
  if (!internalUsd) return checkoutPlanAmounts(req, async () => false, owner)
  const searchParams = new URLSearchParams(req.nextUrl.searchParams)
  searchParams.set('currency', 'usd')
  searchParams.set('tier', tier)
  return checkoutPlanAmounts({ headers: req.headers, cookies: req.cookies, nextUrl: { searchParams } }, async () => false, owner)
}

export async function screenTerms(req: NextRequest, db: PaymentDb, user: User, tier: PayPalTier, billing: PayPalBilling, rule: RegraDoCredito) {
  if (billing !== 'monthly') return null
  const q = req.nextUrl.searchParams
  const recovery = !q.has('screen')
  if (recovery) {
    if (q.get('from') !== 'card_recovery' || q.has('video') || q.has('film_complete')) return null
    // A URL alone never establishes eligibility. Match the authenticated account,
    // initial card decline and tier within the recovery campaign's seven days.
    const failure = await db.from('events').select('id').eq('name', 'checkout_payment_failed')
      .eq('user_id', user.id).eq('path', '/api/stripe/webhook').eq('metadata->>source', 'stripe_webhook')
      .eq('metadata->>stage', 'initial').eq('metadata->>payment_method_family', 'card').eq('metadata->>tier', tier)
      .gt('created_at', new Date(Date.now() - 7 * 86400000).toISOString()).limit(1)
    if (failure.error || !failure.data?.length) return null
  }
  const audience = await paypalAudience(req, db, user, PAYPAL_NA_TELA_0101)
  if (!audience) return null
  const price = await paypalQuote(req, user.id, tier, audience.internalUsd)
  if (!price || price.settlement !== 'usd' || ((!recovery || q.has('first') || q.has('full')) &&
      (price.first !== Number(q.get('first')) || price.full !== Number(q.get('full')))) || price.full !== paypalPlanMinor(tier, billing) ||
      (audience.paid && price.first !== price.full) || price.first <= 0 || price.first > price.full) return null
  let film: Record<string, string> | null = null
  if (q.has('video') || q.has('film_complete')) {
    const { filmCompletePaidTier, FILM_COMPLETE_UUID } = await import('@/lib/growth/filmComplete')
    if (!filmCompletePaidTier(tier) || billing !== 'monthly' || (q.has('video') && q.has('film_complete'))) return null
    const id = q.get('video') ?? q.get('film_complete') ?? ''
    if (!FILM_COMPLETE_UUID.test(id)) return null
    const { createFilmCompleteIntent, loadFilmCompleteIntent, canCheckoutFilm, filmCompleteCheckoutMetadata } = await import('@/lib/filmComplete/server')
    const order = q.has('video') ? await createFilmCompleteIntent(db, user.id, id, 'film_ready') : await loadFilmCompleteIntent(db, user.id, id)
    if (!order || !canCheckoutFilm(order, user.id)) return null
    film = filmCompleteCheckoutMetadata(order)
  }
  const { attributeAffiliateForUser, normalizeAffiliateClickId } = await import('@/lib/affiliateAttribution')
  const result = await attributeAffiliateForUser(req.cookies.get('sf_aff')?.value,
    { id: user.id, email: user.email ?? null, createdAt: user.created_at },
    { allowNewAttribution: true, clickId: normalizeAffiliateClickId(req.cookies.get('sf_aff_click')?.value) })
  if (!result.ok && /failed|failure|missing/.test(result.reason)) return null
  return { country: audience.country, stripeAtCheckout: audience.stripeAtCheckout, first: price.first, full: price.full, tier, billing, rule, credits: creditosDoPlano(tier, rule), film }
}

export type ScreenTerms = NonNullable<Awaited<ReturnType<typeof screenTerms>>>

export async function checkPlan(id: string, terms: ScreenTerms) {
  const plan = await paypalFetch('/v1/billing/plans/' + encodeURIComponent(id))
  const cycles = plan?.billing_cycles as Record<string, any>[] | undefined
  const prices = terms.first === terms.full ? [terms.full] : [terms.first, terms.full]
  if (plan?.id !== id || plan.status !== 'ACTIVE' || !Array.isArray(cycles) || cycles.length !== prices.length ||
      Number((plan.taxes as any)?.percentage ?? 0) !== 0 || Number((plan.payment_preferences as any)?.setup_fee?.value ?? 0) !== 0 ||
      (plan.payment_preferences as any)?.auto_bill_outstanding !== false ||
      cycles.some((cycle, i) => {
        const trial = i < prices.length - 1
        const price = cycle.pricing_scheme?.fixed_price
        return cycle.sequence !== i + 1 || cycle.tenure_type !== (trial ? 'TRIAL' : 'REGULAR') || cycle.total_cycles !== (trial ? 1 : 0) ||
          cycle.frequency?.interval_count !== 1 || cycle.frequency?.interval_unit !== 'MONTH' ||
          price?.currency_code !== 'USD' || Number(price?.value) !== prices[i] / 100
      })) throw paymentError('paypal_plan_terms_mismatch')
}

export async function paypalMetric(req: NextRequest, db: PaymentDb, name: 'paypal_button_shown' | 'paypal_button_clicked' | 'paypal_checkout_started' | 'paypal_returned',
  { country, tier, billing, film }: { country: string; tier: PayPalTier; billing: PayPalBilling; film?: Record<string, string> | null }) {
  if (req.headers.get('sec-gpc') === '1' || parseConsentCookie(req.headers.get('cookie')) === 'denied') return
  try {
    const event = { name, user_id: null, path: '/api/paypal', metadata: { country, tier, billing } }
    if (film?.origin === 'second_film') Object.assign(event.metadata, { origin: 'second_film' })
    await db.from('events').insert(event)
  } catch { /* Metrics cannot prevent payment or return. */ }
}
