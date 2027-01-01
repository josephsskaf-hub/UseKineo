import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { narrationLanguage, resolveNarrationLanguage } from '@/lib/textLanguage'
import { regraGravada } from '@/lib/credits/regraDaConta2701'
import { canCheckoutFilm, filmCompleteAdmin, loadFilmCompleteIntent } from '@/lib/filmComplete/server'
import { ioDaContinuacao } from '@/lib/filmComplete/continuacaoIo2912'
import { prepareSecond, secondSummary } from '@/lib/filmComplete/secondFilm0101'
import { secondEnabled, secondEligible, FOTO_SEGUNDO_FILME_0101 } from '@/lib/growth/segundoFilme0101'
import { deviceFilmSignal } from '@/lib/kling4GratisTravaServer'
import { secondScene } from '@/lib/filmComplete/fotosDaPorta2912'
import { filmeGratisPermitido, paisDoRequest } from '@/lib/freeFilmPolicy'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  const reply = (data: object, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
  try {
    if (req.headers.get('origin') !== req.nextUrl.origin || req.headers.get('sec-fetch-site') === 'cross-site' ||
        !req.headers.get('content-type')?.startsWith('application/json')) return reply({}, 403)
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || accountSuspended(user)) return reply({}, 401)
    const house = contaDaCasaExata(user.email)
    const body = await req.json()
    if (!secondEnabled(house) || body?.actor !== user.id) return reply({}, 403)
    const db = filmCompleteAdmin()
    if (!db) return reply({}, 503)
    const profile = await db.from('profiles').select('plan,has_paid,video_credits,credit_rule').eq('id', user.id).maybeSingle()
    const p = profile.data
    const rule = regraGravada(p?.credit_rule)
    if (profile.error || !p || !rule || p.has_paid !== false || p.plan !== 'free') return reply({}, 403)
    const photo = secondEnabled(house, FOTO_SEGUNDO_FILME_0101)
    if (typeof body.photo === 'string') {
      if (!photo) return reply({}, 403)
      const order = await loadFilmCompleteIntent(db, user.id, body.photo)
      if (!order || !secondSummary(order) || !canCheckoutFilm(order, user.id)) return reply({}, 404)
      return reply({ url: await secondScene(db, order) })
    }
    const idea = typeof body.idea === 'string' ? body.idea.trim() : ''
    if (!idea || idea.length > 2000) return reply({}, 400)
    const films = await db.from('videos').select('id').eq('user_id', user.id).eq('status', 'completed').limit(1)
    if (films.error || !films.data) return reply({}, 503)
    const device = !films.data.length && filmeGratisPermitido(paisDoRequest(req.headers))
      ? await deviceFilmSignal(db, user.id, user.email) : undefined
    if (!secondEligible(p.plan, p.has_paid, p.video_credits, !!films.data.length, !!device, rule)) return reply({}, 409)
    const language = resolveNarrationLanguage(narrationLanguage(body.language) ?? 'en', idea).language
    // Leave a few seconds after the writers for the last content check, the save and the lease.
    const order = await prepareSecond(db, user.id, idea, language, device, ioDaContinuacao(user.id, Date.now() - 7_000))
    if (order === 'writing') return reply({ writing: true }, 202)
    if (order === 'daily') return reply({ reason: 'daily_previews' }, 429)
    if (order === 'limit') return reply({}, 429)
    if (order === 'unsafe') return reply({ reason: 'unsafe' }, 422)
    if (!order) return reply({}, 422)
    if (!canCheckoutFilm(order, user.id)) return reply({ paid: order.id })
    return reply({ order: secondSummary(order), photo })
  } catch { return reply({}, 503) }
}
