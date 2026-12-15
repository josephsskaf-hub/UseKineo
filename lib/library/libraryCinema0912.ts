// KINEO-DUELO-LIBRARY-0912 — chave de liberação e modelo puro da nova Library ("Screening Room · Luz de set").
// Nasce em 'internal' (só conta da casa exata via contaDaCasaExata) — quem já usa o site não muda nada até a CEO virar.
// Zero preço literal, zero crédito concedido, zero débito novo, zero roteiro inventado.

import { contaDaCasaExata } from '@/lib/internalAccounts'
import { engineLabelFor } from '@/lib/engineLabel'
import { duracaoDoStudio, linkDoProximoEpisodio, motorDoStudio } from '@/lib/proximoEpisodioLink'

export type LibraryCinema0912Modo = 'off' | 'internal' | 'public'

/** Nasce em 'internal': só a conta da casa exata vê a Library nova no ar. */
export const LIBRARY_CINEMA_0912_MODE: LibraryCinema0912Modo = 'public' // KINEO-LIBRARY-ABERTA-0912 — dono 09/12: "1 abre pra todos"

export const LIBRARY_EP2_HERO_SHOWN_EVENT = 'library_ep2_hero_shown'
export const LIBRARY_EP2_HERO_CLICKED_EVENT = 'library_ep2_hero_clicked'
export const LIBRARY_CINEMA_ACTION_EVENT = 'library_cinema_action_clicked'
export const LIBRARY_EP2_UPGRADE_HREF = '/pricing?intent_campaign=library_episode2_upgrade'

export function libraryCinema0912Ativo(
  email: string | null | undefined,
  modo: LibraryCinema0912Modo = LIBRARY_CINEMA_0912_MODE,
): boolean {
  if (modo === 'off') return false
  if (modo === 'public') return true
  return contaDaCasaExata(email)
}

export type CinemaFilm = {
  episodeLine?: import('@/lib/kidsCartoon/seriesPlan').EpisodeLine
  cartoon?: import('@/lib/kidsCartoon/cartoonSequel').CartoonMemory | null
  canCheckCartoon?: boolean
  id: string
  title: string
  topic: string | null
  video_url: string | null
  enhanced_url?: string | null
  thumbnail_url: string | null
  status: string | null
  quality_mode: string | null
  engine_used: string | null
  duration: number | null
  created_at: string
  platform?: string | null
  published_at?: string | null
  credits_used?: number | null
}

export type Episode2Source = 'next_episode_written' | 'season_written' | 'film_title'

export type LibraryEpisode2Draft = {
  parentVideoId: string
  parentTitle: string
  parentThumbnailUrl: string | null
  parentVideoUrl: string | null
  parentEngineLabel: string | null
  parentQualityMode: string | null
  parentDuration: number | null
  parentSettings?: import('@/lib/growth/episodeGuide').EpisodeSettings
  episodeNumber: number
  source: Episode2Source
  /** Título real do episódio 2 gravado (null quando não há roteiro gravado). */
  episodeTitle: string | null
  /** Roteiro real gravado em next_episode_written ou semente em season_written (null sem gravação). */
  scriptPreview: string | null
  /** Roteiro completo quando veio de next_episode_written. */
  fullScript: string | null
  /** Palavras do roteiro gravado (quando veio de next_episode_written). */
  words: number | null
  /** Saldo atual da conta (null = ilegível → trata conservadoramente sem prometer saldo). */
  balance: number | null
  /** Custo estimado em créditos (calculado por creditCostForDuration; null = desconhecido). */
  estimatedCost: number | null
}

export type LibraryEpisode2CardModel = {
  eyebrow: string
  headline: string
  episodeHeading: string
  truthLine: string
  scriptExcerpt: string | null
  fullScript: string | null
  ctaLabel: string
  ctaHref: string
  needsPlan: boolean
  hasWrittenScript: boolean
  source: Episode2Source
  parentEngineLabel: string | null
  helperNote: string
}

const cleanText = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/**
 * Escolhe a fonte do episódio 2 na MESMA ordem da casa (`lib/episode2Email.ts`):
 *   1. `next_episode_written` (/api/next-episode) → título + roteiro completo;
 *   2. `season_written` (lib/temporadaServer) → episódio 2 da temporada (título + semente);
 *   3. sem roteiro gravado → verdade literal: tema do filme anterior preenchido, sem inventar título/roteiro.
 */
export function resolverFonteEpisodio2(input: {
  written?: { title?: unknown; script?: unknown; words?: unknown; episodeNumber?: unknown } | null
  season?: { title?: unknown; seed?: unknown } | null
  filmTitle?: string | null
  completedFilmCount: number
}): {
  source: Episode2Source
  episodeTitle: string | null
  scriptPreview: string | null
  fullScript: string | null
  words: number | null
  episodeNumber: number
} | null {
  const nextNum = Math.max(2, Math.floor(input.completedFilmCount) + 1)

  const wTitle = cleanText(input.written?.title, 140)
  const wScript = typeof input.written?.script === 'string' ? input.written.script.trim().slice(0, 4000) : ''
  if (wTitle && wScript.length >= 20) {
    const words =
      typeof input.written?.words === 'number' && Number.isFinite(input.written.words) && input.written.words > 0
        ? Math.floor(input.written.words)
        : wScript.split(/\s+/).filter(Boolean).length
    const epNum =
      typeof input.written?.episodeNumber === 'number' && Number.isFinite(input.written.episodeNumber) && input.written.episodeNumber >= 2
        ? Math.floor(input.written.episodeNumber)
        : nextNum
    return {
      source: 'next_episode_written',
      episodeTitle: wTitle,
      scriptPreview: stripScriptMarkersForPreview(wScript).slice(0, 260),
      fullScript: wScript,
      words,
      episodeNumber: epNum,
    }
  }

  const sTitle = cleanText(input.season?.title, 140)
  const sSeed = cleanText(input.season?.seed, 280)
  if (sTitle) {
    return {
      source: 'season_written',
      episodeTitle: sTitle,
      scriptPreview: sSeed || null,
      fullScript: sSeed || null,
      words: null,
      episodeNumber: nextNum,
    }
  }

  const film = cleanText(input.filmTitle, 160)
  if (!film) return null
  return {
    source: 'film_title',
    episodeTitle: null,
    scriptPreview: null,
    fullScript: null,
    words: null,
    episodeNumber: nextNum,
  }
}

/** Remove marcadores estruturais (HOOK / MICRO REWARD / ESCALATION / PAYOFF) para leitura fluida no cartão. */
export function stripScriptMarkersForPreview(script: string): string {
  return script
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:HOOK|MICRO[\s\-_]?REWARD(?:\s*\d+)?|ESCALATION|PAYOFF)\s*[:\-–—]?\s*/i, '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Monta o cartão estratégico do topo ("Seu 2º vídeo já está escrito") sem inventar roteiro e sem preço literal.
 * Nunca gera vídeo sozinho: com saldo abre o editor preenchido; sem saldo leva aos planos existentes.
 */
export function buildEpisode2CardModel(draft: LibraryEpisode2Draft): LibraryEpisode2CardModel {
  const isSecondFilm = draft.episodeNumber <= 2
  const hasWrittenScript = draft.source === 'next_episode_written' || draft.source === 'season_written'

  // Falha aberta apenas quando o custo não é conhecido; se sabemos saldo e custo e saldo < custo → planos.
  const needsPlan =
    typeof draft.balance === 'number' &&
    typeof draft.estimatedCost === 'number' &&
    draft.estimatedCost > 0 &&
    draft.balance < draft.estimatedCost

  const studioEngine = draft.parentSettings?.engine ?? motorDoStudio(draft.parentQualityMode)
  const studioDuration = duracaoDoStudio(studioEngine, draft.parentDuration)
  const fallbackPrompt =
    draft.fullScript ||
    draft.scriptPreview ||
    (draft.episodeTitle
      ? `Episode ${draft.episodeNumber}: ${draft.episodeTitle} — continue the story of "${draft.parentTitle}".`
      : `Continue the story of "${draft.parentTitle}". What happens next?`)

  const editorHref =
    linkDoProximoEpisodio({
      prompt: fallbackPrompt,
      parentVideoId: draft.parentVideoId,
      engine: studioEngine,
      duration: studioDuration,
      look: draft.parentSettings?.look, language: draft.parentSettings?.language, aspect: draft.parentSettings?.aspect,
    }) ?? `/create/film?ideia=${encodeURIComponent(draft.parentTitle)}&intent_campaign=library_episode2`

  const eyebrow = hasWrittenScript
    ? isSecondFilm
      ? 'EPISODE 2 · SCRIPT READY'
      : `EPISODE ${draft.episodeNumber} · SCRIPT READY`
    : isSecondFilm
      ? 'EPISODE 2 · THEME PREFILLED'
      : `EPISODE ${draft.episodeNumber} · THEME PREFILLED`

  const headline = hasWrittenScript
    ? isSecondFilm
      ? 'Your 2nd video is already written'
      : `Episode ${draft.episodeNumber} is already written`
    : isSecondFilm
      ? 'Make your 2nd video from this story'
      : `Continue with Episode ${draft.episodeNumber}`

  const episodeHeading = draft.episodeTitle
    ? draft.episodeTitle
    : `Next chapter of “${draft.parentTitle}”`

  const truthLine =
    draft.source === 'next_episode_written'
      ? `Written directly from your previous film${draft.words ? ` · ${draft.words} words ready` : ''}`
      : draft.source === 'season_written'
        ? 'Planned as Episode 2 of your series · ready to open in the editor'
        : 'No saved Episode 2 script yet — your theme is already prefilled in the editor'

  const ctaLabel = needsPlan
    ? isSecondFilm
      ? 'See plans to make my 2nd video →'
      : `See plans to make Episode ${draft.episodeNumber} →`
    : isSecondFilm
      ? 'Make my 2nd video →'
      : `Make Episode ${draft.episodeNumber} →`

  const helperNote = needsPlan
    ? 'Your Episode 2 draft stays ready here. Choose a plan to film it.'
    : 'Opens in the editor with everything filled in — nothing renders until you click.'

  return {
    eyebrow,
    headline,
    episodeHeading,
    truthLine,
    scriptExcerpt: draft.scriptPreview,
    fullScript: draft.fullScript,
    ctaLabel,
    ctaHref: needsPlan ? LIBRARY_EP2_UPGRADE_HREF : editorHref,
    needsPlan,
    hasWrittenScript,
    source: draft.source,
    parentEngineLabel: draft.parentEngineLabel ?? engineLabelFor(draft.parentQualityMode, null),
    helperNote,
  }
}

export function buildRemakeHref(film: Pick<CinemaFilm, 'title' | 'topic'>): string {
  const idea = cleanText(film.topic || film.title, 900)
  const q = new URLSearchParams({ ideia: idea, intent_campaign: 'library_remake' })
  return `/create/film?${q.toString()}`
}
