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
    return NextResponse.json(await cache.get(() => readCountryFunnel(db)), {headers})
  } catch {
    return NextResponse.json({error:'Unavailable'}, {status:503,headers})
  }
}
