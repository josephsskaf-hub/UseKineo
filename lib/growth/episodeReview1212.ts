import { episodeDurations } from '@/lib/standardDurations'
import { escreverOrigemDoEpisodio } from '@/lib/proximoEpisodioLink'
import { normalizeAspect, type Aspect } from '@/lib/aspect'
import { narrationLanguage, type NarrationLanguage } from '@/lib/narrationCatalog'

export const EPISODE_REVIEW_1212 = true
export const EPISODE_REVIEW_PARAM = 'episode_review'
const key = 'kineo:episode-review:1212:'
export const EPISODE_REVIEW_TTL = 2 * 60 * 60_000
const lifetime = EPISODE_REVIEW_TTL

export type EpisodeReviewChoice = {
  engine: 'seedance' | 'hollywood'
  seconds: number
  scriptMode: 'ai' | 'verbatim'
}

export type EpisodeReviewSetup = EpisodeReviewChoice & {
  voiceMode?: 'characters' | 'narrator'
  aspect: Aspect
  language: NarrationLanguage
}

export type EpisodeReviewDraft = {
  owner: string
  parent: string
  previousMode?: EpisodeReviewChoice['engine']
  previousEngine: string | null
  previousSeconds: number | null
  script: string
  choice: EpisodeReviewChoice | null
  setup?: EpisodeReviewSetup
  confirmedEngine?: string
}

export function sameEpisodeReviewSetup(a: EpisodeReviewSetup | undefined, b: EpisodeReviewSetup): boolean {
  return !!a && a.engine === b.engine && a.seconds === b.seconds && a.scriptMode === b.scriptMode &&
    a.aspect === b.aspect && a.language === b.language && a.voiceMode === b.voiceMode
}

export function reviseEpisodeReview(draft: EpisodeReviewDraft, script: string, setup: EpisodeReviewSetup): EpisodeReviewDraft {
  if (draft.script === script && sameEpisodeReviewSetup(draft.setup, setup)) return draft
  return { ...draft, script, setup, choice: null, confirmedEngine: undefined }
}

export function episodeReviewParent(value: string | null): string | null {
  return value && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : null
}

export function episodeReviewHref(parent: string): string {
  const query = new URLSearchParams({ avancado: '1', [EPISODE_REVIEW_PARAM]: parent })
  escreverOrigemDoEpisodio(query, parent)
  return '/studio?' + query.toString()
}

export function episodeReviewPlansHref(parent: string): string {
  const query = new URLSearchParams({ intent_campaign: 'library_episode2_upgrade', [EPISODE_REVIEW_PARAM]: parent })
  return '/pricing?' + query.toString()
}

export function episodeReviewBackFromPlans(owner: string, params: URLSearchParams): string | null {
  if (params.get('intent_campaign') !== 'library_episode2_upgrade' || params.getAll(EPISODE_REVIEW_PARAM).length !== 1) return null
  const parent = episodeReviewParent(params.get(EPISODE_REVIEW_PARAM))
  return parent && readEpisodeReview(owner, parent) ? episodeReviewHref(parent) : null
}

function validChoice(choice: EpisodeReviewChoice | null): boolean {
  return choice === null || Boolean(choice &&
    (choice.engine === 'seedance' || choice.engine === 'hollywood') &&
    episodeDurations(choice.engine).includes(choice.seconds) &&
    (choice.scriptMode === 'ai' || choice.scriptMode === 'verbatim'))
}

function validSetup(setup: EpisodeReviewSetup | undefined): boolean {
  return setup === undefined || Boolean(setup && validChoice(setup) &&
    (setup.voiceMode === undefined || setup.voiceMode === 'characters' || setup.voiceMode === 'narrator') &&
    normalizeAspect(setup.aspect) === setup.aspect && narrationLanguage(setup.language) === setup.language)
}

export function readEpisodeReview(owner: string, parent: string): EpisodeReviewDraft | null {
  if (!EPISODE_REVIEW_1212 || !owner || !episodeReviewParent(parent)) return null
  try {
    const raw = sessionStorage.getItem(key + parent)
    if (!raw) return null
    const { draft, at } = JSON.parse(raw) as { draft: EpisodeReviewDraft; at: number }
    const age = Date.now() - at
    if (!Number.isFinite(age) || age < 0 || age >= lifetime || draft?.owner !== owner || draft.parent !== parent ||
        typeof draft.script !== 'string' || draft.script.length > 20_000 || !validChoice(draft.choice) || !validSetup(draft.setup) ||
        (draft.confirmedEngine !== undefined && typeof draft.confirmedEngine !== 'string') ||
        (draft.previousMode !== undefined && draft.previousMode !== 'seedance' && draft.previousMode !== 'hollywood') ||
        (draft.previousEngine !== null && typeof draft.previousEngine !== 'string') ||
        (draft.previousSeconds !== null && (!Number.isFinite(draft.previousSeconds) || draft.previousSeconds <= 0))) return null
    return draft
  } catch { return null }
}

export function saveEpisodeReview(draft: EpisodeReviewDraft): boolean {
  if (!EPISODE_REVIEW_1212 || !draft.owner || !episodeReviewParent(draft.parent) ||
      draft.script.length > 20_000 || !validChoice(draft.choice) || !validSetup(draft.setup)) return false
  try {
    sessionStorage.setItem(key + draft.parent, JSON.stringify({ draft, at: Date.now() }))
    return true
  } catch { return false }
}
