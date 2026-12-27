import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient, isAdminEmail } from '@/app/api/admin/_shared/db'
import { QUALITY_REFUNDS_2712 } from '@/lib/qualityRefunds2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const reply = (status: number, body: Record<string, unknown> = {}) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET() {
  if (!QUALITY_REFUNDS_2712) return reply(404)
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || !isAdminEmail(user.email)) return reply(403)
    const db = serviceClient()
    if (!db) return reply(503)
    const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date())
    const [today, state] = await Promise.all([
      db.from('quality_receipts_2712').select('video_id', { count: 'exact', head: true }).eq('local_day', day),
      db.from('quality_control_2712').select('last_limit_day,paused,enabled_at').eq('singleton', true).single(),
    ])
    if (today.error || today.count === null || state.error || !state.data) return reply(503)
    return reply(200, { returned: today.count, waiting: state.data.last_limit_day === day,
      paused: state.data.paused || !(Date.parse(state.data.enabled_at ?? '') < Date.now()) })
  } catch { return reply(503) }
}
