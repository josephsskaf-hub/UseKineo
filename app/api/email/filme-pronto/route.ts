import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import {
  EMAIL_FILME_CLICK_PATH,
  EMAIL_FILME_CLICKED_EVENT,
  EMAIL_FILME_VERSION,
  emailFilmeDestino,
  emailFilmeNaLibrary,
  emailFilmeOrigemValida, // KINEO-FILME-PRONTO-0912
  emailFilmeParaValido,
  EMAIL_FILME_REVELACAO_LIVE, // KINEO-FILME-PRONTO-0912
  videoIdValido,
} from '@/lib/growth/emailFilmePronto'

// KINEO-EMAIL-FILME-NA-PAGINA-1111 — o botão do e-mail "filme pronto" passa por aqui: conta o clique (o degrau que não
// existia: o MP4 cru não deixava rastro) e segue para a página do filme (/history?v=<id>, o filme abre tocando).
// Mesmo desenho de /api/episode-link: com sessão, direto; sem sessão, /login com o destino INTEIRO no redirect
// (o middleware de /history guarda só o caminho e perderia o ?v= — por isso não passamos por ele deslogados).
// Com assinatura válida, a entrada guarda a chave só para este filme e abre /v sem autenticar.
// Todos os destinos são locais. Sem a assinatura vale o caminho anterior.

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

/** Varredor de e-mail e prévia de link batem no link sem humano: não bloqueia, só etiqueta. */
const ROBO = /(bot|crawler|spider|slurp|preview|scanner|monitor|curl|wget|python-requests|headless|proxy|fetcher|validator)/i

export async function GET(req: NextRequest) {
  const origem = req.nextUrl.origin
  const raw = req.nextUrl.searchParams.get('v')
  const videoId = videoIdValido(raw) ? raw : null
  // Sem id válido: a lista de filmes da pessoa, que mostra o mais novo primeiro.
  // KINEO-FILME-PRONTO-0912 — de qual e-mail veio (entrega ou lembrete do cron) e a revelação do filme como destino.
  const deOnde = emailFilmeOrigemValida(req.nextUrl.searchParams.get('from'))
  const para = emailFilmeParaValido(req.nextUrl.searchParams.get('to'))
  // A chave fica só na entrada do e-mail. A página e os rastreadores veem apenas o id.
  const keys = req.nextUrl.searchParams.getAll('k')
  const key = keys.length === 1 && !deOnde && videoId ? keys[0] : null
  const access = keys.length ? await import('@/lib/growth/filmePorEmail3012') : null
  const film = access && videoId && key ? await access.filmePorEmail(videoId, key) : null
  const destino = (videoId ? (para === 'library' ? normalizeInternalRedirect(emailFilmeNaLibrary(videoId)) : normalizeInternalRedirect(emailFilmeDestino(videoId, deOnde))) : null) ?? '/history'

  let userId: string | null = null
  try {
    const { data: { user } } = await createClient().auth.getUser()
    userId = user?.id ?? null
  } catch {
    userId = null
  }

  try {
    const ua = req.headers.get('user-agent')
    await writeServerEvent({
      name: EMAIL_FILME_CLICKED_EVENT,
      userId,
      path: EMAIL_FILME_CLICK_PATH,
      sessionId: cookies().get('kineo_event_session_id')?.value ?? null,
      metadata: {
        video_id: videoId,
        signed_in: Boolean(userId),
        bot: !ua || ROBO.test(ua),
        version: EMAIL_FILME_VERSION,
        from: deOnde ?? 'delivery', // KINEO-FILME-PRONTO-0912
        ...(film ? { to: 'watch' } : para ? { to: para } : {}),
        reveal: !film && !para && EMAIL_FILME_REVELACAO_LIVE && Boolean(videoId),
      },
    })
  } catch {
    // o contador é enfeite; o caminho até o filme não é.
  }

  if (film && access && key) {
    const path = '/v/' + videoId
    const response = NextResponse.redirect(origem + path + '?ready=1', { status: 302, headers: access.PRIVATE_HEADERS })
    response.cookies.set(access.FILM_COOKIE, key, {
      path, httpOnly: true, secure: true, sameSite: 'lax', expires: new Date(film.expires),
    })
    return response
  }
  const url = userId ? `${origem}${destino}` : `${origem}/login?redirect=${encodeURIComponent(destino)}`
  if (access) return NextResponse.redirect(url, { status: 302, headers: access.PRIVATE_HEADERS })
  return NextResponse.redirect(url, 302)
}
