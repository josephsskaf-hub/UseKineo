import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readCountryFunnel } from '@/lib/admin/fluxoPaisLeitura'

export const dynamic = 'force-dynamic'
const cache = createLiveCache<Awaited<ReturnType<typeof readCountryFunnel>>>(5 * 60_000)
const growthCache = createLiveCache<Awaited<ReturnType<typeof readCountryFunnel>>>(5 * 60_000)
const headers = {'Cache-Control':'private, no-store'}

export async function GET(request?: Request) {
  const {data:{user}} = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({error:'Forbidden'}, {status:403,headers})
  try {
    const db = serviceClient()
    if (!db) throw new Error('Unavailable')
    const start = performance.now()
    let read = false
    const growth = request && new URL(request.url).searchParams.get('view') === 'growth'
    const snapshot = await (growth ? growthCache : cache).get(() => {
      read = true
      return growth ? readCountryFunnel(db, Date.now(), true) : readCountryFunnel(db)
    })
    const timing = `fluxo;dur=${(performance.now() - start).toFixed(1)};desc="${read ? 'leitura' : 'cache ou compartilhada'}"`
    return NextResponse.json(snapshot, {headers:{...headers,'Server-Timing':timing}})
  } catch {
    return NextResponse.json({error:'Unavailable'}, {status:503,headers})
  }
}
