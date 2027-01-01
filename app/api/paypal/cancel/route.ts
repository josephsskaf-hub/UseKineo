import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { paypalAdminClient, paypalFetch, readPaypalCustomId } from '@/lib/paypal'
import { revokePaypalSubscription } from '@/lib/payments/paypal'

export async function POST(req: NextRequest) {
  const failure = (status: number) => NextResponse.json({ ok: false }, { status })
  if (req.headers.get('origin') !== req.nextUrl.origin || req.headers.get('x-kineo-action') !== 'cancel-paypal') return failure(403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (!user || error) return failure(401)
  try {
    const db = paypalAdminClient()
    const result = await db.from('profiles').select('paypal_subscription_id').eq('id', user.id).single()
    const id = result.data?.paypal_subscription_id
    if (result.error || !id) return failure(409)
    const path = '/v1/billing/subscriptions/' + encodeURIComponent(id)
    const subscription = await paypalFetch(path)
    if (!subscription || subscription.id !== id || readPaypalCustomId(subscription?.custom_id).userId !== user.id) return failure(409)
    if (['ACTIVE', 'SUSPENDED'].includes(String(subscription.status))) {
      await paypalFetch(path + '/cancel', { method: 'POST', body: JSON.stringify({ reason: 'Cancelled from Kineo Account' }) })
    } else if (!['CANCELLED', 'EXPIRED'].includes(String(subscription.status))) return failure(409)
    const ended = await revokePaypalSubscription(db, id, 'account:' + id)
    if (ended === false) return failure(503)
    return NextResponse.json({ ok: true })
  } catch { return failure(503) }
}
