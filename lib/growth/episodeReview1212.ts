import { escreverOrigemDoEpisodio } from '@/lib/proximoEpisodioLink'

export const EPISODE_REVIEW_1212 = false
export const EPISODE_REVIEW_PARAM = 'episode_review'
const key = 'kineo:episode-review:1212:'
const lifetime = 2 * 60 * 60_000

export type EpisodeReviewChoice = {
  engine: 'seedance' | 'hollywood'
  seconds: number
  scriptMode: 'ai' | 'verbatim'
}

export type EpisodeReviewDraft = {
  owner: string
  parent: string
  previousEngine: string | null
  previousSeconds: number | null
  script: string
  choice: EpisodeReviewChoice | null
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
    [15, 30, 35, 60].includes(choice.seconds) &&
    (choice.scriptMode === 'ai' || choice.scriptMode === 'verbatim'))
}

export function readEpisodeReview(owner: string, parent: string): EpisodeReviewDraft | null {
  if (!EPISODE_REVIEW_1212 || !owner || !episodeReviewParent(parent)) return null
  try {
    const raw = sessionStorage.getItem(key + parent)
    if (!raw) return null
    const { draft, at } = JSON.parse(raw) as { draft: EpisodeReviewDraft; at: number }
    const age = Date.now() - at
    if (!Number.isFinite(age) || age < 0 || age >= lifetime || draft?.owner !== owner || draft.parent !== parent ||
        typeof draft.script !== 'string' || draft.script.length > 20_000 || !validChoice(draft.choice) ||
        (draft.previousEngine !== null && typeof draft.previousEngine !== 'string') ||
        (draft.previousSeconds !== null && (!Number.isFinite(draft.previousSeconds) || draft.previousSeconds <= 0))) return null
    return draft
  } catch { return null }
}

export function saveEpisodeReview(draft: EpisodeReviewDraft): boolean {
  if (!EPISODE_REVIEW_1212 || !draft.owner || !episodeReviewParent(draft.parent) ||
      draft.script.length > 20_000 || !validChoice(draft.choice)) return false
  try {
    sessionStorage.setItem(key + draft.parent, JSON.stringify({ draft, at: Date.now() }))
    return true
  } catch { return false }
}
