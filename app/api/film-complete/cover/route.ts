import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Independent of writing the narration. The cover is useful on the very first
// click, including on the return page where there is no player.
export async function GET(req: NextRequest) {
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  const id = req.nextUrl.searchParams.get('v')
  if (!id || !FILM_COMPLETE_UUID.test(id)) return reply({}, 404)
  try {
    const db = createClient()
    const { data: { user }, error } = await db.auth.getUser()
    if (error || !user || !portaDoFilmeAtiva(contaDaCasaExata(user.email))) return reply({}, 404)
    const { data: film, error: missing } = await db.from('videos').select('id, user_id, title, thumbnail_url, video_url, duration')
      .eq('id', id).eq('user_id', user.id).eq('status', 'completed').maybeSingle()
    if (missing || !film || film.id !== id || film.user_id !== user.id) return reply({}, 404)
    const https = (url: unknown) => typeof url === 'string' && /^https:\/\//i.test(url) ? url : null
    return reply({ id, title: film.title, poster: https(film.thumbnail_url), src: https(film.video_url), seconds: film.duration })
  } catch { return reply({}, 503) }
}
