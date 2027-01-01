import {
  paypalFetch, grantPackCredits, activateSubscription,
  PAYPAL_TIER_USD, tierFromPlanId, PAYPAL_PACK, PAYPAL_PLAN_CREDITS, paypalQuotaFor, readPaypalCustomId,
} from '../paypal'
import {
  type PaymentDb, fulfillAlternativePayment, recordAlternativeOrder, requirePaymentProfile,
  paymentError, paymentWasReversed, reversePayment, updatePaymentProfile,
  GrantNotAppliedError, insertEvent,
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

export async function fulfillPaypalSale(db: PaymentDb, saleId: string, eventId: string) {
  if (!saleId) throw paymentError('paypal_sale_id_missing')
  const sale = await fetchPaypalResource(`/v1/payments/sale/${encodeURIComponent(saleId)}`)
  if (sale.id !== saleId) throw paymentError('paypal_sale_identity_mismatch')
  const subId = String(sale.billing_agreement_id ?? '')
  if (!subId) throw paymentError('paypal_subscription_id_missing')
  const paymentId = `sale:${saleId}`
  if (sale.state === 'partially_refunded') {
    const { reviewPartialRefund } = await import('./paypalSubscription0101')
    await reviewPartialRefund(db, paymentId, eventId)
    return 'reversed'
  }
  if (['refunded', 'reversed'].includes(sale.state)) {
    const { reverseSale } = await import('./paypalSubscription0101')
    await reverseSale(db, paymentId, eventId)
    return 'reversed'
  }
  if (sale.state !== 'completed') throw paymentError('paypal_sale_not_settled')
  if (sale.amount?.currency !== 'USD' || !Number.isFinite(Number(sale.amount?.total)) || Number(sale.amount?.total) <= 0) {
    throw paymentError('paypal_sale_amount_invalid')
  }
  if (await paymentWasReversed(db, 'paypal', `subscription:${subId}`)) return 'reversed'
  const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
  if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
  if (sub.status !== 'ACTIVE') {
    if (['CANCELLED', 'EXPIRED'].includes(sub.status)) {
      await reversePayment(db, 'paypal', `subscription:${subId}`, eventId)
      return 'reversed'
    }
    throw paymentError('paypal_subscription_not_active')
  }
  const { userId, regra } = readPaypalCustomId(sub.custom_id) // KINEO-CREDITO-POR-SEGUNDO-2612 — a conta e a regra com que esta assinatura foi vendida
  if (!userId) throw paymentError('paypal_subscription_user_missing')
  const mapped = await tierFromPlanId(db, String(sub.plan_id ?? ''))
  if (!mapped || !(mapped.tier in PAYPAL_PLAN_CREDITS)) throw paymentError('paypal_plan_unmapped')
  const valorPagoUsdMinor = Math.round(Number(sale.amount?.total) * 100) // KINEO-STUDIO39-OMNI16-0812 — USD conferido acima; a cobrança do Studio de US$ 59 segue com 470
  const screen = String(sub.custom_id).endsWith('|0101')
  if (screen !== Boolean(mapped.screen)) throw paymentError('paypal_plan_source_mismatch')
  const handler = screen ? await import('./paypalSubscription0101') : null
  const cycle = handler ? await handler.verifiedCycle(db, userId, sub, sale, mapped) : null
  if (cycle && (cycle.terms.rule !== regra || !Number.isSafeInteger(cycle.terms.credits) || cycle.terms.credits <= 0))
    throw paymentError('paypal_grant_terms_invalid')
  const expected = cycle?.expected ?? mapped.priceMinor ?? Math.round(Number(PAYPAL_TIER_USD[mapped.tier][mapped.billing]) * 100)
  if (!/^\d+(\.\d{1,2})?$/.test(sale.amount.total) || valorPagoUsdMinor !== expected) throw paymentError('paypal_sale_price_mismatch')
  const profile = await requirePaymentProfile(db, userId)
  if ((profile.paypal_subscription_id && profile.paypal_subscription_id !== subId) ||
      (screen && profile.is_pro && profile.paypal_subscription_id !== subId)) {
    await insertEvent(db, 'paypal', 'conflict:' + paymentId, 'two_active_subscriptions', userId,
      { subscription_ref: subId, other_ref: profile.paypal_subscription_id, payment_id: paymentId, refund_due: true })
    throw paymentError('paypal_subscription_changed')
  }
  if (!screen && profile.paypal_subscription_id === subId && PROTECTED_EMAILS.has(String(profile.email ?? '').toLowerCase())) return 'protected'
  const outcome = await fulfillAlternativePayment({ db, provider: 'paypal', eventId, paymentId, userId, renewal: cycle?.renewal,
    metadata: { rail: 'paypal', credit_rule: regra, ...(cycle ? { paid_at: new Date(cycle.time).toISOString(), renewal: cycle.renewal,
        amount_paid: expected, billing_reason: cycle.renewal ? 'subscription_cycle' : 'subscription_create',
        ...(cycle.renewal ? {} : cycle.terms.film) } : {}), tier: mapped.tier, billing: mapped.billing, currency: String(sale.amount?.currency ?? '').toLowerCase(),
      amount_total: valorPagoUsdMinor,
      ...(cycle ? {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra, cycle.terms.credits),
      } : {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra),
      }),
      paypal_subscription_id: subId, paypal_sale_id: saleId, checkout_mode: 'subscription' },
    grant: async () => {
      // Cancellation may have arrived while resolving the profile/plan.
      try {
        if (await paymentWasReversed(db, 'paypal', `subscription:${subId}`)) throw paymentError('paypal_subscription_reversed')
      } catch { throw new GrantNotAppliedError('paypal_subscription_pregrant_check_failed') }
      if (cycle) await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra, cycle.terms.credits)
      else await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra)
    },
    recordOrder: () => recordAlternativeOrder(db, 'paypal_events', { id: paymentId, type: 'sub_sale' }),
  })
  if (outcome === 'granted' && cycle && handler) await handler.afterSale(db, userId, paymentId, cycle)
  return outcome
}

export async function revokePaypalSubscription(db: PaymentDb, subId: string, eventId: string) {
  if (!subId) throw paymentError('paypal_subscription_id_missing')
  const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
  // SUSPENDED is reversible. An old notification cannot revoke an ACTIVE
  // subscription, and resumption must not be blocked by a terminal marker.
  if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
  if (sub.status === 'ACTIVE') return false
  if (!['CANCELLED', 'SUSPENDED', 'EXPIRED'].includes(sub.status)) throw paymentError('paypal_subscription_state_unknown')
  if (sub.status !== 'SUSPENDED') await reversePayment(db, 'paypal', `subscription:${subId}`, eventId)
  const { data, error } = await db.from('profiles').select('id,email').eq('paypal_subscription_id', subId).maybeSingle()
  if (error) throw paymentError('paypal_revoke_lookup_failed', error)
  if (!data || (!String(sub.custom_id).endsWith('|0101') && PROTECTED_EMAILS.has(String(data.email ?? '').toLowerCase()))) return
  if (readPaypalCustomId(sub.custom_id).userId !== data.id) throw paymentError('paypal_cancel_owner_mismatch')
  if (sub.status !== 'SUSPENDED') await insertEvent(db, 'paypal', 'ended:' + subId, 'subscription_ended', data.id,
    { subscription_ref: subId, rail: 'paypal', status: sub.status })
  await updatePaymentProfile(db, data.id, (profile) => profile.paypal_subscription_id === subId
    ? { is_pro: false, plan: 'free', paypal_subscription_id: sub.status === 'SUSPENDED' ? subId : null } : { video_credits: profile.video_credits })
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
