// Server half of the continuation: writes the rest of a finished free film once, checks it and freezes it in the same private
// intent that the paid film already reads. Nothing is charged here. If anything fails, the card keeps its earlier text.
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { resolveNarrationLanguage, narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { episodeNarrationForMemory } from '@/lib/episodeMemory'
import { limparPreviaDoRoteiro, escolherTemaDoFilme } from '@/lib/pedidoCerto'
import { abrirNaTela, contaLivre, ESCRITA_MS, impressao, nascimentoAtivo, reservarCedo, situacaoDaConta } from './reservaContinuacao2912'
import { parseUserScript, stripScriptMarkers } from '@/lib/scriptParser'
import { mesmaFalaQueORoteiro, promptComRoteiro } from '@/lib/meta95/ideiaNoEscritor'
import { FILM_COMPLETE_ENGINE, FILM_COMPLETE_INTENT_EVENT, FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'
import { createFilmCompleteIntent, filmCompletePrompt, qualityFromStoredBirth } from '@/lib/filmComplete/server'
import { faixaDoEstudio } from '@/lib/filmComplete/faixaDoEstudio2412'
import { filmQualityWriterDirection, readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import {
  CONTINUACAO_TENTATIVAS, CONTINUACAO_VERSION, escolherFalas, lerContinuacao, palavrasDaContinuacao, pedidoDaContinuacao, pedidoDeConserto,
  roteiroDaContinuacao, type Continuacao, type Faixa,
} from '@/lib/filmComplete/continuacao2412'

export type Mensagem = { role: 'system' | 'user' | 'assistant'; content: string }
export interface ContinuacaoIo {
  inicio?: number
  esperaAnterior?: number
  cedo?: boolean
  now: () => number
  /** One call to the writer. Throws when the provider is down or time is over. */
  write: (messages: Mensagem[], signal?: AbortSignal) => Promise<string>
  /** The same content rules of every other writer. false = never shown and never saved. */
  allowed: (text: string, language: NarrationLanguage) => Promise<boolean>
  record: (metadata: Record<string, unknown>) => Promise<void>
}
export type ContinuacaoResposta = { state: 'ready'; scenes: string[]; seconds: number } | { state: 'writing' } | { state: 'none' }

const NADA: ContinuacaoResposta = { state: 'none' }
const texto = (v: unknown) => typeof v === 'string' ? v.trim() : ''

export async function escreverContinuacao(p: { filme: string; ideia: string; pedido: string; direcao: string; segundosFilme: number; language: NarrationLanguage }, io: Pick<ContinuacaoIo, 'write'>): Promise<{ texto: Continuacao | null; recusa: string | null; chamadas: number; palavras: number; faixa: Faixa }> {
  const faixaDe = (c: Continuacao) => faixaDoEstudio(promptComRoteiro(p.ideia, roteiroDaContinuacao(c)), p.language)
  let faixa = faixaDoEstudio(promptComRoteiro(p.ideia, p.filme), p.language)
  const pedido = pedidoDaContinuacao({ ...p, segundos: FILM_COMPLETE_TARGET_SECONDS, faixa })
  const mensagens: Mensagem[] = [{ role: 'system', content: pedido.system }, { role: 'user', content: pedido.user }]
  let texto: Continuacao | null = null, recusa: ReturnType<typeof escolherFalas>['recusa'] = 'unreadable', chamadas = 0
  while (chamadas < 3 && recusa) {
    chamadas++
    const bruto = await io.write(mensagens)
    const r = escolherFalas(lerContinuacao(bruto), faixaDe, p.filme, p.language)
    texto = r.texto; recusa = r.recusa; faixa = r.faixa ?? faixa
    if (recusa) mensagens.push({ role: 'assistant', content: bruto.slice(0, 6000) }, { role: 'user', content: pedidoDeConserto(texto, recusa, faixa, p.language) })
  }
  return { texto: recusa ? null : texto, recusa, chamadas, palavras: texto ? palavrasDaContinuacao(texto, p.language) : 0, faixa }
}
type Pedido = Parameters<typeof escreverContinuacao>[0]
function dadosDoPedido(script: string, ideia: string, topic: string, quality: unknown, segundosFilme: number, language: NarrationLanguage): Pedido {
  return { filme: parseUserScript(script).narration.trim() || script, ideia, pedido: topic || ideia,
    direcao: filmQualityWriterDirection(readFilmQualitySnapshot(quality)), segundosFilme, language }
}

// The only path from a writer reply to a storable script, for both timings.
async function preparar(p: Pedido, io: ContinuacaoIo) {
  const { language } = p
  let calls = 0, letters = 0, output = 0
  let r: Awaited<ReturnType<typeof escreverContinuacao>> | null = null, motivo: string | null = null
  try {
    r = await escreverContinuacao(p, { write: async messages => {
      calls++
      letters += messages.reduce((n, m) => n + Array.from(m.content).length, 0)
      const answer = await io.write(messages)
      output += Array.from(answer).length
      return answer
    } })
    motivo = r.recusa
  } catch { motivo = 'writer_unavailable' }
  const roteiro = r?.texto ? roteiroDaContinuacao(r.texto) : ''
  const pedido = roteiro ? promptComRoteiro(p.ideia, roteiro) : ''
  if (roteiro && (pedido.length > 12000 || !mesmaFalaQueORoteiro(pedido, roteiro))) motivo = 'prompt_changes_the_voice'
  if (roteiro && !motivo && !await io.allowed(roteiro, language)) motivo = 'not_allowed'
  const cenas = !motivo && r?.texto ? r.texto.next.map(c => c.say) : []
  return { motivo, cenas, pedido: cenas.length ? pedido : '', calls, letters, output,
    words: r?.palavras ?? null, words_min: r?.faixa.min ?? null, words_max: r?.faixa.max ?? null }
}
type Preparada = Awaited<ReturnType<typeof preparar>>

export async function anteciparContinuacao(db: SupabaseClient, user: string, gen: string, response: Record<string, unknown>, tema: unknown, io: ContinuacaoIo) {
  const duration = Number(response.duration)
  if (!io.cedo || response.generationId !== gen || response.quality !== 'cinematic_ai' ||
      !(duration > 0 && duration < FILM_COMPLETE_TARGET_SECONDS) || response.motivo === 'conteudo' ||
      !Array.isArray(response.fal_request_ids) || !response.fal_request_ids.some(id => texto(id))) return
  const script = episodeNarrationForMemory(stripScriptMarkers(texto(response.voiceover_script)))
  if (!script || !await contaLivre(db, user) || !await nascimentoAtivo(db, user, gen)) return
  const original = texto(response.prompt)
  const topic = escolherTemaDoFilme({ candidatos: [texto(tema).slice(0, 1000), limparPreviaDoRoteiro(original)], fala: script }).tema.slice(0, 1000).trim()
  const ideia = filmCompletePrompt(original, topic, script)
  if (ideia.length > 12000) return
  const quality = await qualityFromStoredBirth(db, user, gen, response)
  const language = resolveNarrationLanguage(narrationLanguage(response.language) ?? 'en', script).language
  const p = dadosDoPedido(script, ideia, topic, quality, duration, language)
  const finish = await reservarCedo(db, user, gen, io.now, impressao(script, p))
  if (!finish) return
  const inicio = io.now()
  let result: Preparada
  try {
    result = await preparar(p, io)
    if (!await contaLivre(db, user) || !await nascimentoAtivo(db, user, gen)) {
      await finish({ state: 'discarded' })
      return
    }
  } catch {
    await finish({ state: 'failed' })
    return
  }
  await finish({ state: result.pedido ? 'ready' : 'failed', result, ms: io.now() - inicio })
}

export async function continuacaoDoFilme(db: SupabaseClient, userId: string, videoId: string, io: ContinuacaoIo): Promise<ContinuacaoResposta> {
  const chegada = io.inicio ?? io.now()
  const conta = io.cedo ? await situacaoDaConta(db, userId) : null
  if (conta === 'paga') return NADA
  let cedo = conta === 'livre'
  const intent = await createFilmCompleteIntent(db, userId, videoId, 'film_ready')
  if (!intent || texto(intent.metadata.paid_session_id)) return NADA
  const m = intent.metadata
  const gen = texto(m.source_generation_id)
  // Writing ahead only adds. Everyone else still gets the scenes written on the screen.
  if (cedo && gen && !await nascimentoAtivo(db, userId, gen)) cedo = false
  const salvas = Array.isArray(m.preview_scenes) ? m.preview_scenes.map(texto).filter(Boolean) : []
  if (texto(m.dispatch_prompt)) return m.preview_version === CONTINUACAO_VERSION && salvas.length ? { state: 'ready', scenes: salvas, seconds: FILM_COMPLETE_TARGET_SECONDS } : NADA
  const language = narrationLanguage(intent.language) ?? 'en'
  if (!intent.script) return NADA
  const comecou = texto(m.preview_at)
  if (comecou && io.now() - Date.parse(comecou) < ESCRITA_MS) return { state: 'writing' }
  let tentativas = typeof m.preview_attempts === 'number' ? m.preview_attempts : 0
  if (tentativas >= CONTINUACAO_TENTATIVAS) return NADA
  const { data: video, error } = await db.from('videos').select('duration,status,script,topic,quality_mode,video_url').eq('id', videoId).eq('user_id', userId).maybeSingle()
  const segundosFilme = Math.round(Number(video?.duration))
  if (error || !(segundosFilme > 0) || segundosFilme >= FILM_COMPLETE_TARGET_SECONDS) return NADA

  const p = dadosDoPedido(intent.script, intent.prompt, intent.topic, m.source_quality, segundosFilme, language)
  let draft: Record<string, unknown> | null = null
  if (cedo && gen) {
    if (video?.status !== 'completed' || !texto(video.video_url) || video.quality_mode !== 'cinematic_ai') return NADA
    const saved = await abrirNaTela(db, userId, gen, videoId, io.now)
    if (saved === 'writing') return { state: 'writing' }
    draft = saved
  }
  const fingerprint = draft ? impressao(intent.script, p) : null
  const antecipada = fingerprint && draft?.state === 'ready' && draft.narration_hash === fingerprint.narration_hash &&
    draft.request_hash === fingerprint.request_hash && texto(video?.script) === intent.script && texto(video?.topic) === intent.topic
    ? draft.result as Preparada : null

  // A failed or superseded draft already used the first writing. Never add a
  // third round to the existing per-film allowance. An empty screen lock costs none.
  if (!antecipada && draft?.start != null) tentativas = Math.max(tentativas, 1)

  // One writer at a time, and never over a payment: every write asks for "still unpaid".
  const owner = randomUUID(), next = { ...m, preview_owner: owner, preview_at: new Date(io.now()).toISOString(), preview_attempts: tentativas + 1 }
  const minha = () => db.from('events').update({ metadata: next }).eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).is('metadata->>paid_session_id', null)
  const { data: vaga } = await (comecou ? minha().eq('metadata->>preview_at', comecou) : minha().is('metadata->>preview_at', null)).select('id').maybeSingle()
  if (!vaga) return { state: 'writing' }

  const inicio = io.now()
  const result = antecipada ?? await preparar(p, io)
  const { pedido, cenas, calls, letters, output, words, words_min, words_max } = result
  let motivo = result.motivo
  let salvou = false
  if (pedido && io.cedo) {
    const agora = await situacaoDaConta(db, userId)
    if (agora === 'paga' || (cedo && (agora !== 'livre' || (gen && !await nascimentoAtivo(db, userId, gen))))) motivo = 'paid_or_replaced'
  }
  if (pedido && !motivo) {
    const { data } = await db.from('events').update({ metadata: { ...next, dispatch_prompt: pedido, dispatch_script_mode: 'verbatim', dispatch_engine: FILM_COMPLETE_ENGINE, dispatch_seconds: FILM_COMPLETE_TARGET_SECONDS, preview_version: CONTINUACAO_VERSION, preview_scenes: cenas } })
      .eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).is('metadata->>paid_session_id', null).eq('metadata->>preview_owner', owner).select('id').maybeSingle()
    salvou = data?.id === intent.id
    if (!salvou) motivo = 'paid_or_replaced'
  }
  const fim = io.now()
  const anterior = draft?.result as Preparada | undefined
  await io.record({ version: CONTINUACAO_VERSION, film_complete_id: intent.id, source_video_id: videoId, ok: salvou,
    reason: motivo, attempt: tentativas + 1, calls, letters, output, words, words_min, words_max, language,
    early_calls: anterior?.calls ?? 0, early_letters: anterior?.letters ?? 0, early_output: anterior?.output ?? 0,
    ms: antecipada ? draft?.ms : fim - inicio, early: salvou && !!antecipada, wait_seconds: (fim - chegada + (io.esperaAnterior ?? 0)) / 1000 })
  return salvou ? { state: 'ready', scenes: cenas, seconds: FILM_COMPLETE_TARGET_SECONDS } : NADA
}
