import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { premioDaIndicacao } from '@/lib/referralPrize2912'

export const dynamic = 'force-dynamic'

// ── Referral reward config (easy to change) ──────────────────────────────
// Credits granted to BOTH the referrer and the referred user when the
// referred user qualifies (email confirmed + first video made).
const REFERRAL_REWARD_CREDITS = 30
// Abuse cap: a referrer is only rewarded for this many successful referrals.
// When the cap is reached the referred user STILL gets their bonus; only the
// referrer's reward + count increment are skipped.
const MAX_REFERRALS_PER_USER = 20
// ─────────────────────────────────────────────────────────────────────────

// Service-role client — bypasses RLS for all reads/writes. Same pattern as
// app/api/stripe/webhook/route.ts.
function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

type Admin = ReturnType<typeof getAdminClient>

/** One referral, from the referred account's side. Every guard answers with its reason and writes nothing; the next visit of either person checks again. */
async function rewardReferral(admin: Admin, referredId: string): Promise<string> {
  const { data: me, error: meErr } = await admin
    .from('profiles')
    .select('id, referred_by, referral_reward_granted, has_paid')
    .eq('id', referredId)
    .single()
  if (meErr || !me) {
    console.error('[referral qualify] profile load error:', meErr?.code, meErr?.message)
    return 'no_profile'
  }
  if (!me.referred_by) return 'not_referred'
  if (me.referral_reward_granted === true) return 'already_granted'
  if (me.referred_by === me.id) return 'self_referral'

  const { data: referrer, error: rErr } = await admin
    .from('profiles')
    .select('id, referral_count, referred_by, created_at, has_paid')
    .eq('id', me.referred_by)
    .single()
  if (rErr || !referrer) {
    console.error('[referral qualify] referrer load error:', rErr?.code, rErr?.message)
    return 'no_referrer'
  }
  if (referrer.referred_by === me.id) return 'mutual_referral'

  // Finished videos only, on both sides.
  const films = async (id: string) => {
    const { count, error } = await admin.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', id).eq('status', 'completed')
    if (error) console.error('[referral qualify] video count error:', error.code, error.message)
    return error ? null : count ?? 0
  }
  const mine = await films(me.id)
  if (mine === null) return 'video_check_failed'
  if (mine < 1) return 'no_video'
  const theirs = await films(referrer.id)
  if (theirs === null) return 'video_check_failed'
  // While neither side has paid, the referrer needs a finished film and a 7-day-old account.
  const prize = premioDaIndicacao({ convidou: referrer, convidado: me, filmesDeQuemConvidou: theirs })
  if (prize !== 'ok') return prize

  // Claim first: only the request that flips the flag pays, so a retry or a second tab never pays twice.
  const { data: claimed, error: claimErr } = await admin
    .from('profiles')
    .update({ referral_reward_granted: true })
    .eq('id', me.id)
    .eq('referral_reward_granted', false)
    .select('id')
  if (claimErr) {
    console.error('[referral qualify] claim error:', claimErr.code, claimErr.message)
    return 'grant_failed'
  }
  if (!claimed || claimed.length === 0) return 'already_granted'

  // The balance is added in the database, never written from a value read earlier: a debit at the same moment is kept.
  const add = async (id: string) => {
    const { error } = await admin.rpc('add_video_credits', { p_user: id, p_amount: REFERRAL_REWARD_CREDITS })
    if (error) console.error('[referral qualify] credit error:', error.code, error.message)
    return !error
  }
  if (!(await add(me.id))) {
    await admin.from('profiles').update({ referral_reward_granted: false }).eq('id', me.id)
    return 'grant_failed'
  }
  // Cap reached: the referred person keeps the bonus; the referrer is not rewarded again.
  const count = referrer.referral_count ?? 0
  if (count >= MAX_REFERRALS_PER_USER) return 'granted'
  let paid = false
  for (let i = 0; i < 3 && !paid; i++) paid = await add(referrer.id)
  if (!paid) {
    console.error(`[referral qualify] referrer ${referrer.id} not credited for ${me.id}`)
    return 'granted_referred_only'
  }
  await admin.from('profiles').update({ referral_count: count + 1 }).eq('id', referrer.id)
  return 'granted'
}

// Called on navigation (fire-and-forget) by both sides: it settles the caller's own referral and the pending friends of the caller, so nobody
// depends on the other person coming back. Never 500s the user flow.
export async function POST() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ ok: false, reason: 'unauthorized' }, { status: 401 })
    const admin = getAdminClient()
    const reason = user.email_confirmed_at ? await rewardReferral(admin, user.id) : 'email_unconfirmed'

    let friends = 0
    const { data: waiting } = await admin.from('profiles').select('id').eq('referred_by', user.id).eq('referral_reward_granted', false).limit(5)
    for (const friend of waiting ?? []) {
      const { data } = await admin.auth.admin.getUserById(friend.id)
      if (data?.user?.email_confirmed_at && (await rewardReferral(admin, friend.id)).startsWith('granted')) friends++
    }
    const granted = reason.startsWith('granted')
    return NextResponse.json({ ok: granted || friends > 0, ...(granted ? { granted: true } : { reason }), ...(friends ? { friends } : {}) })
  } catch (err) {
    console.error('[referral qualify] unexpected:', err)
    return NextResponse.json({ ok: false })
  }
}
