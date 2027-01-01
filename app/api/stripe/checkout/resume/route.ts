import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { lerCheckout0712 } from '@/lib/copiaLimpa0712'
import { attemptParam, attemptPattern, episodeCampaign, individual, one, otherFlow } from '@/lib/growth/episodeAttempt1212'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'
import {
  planFitRetrySearchParamsFromMetadata,
  readPlanFitCheckoutReturnFromMetadata,
} from '@/lib/growth/planFitCheckout'
import type { CheckoutPlanTier } from '@/lib/checkoutPricing'
import {
  checkoutResumeDismissalCookieValue,
  parseCheckoutResumeDismissalMode,
  parseCheckoutResumeSurface,
  shouldBlockDismissedCheckoutResume,
  shouldDeferPassiveCheckoutResumeForTrial,
  shouldReleaseDismissalAfterDelivery,
  shouldResolveDismissalAgainstDelivery,
  type CheckoutResumePlanFit,
  type CheckoutResumeOffer,
} from '@/lib/checkoutResumeSurface'
import { decideTrialFirstDelivery } from '@/lib/growth/trialBalanceBridge'
import { SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch' // revisão da E2b: a mesma entrada que o banner do trial usa
import { trialUiState } from '@/lib/reverseTrial'
import { checkoutResumeUnavailablePath } from '@/lib/growth/checkoutResumeUnavailable'
import { FILM_COMPLETE_CAMPAIGN, filmCompletePaidTier, filmCompletePaymentMetadata } from '@/lib/growth/filmComplete'
import { paidPayPalPlan } from '@/lib/billing/paypalPaidPeriod0101'
import { savedPaymentChargesMore } from '@/lib/billing/pagamentoGuardado3012'

export const dynamic = 'force-dynamic'

const SESSION_COOKIE = 'kineo_checkout_session'
const DISMISSED_COOKIE = 'kineo_checkout_resume_dismissed'
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60
const DISMISS_MAX_AGE_SECONDS = 7 * 24 * 60 * 60
const SESSION_ID_PATTERN = /^cs_(?:test_|live_)?[A-Za-z0-9]{10,200}$/
const TERMINAL_SUBSCRIPTION_STATUSES = new Set<Stripe.Subscription.Status>([
  'canceled',
  'incomplete_expired',
])
const PAID_PLANS = new Set([
  'starter', 'starter_trial',
  'basic', 'basic_trial',
  'pro', 'pro_trial',
  'creator', 'creator_trial',
  'studio', 'studio_trial',
  // KINEO-AUTOPILOT-299-2026-07-26 — without this an Autopilot subscriber
  // would keep being shown the "finish your checkout" resume banner forever.
  'autopilot', 'autopilot_trial',
  // KINEO-PILOT-99-2026-07-26 — mid-pilot buyers are paying customers; sem isto
  // eles veem o banner "finish your checkout" durante os 7 dias que compraram.
  'autopilot_pilot',
  'business', // KINEO-BUSINESS-84-2026-10-09
])

// KINEO-AUTOPILOT-299-2026-07-26 — includes 'autopilot'; imported so the tier
// list cannot drift from the checkout route's.
type Tier = CheckoutPlanTier
type Billing = 'monthly' | 'annual'
type DestinationKind = 'open_session' | 'stripe_recovery' | 'internal_retry'

type ResumeResolution = {
  session: Stripe.Checkout.Session
  destination: string
  destinationKind: DestinationKind
  planName: string
  tier: Tier
  billing: Billing
  currency: string
  firstChargeAmount: number
  renewalAmount: number
  planFit: CheckoutResumePlanFit | null
  filmComplete?: CheckoutResumeOffer['filmComplete']
  /** January 2027: the link of this same session that today's price replaced. A card read before the turn still points to it. */
  replaced?: Pick<ResumeResolution, 'destination' | 'destinationKind'>
}

// Compare two authenticated reads. This digest grants no access and never
// replaces the owner, subscription or expiry checks on the second read.
function resumeChoice(value: ResumeResolution): string {
  const { session, tier, billing, currency, firstChargeAmount, renewalAmount, destination, destinationKind } = value
  return createHash('sha256').update(JSON.stringify([
    session.id, session.metadata?.supabase_user_id, tier, billing, currency,
    firstChargeAmount, renewalAmount, destinationKind, destination, session.expires_at,
    session.success_url, session.cancel_url, session.metadata?.intent_campaign,
    session.metadata?.checkout_origin, session.metadata?.clean_copy_render_id, value.planFit,
    ...(session.metadata?.film_complete_id ? [session.metadata.film_complete_id] : []),
  ])).digest('hex')
}

function resumePath(choice: string) {
  return '/api/stripe/checkout/resume?go=1&choice=' + choice
}

function noStore<T extends NextResponse>(response: T): T {
  response.headers.set('Cache-Control', 'private, no-store, no-cache, max-age=0')
  response.headers.set('Pragma', 'no-cache')
  return response
}

function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

function clearDismissedCookie(response: NextResponse): void {
  response.cookies.set({
    name: DISMISSED_COOKIE,
    value: '',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

function unavailableResponse(
  req: NextRequest,
  go: boolean,
  reason: string,
  options: { clearSession?: boolean; clearDismissed?: boolean; status?: number } = {},
): NextResponse {
  // Completion does not by itself prove settlement. Use the account's
  // billing view, never a success event or an invitation to buy again.
  const verify = reason === 'checkout_finished' || reason === 'billing_state_unavailable'
  const billing = reason === 'already_subscribed' || verify
  const billingPath = verify ? '/account?tab=billing&checkout=verify' : '/account?tab=billing'
  const response = go
    ? NextResponse.redirect(new URL(billing ? billingPath : checkoutResumeUnavailablePath(), req.url))
    : NextResponse.json({ available: false, reason }, { status: options.status ?? 200 })
  if (options.clearSession) clearSessionCookie(response)
  if (options.clearDismissed) clearDismissedCookie(response)
  return noStore(response)
}

function readSessionId(value: unknown): string | null {
  return typeof value === 'string' && SESSION_ID_PATTERN.test(value) ? value : null
}

function customerIdOf(session: Stripe.Checkout.Session): string | null {
  if (typeof session.customer === 'string') return session.customer
  return session.customer?.id ?? null
}

function tierOf(session: Stripe.Checkout.Session): Tier | null {
  const tier = session.metadata?.tier
  return tier === 'starter' || tier === 'basic' || tier === 'pro' || tier === 'autopilot'
    ? tier
    : null
}

function billingOf(session: Stripe.Checkout.Session): Billing {
  return session.metadata?.billing === 'annual' ? 'annual' : 'monthly'
}

function planName(tier: Tier): string {
  if (tier === 'starter') return 'Starter'
  if (tier === 'pro') return 'Studio'
  if (tier === 'autopilot') return 'Autopilot'
  return 'Creator'
}

function hasContinuingDiscount(session: Stripe.Checkout.Session): boolean {
  const discounts = session.total_details?.breakdown?.discounts ?? []
  return discounts.some(({ discount }) => {
    if ('deleted' in discount && discount.deleted) return false
    const coupon = discount.coupon
    if ('deleted' in coupon && coupon.deleted) return false
    if (coupon.duration === 'forever') return true
    return coupon.duration === 'repeating' && (coupon.duration_in_months ?? 0) > 1
  })
}

function offerAmounts(session: Stripe.Checkout.Session): {
  currency: string
  firstChargeAmount: number
  renewalAmount: number
} | null {
  const currency = (session.currency ?? '').toLowerCase()
  const firstChargeAmount = session.amount_total
  const fullRecurringAmount = session.amount_subtotal
  if (
    !/^[a-z]{3}$/.test(currency) ||
    typeof firstChargeAmount !== 'number' ||
    !Number.isSafeInteger(firstChargeAmount) ||
    firstChargeAmount < 0 ||
    typeof fullRecurringAmount !== 'number' ||
    !Number.isSafeInteger(fullRecurringAmount) ||
    fullRecurringAmount < 0
  ) {
    return null
  }

  return {
    currency,
    firstChargeAmount,
    // Intro and KINEO5 are one-invoice discounts, so the next invoice returns
    // to amount_subtotal. A forever/repeating coupon keeps the first total for
    // the next renewal instead.
    renewalAmount: hasContinuingDiscount(session) ? firstChargeAmount : fullRecurringAmount,
  }
}

function hasReturnParam(session: Stripe.Checkout.Session, keys: string[]) {
  return [session.success_url, session.cancel_url].some(raw => {
    if (!raw) return false
    try {
      const params = new URL(raw).searchParams
      return keys.some(key => params.has(key))
    } catch { return true }
  })
}

function hasConditionalTerms(session: Stripe.Checkout.Session) {
  const m = session.metadata
  return m?.intro === '1' || m?.card_trial === '1' ||
    Boolean(m?.offer || m?.annual_offer || m?.annual_offer_ends_at || m?.public_promo_source ||
      m?.monthly_first_month_3h || m?.monthly_first_month_3h_ends_at || m?.public_promo_first_charge_minor) ||
    session.amount_total !== session.amount_subtotal || (session.total_details?.amount_discount ?? 0) > 0 ||
    hasReturnParam(session, ['promo', 'intro', 'trial'])
}

function requiresMatchingChoice({session, destinationKind}: ResumeResolution) {
  const m = session.metadata
  return destinationKind !== 'open_session' || hasConditionalTerms(session) ||
    Boolean(m?.intent_campaign || m?.mrr_campaign || (m?.checkout_origin && m.checkout_origin !== 'standard')) ||
    hasReturnParam(session, ['m1_attempt', 'editor_attempt', 'clean_copy_video', 'episode_return', 'intent',
      'return', 'video_id', 'intent_campaign', 'mrr_campaign', 'ads_sample_order', 'pf_video_id'])
}

// Only forward the opaque editor key when both return URLs of this owned
// session agree. The editor still requires its original tab, account and draft.
function editorAttempt(session: Stripe.Checkout.Session, origin: string, tier: Tier, billing: Billing) {
  const meta = session.metadata
  if (!session.success_url || !session.cancel_url || !individual(tier, billing) ||
      (meta?.checkout_origin && meta.checkout_origin !== 'standard') || meta?.intent_campaign === episodeCampaign ||
      meta?.clean_copy_video_id || meta?.clean_copy_render_id || meta?.film_complete_id) return null
  try {
    const success = new URL(session.success_url)
    const cancel = new URL(session.cancel_url)
    const id = one(success.searchParams, 'editor_attempt')
    if (!attemptPattern.test(id) || one(cancel.searchParams, 'editor_attempt') !== id ||
        success.pathname !== '/checkout/success' || cancel.pathname !== '/checkout/cancelled' ||
        one(cancel.searchParams, 'tier') !== tier || one(cancel.searchParams, 'billing') !== billing ||
        [success, cancel].some(url => url.origin !== origin || url.hash || url.username || url.password ||
          otherFlow(url.searchParams) || url.searchParams.has(attemptParam))) return null
    return id
  } catch { return null }
}

// An expired session cannot quote a new subscription. Seasonal, introductory
// and automatic offers can all change even when the plan and cycle match.
// Keep the selection, and let the buyer review the current terms before buying.
function reviewSelectionUrl(req: NextRequest, session: Stripe.Checkout.Session): string | null {
  const tier = tierOf(session)
  if (!tier) return null
  const billing = billingOf(session)
  // Private offers have no equivalent on the public pricing page.
  if (session.metadata?.offer === 'kineo5_pack_upgrade' || session.metadata?.card_trial === '1') return null
  const params = new URLSearchParams({ tier, billing, checkout_resume: 'review' })
  const intentCampaign = (session.metadata?.intent_campaign ?? '').trim()
  if (/^[A-Za-z0-9._~-]{1,100}$/.test(intentCampaign)) {
    params.set('intent_campaign', intentCampaign)
  }
  if (session.metadata?.film_complete_id) {
    params.set('film_complete', session.metadata.film_complete_id)
    return new URL(`/pricing?${params}#plans`, req.url).toString()
  }
  if (session.metadata?.checkout_origin === 'post_video_clean_export' && tier === 'starter' && billing === 'monthly') {
    // Only restore a signed film belonging to this same Stripe owner. The
    // film page checks availability again. Never copy a URL from metadata.
    const film = lerCheckout0712(process.env.SUPABASE_SERVICE_ROLE_KEY, session.metadata)
    if (film) {
      params.set('v', film.videoId)
      return new URL(`/studio/film-ready?${params}`, req.url).toString()
    }
  }
  // An episode requires the original, unexpired local review and a receipt.
  // Without proof the buyer chooses again. Never infer it from the campaign.
  const editor = editorAttempt(session, req.nextUrl.origin, tier, billing)
  if (editor) params.set('editor_attempt', editor)
  const planFitParams = planFitRetrySearchParamsFromMetadata(session.metadata)
  if (planFitParams) {
    new URLSearchParams(planFitParams).forEach((value, key) => params.set(key, value))
  }
  return new URL(`/pricing?${params}#plans`, req.url).toString()
}

async function latestAbandonedSessionId(userId: string): Promise<string | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) return null

  const admin = createAdminClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await admin
    .from('checkout_abandoned')
    .select('stripe_session_id')
    .eq('user_id', userId)
    .not('tier', 'is', null)
    .order('expired_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    if (error.code !== '42P01') {
      console.warn('[stripe/checkout/resume] abandoned lookup unavailable:', error.code)
    }
    return null
  }
  return readSessionId(data?.stripe_session_id)
}

function isMissingStripeResource(error: unknown): boolean {
  const stripeError = error as { code?: string; type?: string; statusCode?: number } | null
  return stripeError?.code === 'resource_missing' ||
    (stripeError?.type === 'StripeInvalidRequestError' && stripeError?.statusCode === 404)
}

async function retrieveOwnedSubscriptionSession(
  sessionId: string,
  userId: string,
): Promise<Stripe.Checkout.Session | 'unverified' | null> {
  let session: Stripe.Checkout.Session
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['total_details.breakdown'],
    })
  } catch (error) {
    if (!isMissingStripeResource(error)) {
      console.warn('[stripe/checkout/resume] Stripe Session lookup failed')
      return 'unverified'
    }
    return null
  }

  if (session.mode !== 'subscription') return null
  if (session.metadata?.supabase_user_id !== userId) return null
  return session
}

async function hasBlockingStripeSubscription(
  session: Stripe.Checkout.Session,
  profileCustomerId: string | null,
  userId: string,
): Promise<boolean> {
  const sessionCustomerId = customerIdOf(session)
  const customerIds = Array.from(new Set(
    [sessionCustomerId, profileCustomerId].filter((id): id is string => Boolean(id)),
  ))

  for (const customerId of customerIds) {
    try {
      const customer = await stripe.customers.retrieve(customerId)
      if ('deleted' in customer && customer.deleted) continue
      if (customer.metadata?.supabase_user_id !== userId) return true

      const subscriptions = await stripe.subscriptions.list({
        customer: customerId,
        status: 'all',
        limit: 100,
      })
      if (subscriptions.has_more || subscriptions.data.some((subscription) => {
        const owner = subscription.metadata?.supabase_user_id
        return owner !== userId || !TERMINAL_SUBSCRIPTION_STATUSES.has(subscription.status)
      })) {
        return true
      }
    } catch {
      // Recovery is optional. Fail closed when current billing state cannot be
      // verified, rather than risk opening a second recurring subscription.
      return true
    }
  }
  return false
}

// A completed session may still be processing, or its subscription may
// already have ended. Only a terminal, verified subscription can be ignored.
async function endedSubscription(session: Stripe.Checkout.Session, userId: string): Promise<boolean> {
  const id = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
  if (!id) return false
  try {
    const subscription = await stripe.subscriptions.retrieve(id)
    const owner = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id
    return subscription.id === id && subscription.metadata?.supabase_user_id === userId &&
      owner === customerIdOf(session) && TERMINAL_SUBSCRIPTION_STATUSES.has(subscription.status)
  } catch {
    return false
  }
}

// A phone can have no cookie, or an older one. A new checkout may have
// used a different Stripe Customer before the profile webhook arrived.
// Use the same server event ID as recordCheckoutEvent in the checkout route.
// Events only locate candidates. Stripe confirms ownership and current status.
// We never redirect to a different session or change anything at Stripe.
async function competingCheckout(userId: string, selected: Stripe.Checkout.Session): Promise<boolean | 'finished'> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return true
  try {
    const admin = createAdminClient(url, key, { auth: {persistSession:false, autoRefreshToken:false} })
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
    const { data, error } = await admin.from('events')
      .select('id,sid:metadata->>stripe_session_id')
      .eq('user_id', userId).eq('name', 'checkout_started').eq('path', '/api/stripe/checkout')
      .gte('created_at', cutoff).order('created_at', { ascending:false }).limit(5)
    // Bound the cost of passive recovery. Direct plan selection is independent.
    if (error || !Array.isArray(data) || data.length >= 5) return true
    const seen = new Set([selected.id])
    for (const row of data) {
      const sid = readSessionId(row.sid)
      if (!sid || seen.has(sid)) continue
      const eventId = createHash('sha256').update('checkout_started:' + sid).digest('hex').slice(0,32)
      if (typeof row.id !== 'string' || row.id.replaceAll('-', '') !== eventId) continue
      seen.add(sid)
      const other = await retrieveOwnedSubscriptionSession(sid, userId)
      if (other === 'unverified') return true
      if (!other) continue
      if (other.id !== sid) return true
      if (other.status === 'complete') {
        if (await endedSubscription(other, userId)) continue
        return 'finished'
      }
      if (other.status === 'open') {
        // Do not hide a newer purchase choice behind an older abandoned one.
        // An open session of uncertain order must not be silently substituted.
        if (selected.status === 'open' && Number.isSafeInteger(selected.created) &&
          Number.isSafeInteger(other.created) && other.created < selected.created) continue
        return true
      }
      if (other.status !== 'expired') return true
    }
    return false
  } catch { return true }
}

// The offer is once per account, and the checkout refuses it to an account that lost its paid mark. The same read here.
async function firstMonthUsedBefore(userId: string): Promise<boolean> {
  const { firstMonthAlreadyUsed } = await import('@/lib/billing/monthlyFirstMonthUsed')
  return firstMonthAlreadyUsed(createClient(), userId)
}

async function resolveCandidate(
  req: NextRequest,
  sessionId: string,
  userId: string,
  profileCustomerId: string | null,
  person: { accountCreatedAt: unknown; hasPaid: boolean | null | undefined },
): Promise<ResumeResolution | 'blocked' | 'finished' | null> {
  const session = await retrieveOwnedSubscriptionSession(sessionId, userId)
  if (session === 'unverified') return 'blocked'
  if (!session || session.id !== sessionId) return null
  // The owner's latest attempt may have completed in another tab before
  // the webhook reached the profile. Never replace it with an older offer.
  if (session.status === 'complete') return await endedSubscription(session, userId) ? null : 'finished'

  // Both the first display request and the click-through request audit all
  // known Customers. That closes the common duplicate-subscription race where
  // another tab completed Checkout before the profile webhook arrived.
  if (await hasBlockingStripeSubscription(session, profileCustomerId, userId)) return 'blocked'

  const tier = tierOf(session)
  const amounts = offerAmounts(session)
  if (!tier || !amounts || !Number.isSafeInteger(session.expires_at) ||
      (session.metadata?.billing !== 'monthly' && session.metadata?.billing !== 'annual')) return null

  let destination: string | null = null
  let destinationKind: DestinationKind | null = null
  const now = Math.floor(Date.now() / 1000)
  if (session.status === 'open' && session.url && session.expires_at > now) {
    destination = session.url
    destinationKind = 'open_session'
  } else if (session.status === 'expired') {
    const recovery = session.after_expiration?.recovery
    if (
      !session.metadata?.film_complete_id && !hasConditionalTerms(session) &&
      recovery?.enabled &&
      recovery.url &&
      typeof recovery.expires_at === 'number' && recovery.expires_at > now
    ) {
      destination = recovery.url
      destinationKind = 'stripe_recovery'
    } else if (now - session.expires_at <= SESSION_MAX_AGE_SECONDS) {
      destination = reviewSelectionUrl(req, session)
      destinationKind = destination ? 'internal_retry' : null
    }
  }

  // In January a person who never paid is charged half of the first month. A link from before that asks for more
  // goes to the plans instead, with the same choice, exactly as an expired one does. The checkout's own rule decides.
  let replaced: ResumeResolution['replaced']
  if (destination && destinationKind && destinationKind !== 'internal_retry' &&
      savedPaymentChargesMore({ tier, billing: billingOf(session), ...amounts }, { ...person, nowMs: Date.now() }) && !(await firstMonthUsedBefore(userId))) {
    replaced = { destination, destinationKind }
    destination = reviewSelectionUrl(req, session)
    destinationKind = destination ? 'internal_retry' : null
  }

  if (!destination || !destinationKind) return null
  const conflict = await competingCheckout(userId, session)
  if (conflict === 'finished') return 'finished'
  if (conflict) return 'blocked'
  // Repeat on both the banner read and the click. An expired Stripe link can
  // be reviewed, but it cannot extend the life of the underlying film order.
  const meta = session.metadata
  let filmComplete: ResumeResolution['filmComplete']
  if (meta?.film_complete_id != null || meta?.film_complete_version != null || meta?.film_complete_source_video_id != null) {
    const film = filmCompletePaymentMetadata(meta)
    if (!film.film_complete_id || !filmCompletePaidTier(tier) || meta.billing !== 'monthly' ||
        meta.intent_campaign !== FILM_COMPLETE_CAMPAIGN || meta.intro === '1' || meta.card_trial === '1' ||
        session.payment_status !== 'unpaid') return 'blocked'
    try {
      const { filmCompleteAdmin, loadFilmCompleteIntent, canCheckoutFilm } = await import('@/lib/filmComplete/server')
      const db = filmCompleteAdmin()
      const order = db && await loadFilmCompleteIntent(db, userId, film.film_complete_id)
      if (!order || order.id !== film.film_complete_id || order.sourceVideoId !== film.film_complete_source_video_id || !canCheckoutFilm(order, userId)) return 'blocked'
      filmComplete = { id: order.id, sourceVideoId: order.sourceVideoId }
    } catch { return 'blocked' }
  }
  const planFitReturn = amounts.currency === 'usd'
    ? readPlanFitCheckoutReturnFromMetadata(session.metadata, tier, 'usd')
    : null
  return {
    session,
    filmComplete,
    ...(replaced ? { replaced } : {}),
    destination,
    destinationKind,
    planName: planName(tier),
    tier,
    billing: billingOf(session),
    planFit: planFitReturn
      ? {
          engine: planFitReturn.context.plan_fit_planned_engine,
          engineLabel: planFitReturn.engineLabel,
          monthlyVideos: planFitReturn.monthlyVideos,
          seconds: planFitReturn.seconds,
          selectedTierMatches: planFitReturn.selectedTierMatches,
        }
      : null,
    ...amounts,
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const go = req.nextUrl.searchParams.get('go') === '1'
  const choices = req.nextUrl.searchParams.getAll('choice')
  if (go && (choices.length !== 1 || !/^[a-f0-9]{64}$/.test(choices[0]))) {
    return unavailableResponse(req, true, 'selection_changed')
  }
  const surface = parseCheckoutResumeSurface(req.nextUrl.searchParams.get('surface'))

  if (!process.env.STRIPE_SECRET_KEY) {
    return unavailableResponse(req, go, 'billing_unavailable', { status: go ? undefined : 503 })
  }

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    if (go) {
      const redirect = encodeURIComponent(resumePath(choices[0]))
      return noStore(NextResponse.redirect(new URL(`/login?reason=checkout&redirect=${redirect}`, req.url)))
    }
    return unavailableResponse(req, false, 'signed_out', { status: 401 })
  }

  // A dismissal only suppresses a passive prompt. A matching explicit click
  // still checks the current subscription and the signed-in owner. Internal
  // review never creates a session or revokes the dismissal by itself.
  const dismissalMode = parseCheckoutResumeDismissalMode(
    req.cookies.get(DISMISSED_COOKIE)?.value,
  )
  let dismissalBlocks = dismissalMode !== 'none'
  let reopenedAfterDeliveryDismissal = false
  if (shouldResolveDismissalAgainstDelivery({ go, surface, dismissalMode })) {
    const completed = await supabase
      .from('videos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'completed')
    reopenedAfterDeliveryDismissal = shouldReleaseDismissalAfterDelivery({
      dismissalMode,
      historyReliable: !completed.error && typeof completed.count === 'number',
      completedCount: typeof completed.count === 'number' ? completed.count : null,
    })
    dismissalBlocks = !reopenedAfterDeliveryDismissal
  }

  if (shouldBlockDismissedCheckoutResume({
    go,
    dismissed: dismissalBlocks,
    surface,
  })) {
    return unavailableResponse(req, false, 'dismissed')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('is_pro, plan, stripe_customer_id, stripe_subscription_id, paypal_subscription_id, video_credits, trial_status, trial_ends_at, trial_credits_used, trial_credits_granted, has_paid, plan_expires_at')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return unavailableResponse(req, go, 'profile_unavailable')
  }

  const paid = profile.paypal_subscription_id ? await paidPayPalPlan(profile, user.id) : null
  const normalizedPlan = String(profile.plan ?? '').trim().toLowerCase()
  if (!paid && (
    profile.is_pro === true ||
    PAID_PLANS.has(normalizedPlan) ||
    Boolean(profile.paypal_subscription_id)
  )) {
    return unavailableResponse(req, go, 'already_subscribed', {
      clearSession: true,
      clearDismissed: true,
    })
  }

  if (profile.stripe_subscription_id) {
    try {
      const subscription = await stripe.subscriptions.retrieve(String(profile.stripe_subscription_id))
      if (!TERMINAL_SUBSCRIPTION_STATUSES.has(subscription.status)) {
        // The profile is still free. While Stripe reports a live or pending
        // subscription, use the verification view without claiming payment.
        return unavailableResponse(req, go, 'checkout_finished', {
          clearSession: true,
          clearDismissed: true,
        })
      }
    } catch (error) {
      if (!isMissingStripeResource(error)) {
        return unavailableResponse(req, go, 'billing_state_unavailable')
      }
    }
  }

  const trial = trialUiState(profile)
  const firstDelivery = decideTrialFirstDelivery({
    trialPhase: trial.phase === 'active'
      ? 'active'
      : trial.phase === 'ending'
        ? 'ending'
        : null,
    credits: typeof profile.video_credits === 'number' && Number.isFinite(profile.video_credits)
      ? profile.video_credits
      : null,
    creditsUsed: trial.creditsUsedForDisplay,
    // Revisão da E2b (achado 8): o filme grátis de quem chega é o Seedance de 15 s (7 cr). Sem isto a rota comparava o
    // trial de 10 cr com o custo de 35 s (15 cr), achava a entrega inelegível e reabria o checkout abandonado de uma
    // conta com 0 filmes — enquanto o banner (TrialActiveBanner, ENTRADA_CURTA) oferecia o filme grátis.
    shortFilm: SEEDANCE_15S_PUBLIC,
  })
  if (shouldDeferPassiveCheckoutResumeForTrial({
    go,
    firstDeliveryEligible: firstDelivery.eligible,
    surface, // KINEO-CONVERSAO-A-0112: a pergunta de saída (exit_question) não espera o filme grátis
  })) {
    return unavailableResponse(req, false, 'trial_first_delivery_pending')
  }

  const cookieValue = req.cookies.get(SESSION_COOKIE)?.value
  const cookieSessionId = readSessionId(cookieValue)
  const hadInvalidCookie = Boolean(cookieValue && !cookieSessionId)
  const latestAbandonedId = cookieSessionId ? null : await latestAbandonedSessionId(user.id)
  const sessionId = cookieSessionId ?? latestAbandonedId
  if (!sessionId) {
    return unavailableResponse(req, go, 'none', { clearSession: hadInvalidCookie })
  }

  const person = { accountCreatedAt: user.created_at, hasPaid: (profile as { has_paid?: boolean | null }).has_paid }
  let resolution = await resolveCandidate(
    req,
    sessionId,
    user.id,
    typeof profile.stripe_customer_id === 'string' ? profile.stripe_customer_id : null,
    person,
  )

  // A stale but syntactically valid cookie must not hide a newer abandoned
  // checkout recorded by the webhook. Try that owned fallback in this same
  // request so the banner does not require another navigation to appear.
  if (resolution === null && cookieSessionId) {
    const fallbackSessionId = await latestAbandonedSessionId(user.id)
    if (fallbackSessionId && fallbackSessionId !== cookieSessionId) {
      resolution = await resolveCandidate(
        req,
        fallbackSessionId,
        user.id,
        typeof profile.stripe_customer_id === 'string' ? profile.stripe_customer_id : null,
        person,
      )
    }
  }

  // Keep the cookie through the next refresh. Forgetting it here would
  // immediately expose the abandoned fallback while billing is catching up.
  if (paid && typeof resolution === 'object' && resolution?.tier === paid.tier) {
    return noStore(go
      ? NextResponse.redirect(new URL('/pricing?checkout_error=' + encodeURIComponent(paid.message), req.url))
      : NextResponse.json({ available: false, reason: 'already_subscribed', error: paid.message }))
  }
  if (resolution === 'finished') return unavailableResponse(req, go, 'checkout_finished')
  if (resolution === 'blocked') return unavailableResponse(req, go, 'billing_state_unavailable')
  if (!resolution) {
    return unavailableResponse(req, go, 'stale', {
      clearSession: true,
      clearDismissed: reopenedAfterDeliveryDismissal,
    })
  }

  // The ownership and billing checks can outlast the remaining lifetime
  // of a live link. Never hand off a quote that expired during those reads.
  const deadline = resolution.destinationKind === 'open_session'
    ? resolution.session.expires_at
    : resolution.destinationKind === 'stripe_recovery'
      ? resolution.session.after_expiration?.recovery?.expires_at : null
  const remaining = typeof deadline === 'number' ? deadline * 1000 - Date.now() : null
  if (resolution.destinationKind !== 'internal_retry' &&
      (remaining === null || !Number.isSafeInteger(remaining) || remaining <= 0)) {
    return unavailableResponse(req, go, 'stale')
  }
  const choice = resumeChoice(resolution)
  if (go) {
    // A different tab can replace the cookie or finish payment while this
    // card is visible. Never substitute the newly resolved checkout. The one exception is no checkout at all: a card read
    // before January, for this same session, goes to the review of the same plan at today's price.
    const before = resolution.replaced ? resumeChoice({ ...resolution, ...resolution.replaced }) : null
    if (choices[0] !== choice && choices[0] !== before) return unavailableResponse(req, true, 'selection_changed')
    return noStore(NextResponse.redirect(resolution.destination))
  }

  const review = resolution.destinationKind === 'internal_retry'
  const response = NextResponse.json({
    available: true,
    resumeUrl: resumePath(choice),
    // Stable when the same session changes from open to review. Never expose its id.
    dismissalKey: createHash('sha256').update(JSON.stringify([
      'dismiss', user.id, resolution.session.id, resolution.tier, resolution.billing, resolution.session.metadata?.film_complete_id,
    ])).digest('hex'),
    // A regular checkout probe cannot establish the return path of a
    // different attempt, even for the same plan and billing cycle.
    requiresMatchingChoice: requiresMatchingChoice(resolution),
    // KINEO-CHECKOUT-REDIRECT-2026-08-08 — a URL hospedada pela Stripe, crua,
    // para quem precisa de uma ÂNCORA e não de mais um redirect nosso.
    // O incidente de 07/08 foi exatamente o salto final navegador→Stripe
    // travando; o resgate não pode gastar um salto de servidor antes disso.
    //
    // Por que isto não vaza nada: `retrieveOwnedSubscriptionSession` já recusou
    // qualquer sessão cujo metadata.supabase_user_id não seja ESTE usuário, e
    // `?go=1` manda este mesmo usuário para esta mesma URL num 3xx. Devolvê-la
    // em JSON para o dono autenticado não concede nada novo.
    //
    // A film order can be paid from a different tab after this probe. Even
    // the stalled-checkout rescue must go through the fresh order check.
    directUrl: review || resolution.filmComplete ? null : resolution.destination,
    filmComplete: resolution.filmComplete,
    destinationKind: resolution.destinationKind,
    // Server-relative interval. No reliance on the device's clock or timezone.
    quoteLifetimeMs: remaining,
    planName: resolution.planName,
    tier: resolution.tier,
    billing: resolution.billing,
    currency: resolution.currency,
    firstChargeAmount: review ? null : resolution.firstChargeAmount,
    renewalAmount: review ? null : resolution.renewalAmount,
    reviewFilm: review && new URL(resolution.destination).pathname === '/studio/film-ready',
    planFit: resolution.planFit,
    reopenedAfterDeliveryDismissal,
  })
  if (reopenedAfterDeliveryDismissal) clearDismissedCookie(response)
  return noStore(response)
}

export async function POST(): Promise<NextResponse> {
  const supabase = createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    return noStore(NextResponse.json({ ok: false }, { status: 401 }))
  }

  const completed = await supabase
    .from('videos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'completed')
  const dismissalValue = checkoutResumeDismissalCookieValue({
    historyReliable: !completed.error && typeof completed.count === 'number',
    completedCount: typeof completed.count === 'number' ? completed.count : null,
  })
  const response = NextResponse.json({ ok: true })
  response.cookies.set({
    name: DISMISSED_COOKIE,
    value: dismissalValue,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: DISMISS_MAX_AGE_SECONDS,
  })
  return noStore(response)
}
