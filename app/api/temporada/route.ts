import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// TEMPORADA-2612 (T1) — abre a escrita da temporada e devolve o número dela (POST); mostra o que já nasceu (GET). A escrita corre depois da resposta, por até dois minutos
// (lib/temporada2612/nascer). Não filma, não cobra.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { writeServerEvent } from '@/lib/serverEvents'
import { depoisDaResposta } from '@/lib/posResposta'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { filmePiloto2612 } from '@/lib/temporada2612/filmeDela'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { IDEIA_MAX, IDEIA_MIN, lerEscolhas, lerTemporada, temFamoso } from '@/lib/temporada2612/regras'
import { lerQuem } from '@/lib/temporada2612/escritor'
import { lerNascendo } from '@/lib/temporada2612/nascendo'
import { modeloDaTemporada } from '@/lib/temporada2612/modelo'
import { abrirRascunho, escreverNoServidor, lerRascunho } from '@/lib/temporada2612/nascer'

export const dynamic = 'force-dynamic'
export const maxDuration = 180

// O crivo guarda um trecho do texto quando recusa. Aqui não: o `meta` entra por cima e tira o trecho; ficam só os motivos e as notas.
const crivo = async (userId: string, text: string, language: string) => (await moderateTopic({ entry: 'generate-script', userId, text, language, meta: { text: undefined, check: 'temporada_2612' } })).ok

export async function POST(req: NextRequest) {
  const inicio = Date.now()
  const { data: { user } } = await createClient().auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!temporadaVisivel2612(user?.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!user) return NextResponse.json({ error: 'Sign in first.', reason: 'signed_out' }, { status: 401 })
  const body = await req.json().catch(() => null) as { ideia?: unknown; escolhas?: unknown; medir_escritor?: unknown } | null
  const ideia = (typeof body?.ideia === 'string' ? body.ideia : '').replace(/\s+/g, ' ').trim().slice(0, IDEIA_MAX), escolhas = lerEscolhas(body?.escolhas)
  if (ideia.length < IDEIA_MIN) return NextResponse.json({ error: 'Write your idea first.', reason: 'short_idea' }, { status: 400 })
  const recusa = (reason: string) => NextResponse.json({ error: 'We cannot write this season.', reason }, { status: 422 })
  if (decideSexualContentRefusal(ideia).refuse) return recusa('not_allowed')
  if (temFamoso(ideia)) return recusa('famous')
  if (!await crivo(user.id, ideia, escolhas.lingua)) return recusa('not_allowed')
  const db = bancoDaTemporada2612()
  // A temporada continua um filme dela: quem é o personagem, e com que visual, quem diz é o filme gravado. Sem ele não se escreve calado com outra pessoa: ela decide.
  const filme = db && escolhas.filme ? await filmePiloto2612(db, user.id, escolhas.filme) : null
  if (db && escolhas.filme && !filme) return recusa('film')
  if (filme) {
    escolhas.visual = filme.visual
    if (filme.contado && (temFamoso(filme.contado) || decideSexualContentRefusal(filme.contado).refuse || !await crivo(user.id, filme.contado, escolhas.lingua))) filme.contado = ''
  }
  const aberto = db ? await abrirRascunho(db, user.id, ideia, escolhas) : null
  if (!db || !aberto?.ok) return NextResponse.json({ error: 'We could not start this season. Try again.', reason: aberto && !aberto.ok ? aberto.motivo : 'storage' }, { status: aberto && !aberto.ok && aberto.motivo === 'too_many' ? 429 : 503 })
  // A casa escolhe quem escreve, para o júri às cegas comparar. O cliente nunca.
  const medir = contaDaCasaExata(user.email) ? lerQuem(body?.medir_escritor) : null, parada = new AbortController(), conta = user.id
  const escreve = () => escreverNoServidor({ id: aberto.id, conta, ideia, escolhas, filme, medir, inicio }, {
    db, modelo: modeloDaTemporada(parada.signal), parar: () => parada.abort(),
    passa: async (texto, lingua) => !decideSexualContentRefusal(texto).refuse && await crivo(conta, texto, lingua),
    // Só números e escolhas: o texto da pessoa e a história nunca entram no evento.
    contar: (r, pode, guardou) => writeServerEvent({ name: 'season_bible_written', userId: conta, path: '/api/temporada', metadata: { ok: r.ok && pode && guardou, saved: guardou, ...escolhas, filme: undefined, own_film: filme !== null, own_film_photo: filme?.foto ?? null, readings: r.relato.leituras, writer: r.relato.quem, writer_failures: r.relato.falhas, repair: r.relato.conserto, still_episodes: r.relato.parados,
      rewritten: r.relato.reescritos, measured: medir !== null, first_ms: r.relato.ms_do_primeiro, writer_ms: r.relato.ms_do_escritor, problems_before: r.relato.antes, problems_after: r.relato.depois, cast: r.ok ? r.temporada.elenco.length : null, ms: Date.now() - inicio } }),
  })
  // Fora da Vercel não há "depois da resposta": o servidor local continua vivo, e a escrita corre solta.
  if (!depoisDaResposta('temporada', escreve)) void escreve().catch(e => console.error('[temporada] writer:', e instanceof Error ? e.message : String(e)))
  return NextResponse.json({ rascunho: aberto.id }, { status: 202 })
}

export async function GET(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !temporadaVisivel2612(user.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const id = req.nextUrl.searchParams.get('id'), db = bancoDaTemporada2612()
  if (id !== null && !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const r = db ? await lerRascunho(db, user.id, id) : 'erro'
  if (r === 'erro') return NextResponse.json({ error: 'Try again.', reason: 'storage' }, { status: 503 })
  const guarda = { headers: { 'Cache-Control': 'private, no-store' } }
  if (!r) return NextResponse.json({ rascunho: null }, guarda)
  return NextResponse.json({ rascunho: r.id, estado: r.status, etapa: r.stage, ideia: r.idea, escolhas: lerEscolhas(r.choices), reason: r.reason,
    ...(r.status === 'ready' ? { temporada: lerTemporada(r.season, true), avisos: Array.isArray(r.notes) ? r.notes : [] } : r.status === 'writing' ? { nascendo: lerNascendo(r.season) } : {}),
    ...(contaDaCasaExata(user.email) ? { relato: r.report } : {}) }, guarda)
}
