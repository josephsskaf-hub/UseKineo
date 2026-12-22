const READY_KEY_PREFIX = 'kineo:first-film-ready-viewed:1012:'
export const FIRST_FILM_READY_VIEWED = 'kineo:first-film-ready-viewed:1012'
const FILM_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function firstFilmReadyKey(actor: string): string {
  return READY_KEY_PREFIX + actor
}

export function readyFilmId(value: unknown): string | null {
  return typeof value === 'string' && FILM_ID.test(value) ? value : null
}

export function shouldHoldTrialModal(
  history: { historyReliable?: boolean; completedCount?: number | null; readyFilmId?: unknown } | null,
  readyViewedFilm: string | null,
  render: { state?: unknown; degraded?: unknown } | null,
): boolean {
  if (!render || render.degraded || !['none', 'completed', 'failed'].includes(String(render.state))) return true
  if (history?.historyReliable !== true || !Number.isInteger(history.completedCount) || (history.completedCount ?? 0) < 1) return true
  return !readyFilmId(readyViewedFilm) && !readyFilmId(history.readyFilmId)
}

export function rememberReadyView(actor: string, videoId: unknown) {
  const film = readyFilmId(videoId)
  if (!actor || !film) return
  try { localStorage.setItem(firstFilmReadyKey(actor), film) } catch { /* The current tab still receives the signal. */ }
  window.dispatchEvent(new CustomEvent(FIRST_FILM_READY_VIEWED, { detail: { actor, film } }))
}

/** O servidor ainda faz um filme desta conta. Depois deste prazo a resposta não segura mais a tela. */
export const FILME_EM_CURSO_PRAZO_MS = 30 * 60 * 1000

/** Voltou ao Studio com um filme em andamento: a tela de planos não abre sozinha; a pessoa vai ver o filme. */
export function filmeEmCursoSeguraParede(probe: { state?: unknown; startedAtMs?: unknown } | null, agoraMs: number): boolean {
  if (!probe || probe.state !== 'rendering' || typeof probe.startedAtMs !== 'number' || !Number.isFinite(probe.startedAtMs)) return false
  return agoraMs - probe.startedAtMs < FILME_EM_CURSO_PRAZO_MS
}

export function firstFilmRenderHoldsCreditsWall(phase: string): boolean {
  return phase === 'generating' || phase === 'fal_polling' || phase === 'avatar_polling' ||
    phase === 'clips_ready' || phase === 'composing'
}
