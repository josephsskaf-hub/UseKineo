import type Stripe from 'stripe'
import type { PaymentDb } from './alternative'
import { paymentEventId } from './alternative'

// A guest or a tab opened before PayPal activation can already have paid.
// Stop only the new Stripe subscription identified by the authenticated checkout.
export async function stopDuplicateStripe(db: PaymentDb, stripe: Stripe, user: string, id: string, session: string, guest = false) {
  const { data, error } = await db.from('profiles').select('paypal_subscription_id,stripe_subscription_id').eq('id', user).maybeSingle()
  if (error || !data) throw new Error('subscription_check_failed')
  if (!data.paypal_subscription_id || data.stripe_subscription_id === id) return false
  const sub = await stripe.subscriptions.retrieve(id)
  if (sub.id !== id || (sub.metadata?.supabase_user_id && sub.metadata.supabase_user_id !== user)) throw new Error('subscription_mismatch')
  if (sub.status !== 'canceled' && sub.status !== 'incomplete_expired')
    await stripe.subscriptions.cancel(id, { prorate: false, invoice_now: false })
  if (guest) return true // The guest handler records the conflict and alerts the founder.
  const log = await db.from('events').insert({
    id: paymentEventId('stripe', 'duplicate:' + session), name: 'guest_checkout_conflict', user_id: user,
    path: '/api/stripe/webhook', metadata: { stripe_session_id: session, stripe_subscription_id: id,
      conflict: 'active_paypal_plan', refund_due: true, renewal_stopped: true },
  })
  if (log.error && log.error.code !== '23505') throw new Error('duplicate_record_failed')
  return true
}
