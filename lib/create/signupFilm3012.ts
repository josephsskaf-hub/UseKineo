import { homeFilmDraftFromPath } from './homeFilmSignupReceipt'

// The draft can survive a change of tab. Permission to continue cannot.
const key = 'kineo:signup-film:v1'
const lifetime = 30 * 60_000

export function forgetSignupFilm() {
  try { sessionStorage.removeItem(key) } catch { /* The editor still works manually. */ }
}

export function rememberGenerate(id: string, order: string) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ id, order, at: Date.now() }))
  } catch { forgetSignupFilm() }
}

function pending(id: string) {
  const value = JSON.parse(sessionStorage.getItem(key) ?? 'null')
  if (!value || value.id !== id || !Number.isFinite(value.at) ||
      value.at > Date.now() || Date.now() - value.at > lifetime || window.opener) return null
  return value
}

export function selectFilmSignup(path: string, emailOwner?: string) {
  try {
    const id = homeFilmDraftFromPath(path)
    const value = id && pending(id)
    if (value) sessionStorage.setItem(key, JSON.stringify({ ...value, selected: true, emailOwner }))
  } catch { forgetSignupFilm() }
}

export function matchesGenerate(id: string, order: string, actor?: string | null, callbackOwner?: string) {
  try {
    const value = pending(id)
    return value?.selected === true && value.order === order &&
      !!actor && (value.emailOwner ?? callbackOwner) === actor &&
      homeFilmDraftFromPath(window.location.pathname + window.location.search) === id
  } catch { return false }
}

// A history traversal can either mount a new document or restore a frozen one.
export function cancelOnHistoryReturn(reset = () => {}) {
  const cancel = () => { forgetSignupFilm(); reset() }
  const show = (event: PageTransitionEvent) => { if (event.persisted) cancel() }
  const nav = window.performance?.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  if (nav?.type === 'back_forward') cancel()
  window.addEventListener('pageshow', show)
  window.addEventListener('popstate', cancel)
  return () => {
    window.removeEventListener('pageshow', show)
    window.removeEventListener('popstate', cancel)
  }
}
