import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient, isAdminEmail } from '../_shared/db'
import { isInternalEmail } from '@/lib/internalAccounts'
import { countsForOnline } from '@/lib/admin/livePresence'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readAll } from '@/lib/supabase/readAll'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const headers = { 'Cache-Control': 'private, no-store' }
const route = '/api/admin/pulso'
type Row = {
  user_id: string | null
  session_id: string | null
  name: string
  path: string | null
  is_bot: string | null
  created_at: string
}
const payments = new Set(['payment_success','subscription_invoice_paid','subscription_ended','plan_switched_to_annual'])
const cache = createLiveCache<Awaited<ReturnType<typeof readPulse>>>(4_000)

// Only an aggregate and update times leave the server. No ledger, Stripe or historical
// funnel reads on the fast path. Use the same presence window and filters as /admin/live.
async function readPulse(db: NonNullable<ReturnType<typeof serviceClient>>) {
  const at = Date.now()
  const until = new Date(at).toISOString(), since = new Date(at - 5 * 60_000).toISOString()
  const [events, latest] = await Promise.all([
    readAll<Row>(() => db.from('events')
      .select('user_id,session_id,name,path,created_at,is_bot:metadata->>is_bot')
      .gte('created_at', since).lte('created_at', until).order('created_at', {ascending:false}),{route,table:'events'}),
    db.from('profiles').select('created_at').gte('created_at',since).lte('created_at',until)
      .order('created_at',{ascending:false}).limit(1),
  ])
  if (latest.error || !latest.data) throw Error('Cadastro indisponível')
  const ids = new Set<string>()
  let businessAt = Date.parse(latest.data[0]?.created_at || '') || 0
  let checkoutAt = 0
  for (const row of events.data ?? []) {
    if (row.user_id && countsForOnline(row)) ids.add(row.user_id)
    const stamp = Date.parse(row.created_at)
    if (!Number.isFinite(stamp)) continue
    if (payments.has(row.name)) businessAt = Math.max(businessAt, stamp)
    if (row.name==='checkout_started') checkoutAt = Math.max(checkoutAt, stamp)
  }
  const users = [...ids]
  let online = 0
  for (let i=0; i<users.length; i+=100) {
    const profiles = await db.from('profiles').select('email').in('id',users.slice(i,i+100))
    if (profiles.error || !profiles.data) throw Error('Presença indisponível')
    for (const person of profiles.data) if (person.email && !isInternalEmail(person.email)) online++
  }
  return { at, online, businessAt, checkoutAt }
}

export async function GET() {
  try {
    const {data:{user}} = await createClient().auth.getUser()
    if (!user || !isAdminEmail(user.email)) return NextResponse.json({error:'Forbidden'},{status:403,headers})
    const db=serviceClient()
    if (!db) throw Error('Unavailable')
    return NextResponse.json(await cache.get(()=>readPulse(db)),{headers})
  } catch {
    return NextResponse.json({error:'Unavailable'},{status:503,headers})
  }
}
