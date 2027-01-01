import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { filmCompleteAdmin, filmCompleteStatus, loadFilmCompleteIntent } from '@/lib/filmComplete/server'
import { isNonPayingAccount } from '@/lib/growth/filmReady60s'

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
    if (intent.metadata?.surface === 'second_film') {
      const { secondSummary } = await import('@/lib/filmComplete/secondFilm0101')
      const second = secondSummary(intent)
      const profile = await db.from('profiles').select('plan, has_paid').eq('id', user.id).maybeSingle()
      if (!second || profile.error || profile.data?.plan !== 'free' || profile.data.has_paid !== false) return reply({ state: 'unavailable' }, 404)
      return reply({ ...status, second, actor: user.id })
    }
    // A saved intent can outlive the source video. Use the current owner's completed file.
    const [{ data: film, error: filmError }, { data: conta }] = await Promise.all([
      db.from('videos').select('duration, title, thumbnail_url, video_url').eq('status', 'completed').eq('id', intent.sourceVideoId).eq('user_id', user.id).maybeSingle(),
      db.from('profiles').select('plan, has_paid').eq('id', user.id).maybeSingle(),
    ])
    if (!conta || !isNonPayingAccount({ plan: conta.plan, hasPaid: conta.has_paid })) return reply(status)
    if (filmError) return reply({ state: 'unavailable' }, 503)
    if (!film || typeof film.video_url !== 'string' || !film.video_url.startsWith('https://')) return reply({ state: 'unavailable' }, 404)
    return reply({ ...status, actor: user.id, sourceVideoUrl: film.video_url, sourceTitle: film.title, sourcePoster: film.thumbnail_url,
      sourceSeconds: Number(film.duration) > 0 ? Number(film.duration) : null })
  } catch { return reply({ state: 'unavailable' }, 503) }
}
