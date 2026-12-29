import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { moderate, reports } from '@/lib/admin/contentReports'
import { uuid } from '@/lib/safety/report'

export const dynamic = 'force-dynamic'
const fail = (status: number) => NextResponse.json({ ok: false }, { status })

async function handle(req?: Request) {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user) return fail(401)
    if (!isAdminEmail(user.email)) return fail(403)
    const db = serviceClient()
    if (!db) return fail(503)
    if (!req) {
      const open = (await reports(db)).filter(r => !r.closed).length
      return NextResponse.json({ open }, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    const origin = req.headers.get('origin')
    if ((origin && origin !== new URL(req.url).origin) || !req.headers.get('content-type')?.startsWith('application/json')) return fail(403)
    const body = await req.json().catch(() => null)
    if (body?.confirm !== true || typeof body.reason !== 'string' || !body.reason.trim() || body.reason.length > 500
      || typeof body.target !== 'string' || !uuid.test(body.target) || typeof body.action !== 'string') return fail(400)
    if (!await moderate(db, user.id, body.action, body.target, body.reason.trim())) return fail(409)
    return NextResponse.json({ ok: true })
  } catch { return fail(503) }
}

export function GET() { return handle() }
export function POST(req: Request) { return handle(req) }
