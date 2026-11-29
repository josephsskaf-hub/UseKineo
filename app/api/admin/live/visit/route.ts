import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { readAll } from '@/lib/supabase/readAll'
import { isAdminEmail, serviceClient } from '../../_shared/db'
import { visitJourney } from '@/lib/admin/visitJourney'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export async function GET(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return new Response(null, { status: 403 })
  const uid = new URL(req.url).searchParams.get('account') ?? ''
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(uid)) return new Response(null, { status: 400 })
  const db = serviceClient()
  if (!db) return new Response(null, { status: 503 })
  const since = new Date(Date.now() - 30 * 60_000).toISOString()
  const result = await readAll(() => db.from('events')
    .select('user_id,session_id,name,path,created_at,is_bot:metadata->>is_bot,model:metadata->>model,visit_document:metadata->>visit_document')
    .eq('user_id', uid).eq('metadata->>is_bot', 'false').gte('created_at', since)
    .order('created_at', { ascending: false }), { route: '/api/admin/live/visit', table: 'events' })
  if (result.error || !result.data) return new Response(null, { status: 503 })
  const rows = result.data.map(row => ({ ...row, metadata: { model: row.model, visit_document: row.visit_document } }))
  return NextResponse.json({ journey: visitJourney(rows, uid), asOf: new Date().toISOString() }, { headers: { 'Cache-Control': 'private, no-store' } })
}
