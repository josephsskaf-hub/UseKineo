import { NextRequest, NextResponse } from 'next/server'
import { paypalAdminClient, verifyPaypalWebhook } from '../../../../lib/paypal'
import {
  paymentWasProcessed, markPaymentProcessed, readEvent, reversePayment, reportPaymentFailure, paymentError,
  type PaymentDb,
} from '../../../../lib/payments/alternative'
import {
  fetchPaypalResource, fulfillPaypalCapture, fulfillPaypalSale, revokePaypalSubscription, paypalReversalTarget,
} from '../../../../lib/payments/paypal'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function POST(req: NextRequest) {
  let db: PaymentDb | undefined
  let eventId: string | null = null
  try {
    const rawBody = await req.text()
    if (!await verifyPaypalWebhook(req.headers, rawBody)) {
      await reportPaymentFailure('paypal', null, null, paymentError('invalid_signature'))
      return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
    }
    const event = JSON.parse(rawBody)
    eventId = typeof event.id === 'string' ? event.id : null
    if (!eventId || !event.event_type) throw paymentError('paypal_event_identity_missing')
    db = paypalAdminClient()
    if (await paymentWasProcessed(db, 'paypal', eventId)) return NextResponse.json({ received: true, duplicate: true })
    const resource = event.resource ?? {}
    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        await fulfillPaypalCapture(db, String(resource.id ?? ''), eventId)
        break
      case 'PAYMENT.SALE.COMPLETED':
        await fulfillPaypalSale(db, String(resource.id ?? ''), eventId)
        break
      case 'PAYMENT.CAPTURE.REFUNDED':
      case 'PAYMENT.CAPTURE.REVERSED': {
        const capture = event.event_type === 'PAYMENT.CAPTURE.REFUNDED' ? paypalReversalTarget(resource, 'capture') : resource.id
        if (!capture) throw paymentError('paypal_capture_id_missing')
        const payment = 'capture:' + capture
        await reversePayment(db, 'paypal', payment, eventId)
        await (await import('../../../../lib/payments/paypalSubscription0101')).reviewSale(db, payment, eventId, 'refund', resource)
        break
      }
      case 'PAYMENT.SALE.REFUNDED':
        await (await import('../../../../lib/payments/paypalSubscription0101')).reverseSale(db, `sale:${paypalReversalTarget(resource, 'sale')}`, eventId)
        break
      case 'PAYMENT.SALE.REVERSED':
        if (!resource.id) throw paymentError('paypal_sale_id_missing')
        await (await import('../../../../lib/payments/paypalSubscription0101')).reverseSale(db, `sale:${resource.id}`, eventId)
        break
      case 'CUSTOMER.DISPUTE.CREATED':
      case 'CUSTOMER.DISPUTE.RESOLVED': {
        const transactions = resource.disputed_transactions
        if (!Array.isArray(transactions) || !transactions.length) throw paymentError('paypal_dispute_transaction_missing')
        const { reviewSale } = await import('../../../../lib/payments/paypalSubscription0101')
        for (const row of transactions) {
          if (!row.seller_transaction_id) throw paymentError('paypal_dispute_transaction_missing')
          await reviewSale(db, 'sale:' + row.seller_transaction_id, eventId,
            event.event_type === 'CUSTOMER.DISPUTE.RESOLVED' ? 'dispute_resolved' : 'dispute_open',
            { amount: row.gross_amount ?? resource.dispute_amount, outcome: resource.dispute_outcome?.outcome_code })
        }
        break
      }
      case 'BILLING.SUBSCRIPTION.ACTIVATED': {
        // Only a settled transaction can identify a sale. Activation never grants access.
        const id = String(resource.id ?? '')
        const terms = await readEvent(db, 'paypal', 'terms:' + id)
        if (!terms?.user_id || terms.metadata.customId !== resource.custom_id) break
        const link = await db.from('profiles').select('paypal_subscription_id,stripe_subscription_id,dodo_subscription_id').eq('id', terms.user_id).single()
        if (link.error) throw paymentError('paypal_link_lookup')
        const stripe = link.data?.stripe_subscription_id
        const other = (stripe !== terms.metadata.stripeAtCheckout && stripe) || link.data?.dodo_subscription_id || link.data?.paypal_subscription_id
        if (!other || other === id) break
        const range = new URLSearchParams({ start_time: resource.create_time, end_time: new Date(Date.now() + 1000).toISOString() })
        const history = await fetchPaypalResource('/v1/billing/subscriptions/' + encodeURIComponent(id) + '/transactions?' + range)
        for (const tx of history.transactions ?? []) {
          if (!tx.id || !['COMPLETED', 'PARTIALLY_REFUNDED'].includes(tx.status)) continue
          const key = 'sale:' + tx.id
          await (await import('../../../../lib/payments/paypalConflict0101')).review(db, key, 'two_subscriptions', terms.user_id,
            { payment_id: key, subscription: id, other, event_id: eventId, amount: tx.amount_with_breakdown?.gross_amount,
              delivered: !!await readEvent(db, 'paypal', 'success:' + key) })
        }
        break
      }
      case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':
        await (await import('../../../../lib/payments/paypalSubscription0101')).failedPayment(db, String(resource.id ?? ''), eventId)
        break
      case 'BILLING.SUBSCRIPTION.CANCELLED':
      case 'BILLING.SUBSCRIPTION.SUSPENDED':
      case 'BILLING.SUBSCRIPTION.EXPIRED':
        await revokePaypalSubscription(db, String(resource.id ?? ''), eventId)
        break
      default:
        break
    }
    await markPaymentProcessed(db, 'paypal', eventId)
    return NextResponse.json({ received: true })
  } catch (error) {
    await reportPaymentFailure('paypal', eventId, null, error, db)
    return NextResponse.json({ error: 'payment processing failed, retry' }, { status: 500 })
  }
}
