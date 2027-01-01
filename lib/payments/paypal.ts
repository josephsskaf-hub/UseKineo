import {
  paypalFetch, grantPackCredits, activateSubscription,
  PAYPAL_TIER_USD, tierFromPlanId, PAYPAL_PACK, PAYPAL_PLAN_CREDITS, paypalQuotaFor, readPaypalCustomId,
} from '../paypal'
import {
  type PaymentDb, fulfillAlternativePayment, recordAlternativeOrder, requirePaymentProfile,
  paymentError, paymentWasReversed, reversePayment,
  insertEvent, readEvent,
} from './alternative'

const PROTECTED_EMAILS = new Set([
  'josephsskaf@gmail.com', 'josephskaf@hotmail.com', 
])

export async function fetchPaypalResource(path: string): Promise<Record<string, any>> {
  try {
    const data = await paypalFetch(path)
    if (!data) throw paymentError('paypal_resource_missing')
    return data
  } catch { throw paymentError('paypal_resource_unavailable') }
}

export async function fulfillPaypalCapture(db: PaymentDb, captureId: string, eventId: string) {
  if (!captureId) throw paymentError('paypal_capture_id_missing')
  const capture = await fetchPaypalResource(`/v2/payments/captures/${encodeURIComponent(captureId)}`)
  if (capture.id !== captureId) throw paymentError('paypal_capture_identity_mismatch')
  const paymentId = `capture:${captureId}`
  if (['REFUNDED', 'PARTIALLY_REFUNDED', 'REVERSED'].includes(capture.status)) {
    await reversePayment(db, 'paypal', paymentId, eventId)
    return 'reversed'
  }
  if (capture.status !== 'COMPLETED') throw paymentError('paypal_capture_not_settled')
  const orderId = String(capture.supplementary_data?.related_ids?.order_id ?? '')
  let userId = String(capture.custom_id ?? '')
  if (!userId && orderId) {
    const order = await fetchPaypalResource(`/v2/checkout/orders/${encodeURIComponent(orderId)}`)
    const unit = order.purchase_units?.find((p: any) => p.payments?.captures?.some((c: any) => c.id === captureId))
    userId = String(unit?.custom_id ?? '')
  }
  if (!userId) throw paymentError('paypal_capture_user_missing')
  if (capture.amount?.currency_code !== 'USD' || Number(capture.amount?.value) !== Number(PAYPAL_PACK.usd)) {
    throw paymentError('paypal_capture_amount_mismatch')
  }
  return fulfillAlternativePayment({ db, provider: 'paypal', eventId, paymentId, userId,
    metadata: { pack: 'starter', currency: 'usd', amount_total: Math.round(Number(PAYPAL_PACK.usd) * 100),
      credits_granted: PAYPAL_PACK.credits, paypal_capture_id: captureId, paypal_order_id: orderId || null },
    grant: () => grantPackCredits(db, userId, PAYPAL_PACK.credits),
    recordOrder: () => recordAlternativeOrder(db, 'paypal_events', { id: paymentId, type: 'pack_capture' }),
  })
}

// Use the calendar anniversary, clamping the last day of short months.
function paidThrough(time: number, annual: boolean) {
  const end = new Date(time), day = end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth() + (annual ? 12 : 1), 1)
  const last = new Date(end)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  end.setUTCDate(Math.min(day, last.getUTCDate()))
  return end.toISOString()
}

export async function fulfillPaypalSale(db: PaymentDb, saleId: string, eventId: string) {
  if (!saleId) throw paymentError('paypal_sale_id_missing')
  const paymentId = 'sale:' + saleId
  const key = 'review:' + paymentId
  // The webhook signature is verified before this reservation. A provider outage
  // must not lose the only reference to an undelivered payment.
  await insertEvent(db, 'paypal', key, 'paypal_review', null,
    { payment_id: paymentId, reason: 'verify_sale', state: 'pending' })
  const sale = await fetchPaypalResource('/v1/payments/sale/' + encodeURIComponent(saleId))
  if (sale.id !== saleId) throw paymentError('paypal_sale_identity_mismatch')
  let outcome
  if (['refunded', 'reversed'].includes(sale.state)) {
    await (await import('./paypalSubscription0101')).reverseSale(db, paymentId, eventId)
    outcome = 'reversed'
  } else {
    if (!['completed', 'partially_refunded'].includes(sale.state)) throw paymentError('paypal_sale_not_settled')
    outcome = await paymentWasReversed(db, 'paypal', paymentId) ? 'reversed'
      : await deliverSale(db, sale, String(sale.billing_agreement_id ?? ''), paymentId, eventId)
  }
  if (outcome === 'granted') {
    const row = await readEvent(db, 'paypal', key)
    if (row?.metadata.reason === 'verify_sale' && row.metadata.state === 'pending') {
      const result = await db.from('events').update({ metadata: { ...row.metadata, state: 'resolved', outcome } })
        .eq('id', row.id).eq('metadata->>state', 'pending').eq('metadata->>reason', 'verify_sale')
      if (result.error) throw paymentError('paypal_check_close_failed')
    }
  }
  return outcome
}

async function deliverSale(db: PaymentDb, sale: Record<string, any>, subId: string, paymentId: string, eventId: string) {
  if (!subId) {
    await (await import('./paypalConflict0101')).review(db, paymentId, 'unlinked_sale', null,
      { payment_id: paymentId, event_id: eventId, amount: sale.amount })
    return 'unlinked'
  }
  if (sale.amount?.currency !== 'USD' || !(Number(sale.amount?.total) > 0)) throw paymentError('paypal_sale_amount_invalid')
  if (sale.state === 'partially_refunded')
    await (await import('./paypalSubscription0101')).reviewSale(db, paymentId, eventId, 'partial', sale)
  const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
  if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
  if (!['ACTIVE', 'CANCELLED', 'EXPIRED', 'SUSPENDED'].includes(sub.status)) throw paymentError('paypal_subscription_not_active')
  const { userId, regra } = readPaypalCustomId(sub.custom_id) // KINEO-CREDITO-POR-SEGUNDO-2612 — a conta e a regra com que esta assinatura foi vendida
  if (!userId) throw paymentError('paypal_subscription_user_missing')
  const mapped = await tierFromPlanId(db, String(sub.plan_id ?? ''))
  if (!mapped || !(mapped.tier in PAYPAL_PLAN_CREDITS)) throw paymentError('paypal_plan_unmapped')
  const valorPagoUsdMinor = Math.round(Number(sale.amount?.total) * 100) // KINEO-STUDIO39-OMNI16-0812 — USD conferido acima; a cobrança do Studio de US$ 59 segue com 470
  const screen = String(sub.custom_id).endsWith('|0101')
  if (screen !== Boolean(mapped.screen)) throw paymentError('paypal_plan_source_mismatch')
  const prior = await readEvent(db, 'paypal', 'review:' + paymentId)
  if (prior?.metadata.reason === 'two_subscriptions' || (prior?.metadata.reasons as string[] | undefined)?.includes('two_subscriptions')) return 'duplicate'
  const profile = await requirePaymentProfile(db, userId)
  const order = screen ? await readEvent(db, 'paypal', 'terms:' + subId) : null
  const stripeAtCheckout = order?.user_id === userId && typeof order.metadata.stripeAtCheckout === 'string'
    ? order.metadata.stripeAtCheckout : null
  let expectedStripe: string | null = null
  if (screen || profile.paypal_subscription_id) {
    const pair = await db.from('profiles').select('stripe_subscription_id,dodo_subscription_id').eq('id', userId).maybeSingle()
    if (pair.error || !pair.data) throw paymentError('paypal_pair_lookup_failed')
    expectedStripe = pair.data.stripe_subscription_id ?? null
    const other = (pair.data.stripe_subscription_id !== stripeAtCheckout && pair.data.stripe_subscription_id) || pair.data.dodo_subscription_id || (profile.paypal_subscription_id !== subId &&
      (profile.paypal_subscription_id || (profile.is_pro && 'active_plan')))
    if (other) {
      await (await import('./paypalConflict0101')).review(db, paymentId, 'two_subscriptions', userId,
        { payment_id: paymentId, subscription: subId, other, amount: sale.amount, event_id: eventId,
          delivered: !!await readEvent(db, 'paypal', 'success:' + paymentId) })
      return 'duplicate'
    }
  }
  const handler = screen ? await import('./paypalSubscription0101') : null
  const cycle = handler ? await handler.verifiedCycle(db, userId, sub, sale, mapped) : null
  if (cycle && (cycle.terms.rule !== regra || !Number.isSafeInteger(cycle.terms.credits) || cycle.terms.credits <= 0))
    throw paymentError('paypal_grant_terms_invalid')
  const expected = cycle?.expected ?? mapped.priceMinor ?? Math.round(Number(PAYPAL_TIER_USD[mapped.tier][mapped.billing]) * 100)
  if (!/^\d+(\.\d{1,2})?$/.test(sale.amount.total) || valorPagoUsdMinor !== expected) throw paymentError('paypal_sale_price_mismatch')
  if (!screen && profile.paypal_subscription_id === subId && PROTECTED_EMAILS.has(String(profile.email ?? '').toLowerCase())) return 'protected'
  const time = cycle?.time ?? Date.parse(sale.create_time)
  const until = Number.isFinite(time) ? paidThrough(time, mapped.billing === 'annual') : undefined
  if (!until && sub.status !== 'ACTIVE') throw paymentError('paypal_period_unknown')
  const outcome = await fulfillAlternativePayment({ db, provider: 'paypal', eventId, paymentId, userId, renewal: cycle?.renewal,
    metadata: { rail: 'paypal', credit_rule: regra, paid_until: until, ...(cycle ? { paid_at: new Date(cycle.time).toISOString(), renewal: cycle.renewal,
        amount_paid: expected, billing_reason: cycle.renewal ? 'subscription_cycle' : 'subscription_create',
        ...(cycle.renewal ? {} : cycle.terms.film) } : {}), tier: mapped.tier, billing: mapped.billing, currency: String(sale.amount?.currency ?? '').toLowerCase(),
      amount_total: valorPagoUsdMinor,
      ...(cycle ? {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra, cycle.terms.credits),
      } : {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra),
      }),
      paypal_subscription_id: subId, paypal_sale_id: sale.id, checkout_mode: 'subscription' },
    grant: async () => {
      if (cycle) await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra, cycle.terms.credits, until, expectedStripe)
      else if (until) await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra, undefined, until)
      else await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra)
    },
    recordOrder: () => recordAlternativeOrder(db, 'paypal_events', { id: paymentId, type: 'sub_sale' }),
  })
  if (outcome === 'granted') {
    if (cycle && handler) await handler.afterSale(db, userId, paymentId, cycle)
    if (sub.status !== 'ACTIVE' || cycle) await revokePaypalSubscription(db, subId, eventId)
  }
  return outcome
}

// Restrict plan changes to the original subscription. Never write a balance.
export async function endPlan(db: PaymentDb, subId: string, userId: string, expectedEnd?: string, suspended = false) {
  const { data, error } = await db.from('profiles').select('id,stripe_subscription_id,dodo_subscription_id').eq('id', userId).eq('paypal_subscription_id', subId).maybeSingle()
  if (error) throw paymentError('paypal_link_lookup')
  if (!data) return
  const stripe = data.stripe_subscription_id, dodo = data.dodo_subscription_id
  const terms = stripe && await readEvent(db, 'paypal', 'terms:' + subId)
  const card = stripe && !(terms?.user_id === userId && terms.metadata.stripeAtCheckout === stripe)
  let other = !!(card || dodo)
  if (!other && expectedEnd) {
    const { appleSubAlive } = await import('./apple/viva')
    const apple = await db.from('apple_subscriptions').select('status,expires_at,grace_until').eq('user_id', userId)
    if (apple.error || !apple.data) throw paymentError('paypal_apple_lookup')
    other = apple.data.some(row => appleSubAlive(row, Date.now()))
  }
  const paypal_subscription_id = suspended ? subId : null
  let query = db.from('profiles').update(other ? { paypal_subscription_id, ...(card && expectedEnd ? { plan_expires_at: null } : {}) } :
    { paypal_subscription_id, is_pro: false, plan: 'free', plan_expires_at: null, cinematic_tokens: 0 })
    .eq('id', data.id).eq('paypal_subscription_id', subId)
  if (expectedEnd) query = query.eq('plan_expires_at', expectedEnd)
  query = dodo ? query.eq('dodo_subscription_id', dodo) : query.is('dodo_subscription_id', null)
  const result = await (stripe ? query.eq('stripe_subscription_id', stripe) : query.is('stripe_subscription_id', null))
    .select('id').maybeSingle()
  if (result.error || !result.data) throw paymentError('paypal_plan_change_retry')
}

export async function revokePaypalSubscription(db: PaymentDb, subId: string, eventId: string) {
  if (!subId) throw paymentError('paypal_subscription_id_missing')
  const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
  // SUSPENDED is reversible. An old notification cannot revoke an ACTIVE
  // subscription, and resumption must not be blocked by a terminal marker.
  if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
  if (sub.status === 'ACTIVE') return false
  if (!['CANCELLED', 'SUSPENDED', 'EXPIRED'].includes(sub.status)) throw paymentError('paypal_subscription_state_unknown')
  const { data, error } = await db.from('profiles').select('id,email,plan_expires_at').eq('paypal_subscription_id', subId).maybeSingle()
  if (error) throw paymentError('paypal_revoke_lookup_failed', error)
  if (!data || (!String(sub.custom_id).endsWith('|0101') && PROTECTED_EMAILS.has(String(data.email ?? '').toLowerCase()))) return
  if (readPaypalCustomId(sub.custom_id).userId !== data.id) throw paymentError('paypal_cancel_owner_mismatch')
  if (sub.status !== 'SUSPENDED') await insertEvent(db, 'paypal', 'ended:' + subId, 'subscription_ended', data.id,
    { subscription_ref: subId, rail: 'paypal', status: sub.status, event_id: eventId })
  if (!data.plan_expires_at || Date.parse(data.plan_expires_at) <= Date.now())
    await endPlan(db, subId, data.id, data.plan_expires_at, sub.status === 'SUSPENDED')
  return sub.status !== 'SUSPENDED'
}

// Refund IDs are NOT capture/sale IDs. Parse the documented related ID or
// allowlisted rel=up path; never fetch an event-supplied URL.
export function paypalReversalTarget(resource: Record<string, any>, kind: 'capture' | 'sale') {
  const related = resource.supplementary_data?.related_ids
  const direct = kind === 'capture' ? related?.capture_id : (resource.sale_id ?? related?.sale_id)
  if (typeof direct === 'string' && direct) return direct
  for (const link of resource.links ?? []) {
    if (link.rel !== 'up' || typeof link.href !== 'string') continue
    const url = new URL(link.href)
    if (!['api.paypal.com', 'api-m.paypal.com', 'api.sandbox.paypal.com', 'api-m.sandbox.paypal.com'].includes(url.hostname)) continue
    const pattern = kind === 'capture' ? /^\/v2\/payments\/captures\/([^/]+)$/ : /^\/v1\/payments\/sale\/([^/]+)$/
    const match = url.pathname.match(pattern)
    if (match) return match[1]
  }
  throw paymentError('paypal_refund_parent_missing')
}
