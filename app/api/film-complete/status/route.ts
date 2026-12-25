import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { filmCompleteAdmin, filmCompleteStatus, loadFilmCompleteIntent } from '@/lib/filmComplete/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(req: NextRequest) {
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user) return reply({ state: 'unavailable', error: 'sign_in_required' }, 401)
    const db = filmCompleteAdmin()
    if (!db) return reply({ state: 'unavailable' }, 503)
    const intent = await loadFilmCompleteIntent(db, user.id, req.nextUrl.searchParams.get('intent') ?? '')
    if (!intent) return reply({ state: 'unavailable' }, 404)
    const status = await filmCompleteStatus(db, intent)
    if (status.state !== 'awaiting_payment') return reply(status)
    // Whoever left payment sees the same offer again: it needs this account's own id (first month's price) and the length of their free film.
    const { data: film } = await db.from('videos').select('duration').eq('id', intent.sourceVideoId).eq('user_id', user.id).maybeSingle()
    return reply({ ...status, actor: user.id, sourceSeconds: Number(film?.duration) > 0 ? Number(film?.duration) : null })
  } catch { return reply({ state: 'unavailable' }, 503) }
}
