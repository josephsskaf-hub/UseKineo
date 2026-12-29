import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// The next scenes of a finished free film, for the offer on its ready screen. Text only: it never charges and never starts a film.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { filmCompleteAdmin } from '@/lib/filmComplete/server'
import { continuacaoDoFilme, escreverContinuacao } from '@/lib/filmComplete/continuacaoServer2412'
import { roteiroDaContinuacao } from '@/lib/filmComplete/continuacao2412'
import { CONTINUACAO_RELEASE_2412, continuacaoVisivel, continuacaoCedoAtiva } from '@/lib/growth/continuacaoRelease2412'
import { narrationLanguage } from '@/lib/textLanguage'
import { ioDaContinuacao } from '@/lib/filmComplete/continuacaoIo2912'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { isLikelyBot } from '@/lib/requestIdentity'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60
export async function POST(req: NextRequest) {
  const inicio = Date.now()
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  try {
    const origin = req.headers.get('origin')
    if (origin && origin !== req.nextUrl.origin) return reply({ state: 'none' }, 403)
    const { data: { user }, error } = await createClient().auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (error || !user) return reply({ state: 'none' }, 401)
    const casa = isDryRunAccount(user.email)
    if (!continuacaoVisivel(CONTINUACAO_RELEASE_2412, casa)) return reply({ state: 'none' })
    const body = await req.json().catch(() => null) as Record<string, unknown> | null
    const io = ioDaContinuacao(user.id, inicio)
    // House rehearsal: writes from a text we send, saves nothing.
    const s = casa && body?.sample && typeof body.sample === 'object' ? body.sample as Record<string, unknown> : null
    if (s) {
      const film = String(s.film ?? '').slice(0, 3000)
      const r = await escreverContinuacao({ filme: film, ideia: `${String(s.request ?? '')} ${film}`.slice(0, 1500), pedido: String(s.request ?? '').slice(0, 1500), direcao: String(s.look ?? '').slice(0, 1200), segundosFilme: Number(s.seconds) || 15, language: narrationLanguage(s.language) ?? 'en' }, io)
      return reply({ state: 'sample', ...r, script: r.texto ? roteiroDaContinuacao(r.texto) : null, ms: Date.now() - inicio })
    }
    const db = filmCompleteAdmin()
    if (!db || typeof body?.videoId !== 'string') return reply({ state: 'none' })
    io.cedo = continuacaoCedoAtiva(contaDaCasaExata(user.email))
    if (io.cedo && isLikelyBot(req.headers.get('user-agent'))) return reply({ state: 'none' })
    io.esperaAnterior = typeof body.waitMs === 'number' && body.waitMs >= 0 && body.waitMs <= 180000 ? body.waitMs : 0
    const result = await continuacaoDoFilme(db, user.id, body.videoId, io)
    // A dead background worker loses its lease at 70 s. Keep one poll beyond it.
    return reply(io.cedo && result.state === 'writing' ? { ...result, retryUntilLeaseEnds: true } : result)
  } catch { return reply({ state: 'none' }) }
}
