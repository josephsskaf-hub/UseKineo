import { NextRequest, NextResponse } from 'next/server'
import { createClient as adminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { CHECKOUT_SESSION_PATTERN, inspectCheckoutPurchase } from '@/lib/growth/verifiedCheckoutPurchase'
import { EPISODE_REVIEW_1212, EPISODE_REVIEW_TTL } from '@/lib/growth/episodeReview1212'
import { attemptParam, attemptPattern, episodeCampaign, individual, one } from '@/lib/growth/episodeAttempt1212'
import { episodeDigest } from '@/lib/growth/episodeAttemptServer1212'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

function reply(ok = false) {
  return NextResponse.json({ ok }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
}

// Only a server-issued checkout receipt for the signed-in owner can identify this return.
// A cancellation may resume editing. It never grants credits or asserts payment.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const id = one(q, attemptParam), tier = one(q, 'tier'), billing = one(q, 'billing')
  const sid = one(q, 'session_id')
  if (!EPISODE_REVIEW_1212 || !attemptPattern.test(id) || !individual(tier, billing) ||
      (q.has('session_id') && !CHECKOUT_SESSION_PATTERN.test(sid))) return reply()
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user) return reply()
    const db = adminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } })
    const rows = await db.from('events').select('id')
      .eq('user_id', user.id).eq('name', 'checkout_started').eq('path', '/api/stripe/checkout')
      .gte('created_at', new Date(Date.now() - EPISODE_REVIEW_TTL).toISOString())
      .contains('metadata', { episode_attempt_hash: episodeDigest(id), intent_campaign: episodeCampaign,
        tier, billing, ...(sid ? { stripe_session_id: sid } : {}) }).limit(2)
    if (rows.error || rows.data?.length !== 1) return reply()
    if (sid) {
      const session = await stripe.checkout.sessions.retrieve(sid, {}, { timeout: 5000, maxNetworkRetries: 0 })
      if (session.mode !== 'subscription' || inspectCheckoutPurchase(session, sid, user.id).state !== 'verified') return reply()
    }
    return reply(true)
  } catch { return reply() }
}
