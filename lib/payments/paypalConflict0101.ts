import { paypalFetch, readPaypalCustomId } from '../paypal'
import { insertEvent, readEvent, paymentError, type PaymentDb } from './alternative'

type Review = { id: string; user_id: string | null; metadata: Record<string, unknown> }

async function remind(row: Review) {
  const { alertFounderOnce } = await import('@/lib/founderAlert')
  await alertFounderOnce({
    kind: 'paypal_review', stripeSessionId: row.id + ':' + new Date(Date.now()).toISOString().slice(0, 10),
    subject: 'PayPal payment needs review', path: '/admin/paying',
    text: ['Review delivery and billing before taking action.', 'https://www.usekineo.com/admin/paying#' + row.id,
      'Account ' + (row.user_id ?? 'unknown'), JSON.stringify(row.metadata)].join('\n'),
  })
}

export async function review(db: PaymentDb, key: string, reason: string, user: string | null, details: Record<string, unknown>) {
  const ref = 'review:' + key
  const changed_at = new Date(Date.now()).toISOString()
  await insertEvent(db, 'paypal', ref, 'paypal_review', user, { ...details, reason, changed_at, state: 'pending' })
  let row = await readEvent(db, 'paypal', ref)
  if (!row) throw paymentError('paypal_review_missing')
  // One daily reminder per sale. Preserve earlier findings if another event arrives.
  const previous = row.metadata
  const reasons = (previous.reasons as string[] | undefined) ?? [String(previous.reason)]
  if (!reasons.includes(reason) && !(reason === 'dispute_open' && reasons.includes('dispute_resolved'))) {
    const metadata = { ...previous, ...details, reason, changed_at, reasons: [...reasons, reason], state: 'pending' }
    const result = await db.from('events').update({ user_id: user ?? row.user_id, metadata })
      .eq('id', row.id).eq('metadata->>reason', previous.reason).eq('metadata->>state', previous.state)
    if (result.error) throw paymentError('paypal_review_update_failed')
    row = await readEvent(db, 'paypal', ref)
    if (!row || !(row.metadata.reasons as string[] | undefined)?.includes(reason)) throw paymentError('paypal_review_retry')
  }
  if (row.metadata.state === 'pending') await remind(row)
}

// Keyset pagination keeps later rows reachable while earlier ones are resolved.
export async function eachPage(query: () => any, visit: (row: any) => Promise<void>) {
  let cursor = '', failures = 0
  for (;;) {
    const page = query().order('id').limit(50)
    const { data, error } = await (cursor ? page.gt('id', cursor) : page)
    if (error || !data) throw paymentError('paypal_queue_unavailable')
    for (const row of data) {
      try { await visit(row) } catch { failures++ }
      cursor = row.id
    }
    if (data.length < 50) break
  }
  if (failures) throw paymentError('paypal_queue_incomplete')
}

export const pending = (db: PaymentDb) => db.from('events').select('id,user_id,metadata,created_at')
  .eq('name', 'paypal_review').eq('metadata->>state', 'pending')

export const reminders = (db: PaymentDb) => eachPage(() => pending(db), async row => {
  if (row.metadata.reason === 'verify_sale' && Date.now() - Date.parse(row.created_at) < 300000) return
  await remind(row)
})

// An interrupted writer is never replayed by the sweep.
export async function interruptedGrants(db: PaymentDb) {
  await eachPage(() => db.from('events').select('id,user_id,metadata,created_at').eq('name', 'alternative_payment_grant')
    .eq('metadata->>provider', 'paypal').in('metadata->>state', ['applying', 'granted'])
    .lt('created_at', new Date(Date.now() - 300000).toISOString()), async row => {
    const id = row.metadata.payment_id
    if (id?.startsWith('sale:') && !await readEvent(db, 'paypal', 'success:' + id) &&
        !await readEvent(db, 'paypal', 'reversal:' + id))
      await review(db, id, 'check_delivery', row.user_id, { payment_id: id, grant_state: row.metadata.state })
  })
}

export async function scanPairs(db: PaymentDb) {
  await eachPage(() => db.from('profiles').select('id,paypal_subscription_id,stripe_subscription_id,dodo_subscription_id,plan_expires_at')
    .not('paypal_subscription_id', 'is', null), async row => {
    const id = row.paypal_subscription_id
    if (!id?.trim()) return
    if (Date.parse(row.plan_expires_at) <= Date.now() && await readEvent(db, 'paypal', 'ended:' + id))
      await (await import('./paypal')).endPlan(db, id, row.id, row.plan_expires_at)
    const stripe = row.stripe_subscription_id?.trim()
    const terms = stripe && await readEvent(db, 'paypal', 'terms:' + id)
    const card = stripe && !(terms?.user_id === row.id && terms.metadata.stripeAtCheckout === stripe)
    const other = (card && stripe) || row.dodo_subscription_id?.trim()
    if (!other) return
    const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(id))
    if (!sub || sub.id !== id || sub.status !== 'ACTIVE' || readPaypalCustomId(sub.custom_id).userId !== row.id) return
    await insertEvent(db, 'paypal', 'pair:' + id + ':' + other,
      card ? 'paypal_stripe_duplicado_0101' : 'paypal_dodo_duplicado_0101', null, { review: 'manual' })
    const last = await db.from('events').select('metadata').eq('user_id', row.id)
      .in('name', ['payment_success', 'subscription_invoice_paid']).eq('metadata->>paypal_subscription_id', id)
      .order('metadata->>paid_at', { ascending: false }).limit(1)
    if (last.error) throw paymentError('paypal_pair_sale_lookup')
    const payment = last.data?.[0]?.metadata?.payment_id
    await review(db, payment ?? 'pair:' + id, 'two_subscriptions', row.id,
      { payment_id: payment, subscription: id, other, rail: card ? 'stripe' : 'dodo', delivered: !!payment })
  })
}
