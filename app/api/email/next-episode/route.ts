// ASSINANTE-VOLTA-3012 (parte 2) — o botão do e-mail do próximo episódio: GET /api/email/next-episode?v=<filme>&s=<linha guardada>&e=<episódio>&n=<número>.
// Conta o clique e leva à tela de filme com o episódio pronto, no tipo e na duração do filme anterior que o saldo paga; episódio já filmado abre o filme novo. Só lê e só preenche.
// Deslogado, a pessoa entra e volta para cá: o texto da história só aparece para a dona dela, e por isso não viaja no endereço do e-mail. Falha sempre aberta: na pior das hipóteses, a
// Library com o filme.
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import { EPISODE_CLICK, EPISODE_DOOR } from '@/lib/lifecycle/subscriberEpisode3012'
import { episodeDestination } from '@/lib/lifecycle/subscriberEpisodeServer3012'
import { writeServerEvent } from '@/lib/serverEvents'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 20

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
/** Varredor de e-mail e prévia de link batem aqui sem ninguém: não bloqueia, só etiqueta. */
const ROBO = /(bot|crawler|spider|slurp|preview|scanner|monitor|curl|wget|python-requests|headless|proxy|fetcher|validator)/i

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, origem = req.nextUrl.origin
  const uuid = (k: string): string | null => { const v = q.get(k); return v && UUID.test(v) ? v : null }
  const numero = (k: string): number | null => { const v = q.get(k) ?? ''; return /^[1-9]\d{0,2}$/.test(v) && Number(v) >= 2 ? Number(v) : null }
  const filmId = uuid('v'), row = uuid('s'), n = numero('e'), number = numero('n')

  let userId: string | null = null
  try {
    userId = (await createClient().auth.getUser()).data.user?.id ?? null
  } catch {
    userId = null
  }
  try {
    const ua = req.headers.get('user-agent')
    await writeServerEvent({
      name: EPISODE_CLICK, userId, path: EPISODE_DOOR, sessionId: cookies().get('kineo_event_session_id')?.value ?? null,
      metadata: { video_id: filmId, episode: number, opens: row && n ? 'film' : 'library', signed_in: Boolean(userId), bot: !ua || ROBO.test(ua) },
    })
  } catch {
    // O contador é enfeite; o caminho até o episódio não é.
  }

  const vai = (destino: string) => NextResponse.redirect(`${origem}${normalizeInternalRedirect(destino) ?? '/create/film'}`, 302)
  if (!userId) return vai(`/login?redirect=${encodeURIComponent(`${EPISODE_DOOR}${req.nextUrl.search}`)}`)
  if (!filmId) return vai('/library') // a versão neutra de quem só tem filme denunciado ou recolhido
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) return vai(`/library?v=${filmId}`)
    const admin = createServiceClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
    return vai(await episodeDestination({ admin, secret, userId, filmId, row: n ? row : null, n: n ?? 0, number }))
  } catch (e) {
    console.error('[email/next-episode]', e instanceof Error ? e.name : 'unknown')
    return vai(`/library?v=${filmId}`)
  }
}
