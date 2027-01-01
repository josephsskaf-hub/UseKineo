import { isAutopilotEntitlementReady } from './checkoutSuccessFlow'
import { isSelfServeEntitlementReady } from './checkoutSuccessEntitlement'
import { RECARGA_ASSINANTE_EVENTS, RECARGA_ASSINANTE_SKU } from '@/lib/billing/recargaAssinante'
import type Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'
import { checkoutFulfilledMarkerId, isGuestCheckoutSession } from './guestCheckout'
import { editorAttemptId } from '@/lib/create/editorAttempt'
import { attemptParam, attemptPattern, one } from './episodeAttempt1212'

export type CheckoutReceipt = {
  paypalMonthly?: { first: number; full: number; activeUntil?: string }
  sessionId: string
  actor: string
  mode: 'subscription' | 'payment'
  credits: number
  deposit?: number
  plan: string | null
  hasPaid: boolean
  entitlementsResolved: true
  // Only navigation keys from the server's own success_url. Never return the URL.
  editor: string
  episode: string
  parent: string
  sample: string
}

export async function checkoutReceipt(session: Stripe.Checkout.Session, sessionId: string, actor: string) {
  if (!actor || session.id !== sessionId || !session.livemode) return null
  const customer = session.customer
  const guestOwner = isGuestCheckoutSession(session) && customer && typeof customer === 'object' && !customer.deleted
    ? customer.metadata?.supabase_user_id : undefined
  const owner = session.metadata?.supabase_user_id || guestOwner
  if (!owner) return null
  if (owner !== actor || (guestOwner && guestOwner !== actor)) return 'switch' as const
  if (session.status !== 'complete' || session.payment_status !== 'paid' ||
      (session.mode !== 'subscription' && session.mode !== 'payment')) return null

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } })
  const marker = checkoutFulfilledMarkerId(sessionId)
  const fulfillment = await db.from('stripe_events').select('id').eq('id', marker).maybeSingle()
  if (fulfillment.error || fulfillment.data?.id !== marker) return null
  // A pack marker can be reserved before the grant. Only the server-only
  // post-grant event for this session and account proves a subscriber top-up.
  let deposit: number | undefined
  if (session.mode === 'payment' && session.metadata?.pack?.trim() === RECARGA_ASSINANTE_SKU) {
    const grant = await db.from('events').select('metadata').eq('user_id', actor)
      .eq('name', RECARGA_ASSINANTE_EVENTS.paid).eq('metadata->>stripe_session_id', sessionId).maybeSingle()
    const amount = grant.data?.metadata?.credits
    if (grant.error || !Number.isSafeInteger(amount) || amount <= 0) return null
    deposit = amount
  }
  const { data, error } = await db.from('profiles').select('stripe_subscription_id, plan, video_credits, has_paid')
    .eq('id', actor).single()
  if (error || !data || !Number.isFinite(data.video_credits) || data.has_paid !== true) return null
  const subscription = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
  if (session.mode === 'subscription' && (!subscription || subscription !== data.stripe_subscription_id)) return null
  if (session.mode === 'subscription' && !isAutopilotEntitlementReady(data.plan) &&
      !isSelfServeEntitlementReady({ plan: data.plan, hasPaid: data.has_paid, entitlementsResolved: true })) return null
  const q = new URLSearchParams(session.success_url?.split('?')[1])
  const episode = one(q, attemptParam)
  return {
    sessionId, actor, ...(deposit ? { deposit } : {}), mode: session.mode, credits: data.video_credits, plan: data.plan,
    hasPaid: true, entitlementsResolved: true,
    editor: editorAttemptId(q), episode: attemptPattern.test(episode) ? episode : '',
    parent: one(q, 'episode_return'), sample: one(q, 'ads_sample_order'),
  } satisfies CheckoutReceipt
}
