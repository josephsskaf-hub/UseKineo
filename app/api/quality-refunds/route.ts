import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { QUALITY_REFUNDS_2712 } from '@/lib/qualityRefunds2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const reply = (status: number, refunds: { videoId: string; credits: number }[] = []) =>
  NextResponse.json({ refunds }, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie, X-Kineo-Owner' } })

export async function GET(request: Request) {
  if (!QUALITY_REFUNDS_2712) return reply(200)
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (!user || error) return reply(401)
    if (request.headers.get('X-Kineo-Owner') !== user.id) return reply(403)
    const db = serviceClient()
    if (!db) return reply(503)
    const rows = await db.from('quality_receipts_2712')
      .select('video_id,credits').eq('user_id', user.id)
      .order('returned_at', { ascending: false }).order('slot', { ascending: false })
    if (rows.error || !rows.data) return reply(503)
    return reply(200, rows.data.map(r => ({ videoId: r.video_id, credits: r.credits })))
  } catch { return reply(503) }
}
