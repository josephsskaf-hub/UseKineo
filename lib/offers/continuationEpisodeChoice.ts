import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'

export const CONTINUATION_CREDIT_MODAL_0612 = false
export const SALVIA_PAGAR_0712 = false
export const PAREDE_EPISODIO_0712 = false
export const EPISODE_CREDIT_ENABLED = CONTINUATION_CREDIT_MODAL_0612 || PAREDE_EPISODIO_0712 || SITE_NOVO_SALVIA_0712
const key = 'kineo:episode-credit-choice:1'
const lifetimeMs = 2 * 60 * 60 * 1000

export type CompletedParent = { id: string; owner: string; title: string; video: string; poster: string | null }
export type EpisodeChoice = {
  film: CompletedParent
  episode: { title: string; script: string }
  editorText: string
  at: number
}

export function rememberEpisodeChoice(film: CompletedParent, episode: EpisodeChoice['episode'], editorText: string) {
  if (!EPISODE_CREDIT_ENABLED || !episode.script.trim() || !editorText.trim()) return
  try {
    sessionStorage.setItem(key, JSON.stringify({ film, episode, editorText, at: Date.now() } satisfies EpisodeChoice))
  } catch { /* Without storage the ordinary upgrade dialog is still available. */ }
}

export function forgetEpisodeChoice() {
  if (!EPISODE_CREDIT_ENABLED) return
  try { sessionStorage.removeItem(key) } catch { /* Storage unavailable. */ }
}

export function readEpisodeChoice(actor: string, parent: string, prompt: string): EpisodeChoice | null {
  if (!EPISODE_CREDIT_ENABLED) return null
  try {
    const choice = JSON.parse(sessionStorage.getItem(key) || 'null') as EpisodeChoice | null
    if (!choice) return null
    const age = Date.now() - choice.at
    if (!Number.isFinite(age) || age < 0 || age > lifetimeMs) {
      forgetEpisodeChoice()
      return null
    }
    return choice.film.owner === actor && choice.film.id === parent && choice.film.title.trim() &&
      choice.film.video.startsWith('https://') && choice.episode.title.trim() && choice.episode.script.trim() &&
      choice.editorText.trim() === prompt.trim() ? choice : null
  } catch { return null }
}

export function studioEpisodeWall(reason: string) {
  return (PAREDE_EPISODIO_0712 || SITE_NOVO_SALVIA_0712) && reason === 'trial_ended'
}
