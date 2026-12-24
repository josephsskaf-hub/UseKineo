// Server half of the continuation: writes the rest of a finished free film once, checks it and freezes it in the same private
// intent that the paid film already reads. Nothing is charged here. If anything fails, the card keeps its earlier text.
import 'server-only'
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { faixaDoRoteiroEmBlocos0912, reguaDoEscritorEmBlocos0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { maxWordsFor, minWordsFor, writerRateFor } from '@/lib/scriptWriterRate'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { parseUserScript } from '@/lib/scriptParser'
import { mesmaFalaQueORoteiro, promptComRoteiro } from '@/lib/meta95/ideiaNoEscritor'
import { FILM_COMPLETE_ENGINE, FILM_COMPLETE_INTENT_EVENT, FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'
import { createFilmCompleteIntent } from '@/lib/filmComplete/server'
import { filmQualityWriterDirection, readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import {
  CONTINUACAO_TENTATIVAS, CONTINUACAO_VERSION, conferirContinuacao, lerContinuacao, palavrasDaContinuacao, pedidoDaContinuacao, pedidoDeConserto,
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

/** Spoken words for the PAID film. The person is still on the free plan here, so the plan cannot be read from the account. */
export function faixaDaContinuacao(language: NarrationLanguage): Faixa {
  const pps = reguaDoEscritorEmBlocos0912(language)
  const blocos = pps === null ? null : faixaDoRoteiroEmBlocos0912({ segundos: FILM_COMPLETE_TARGET_SECONDS, palavrasPorSegundo: pps })
  if (blocos) return { min: blocos.min, max: Math.round(blocos.min * 1.07) }
  const r = writerRateFor(FILM_COMPLETE_ENGINE, '', language)
  return { min: minWordsFor(FILM_COMPLETE_TARGET_SECONDS, r.wordsPerSecond, r.coverage), max: maxWordsFor(FILM_COMPLETE_TARGET_SECONDS, r.wordsPerSecond, r.coverage) }
}

export async function escreverContinuacao(p: { filme: string; pedido: string; direcao: string; segundosFilme: number; language: NarrationLanguage }, io: Pick<ContinuacaoIo, 'write'>): Promise<{ texto: Continuacao | null; recusa: string | null; chamadas: number; palavras: number; faixa: Faixa }> {
  const faixa = faixaDaContinuacao(p.language)
  const pedido = pedidoDaContinuacao({ ...p, segundos: FILM_COMPLETE_TARGET_SECONDS, faixa })
  const mensagens: Mensagem[] = [{ role: 'system', content: pedido.system }, { role: 'user', content: pedido.user }]
  let lido: Continuacao | null = null, recusa: ReturnType<typeof conferirContinuacao> = 'unreadable', chamadas = 0
  while (chamadas < 3 && recusa) {
    chamadas++
    const bruto = await io.write(mensagens)
    lido = lerContinuacao(bruto)
    recusa = conferirContinuacao(lido, faixa, p.filme, p.language)
    if (recusa) mensagens.push({ role: 'assistant', content: bruto.slice(0, 6000) }, { role: 'user', content: pedidoDeConserto(lido, recusa, faixa, p.language) })
  }
  return { texto: recusa ? null : lido, recusa, chamadas, palavras: lido ? palavrasDaContinuacao(lido, p.language) : 0, faixa }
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
    r = await escreverContinuacao({ filme, pedido: intent.topic || intent.prompt, direcao: filmQualityWriterDirection(readFilmQualitySnapshot(m.source_quality)), segundosFilme, language }, io)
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
