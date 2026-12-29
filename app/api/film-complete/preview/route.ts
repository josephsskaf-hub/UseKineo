import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// The next scenes of a finished free film, for the offer on its ready screen. Text only: it never charges and never starts a film.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { filmCompleteAdmin } from '@/lib/filmComplete/server'
import { continuacaoDoFilme, escreverContinuacao, type ContinuacaoIo, type Mensagem } from '@/lib/filmComplete/continuacaoServer2412'
import { roteiroDaContinuacao } from '@/lib/filmComplete/continuacao2412'
import { CONTINUACAO_RELEASE_2412, continuacaoVisivel } from '@/lib/growth/continuacaoRelease2412'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { narrationLanguage } from '@/lib/textLanguage'
import { writeServerEvent } from '@/lib/serverEvents'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60
// The writer usually takes 20 to 30 s. A 30 s ceiling cut one in six right before the answer, and the card lost the rest of the story.
const LIMITE_MS = 52_000, CHAMADA_MS = 46_000, MINIMO_MS = 6_000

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
    const io: ContinuacaoIo = {
      now: () => Date.now(),
      write: async (messages: Mensagem[]) => {
        const sobra = LIMITE_MS - (Date.now() - inicio)
        if (sobra < MINIMO_MS) throw new Error('no_time')
        const r = await openai.chat.completions.create({ model: AI_TEXT_MODELS.storyWriter, reasoning_effort: 'low', max_completion_tokens: 6000, response_format: { type: 'json_object' }, messages }, { timeout: Math.min(CHAMADA_MS, sobra), maxRetries: 0 })
        return r.choices[0]?.message?.content?.trim() ?? ''
      },
      allowed: async (text, language) => !decideSexualContentRefusal(text).refuse && (await moderateTopic({ entry: 'generate-script', userId: user.id, text, language, meta: { film_complete: 'preview' } })).ok,
      record: async metadata => { await writeServerEvent({ name: 'film15_continuation_written', userId: user.id, path: '/api/film-complete/preview', metadata }) },
    }
    // House rehearsal: writes from a text we send, saves nothing.
    const s = casa && body?.sample && typeof body.sample === 'object' ? body.sample as Record<string, unknown> : null
    if (s) {
      const film = String(s.film ?? '').slice(0, 3000)
      const r = await escreverContinuacao({ filme: film, ideia: `${String(s.request ?? '')} ${film}`.slice(0, 1500), pedido: String(s.request ?? '').slice(0, 1500), direcao: String(s.look ?? '').slice(0, 1200), segundosFilme: Number(s.seconds) || 15, language: narrationLanguage(s.language) ?? 'en' }, io)
      return reply({ state: 'sample', ...r, script: r.texto ? roteiroDaContinuacao(r.texto) : null, ms: Date.now() - inicio })
    }
    const db = filmCompleteAdmin()
    if (!db || typeof body?.videoId !== 'string') return reply({ state: 'none' })
    return reply(await continuacaoDoFilme(db, user.id, body.videoId, io))
  } catch { return reply({ state: 'none' }) }
}
