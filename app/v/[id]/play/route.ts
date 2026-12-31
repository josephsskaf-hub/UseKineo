import { NextRequest } from 'next/server'
import { FILM_COOKIE, PRIVATE_HEADERS, filmePorEmail } from '@/lib/growth/filmePorEmail3012'
import { VOLTA_EMAIL_3012 } from '@/lib/growth/emailFilmePronto2412'
import { writeServerEvent } from '@/lib/serverEvents'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

type Context = { params: { id: string } }
const empty = (status: number) => new Response(null, { status, headers: PRIVATE_HEADERS })

export async function GET(req: NextRequest, { params }: Context) {
  const film = await filmePorEmail(params.id, req.cookies.get(FILM_COOKIE)?.value)
  if (!film) return empty(404)
  const range = req.headers.get('range')
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return empty(416)
  try {
    const media = await fetch(film.url, {
      cache: 'no-store', redirect: 'error', signal: req.signal,
      headers: range ? { Range: range } : {},
    })
    if (media.status === 416) return empty(416)
    if (![200, 206].includes(media.status) || !media.body) return empty(502)
    const headers = new Headers(PRIVATE_HEADERS)
    headers.set('Content-Type', 'video/mp4')
    headers.set('Accept-Ranges', 'bytes')
    if (req.nextUrl.searchParams.get('download') === '1') {
      headers.set('Content-Disposition', 'attachment; filename="kineo-film.mp4"')
    }
    for (const name of ['content-range', 'content-length']) {
      const value = media.headers.get(name)
      if (value) headers.set(name, value)
    }
    return new Response(media.body, { status: media.status, headers })
  } catch {
    return empty(502)
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  if (req.headers.get('X-Kineo-Watched') !== '3') return empty(400)
  const film = await filmePorEmail(params.id, req.cookies.get(FILM_COOKIE)?.value)
  if (!film) return empty(404)
  await writeServerEvent({
    name: 'video_ready_email_watched', path: '/v/' + params.id,
    sessionId: params.id, dedupeMinutes: 1440,
    metadata: { video_id: params.id, version: VOLTA_EMAIL_3012, seconds: 3 },
  })
  return empty(204)
}
