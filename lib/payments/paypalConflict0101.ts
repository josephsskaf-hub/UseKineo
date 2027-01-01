import { paypalFetch, readPaypalCustomId } from '../paypal'
import { insertEvent, readEvent, paymentError, type PaymentDb } from './alternative'

// Leave ordinary card accounts on their existing path. A provider outage
// must never hide the card portal of a possibly mixed account.
export async function accountBilling(user: string, id: string, customer?: string | null) {
  const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(id)).catch(() => null)
  const paypal = sub?.id === id && sub.status === 'ACTIVE' && readPaypalCustomId(sub.custom_id).userId === user
  if (!customer) return { paypal, card: false }
  try {
    const { stripe } = await import('@/lib/stripe')
    const { stripeSubscriptionKeepsAccess } = await import('../billing/subscriptionAccess')
    const subscriptions = await stripe.subscriptions.list({ customer, status: 'all', limit: 100 })
    const card = subscriptions.has_more || subscriptions.data.some(s =>
      stripeSubscriptionKeepsAccess(s.status) && (!s.metadata?.supabase_user_id || s.metadata.supabase_user_id === user))
    return { paypal, card }
  } catch { return { paypal, card: true } }
}

// The deterministic event ID joins a pair for support without exposing either ID.
export async function alertPair(db: PaymentDb, paypal: string, stripe: string) {
  if (!paypal?.trim() || !stripe?.trim()) return
  await insertEvent(db, 'paypal', 'pair:' + paypal + ':' + stripe,
    'paypal_stripe_duplicado_0101', null, { refund_due: true, review: 'manual' })
}

export async function scanPairs(db: PaymentDb) {
  for (let start = 0; ; start += 100) {
    const rows = await db.from('profiles').select('id,paypal_subscription_id,stripe_subscription_id')
      .not('paypal_subscription_id', 'is', null).not('stripe_subscription_id', 'is', null)
      .order('id').range(start, start + 99)
    if (rows.error || !rows.data) throw paymentError('paypal_pair_scan_failed')
    for (const row of rows.data) {
      const id = row.paypal_subscription_id
      if (!id?.trim() || !row.stripe_subscription_id?.trim()) continue
      const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(id))
      if (sub?.id === id && sub?.status === 'ACTIVE' && readPaypalCustomId(sub.custom_id).userId === row.id)
        await alertPair(db, id, row.stripe_subscription_id)
    }
    if (rows.data.length < 100) return
  }
}

// Only stop a second PayPal subscription issued here. A stale notification for
// a previously delivered sale must not cancel the subscription that won.
export async function stopSecond(db: PaymentDb, id: string, eventId: string, paymentId?: string) {
  const terms = await readEvent(db, 'paypal', 'terms:' + id)
  if (!terms?.user_id || terms.metadata.subscription !== id) return false
  const result = await db.from('profiles').select('paypal_subscription_id').eq('id', terms.user_id).single()
  if (result.error || !result.data) throw paymentError('paypal_duplicate_lookup_failed')
  const first = result.data.paypal_subscription_id
  if (!first || first === id) return false
  if (paymentId && await readEvent(db, 'paypal', 'success:' + paymentId)) return true
  const path = '/v1/billing/subscriptions/' + encodeURIComponent(id)
  const other = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(first))
  if (!other || other.id !== first || other.status !== 'ACTIVE' || readPaypalCustomId(other.custom_id).userId !== terms.user_id) return false
  const sub = await paypalFetch(path)
  if (sub?.id !== id || sub.custom_id !== terms.metadata.customId || sub.plan_id !== terms.metadata.planId ||
      readPaypalCustomId(sub.custom_id).userId !== terms.user_id) throw paymentError('paypal_duplicate_mismatch')
  await insertEvent(db, 'paypal', 'conflict:' + id, 'two_active_subscriptions', terms.user_id,
    { subscription_ref: id, other_ref: first, event_id: eventId, refund_due: true, cancel_state: 'pending' })
  try {
    await finishCancellation(db, id)
  } catch {
    await insertEvent(db, 'paypal', 'stop-failed:' + id, 'paypal_cancel_review', terms.user_id,
      { subscription_ref: id, refund_due: true, cancellation_required: true })
  }
  return true
}

// The original conflict is the durable retry queue. Never cancel a subscription
// that has since become the account's own, or clear the job on an ambiguous POST.
async function finishCancellation(db: PaymentDb, id: string) {
  const job = await readEvent(db, 'paypal', 'conflict:' + id)
  if (!job?.user_id || job.metadata.cancel_state !== 'pending' || job.metadata.subscription_ref !== id) return
  const terms = await readEvent(db, 'paypal', 'terms:' + id)
  const profile = await db.from('profiles').select('paypal_subscription_id').eq('id', job.user_id).single()
  if (terms?.user_id !== job.user_id || profile.error || !profile.data || profile.data.paypal_subscription_id === id)
    throw paymentError('paypal_duplicate_owner_changed')
  const path = '/v1/billing/subscriptions/' + encodeURIComponent(id)
  let sub = await paypalFetch(path)
  if (sub?.id !== id || sub.custom_id !== terms.metadata.customId || sub.plan_id !== terms.metadata.planId ||
      readPaypalCustomId(sub.custom_id).userId !== job.user_id) throw paymentError('paypal_duplicate_mismatch')
  if (['ACTIVE', 'SUSPENDED'].includes(String(sub.status))) {
    await paypalFetch(path + '/cancel', { method: 'POST', body: JSON.stringify({ reason: 'Duplicate PayPal subscription' }) })
    sub = await paypalFetch(path)
  }
  if (sub?.id !== id || !['CANCELLED', 'EXPIRED'].includes(String(sub.status))) throw paymentError('paypal_duplicate_pending')
  const done = await db.from('events').update({ metadata: { ...job.metadata, cancel_state: 'confirmed' } })
    .eq('id', job.id).eq('metadata->>cancel_state', 'pending')
  if (done.error) throw paymentError('paypal_duplicate_confirmation_failed')
}

export async function retryCancellations(db: PaymentDb) {
  const jobs = await db.from('events').select('metadata').eq('name', 'two_active_subscriptions')
    .eq('metadata->>cancel_state', 'pending').order('created_at').limit(50)
  if (jobs.error || !jobs.data) throw paymentError('paypal_duplicate_queue_failed')
  for (const job of jobs.data) {
    try { await finishCancellation(db, job.metadata.subscription_ref) }
    catch { /* The durable pending flag survives for the next sweep. */ }
  }
}
