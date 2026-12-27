import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { QUALITY_REFUNDS_2712, qualityWindowOpen2712 } from '@/lib/qualityRefunds2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const reply = (status: number, refunds: { videoId: string; credits: number }[] = []) =>
  NextResponse.json({ refunds }, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie, X-Kineo-Owner, X-Kineo-Film' } })

export async function GET(request: Request) {
  if (!QUALITY_REFUNDS_2712) return reply(200)
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (!user || error) return reply(401)
    if (request.headers.get('X-Kineo-Owner') !== user.id) return reply(403)
    const db = serviceClient()
    if (!db) return reply(503)
    const control = await db.from('quality_control_2712').select('paused,enabled_at').eq('singleton', true).single()
    if (control.error || !control.data) return reply(503)
    if (!qualityWindowOpen2712(control.data)) return reply(200)
    const film = request.headers.get('X-Kineo-Film')
    if (film !== null && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(film)) return reply(400)
    const receipts = db.from('quality_receipts_2712').select('video_id,credits').eq('user_id', user.id)
    const now = Date.now()
    // No filme, mantenha o comprovante. No saldo, mostre só o último nos 14 dias corridos.
    const scope = film === null
      ? receipts.gte('returned_at', new Date(now - 14 * 86400000).toISOString())
        .lte('returned_at', new Date(now).toISOString())
      : receipts.eq('video_id', film)
    const rows = await scope.order('returned_at', { ascending: false }).order('slot', { ascending: false }).limit(1)
    if (rows.error || !rows.data) return reply(503)
    return reply(200, rows.data.map(r => ({ videoId: r.video_id, credits: r.credits })))
  } catch { return reply(503) }
}
