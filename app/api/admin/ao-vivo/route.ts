import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readLivePeople, type LiveSnapshot } from '@/lib/admin/livePeople'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const cache = createLiveCache<LiveSnapshot>(2000)

function reply(data: unknown, status: number) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET() {
  try {
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !isAdminEmail(user.email)) return reply(null, 403)
    const db = serviceClient()
    if (!db) return reply(null, 503)
    const snapshot = await cache.get(() => readLivePeople(db, Date.now()))
    return reply(snapshot, 200)
  } catch {
    return reply(null, 503)
  }
}
