const READY_KEY_PREFIX = 'kineo:first-film-ready-viewed:1012:'
export const FIRST_FILM_READY_VIEWED = 'kineo:first-film-ready-viewed:1012'

export function firstFilmReadyKey(actor: string): string {
  return READY_KEY_PREFIX + actor
}

export function shouldHoldTrialModal(
  history: { historyReliable?: boolean; completedCount?: number | null } | null,
  readyViewed: boolean,
): boolean {
  if (history?.historyReliable !== true || !Number.isInteger(history.completedCount)) return true
  const completed = history.completedCount ?? 0
  return completed <= 0 || (completed === 1 && !readyViewed)
}

export function rememberReadyView(actor: string) {
  if (!actor) return
  try { localStorage.setItem(firstFilmReadyKey(actor), '1') } catch { /* The current tab still receives the signal. */ }
  window.dispatchEvent(new CustomEvent(FIRST_FILM_READY_VIEWED, { detail: actor }))
}

export function firstFilmRenderHoldsCreditsWall(phase: string, completed: number | null): boolean {
  if ((completed ?? 0) > 0) return false
  return phase === 'generating' || phase === 'fal_polling' || phase === 'avatar_polling' ||
    phase === 'clips_ready' || phase === 'composing'
}
