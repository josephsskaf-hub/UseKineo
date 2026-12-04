import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readCountryFunnel } from '@/lib/admin/fluxoPaisLeitura'

export const dynamic = 'force-dynamic'
const cache = createLiveCache<Awaited<ReturnType<typeof readCountryFunnel>>>(5 * 60_000)
const headers = {'Cache-Control':'private, no-store'}

export async function GET() {
  const {data:{user}} = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({error:'Forbidden'}, {status:403,headers})
  try {
    const db = serviceClient()
    if (!db) throw new Error('Unavailable')
    const start = performance.now()
    let read = false
    const snapshot = await cache.get(() => {
      read = true
      return readCountryFunnel(db)
    })
    const timing = `fluxo;dur=${(performance.now() - start).toFixed(1)};desc="${read ? 'leitura' : 'cache ou compartilhada'}"`
    return NextResponse.json(snapshot, {headers:{...headers,'Server-Timing':timing}})
  } catch {
    return NextResponse.json({error:'Unavailable'}, {status:503,headers})
  }
}
