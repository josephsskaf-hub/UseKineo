// Server half of the continuation: writes the rest of a finished free film once, checks it and freezes it in the same private
// intent that the paid film already reads. Nothing is charged here. If anything fails, the card keeps its earlier text.
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { imagemUtilDoMultiBloco0912, maxPalavrasDoMultiBloco0912, MULTIBLOCO_ACELERA_NATURAL_0912, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912, pisoDoEscritorEmBlocos0912, reguaDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { minCoverageFor } from '@/lib/narrationFit'
import { speechRateFor } from '@/lib/speechRate'
import { selectPersonaForScript } from '@/lib/narration/niche-mapping'
import { generoDoNarradorPedido } from '@/lib/narration/generoDoNarrador0112'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { parseUserScript } from '@/lib/scriptParser'
import { mesmaFalaQueORoteiro, promptComRoteiro } from '@/lib/meta95/ideiaNoEscritor'
import { FILM_COMPLETE_ENGINE, FILM_COMPLETE_INTENT_EVENT, FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'
import { createFilmCompleteIntent } from '@/lib/filmComplete/server'
import { filmQualityWriterDirection, readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import {
  CONTINUACAO_TENTATIVAS, CONTINUACAO_VERSION, escolherFalas, lerContinuacao, palavrasDaContinuacao, pedidoDaContinuacao, pedidoDeConserto,
  roteiroDaContinuacao, type Continuacao, type Faixa,
} from '@/lib/filmComplete/continuacao2412'

export type Mensagem = { role: 'system' | 'user' | 'assistant'; content: string }
export interface ContinuacaoIo {
  now: () => number
  /** One call to the writer. Throws when the provider is down or time is over. */
  write: (messages: Mensagem[]) => Promise<string>
  /** The same content rules of every other writer. false = never shown and never saved. */
  allowed: (text: string, language: NarrationLanguage) => Promise<boolean>
  record: (metadata: Record<string, unknown>) => Promise<void>
}
export type ContinuacaoResposta = { state: 'ready'; scenes: string[]; seconds: number } | { state: 'writing' } | { state: 'none' }

const NADA: ContinuacaoResposta = { state: 'none' }
/** Longer free films leave too little to add. */
export const FILME_CURTO_MAX_S = 20
const ESCRITA_MS = 70_000
const texto = (v: unknown) => typeof v === 'string' ? v.trim() : ''

/** The words the studio accepts for this exact request, read with its own rulers: under the floor it says the voice is too short, over the
 * ceiling the end of the voice would be cut. The person is still on the free plan here, so the plan cannot be read from the account. */
export function faixaDoEstudio(pedido: string, language: NarrationLanguage): Faixa {
  const segundos = FILM_COMPLETE_TARGET_SECONDS, speed = parseUserScript(pedido).speed
  const persona = (() => { try { return selectPersonaForScript(pedido, undefined, 'cinematic', language, generoDoNarradorPedido(pedido)) } catch { return null } })()
  const fala = speechRateFor({ family: 'classic', speed, language, voice: persona?.voice, personaSpeed: persona?.defaultSpeed }).wordsPerSecond
  const chao = Math.ceil(segundos * minCoverageFor(segundos) * fala - 1e-9)
  const blocos = reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: persona?.defaultSpeed, speed, language })
  const teto = blocos === null ? null : maxPalavrasDoMultiBloco0912({ segundos, palavrasPorSegundo: blocos })
  if (teto !== null) return { min: Math.min(teto, Math.max(chao, pisoDoEscritorEmBlocos0912({ segundos, language }) ?? 0)), max: teto }
  const imagem = (imagemUtilDoMultiBloco0912({ segundos }) ?? segundos) - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912
  return { min: chao, max: Math.max(chao, Math.floor(imagem * fala * MULTIBLOCO_ACELERA_NATURAL_0912)) }
}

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
export async function continuacaoDoFilme(db: SupabaseClient, userId: string, videoId: string, io: ContinuacaoIo): Promise<ContinuacaoResposta> {
  const intent = await createFilmCompleteIntent(db, userId, videoId, 'film_ready')
  if (!intent || texto(intent.metadata.paid_session_id)) return NADA
  const m = intent.metadata
  const salvas = Array.isArray(m.preview_scenes) ? m.preview_scenes.map(texto).filter(Boolean) : []
  if (texto(m.dispatch_prompt)) return m.preview_version === CONTINUACAO_VERSION && salvas.length ? { state: 'ready', scenes: salvas, seconds: FILM_COMPLETE_TARGET_SECONDS } : NADA
  const language = narrationLanguage(intent.language) ?? 'en'
  const filme = parseUserScript(intent.script).narration.trim() || intent.script
  if (!filme) return NADA
  const comecou = texto(m.preview_at)
  if (comecou && io.now() - Date.parse(comecou) < ESCRITA_MS) return { state: 'writing' }
  const tentativas = typeof m.preview_attempts === 'number' ? m.preview_attempts : 0
  if (tentativas >= CONTINUACAO_TENTATIVAS) return NADA
  const { data: video, error } = await db.from('videos').select('duration').eq('id', videoId).eq('user_id', userId).maybeSingle()
  const segundosFilme = Math.round(Number(video?.duration))
  if (error || !(segundosFilme > 0) || segundosFilme > FILME_CURTO_MAX_S) return NADA

  // One writer at a time, and never over a payment: every write asks for "still unpaid".
  const owner = randomUUID(), next = { ...m, preview_owner: owner, preview_at: new Date(io.now()).toISOString(), preview_attempts: tentativas + 1 }
  const minha = () => db.from('events').update({ metadata: next }).eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).is('metadata->>paid_session_id', null)
  const { data: vaga } = await (comecou ? minha().eq('metadata->>preview_at', comecou) : minha().is('metadata->>preview_at', null)).select('id').maybeSingle()
  if (!vaga) return { state: 'writing' }

  const inicio = io.now()
  let r: Awaited<ReturnType<typeof escreverContinuacao>> | null = null, motivo: string | null = null
  try {
    r = await escreverContinuacao({ filme, ideia: intent.prompt, pedido: intent.topic || intent.prompt, direcao: filmQualityWriterDirection(readFilmQualitySnapshot(m.source_quality)), segundosFilme, language }, io)
    motivo = r.recusa
  } catch { motivo = 'writer_unavailable' }
  const roteiro = r?.texto ? roteiroDaContinuacao(r.texto) : ''
  const pedido = roteiro ? promptComRoteiro(intent.prompt, roteiro) : ''
  if (roteiro && (pedido.length > 12000 || !mesmaFalaQueORoteiro(pedido, roteiro))) motivo = 'prompt_changes_the_voice'
  if (roteiro && !motivo && !await io.allowed(roteiro, language)) motivo = 'not_allowed'
  let salvou = false
  if (r?.texto && !motivo) {
    const cenas = r.texto.next.map(c => c.say)
    const { data } = await db.from('events').update({ metadata: { ...next, dispatch_prompt: pedido, dispatch_script_mode: 'verbatim', dispatch_engine: FILM_COMPLETE_ENGINE, dispatch_seconds: FILM_COMPLETE_TARGET_SECONDS, preview_version: CONTINUACAO_VERSION, preview_scenes: cenas } })
      .eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).is('metadata->>paid_session_id', null).eq('metadata->>preview_owner', owner).select('id').maybeSingle()
    salvou = data?.id === intent.id
    if (!salvou) motivo = 'paid_or_replaced'
  }
  await io.record({ version: CONTINUACAO_VERSION, film_complete_id: intent.id, source_video_id: videoId, ok: salvou, reason: motivo, attempt: tentativas + 1, calls: r?.chamadas ?? null, words: r?.palavras ?? null, words_min: r?.faixa.min ?? null, words_max: r?.faixa.max ?? null, language, ms: io.now() - inicio })
  return salvou && r?.texto ? { state: 'ready', scenes: r.texto.next.map(c => c.say), seconds: FILM_COMPLETE_TARGET_SECONDS } : NADA
}
