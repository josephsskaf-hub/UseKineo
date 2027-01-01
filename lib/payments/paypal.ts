import {
  paypalFetch, grantPackCredits, activateSubscription,
  PAYPAL_TIER_USD, tierFromPlanId, PAYPAL_PACK, PAYPAL_PLAN_CREDITS, paypalQuotaFor, readPaypalCustomId,
} from '../paypal'
import {
  type PaymentDb, fulfillAlternativePayment, recordAlternativeOrder, requirePaymentProfile,
  paymentError, paymentWasReversed, reversePayment, updatePaymentProfile,
  GrantNotAppliedError, grantedPaypalSale, insertEvent, readEvent, paymentEventId,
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

// A timeout after applying credits must not bypass reconciliation when the
// next delivery already sees a terminal subscription. A normal cancellation
// after a checked grant is handled by the subscription lifecycle instead.
async function reconcileUnchecked(db: PaymentDb, paymentId: string, subId: string, eventId: string) {
  const sale = await grantedPaypalSale(db, paymentId)
  if (!sale?.metadata.snapshot || sale.metadata.paypal_subscription_id !== subId ||
      await readEvent(db, 'paypal', 'checked:' + paymentId)) return
  const { reverseSale } = await import('./paypalSubscription0101')
  await reverseSale(db, paymentId, eventId)
  await insertEvent(db, 'paypal', 'cancel-grant:' + paymentId, 'paypal_activation_cancelled', sale.user_id,
    { payment_id: paymentId, refund_due: true })
  await revokePaypalSubscription(db, subId, eventId)
  await closeGrant(db, paymentId)
}

export async function fulfillPaypalSale(db: PaymentDb, saleId: string, eventId: string, reconcileOnly = false) {
  if (!saleId) throw paymentError('paypal_sale_id_missing')
  const sale = await fetchPaypalResource(`/v1/payments/sale/${encodeURIComponent(saleId)}`)
  if (sale.id !== saleId) throw paymentError('paypal_sale_identity_mismatch')
  const subId = String(sale.billing_agreement_id ?? '')
  if (!subId) throw paymentError('paypal_subscription_id_missing')
  const paymentId = `sale:${saleId}`
  if (sale.state === 'partially_refunded') {
    const { reviewPartialRefund } = await import('./paypalSubscription0101')
    await reviewPartialRefund(db, paymentId, eventId)
  }
  if (['refunded', 'reversed'].includes(sale.state)) {
    const { reverseSale } = await import('./paypalSubscription0101')
    await reverseSale(db, paymentId, eventId)
    return 'reversed'
  }
  if (sale.state !== 'completed' && sale.state !== 'partially_refunded') throw paymentError('paypal_sale_not_settled')
  if (sale.amount?.currency !== 'USD' || !Number.isFinite(Number(sale.amount?.total)) || Number(sale.amount?.total) <= 0) {
    throw paymentError('paypal_sale_amount_invalid')
  }
  if (await paymentWasReversed(db, 'paypal', `subscription:${subId}`)) {
    await reconcileUnchecked(db, paymentId, subId, eventId)
    return 'reversed'
  }
  const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
  if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
  if (sub.status !== 'ACTIVE') {
    if (['CANCELLED', 'EXPIRED'].includes(sub.status)) {
      await reversePayment(db, 'paypal', `subscription:${subId}`, eventId)
      await reconcileUnchecked(db, paymentId, subId, eventId)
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
  // A failed cancellation stays a duplicate even if the winning subscription
  // ends before the next sweep. Never grant a late sale for the losing ID.
  if (screen && (await readEvent(db, 'paypal', 'conflict:' + subId))?.metadata.cancel_state) return 'duplicate'
  const profile = await requirePaymentProfile(db, userId)
  if (profile.paypal_subscription_id === subId) {
    const pair = await db.from('profiles').select('stripe_subscription_id').eq('id', userId).maybeSingle()
    if (pair.error || !pair.data) throw paymentError('paypal_pair_lookup_failed')
    if (pair.data.stripe_subscription_id) {
      await (await import('./paypalConflict0101')).alertPair(db, subId, pair.data.stripe_subscription_id)
      // Never replace the active card plan while the duplicate is under review.
      return 'duplicate'
    }
  }
  const handler = screen ? await import('./paypalSubscription0101') : null
  const cycle = handler ? await handler.verifiedCycle(db, userId, sub, sale, mapped) : null
  if (cycle && (cycle.terms.rule !== regra || !Number.isSafeInteger(cycle.terms.credits) || cycle.terms.credits <= 0))
    throw paymentError('paypal_grant_terms_invalid')
  const expected = cycle?.expected ?? mapped.priceMinor ?? Math.round(Number(PAYPAL_TIER_USD[mapped.tier][mapped.billing]) * 100)
  if (!/^\d+(\.\d{1,2})?$/.test(sale.amount.total) || valorPagoUsdMinor !== expected) throw paymentError('paypal_sale_price_mismatch')
  if ((profile.paypal_subscription_id && profile.paypal_subscription_id !== subId) ||
      (screen && profile.is_pro && profile.paypal_subscription_id !== subId)) {
    if (screen && await (await import('./paypalConflict0101')).stopSecond(db, subId, eventId, paymentId)) return 'duplicate'
    await insertEvent(db, 'paypal', 'conflict:' + paymentId, 'two_active_subscriptions', userId,
      { subscription_ref: subId, other_ref: profile.paypal_subscription_id, payment_id: paymentId, refund_due: true })
    if (screen) return 'duplicate'
    throw paymentError('paypal_subscription_changed')
  }
  if (!screen && profile.paypal_subscription_id === subId && PROTECTED_EMAILS.has(String(profile.email ?? '').toLowerCase())) return 'protected'
  const snapshot: Record<string, unknown> = {}
  const outcome = await fulfillAlternativePayment({ db, provider: 'paypal', eventId, paymentId, userId, renewal: cycle?.renewal,
    metadata: { rail: 'paypal', credit_rule: regra, ...(cycle ? { snapshot, paid_at: new Date(cycle.time).toISOString(), renewal: cycle.renewal,
        amount_paid: expected, billing_reason: cycle.renewal ? 'subscription_cycle' : 'subscription_create',
        ...(cycle.renewal ? {} : cycle.terms.film) } : {}), tier: mapped.tier, billing: mapped.billing, currency: String(sale.amount?.currency ?? '').toLowerCase(),
      amount_total: valorPagoUsdMinor,
      ...(cycle ? {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra, cycle.terms.credits),
      } : {
        credits_granted: await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra),
      }),
      paypal_subscription_id: subId, paypal_sale_id: saleId, checkout_mode: 'subscription' },
    grant: async (saveSnapshot) => {
      if (reconcileOnly) throw new GrantNotAppliedError('paypal_missing_grant')
      // Cancellation may have arrived while resolving the profile/plan.
      try {
        if (await paymentWasReversed(db, 'paypal', `subscription:${subId}`)) throw paymentError('paypal_subscription_reversed')
      } catch { throw new GrantNotAppliedError('paypal_subscription_pregrant_check_failed') }
      if (cycle) await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra, cycle.terms.credits, snapshot, saveSnapshot)
      else await activateSubscription(db, userId, mapped.tier, subId, valorPagoUsdMinor, regra)
    },
    recordOrder: () => recordAlternativeOrder(db, 'paypal_events', { id: paymentId, type: 'sub_sale' }),
  })
  if (outcome === 'granted' && cycle && handler) {
    // Repeat this check on retry if the provider was unavailable after the grant.
    const fresh = await fetchPaypalResource('/v1/billing/subscriptions/' + encodeURIComponent(subId))
    if (fresh.id !== subId || fresh.custom_id !== sub.custom_id) throw paymentError('paypal_postgrant_mismatch')
    if (fresh.status !== 'ACTIVE' || await paymentWasReversed(db, 'paypal', 'subscription:' + subId)) {
      await reconcileUnchecked(db, paymentId, subId, eventId)
      return 'reversed'
    }
    await insertEvent(db, 'paypal', 'checked:' + paymentId, 'paypal_grant_checked', userId, { payment_id: paymentId })
    await handler.afterSale(db, userId, paymentId, cycle)
    await closeGrant(db, paymentId)
  }
  return outcome
}

async function closeGrant(db: PaymentDb, paymentId: string) {
  const entry = await readEvent(db, 'paypal', 'grant:' + paymentId)
  if (entry?.metadata.paypal_check !== 'pending') return
  const result = await db.from('events').update({ metadata: { ...entry.metadata, paypal_check: 'closed' } })
    .eq('id', entry.id).eq('metadata->>state', 'granted').eq('metadata->>paypal_check', 'pending')
  if (result.error) throw paymentError('paypal_reconciliation_close_failed')
}

// Only reconcile an existing grant. Never invoke the credit writer from the sweep.
// An interrupted applying claim requires evidence of the exact profile transition.
export async function reconcilePaypalGrants(db: PaymentDb) {
  const rows = await db.from('events').select('id,user_id,metadata').eq('name', 'alternative_payment_grant')
    .eq('metadata->>paypal_check', 'pending').order('created_at').limit(100)
  if (rows.error || !rows.data) throw paymentError('paypal_grant_scan_failed')
  for (const row of rows.data) {
    const m = row.metadata, sale = m.sale, snapshot = sale?.snapshot, id = m.payment_id
    const owner = row.user_id, subId = sale?.paypal_subscription_id
    try {
      if (!owner || !subId || !sale.paypal_sale_id || id !== 'sale:' + sale.paypal_sale_id ||
          row.id !== paymentEventId('paypal', 'grant:' + id) || !['applying', 'granted'].includes(m.state) ||
          !Number.isSafeInteger(snapshot?.balance_before) || !Number.isSafeInteger(snapshot?.balance_after) ||
          !Number.isFinite(Date.parse(snapshot?.granted_at))) throw paymentError('paypal_missing_snapshot')
      if (Date.now() - Date.parse(snapshot.granted_at) < 5 * 60_000) continue
      const terms = await readEvent(db, 'paypal', 'terms:' + subId)
      const sub = await fetchPaypalResource('/v1/billing/subscriptions/' + encodeURIComponent(subId))
      if (!terms || terms.user_id !== owner || terms.metadata.subscription !== subId ||
          sub.id !== subId || sub.plan_id !== terms.metadata.planId || sub.custom_id !== terms.metadata.customId ||
          readPaypalCustomId(sub.custom_id).userId !== owner ||
          !['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED'].includes(sub.status)) throw paymentError('paypal_check_owner')
      const remote = await fetchPaypalResource('/v1/payments/sale/' + encodeURIComponent(sale.paypal_sale_id))
      if (remote.id !== sale.paypal_sale_id || remote.billing_agreement_id !== subId || remote.amount?.currency !== 'USD' ||
          Number(remote.amount.total) !== sale.amount_total / 100 ||
          !['completed', 'partially_refunded', 'refunded', 'reversed'].includes(remote.state)) throw paymentError('paypal_check_sale')
      if (m.state === 'applying') {
        const profile = await requirePaymentProfile(db, owner)
        const linked = profile.paypal_subscription_id === subId && profile.is_pro && profile.plan === sale.tier
        // A terminal webhook may already have cleared the verified link. An
        // ended event is written only after finding that subscription on this account.
        const ended = !profile.paypal_subscription_id && !profile.is_pro && profile.plan === 'free' &&
          ['CANCELLED', 'EXPIRED'].includes(sub.status) &&
          (await readEvent(db, 'paypal', 'ended:' + subId))?.user_id === owner
        if ((!linked && !ended) ||
            profile.video_credits !== snapshot.balance_after || (profile.credit_rule ?? 'filme') !== snapshot.balance_rule ||
            (snapshot.linked_before === subId && snapshot.balance_before === snapshot.balance_after))
          throw paymentError('paypal_check_ambiguous')
        const confirmed = await db.from('events').update({ metadata: { ...m, state: 'granted' } })
          .eq('id', row.id).eq('metadata->>state', 'applying').select('id').maybeSingle()
        if (confirmed.error || !confirmed.data) continue
      }
      const ref = 'sweep:' + id
      if (['refunded', 'reversed'].includes(remote.state) || await paymentWasReversed(db, 'paypal', id)) {
        await (await import('./paypalSubscription0101')).reverseSale(db, id, ref)
        await closeGrant(db, id)
      } else if (sub.status !== 'ACTIVE' || await paymentWasReversed(db, 'paypal', 'subscription:' + subId)) {
        await reconcileUnchecked(db, id, subId, ref)
        await closeGrant(db, id)
      } else {
        // The granted journal suppresses a second credit and restores the original snapshot.
        const outcome = await fulfillPaypalSale(db, sale.paypal_sale_id, ref, true)
        if (outcome !== 'granted') throw paymentError('paypal_reconciliation_pending')
      }
    } catch {
      await insertEvent(db, 'paypal', 'grant-review:' + row.id, 'paypal_grant_review', owner,
        { grant_ref: row.id, reason: 'unconfirmed_grant' })
    }
  }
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
  const stripeLink = await db.from('profiles').select('stripe_subscription_id').eq('id', data.id).maybeSingle()
  if (stripeLink.error || !stripeLink.data) throw paymentError('paypal_unlink_lookup_failed')
  const stripeId = stripeLink.data.stripe_subscription_id
  await updatePaymentProfile(db, data.id, profile => {
    if (profile.paypal_subscription_id !== subId) return { video_credits: profile.video_credits }
    const paypal_subscription_id = sub.status === 'SUSPENDED' ? subId : null
    return stripeId ? { paypal_subscription_id } : { is_pro: false, plan: 'free', paypal_subscription_id }
  }, { stripe_subscription_id: stripeId })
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
