// TEMPORADA-2612 (T1) — escreve a temporada. Não filma, não cobra, não guarda o texto: a bíblia volta para a tela da pessoa.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai'
import { openaiDireto2512 } from '@/lib/openaiDireto2512'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { pedirAoCandidato2512, type Cliente, type Corpo } from '@/lib/escritorDeJaneiro2512'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { writeServerEvent } from '@/lib/serverEvents'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { IDEIA_MAX, IDEIA_MIN, lerEscolhas, temFamoso, type Temporada } from '@/lib/temporada2612/regras'
import { escreverTemporada, lerQuem, type Modelo } from '@/lib/temporada2612/escritor'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const modelo: Modelo = async (p, ms, quem) => {
  const corpo: Corpo = { model: AI_TEXT_MODELS.writer, temperature: 0.8, max_tokens: p.tokens, response_format: { type: 'json_schema', json_schema: { name: p.nome, strict: true, schema: p.schema } },
    messages: [{ role: 'system', content: p.system }, { role: 'user', content: p.user }] }
  const r = quem === 'atual' ? await (openai as unknown as Cliente).chat.completions.create(corpo, { timeout: ms, maxRetries: 0 })
    : await pedirAoCandidato2512((openaiDireto2512() as unknown as Cliente).chat.completions, corpo, undefined, quem === 'novo' ? 'sol-low' : 'sol', ms)
  return JSON.parse((r.choices?.[0] as { message?: { content?: string } } | undefined)?.message?.content ?? 'null')
}
// O crivo guarda um trecho do texto quando recusa. Aqui não: o `meta` entra por cima e tira o trecho; ficam só os motivos e as notas.
const crivo = (userId: string, text: string, language: string) => moderateTopic({ entry: 'generate-script', userId, text, language, meta: { text: undefined, check: 'temporada_2612' } })
const falado = (t: Temporada) => [t.nome, t.resumo, t.segredo, ...t.elenco.flatMap(p => [p.papel, p.aparencia, p.roupa]), ...t.episodios.flatMap(x => [x.titulo, x.linha, x.acontece, x.fim, x.pergunta])].join('\n')

export async function POST(req: NextRequest) {
  const inicio = Date.now()
  const { data: { user } } = await createClient().auth.getUser()
  if (!temporadaVisivel2612(user?.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!user) return NextResponse.json({ error: 'Sign in first.', reason: 'signed_out' }, { status: 401 })
  const body = await req.json().catch(() => null) as { ideia?: unknown; escolhas?: unknown; medir_escritor?: unknown } | null
  const ideia = (typeof body?.ideia === 'string' ? body.ideia : '').replace(/\s+/g, ' ').trim().slice(0, IDEIA_MAX), escolhas = lerEscolhas(body?.escolhas)
  if (ideia.length < IDEIA_MIN) return NextResponse.json({ error: 'Write your idea first.', reason: 'short_idea' }, { status: 400 })
  const recusa = (reason: string) => NextResponse.json({ error: 'We cannot write this season.', reason }, { status: 422 })
  if (decideSexualContentRefusal(ideia).refuse) return recusa('not_allowed')
  if (temFamoso(ideia)) return recusa('famous')
  if (!(await crivo(user.id, ideia, escolhas.lingua)).ok) return recusa('not_allowed')
  // A casa escolhe quem escreve, para o júri às cegas comparar. O cliente nunca.
  const medir = contaDaCasaExata(user.email) ? lerQuem(body?.medir_escritor) : null
  const r = await escreverTemporada({ ideia, escolhas, modelo, inicio, medir })
  const pode = r.ok && !decideSexualContentRefusal(falado(r.temporada)).refuse && (await crivo(user.id, falado(r.temporada), escolhas.lingua)).ok
  // Só números e escolhas: o texto da pessoa e a história nunca entram no evento.
  await Promise.race([writeServerEvent({ name: 'season_bible_written', userId: user.id, path: '/api/temporada', metadata: { ok: r.ok && pode, ...escolhas, readings: r.relato.leituras, writer: r.relato.quem, repair: r.relato.conserto, measured: medir !== null, writer_ms: r.relato.ms_do_escritor, problems_before: r.relato.antes, problems_after: r.relato.depois,
    cast: r.ok ? r.temporada.elenco.length : null, ms: Date.now() - inicio } }).catch(() => false), new Promise(f => setTimeout(f, 1_500))])
  if (!r.ok) return NextResponse.json({ error: 'We could not write this season. Try again.', reason: 'writer' }, { status: 503 })
  if (!pode) return recusa('not_allowed')
  return NextResponse.json({ temporada: r.temporada, ...(medir ? { relato: r.relato } : {}), avisos: r.avisos.flatMap(p => p.episodio === undefined ? [] : [{ episodio: p.episodio, codigo: p.codigo, detalhe: p.codigo === 'nome_solto' ? p.detalhe : undefined }]) })
}
