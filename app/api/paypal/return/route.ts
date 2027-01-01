import { NextRequest, NextResponse } from 'next/server'
import { paypalAdminClient, paypalFetch } from '../../../../lib/paypal'
import { fulfillPaypalCapture, fetchPaypalResource } from '../../../../lib/payments/paypal'
import { insertEvent, paymentEventId, readEvent, reportPaymentFailure, paymentError, type PaymentDb } from '../../../../lib/payments/alternative'
import { PACK_PRICE_MINOR } from '../../../../lib/checkoutPricing'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const APP_URL = 'https://www.usekineo.com'

function returned(url: string) {
  const response = NextResponse.redirect(url)
  response.cookies?.delete('kineo_pp_0101')
  return response
}

export async function GET(req: NextRequest) {
  let db: PaymentDb | undefined
  try {
    const country = req.headers?.get('x-vercel-ip-country')?.toUpperCase()
    if (country) {
      const { paypalCountryAllowed } = await import('@/lib/payments/paypalScreen0101')
      let email: string | undefined
      if (country === 'BR') {
        const { createClient } = await import('@/lib/supabase/server')
        const { data, error } = await createClient().auth.getUser()
        if (!error) email = data.user?.email
      }
      if (!paypalCountryAllowed(country, email)) return returned(APP_URL + '/pricing?paypal=unconfirmed')
    }
    const params = req.nextUrl.searchParams
    if (params.get('flow') === 'pack') {
      const orderId = params.get('token')
      if (!orderId) throw paymentError('paypal_order_id_missing')
      let order: Record<string, any> | null
      try {
        order = await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
          method: 'POST', idempotencyKey: `capture-${orderId}`, body: '{}',
        })
      } catch {
        // Read the actual order after a timeout or already-captured response.
        order = await fetchPaypalResource(`/v2/checkout/orders/${encodeURIComponent(orderId)}`)
      }
      if (order?.status !== 'COMPLETED') throw paymentError('paypal_order_not_settled')
      const captureId = order.purchase_units?.[0]?.payments?.captures?.[0]?.id
      if (!captureId) throw paymentError('paypal_capture_id_missing')
      db = paypalAdminClient()
      const outcome = await fulfillPaypalCapture(db, captureId, `return:${orderId}`)
      if (outcome === 'reversed') throw paymentError('paypal_order_reversed')
      return NextResponse.redirect(`${APP_URL}/checkout/success?success=true&pack=starter&currency=usd&amount=${PACK_PRICE_MINOR.usd}&via=paypal&pp=${paymentEventId('paypal', 'success:capture:' + captureId)}`)
    }
    if (params.get('flow') === 'sub') {
      const subId = params.get('subscription_id')
      if (!subId) throw paymentError('paypal_subscription_id_missing')
      const sub = await fetchPaypalResource(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`)
      if (sub.id !== subId) throw paymentError('paypal_subscription_mismatch')
      let ref = paymentEventId('paypal', 'terms:' + subId)
      if (params.get('screen') === '0101' || String(sub.custom_id).endsWith('|0101')) {
        db = paypalAdminClient()
        const order = await readEvent(db, 'paypal', 'terms:' + subId)
        if (!order || order.metadata.customId !== sub.custom_id || order.metadata.planId !== sub.plan_id) throw paymentError('paypal_return_mismatch')
        const { paypalMetric } = await import('@/lib/payments/paypalScreen0101')
        await paypalMetric(req, db, 'paypal_returned', order.metadata as import('@/lib/payments/paypalScreen0101').ScreenTerms)
        const { createClient } = await import('@/lib/supabase/server')
        const { data: { user } } = await createClient().auth.getUser()
        if (user && user.id === order.user_id && ['ACTIVE', 'APPROVED'].includes(sub.status) && order.metadata.film) {
          const film = order.metadata.film as Record<string, string>
          return returned(`${APP_URL}/film-complete?intent=${encodeURIComponent(film.film_complete_id)}&provider=paypal`)
        }
      } else {
        const owner = String(sub.custom_id ?? '').split('|')[0]
        if (!owner) throw paymentError('paypal_owner_missing')
        ref = paymentEventId('paypal', 'return:' + subId)
        await insertEvent(paypalAdminClient(), 'paypal', 'return:' + subId, 'paypal_return_reference', owner, { subscription: subId })
      }
      if (!['ACTIVE', 'APPROVED'].includes(sub.status)) throw paymentError('paypal_subscription_not_active')
      // No tier/amount from query parameters is trusted. Delivery follows the
      // authenticated paid SALE, independent of whether this tab stays open.
      return returned(`${APP_URL}/checkout/success?provider=paypal&pending=1&pp=${ref}`)
    }
    throw paymentError('paypal_flow_invalid')
  } catch (error) {
    await reportPaymentFailure('paypal', null, null, error, db)
    if (req.nextUrl.searchParams.get('flow') === 'sub') return NextResponse.redirect(APP_URL + '/pricing?paypal=unconfirmed')
    return NextResponse.json({ error: 'PayPal payment could not be confirmed. Please retry or contact support@usekineo.com.' }, { status: 500 })
  }
}
