// KINEO-RESUME-1DOLAR-FIEL-2026-09-09 — o rascunho que atravessa o Stripe.
//
// O PROBLEMA QUE ISTO RESOLVE. Na versão B a pessoa escreve a ideia, escolhe o
// MOTOR e a duração, aperta Generate, bate na cota zero, vê a porta de $1, paga,
// e volta para `/studio/create?resume=card_entry`, onde o filme dispara sozinho.
// (KINEO-SEM-INICIO-AUTOMATICO-0211: não dispara mais — a tela mostra o pedido e
// espera o clique em "Start my film"; ver lib/growth/semInicioAutomatico.ts.)
// O rascunho que atravessava essa viagem guardava `prompt`, `quality` e
// `duration` — e NÃO guardava `mode` nem `aiEngine`, que são as duas variáveis
// que de fato escolhem o motor. Na volta, `mode` renascia no padrão de fábrica
// (`'fast'`). Ou seja: quem escolheu um motor cinematográfico, pagou por ele e
// voltou, recebia um filme do Kineo 1 — sem aviso, sem escolha, sem erro na
// tela. O primeiro minuto pago da casa entregava outro produto.
//
// Havia um segundo furo no mesmo lugar: a validação do `quality` restaurado era
// feita contra `QUALITY_OPTIONS`, uma lista LEGADA de três entradas
// (`basic`/`basic_ai`/`pro`). Os dois valores que o produto realmente usa hoje —
// `'fast'` e `'cinematic_ai'` — não estão nela, então o `quality` do rascunho
// era silenciosamente RECUSADO em todos os casos vivos. A validação passa a
// falar da união do tipo `Quality`, que é a verdade.
//
// POR QUE A CHAVE CONTINUA `_v1`. Existe gente com um rascunho gravado pelo
// bundle que está no ar AGORA, possivelmente dentro do Stripe neste minuto.
// Trocar a chave por `_v2` órfãaria esse rascunho justamente na volta do
// pagamento. Os campos novos são ADITIVOS: rascunho velho devolve `mode: null` e
// `engine: null`, e quem lê trata nulo como "não mexa no que já está na tela".

import { voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import { previewStyle, type PreviewStyle } from '@/lib/cinematic/previewStyle'
import { normalizeAspect, type Aspect } from '@/lib/aspect'
import { narrationLanguage, type NarrationLanguage } from '@/lib/narrationCatalog'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'

export const CHECKOUT_EDITOR_RETURN_1112_MODE = 'public' as 'off' | 'public'
export const CHECKOUT_EDITOR_RETURN_1112 = CHECKOUT_EDITOR_RETURN_1112_MODE === 'public'

export const CARD_ENTRY_DRAFT_KEY = 'kineo_studio_draft_v1'
export const CARD_ENTRY_DRAFT_TTL_MS = 45 * 60 * 1000

export type DraftQuality = 'fast' | 'basic' | 'basic_ai' | 'pro' | 'cinematic_ai'
export type DraftMode = 'fast' | 'cinematic_ai' | 'cinematic' | 'creator'
export type DraftEngine =
  | 'seedance' | 'kling' | 'veo' | 'sora' | 'hollywood' | 'h3' | 'h3max' | 'omni' | 's25' // KINEO-H3MAX-2026-10-13

// Espelham as uniões `Quality` / `GenerationMode` / o estado `aiEngine` do
// GenerateClient. São listas em valor porque `typeof` não sobrevive ao runtime:
// o rascunho vem do sessionStorage, que é `unknown` até ser conferido.
const DRAFT_QUALITIES: readonly DraftQuality[] = ['fast', 'basic', 'basic_ai', 'pro', 'cinematic_ai']
const DRAFT_MODES: readonly DraftMode[] = ['fast', 'cinematic_ai', 'cinematic', 'creator']
const DRAFT_ENGINES: readonly DraftEngine[] = ['seedance', 'sora', 'hollywood', 'h3', 'h3max', 'omni', 's25'] // KINEO-H3MAX-2026-10-13 · KINEO-MOTORES-SAEM-0511: rascunho velho em Kling 2.5/Veo volta sem motor (cai no padrão)
// KINEO-SEM-INICIO-AUTOMATICO-0211 — a duração restaurada é EXATAMENTE a escolhida: 15 (Seedance curto) e 30 (estrada
// hollywood) também voltam. Antes eram recusados aqui e a tela renascia no padrão dela — trocar a escolha por um chute.
const DRAFT_DURATIONS: readonly number[] = [15, 30, 35, 45, 60, 90]

export interface CardEntryDraft {
  prompt: string
  quality: DraftQuality | null
  duration: number | null
  mode: DraftMode | null
  engine: DraftEngine | null
  voice_mode?: FilmVoiceMode
  preview_style?: PreviewStyle
  script_mode?: 'ai' | 'verbatim'
  look?: FilmLook
  look_changed?: boolean
  look_source?: 'create_film'
  aspect?: Aspect
  language?: NarrationLanguage
  hd1080?: boolean
  /** `at` dentro da janela de TTL. Fora dela o rascunho é lido, mas não arma o disparo. */
  fresh: boolean
}

export function serializeCardEntryDraft(input: {
  prompt: string
  quality: string
  duration: number
  mode: string
  engine: string
  ownerId?: string
  voiceMode?: FilmVoiceMode
  previewStyle?: PreviewStyle
  scriptMode?: 'ai' | 'verbatim'
  look?: FilmLook
  look_changed?: boolean
  publicLookEntry?: boolean
  aspect?: Aspect
  language?: NarrationLanguage
  hd1080?: boolean
  at: number
}): string {
  const voice = voiceModeFields(input.voiceMode)
  return JSON.stringify({
    prompt: input.prompt,
    ...(input.ownerId ? { ownerId: input.ownerId } : {}),
    quality: input.quality,
    duration: input.duration,
    mode: input.mode,
    engine: input.engine,
    ...voice,
    ...((CHECKOUT_EDITOR_RETURN_1112 || voice.voice_mode) && input.previewStyle && previewStyle(input.previewStyle) ? { preview_style: input.previewStyle } : {}),
    ...((CHECKOUT_EDITOR_RETURN_1112 || voice.voice_mode) && input.scriptMode ? { script_mode: input.scriptMode } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 ? {
      look: input.look, look_source: input.look && input.publicLookEntry ? 'create_film' : undefined,
      ...(input.look && input.look_changed === true && { look_changed: true }),
      aspect: input.aspect, language: input.language,
      ...(input.ownerId && input.hd1080 === true ? { hd1080: true } : {}),
    } : {}),
    at: input.at,
  })
}

/**
 * Lê o rascunho gravado antes da viagem ao Stripe. Devolve `null` quando não há
 * nada utilizável (sem chave, JSON quebrado, prompt vazio) — nunca lança, porque
 * o chamador roda na volta de um pagamento e um throw ali é uma tela morta com
 * dinheiro já cobrado.
 */
export function readCardEntryDraft(raw: string | null, now: number, ownerId?: string | null, requireOwner = false): CardEntryDraft | null {
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const draft = parsed as Record<string, unknown>

  if ((requireOwner || draft.ownerId !== undefined) && (!ownerId || draft.ownerId !== ownerId)) return null
  const prompt = typeof draft.prompt === 'string' ? draft.prompt.trim() : ''
  if (!prompt) return null

  const quality = typeof draft.quality === 'string' && (DRAFT_QUALITIES as readonly string[]).includes(draft.quality)
    ? (draft.quality as DraftQuality)
    : null
  const duration = typeof draft.duration === 'number' && DRAFT_DURATIONS.includes(draft.duration)
    ? draft.duration
    : null
  const mode = typeof draft.mode === 'string' && (DRAFT_MODES as readonly string[]).includes(draft.mode)
    ? (draft.mode as DraftMode)
    : null
  const engine = typeof draft.engine === 'string' && (DRAFT_ENGINES as readonly string[]).includes(draft.engine)
    ? (draft.engine as DraftEngine)
    : null
  const fresh = typeof draft.at === 'number' && now - draft.at < CARD_ENTRY_DRAFT_TTL_MS

  const voice = voiceModeFields(draft.voice_mode)
  const scriptMode = draft.script_mode === 'verbatim' || draft.script_mode === 'ai' ? draft.script_mode : undefined
  const style = (CHECKOUT_EDITOR_RETURN_1112 || voice.voice_mode) && draft.preview_style ? previewStyle(draft.preview_style) : undefined
  const look = draft.ownerId && (draft.look === 'photoreal' || draft.look === 'animated3d' || draft.look === 'anime') ? draft.look : undefined
  const lookSource = look && draft.look_source === 'create_film' ? 'create_film' as const : undefined
  const aspect = typeof draft.aspect === 'string' && normalizeAspect(draft.aspect) === draft.aspect ? normalizeAspect(draft.aspect) : undefined
  const language = narrationLanguage(draft.language) ?? undefined
  return { prompt, quality, duration, mode, engine, fresh, ...voice,
    ...(style ? { preview_style: style } : {}),
    ...((CHECKOUT_EDITOR_RETURN_1112 || voice.voice_mode) && scriptMode ? { script_mode: scriptMode } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 && look ? { look, ...(draft.look_changed === true && { look_changed: true }) } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 && lookSource ? { look_source: lookSource } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 && aspect ? { aspect } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 && language ? { language } : {}),
    ...(CHECKOUT_EDITOR_RETURN_1112 && fresh && draft.ownerId && mode === 'cinematic_ai' && engine === 'seedance' && duration && draft.hd1080 === true ? { hd1080: true } : {}),
  }
}

/** The confirmation can offer a return without reading or displaying the script. */
export function checkoutFilmDraftSummary(raw: string | null, now: number) {
  try {
    const metadata = raw ? JSON.parse(raw) : null
    const owner = CHECKOUT_EDITOR_RETURN_1112 && typeof metadata?.ownerId === 'string' ? metadata.ownerId : undefined
    const draft = readCardEntryDraft(raw, now, owner)
    return draft?.fresh ? { engine: draft.engine, mode: draft.mode, duration: draft.duration } : null
  } catch {
    return null
  }
}
