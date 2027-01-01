import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { paypalAdminClient } from '@/lib/paypal'
import { paymentWasReversed, readEvent } from '@/lib/payments/alternative'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const reply = (paid: boolean, status = 200, paypalMonthly?: { first: number; full: number; activeUntil?: string }) => NextResponse.json({ paid, paypalMonthly },
    { status, headers: { 'Cache-Control': 'private, no-store' } })
  const ref = req.nextUrl.searchParams.get('ref')
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return reply(false, 401)
  if (!ref || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref)) return reply(false, 404)
  const db = paypalAdminClient()
  const row = await db.from('events').select('name,user_id,metadata').eq('id', ref).maybeSingle()
  if (row.error) return reply(false, 503)
  if (!row.data?.user_id) return reply(false, 404)
  let payment = row.data.metadata
  const subscription = ['paypal_subscription_terms', 'paypal_return_reference'].includes(row.data.name)
  if (!subscription && !(row.data.name === 'payment_success' && payment?.provider === 'paypal' && payment.paypal_capture_id))
    return reply(false, 404)
  if (row.data.user_id !== user.id) return reply(false, 403)
  if (subscription) {
    const sale = await db.from('events').select('metadata').eq('user_id', user.id).eq('name', 'payment_success')
      .eq('metadata->>paypal_subscription_id', payment.subscription).limit(1).maybeSingle()
    if (sale.error || !sale.data) return reply(false)
    payment = sale.data.metadata
  }
  if (payment.provider !== 'paypal' || !payment.payment_id) return reply(false)
  if (await paymentWasReversed(db, 'paypal', payment.payment_id)) return reply(false)
  if (subscription && (row.data.name === 'paypal_subscription_terms' || payment.billing === 'monthly')) {
    const { first, full, billing } = row.data.name === 'paypal_subscription_terms'
      ? row.data.metadata : { first: payment.amount_total, full: payment.amount_total, billing: payment.billing }
    if (billing !== 'monthly' || payment.currency !== 'usd' || payment.amount_total !== first ||
        !Number.isSafeInteger(first) || !Number.isSafeInteger(full) || first <= 0 || first > full) return reply(false)
    const id = row.data.metadata.subscription
    if (await readEvent(db, 'paypal', 'ended:' + id)) {
      const last = await db.from('events').select('metadata').eq('user_id', user.id)
        .in('name', ['payment_success', 'subscription_invoice_paid']).eq('metadata->>paypal_subscription_id', id)
        .order('metadata->>paid_until', { ascending: false }).limit(1).maybeSingle()
      const activeUntil = last.data?.metadata.paid_until
      if (last.error || !Number.isFinite(Date.parse(activeUntil))) return reply(false, 503)
      return reply(true, 200, { first, full, activeUntil })
    }
    return reply(true, 200, { first, full })
  }
  return reply(true)
}
