import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { paypalAdminClient } from '@/lib/paypal'
import { paymentWasReversed } from '@/lib/payments/alternative'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const reply = (paid: boolean, status = 200) => NextResponse.json({ paid },
    { status, headers: { 'Cache-Control': 'private, no-store' } })
  const ref = req.nextUrl.searchParams.get('ref')
  if (!ref || !/^[a-f0-9-]{36}$/.test(ref)) return reply(false, 403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return reply(false, 403)
  const db = paypalAdminClient()
  const row = await db.from('events').select('name,metadata').eq('id', ref).eq('user_id', user.id).maybeSingle()
  if (row.error) return reply(false, 503)
  if (!row.data) return reply(false, 403)
  let payment = row.data.metadata
  if (['paypal_subscription_terms', 'paypal_return_reference'].includes(row.data.name)) {
    const sale = await db.from('events').select('metadata').eq('user_id', user.id).eq('name', 'payment_success')
      .eq('metadata->>paypal_subscription_id', payment.subscription).limit(1).maybeSingle()
    if (sale.error || !sale.data) return reply(false)
    payment = sale.data.metadata
  } else if (row.data.name !== 'payment_success' || !payment.paypal_capture_id) return reply(false, 403)
  if (payment.provider !== 'paypal' || !payment.payment_id) return reply(false)
  return reply(!await paymentWasReversed(db, 'paypal', payment.payment_id))
}
