import { randomUUID } from 'node:crypto'
import { paypalFetch } from '../paypal'
import { insertEvent, paymentError, readEvent, type PaymentDb } from './alternative'
import { checkPlan, type ScreenTerms } from './paypalScreen0101'

type Order = ScreenTerms & { planId: string; customId: string }
type Subscription = Record<string, unknown>
const windowMs = 3 * 60 * 60 * 1000

function approvalLink(sub: Subscription) {
  const links = sub.links as { rel: string; href: string }[]
  const url = links?.find(l => l.rel === 'approve')?.href
  if (!url || !url.startsWith('https://')) throw paymentError('paypal_approval_missing')
  return url
}

// One durable slot per account. A conditional update serializes different tabs.
// An interrupted create retries with the same PayPal-Request-Id.
export async function approval(db: PaymentDb, user: string, order: Order,
  create: (key: string) => Promise<Subscription | null>) {
  const key = 'approval:' + user
  const film = order.film?.film_complete_source_video_id ?? order.film?.film_complete_id ?? ''
  const fingerprint = JSON.stringify([order.tier, order.billing, order.customId, order.first, order.full, order.credits, film, order.stripeAtCheckout])
  await insertEvent(db, 'paypal', key, 'paypal_approval_slot', user, { version: 'new' })
  for (let attempt = 0; attempt < 12; attempt++) {
    const row = await readEvent(db, 'paypal', key)
    if (!row || row.user_id !== user) throw paymentError('paypal_slot_missing')
    const old = row.metadata
    if (Number(old.busyUntil) > Date.now()) {
      await new Promise(resolve => setTimeout(resolve, 200))
      continue
    }
    const version = randomUUID()
    const recent = Number(old.started) > Date.now() - windowMs
    if (!recent && old.creating === true) throw paymentError('paypal_checkout_in_progress')
    const resume = recent && old.creating === true
    if (resume && old.fingerprint !== fingerprint) throw paymentError('paypal_creation_unconfirmed')
    const claim = await db.from('events').update({ metadata: { ...old, version, busyUntil: Date.now() + 90000 } })
      .eq('id', row.id).eq('metadata->>version', old.version).select('id').maybeSingle()
    if (claim.error) throw paymentError('paypal_slot_failed')
    if (!claim.data) continue
    async function save(metadata: Record<string, unknown>, release: boolean) {
      const result = await db.from('events').update({ metadata: { ...metadata,
        version: release ? randomUUID() : version, busyUntil: release ? 0 : Date.now() + 90000 } })
        .eq('id', row!.id).eq('metadata->>version', version).select('id').maybeSingle()
      if (result.error || !result.data) throw paymentError('paypal_slot_lost')
    }
    let next = old
    try {
      if (typeof old.subscription === 'string') {
        const path = '/v1/billing/subscriptions/' + encodeURIComponent(old.subscription)
        const sub = await paypalFetch(path)
        if (!sub || sub.id !== old.subscription || sub.custom_id !== old.customId || sub.plan_id !== old.planId)
          throw paymentError('paypal_approval_mismatch')
        if (sub.status === 'APPROVAL_PENDING') {
          if (recent && old.fingerprint === fingerprint) {
            if (sub.plan_id !== order.planId) await checkPlan(String(sub.plan_id), order)
            return approvalLink(sub)
          }
          await paypalFetch(path + '/cancel', { method: 'POST', body: JSON.stringify({ reason: 'Checkout selection changed' }) })
          const ended = await paypalFetch(path)
          if (ended?.id !== old.subscription || ended?.status !== 'CANCELLED') throw paymentError('paypal_cancel_unconfirmed')
        } else if (!['EXPIRED', 'CANCELLED'].includes(String(sub.status))) throw paymentError('paypal_already_approved')
      }
      const request = resume ? String(old.request) : randomUUID()
      next = { started: resume ? old.started : Date.now(), request, fingerprint, creating: true }
      await save(next, false)
      const sub = await create(request)
      if (!sub || typeof sub.id !== 'string' || !sub.id) throw paymentError('paypal_subscription_missing')
      await insertEvent(db, 'paypal', 'terms:' + sub.id, 'paypal_subscription_terms', user, { ...order, subscription: sub.id })
      const terms = await readEvent(db, 'paypal', 'terms:' + sub.id)
      if (!terms || terms.user_id !== user || terms.metadata.customId !== order.customId || terms.metadata.planId !== order.planId)
        throw paymentError('paypal_terms_mismatch')
      next = { started: next.started, fingerprint, subscription: sub.id, customId: order.customId, planId: order.planId }
      return approvalLink(sub)
    } catch (error) {
      if (next === old && old.subscription) throw paymentError('paypal_checkout_in_progress')
      throw error
    } finally {
      await save(next, true)
    }
  }
  throw paymentError('paypal_checkout_in_progress')
}
