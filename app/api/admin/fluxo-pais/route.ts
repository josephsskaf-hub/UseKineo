import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readCountryFunnel } from '@/lib/admin/fluxoPaisLeitura'
import { brasilDay } from '@/lib/admin/growthDays0612'
import { createHash } from 'node:crypto'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // rota só-GET no Next 14.2: sem isto, a leitura do banco fica guardada até a próxima publicação
export const maxDuration = 60 // acima da espera de 45 s da tela (components/admin/GrowthNumbers.tsx)
const cache = createLiveCache<Awaited<ReturnType<typeof readCountryFunnel>>>(5 * 60_000)
const growthCache = createLiveCache<Awaited<ReturnType<typeof readCountryFunnel>>>(45_000)
const headers = {'Cache-Control':'private, no-store'}
type GrowthSnapshot = Extract<Awaited<ReturnType<typeof readCountryFunnel>>, {days: unknown[]}>
// One private, bounded fallback in this server instance. A new deployment starts empty.
let lastGrowth: {scope: string; snapshot: GrowthSnapshot} | undefined
const freshnessMs = 45_000
const retentionMs = 30 * 60_000

export async function GET(request?: Request) {
  const arrival = performance.now()
  const client = createClient()
  const {data:{user}} = await client.auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({error:'Forbidden'}, {status:403,headers})
  try {
    const db = serviceClient()
    if (!db) throw new Error('Unavailable')
    const start = performance.now()
    const stages = ['auth;dur='+(start-arrival).toFixed(1)]
    let read = false
    const growth = request && new URL(request.url).searchParams.get('view') === 'growth'
    const preference = growth && request.headers?.get('X-Growth-Read')
    let scope: string | undefined
    if (preference === 'previous-or-fresh' || preference === 'fresh' || preference === 'changed') {
      // getUser above authorizes the read. This digest only restricts reuse further.
      const session = await client.auth.getSession().catch(() => null)
      const token = session?.data.session?.access_token
      if (token) scope = createHash('sha256').update(user.id).update(':').update(token).digest('hex')
    }
    const previous = lastGrowth?.snapshot
    const age = previous ? Date.now() - previous.cutoff : Infinity
    if (age > retentionMs) lastGrowth = undefined
    if (preference === 'previous-or-fresh' && scope && lastGrowth?.scope === scope && previous &&
        age >= freshnessMs && age <= retentionMs && brasilDay(previous.cutoff) === brasilDay(Date.now())) {
      return NextResponse.json({...previous, previous:true}, {headers:{...headers,'Server-Timing':stages.join(', ')+', anterior'}})
    }
    const snapshot = await (growth ? growthCache : cache).get(() => {
      read = true
      let last = performance.now()
      return growth ? readCountryFunnel(db, Date.now(), true, stage => {
        const now = performance.now()
        stages.push(stage+';dur='+(now-last).toFixed(1)); last=now
      }) : readCountryFunnel(db)
    }, preference==='changed' ? 15_000 : undefined)
    const timing = `fluxo;dur=${(performance.now() - start).toFixed(1)};desc="${read ? 'leitura' : 'cache ou compartilhada'}"`
    if (scope && snapshot.days) lastGrowth = {scope, snapshot}
    return NextResponse.json(snapshot, {headers:{...headers,'Server-Timing':[timing,...stages].join(', ')}})
  } catch {
    return NextResponse.json({error:'Unavailable'}, {status:503,headers})
  }
}
