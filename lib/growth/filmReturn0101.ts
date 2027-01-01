import { FILM_COMPLETE_UUID } from './filmComplete'

const key = 'kineo:film-checkout:departure'
export function nativeFilmApp() {
  if (typeof window === 'undefined') return false
  const bridge = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor
  return bridge?.isNativePlatform?.() === true && bridge.getPlatform?.() !== 'android'
}
const screens = new Set(['/library', '/generate', '/studio/create', '/studio/film-ready', '/create/film', '/create/cartoon', '/pricing', '/film-complete'])
export const filmScreen = (path: string) => screens.has(path) ? path : 'film_ready'
let disarm: (() => void) | undefined
let arrived: { id: string; screen: string } | null = null

/** Called only when submitting the saved film. No film URL or user data in storage. */
export function rememberFilmCheckout(url: URL) {
  disarm?.()
  const id = url.searchParams.get('film_complete')
  if (url.searchParams.get('door') !== '2912' || !id || !FILM_COMPLETE_UUID.test(id)) return
  const screen = filmScreen(window.location.pathname)
  const cancel = () => {
    window.removeEventListener('pagehide', leave)
    window.removeEventListener('popstate', cancel)
    window.removeEventListener('click', otherLink, true)
    disarm = undefined
  }
  const otherLink = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null | undefined
    // A second tap on the same payment button keeps the way back armed.
    if (link && !(link.pathname === url.pathname && link.search.includes(id))) cancel()
  }
  const leave = () => {
    cancel()
    if (filmScreen(window.location.pathname) !== screen) return
    try { sessionStorage.setItem(key, JSON.stringify({ id, screen })) } catch { /* The normal cancel URL still works. */ }
  }
  disarm = cancel
  window.addEventListener('click', otherLink, true)
  window.addEventListener('popstate', cancel, { once: true })
  window.addEventListener('pagehide', leave, { once: true })
  return cancel
}

export function filmDeparture(consume = false): { id: string; screen: string } | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    if (consume) sessionStorage.removeItem(key)
    const { id, screen } = JSON.parse(raw)
    return typeof id === 'string' && FILM_COMPLETE_UUID.test(id) && typeof screen === 'string'
      ? { id, screen: filmScreen(screen) } : null
  } catch { return null }
}

export function takeFilmReturn(intentId: string) {
  const match = arrived?.id === intentId ? arrived : null
  arrived = null
  return match
}

/** Consume the departure once. Replacing the restored entry keeps Back usable.
 * The status endpoint rechecks the order and owner before any offer appears. */
export function watchFilmReturn() {
  if (nativeFilmApp()) return
  const restore = (historyVisit: boolean, cached = false) => {
    const pending = filmDeparture()
    if (!pending) return
    const { pathname, search } = window.location
    const params = new URLSearchParams(search)
    if (pathname === '/film-complete' && params.get('intent') === pending.id) {
      if (params.get('cancelled') === '1' && !params.has('session_id')) {
        // A second checkout may restore the already mounted comparison.
        if (cached) window.location.reload()
        else {
          // Consume before reading status, even when the film has since been deleted.
          arrived = filmDeparture(true)
          window.addEventListener('pagehide', () => { arrived = null }, { once: true })
        }
        return
      }
    } else if (historyVisit && filmScreen(pathname) === pending.screen) {
      window.location.replace('/film-complete?intent=' + pending.id + '&cancelled=1')
      return
    }
    filmDeparture(true)
  }
  const show = (event: PageTransitionEvent) => { if (event.persisted) restore(true, true) }
  restore((performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward')
  window.addEventListener('pageshow', show)
  return () => window.removeEventListener('pageshow', show)
}
