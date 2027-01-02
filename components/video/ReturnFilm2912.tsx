'use client'

import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import { useAccountActor } from '@/components/AccountActorContext'
import { trackClosedEvent } from '@/lib/analytics'
import { readyFilmId, rememberReadyView, FIRST_FILM_READY_VIEWED, firstFilmReadyKey } from '@/lib/growth/firstFilmReadyGate1012'
import { parseConsentCookie } from '@/lib/consent'

const pages = new Set(['/create/film', '/create/cartoon', '/studio/create', '/pricing', '/library', '/account'])
const occupied = [
  'dialog[open]:not([data-return-film])', '[role="dialog"]', '[role="alertdialog"]', '[aria-modal="true"]', '[role="menu"]',
  'iframe[src*="stripe" i]', '.StripeElement', '[data-checkout-stage]', '[data-same-film-return]',
  '[data-checkout-exit-question]', '.checkout-stalled-card', '[data-kineo="subscriber-upgrade"]',
].join(',')
const delivery = '[data-entrega-3112],.film-ready-notice[open],.render-workspace,.done-workspace,[data-fluxo-a-filme="ready"],[data-fluxo-a-filme="filming"],[data-filme="andando"]'
type Film = { id: string; src: string; poster: string | null; title: string | null; readyAt: number }
type Offer = { film: Film; Notice: typeof import('./FilmReadyNotice1112').FilmReadyNotice }

function reserved(path: string) {
  const q = new URLSearchParams(location.search)
  return (path === '/library' && q.has('v')) || q.has('auth') || q.has('session_id') ||
    q.has('wm_unlock') || q.has('door') || q.has('film_complete')
}

async function read(actor: string): Promise<Offer | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch('/api/videos?view=return-ready', { cache: 'no-store', signal: controller.signal })
    if (!response.ok) return null
    const { owner, film } = await response.json()
    if (owner !== actor || !readyFilmId(film?.id) || !Number.isFinite(film.readyAt) ||
        typeof film.src !== 'string' || !film.src.startsWith('https://')) return null
    const { FilmReadyNotice } = await import('./FilmReadyNotice1112')
    return { film, Notice: FilmReadyNotice }
  } catch { return null }
  finally { clearTimeout(timeout) }
}

/** One read per signed-in visit, even across client navigation and Strict Mode remounts.
 * Storage can only suppress a server result. It never supplies the candidate or media. */
export default function ReturnFilm() {
  const actor = useAccountActor()
  const path = usePathname() ?? ''
  const lastEdit = useRef(0)
  useEffect(() => {
    function typed(event: Event) {
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea'))) {
        lastEdit.current = Date.now()
      }
    }
    document.addEventListener('input', typed, true)
    return () => document.removeEventListener('input', typed, true)
  }, [])
  return actor ? <Visit key={actor} actor={actor} path={path} lastEdit={lastEdit} /> : null
}

function Visit({ actor, path, lastEdit }: { actor: string; path: string; lastEdit: { current: number } }) {
  const request = useRef<Promise<Offer | null> | null>(null)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [open, setOpen] = useState(false)
  const shown = useRef(false), watched = useRef(false)
  const eligible = pages.has(path)
  const coordenada = useTelaCoordenada()
  const t = useUiCopy()
  const [consultou, concluir] = useState(false)
  const [assistir, abrir] = useState(false)
  const vez = useMensagem('retorno', eligible && !consultou ? 'aguarde' : eligible && open && !!offer)
  const key = 'kineo:film-return:' + actor
  function suppressed(id: string) {
    try { return localStorage.getItem(key) === id || localStorage.getItem(firstFilmReadyKey(actor)) === id }
    catch { return false }
  }
  useEffect(() => {
    abrir(false)
    if (!eligible || shown.current || reserved(path) || document.querySelector('[data-entrega-3112]')) { concluir(true); return }
    concluir(false)
    let left = false
    function start() {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', start)
      request.current ??= read(actor)
      void request.current.then(result => {
        if (left) return
        if (result && !suppressed(result.film.id)) setOffer(result)
        else concluir(true)
      })
    }
    document.addEventListener('visibilitychange', start)
    start()
    return () => { left = true; document.removeEventListener('visibilitychange', start) }
  }, [eligible, actor, path])

  function anotherDialog() {
    return Array.from(document.querySelectorAll(occupied)).some(element =>
      element.getClientRects().length && getComputedStyle(element).visibility === 'visible')
  }
  function blocked() {
    return document.hidden || document.fullscreenElement || Date.now() - lastEdit.current < 10_000 || anotherDialog()
  }
  useEffect(() => {
    setOpen(false)
    if (!offer || !eligible || shown.current) return
    let timer: ReturnType<typeof setTimeout>
    const observer = new MutationObserver(schedule)
    function stop() {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      document.removeEventListener('fullscreenchange', schedule)
      window.removeEventListener(FIRST_FILM_READY_VIEWED, cancelSeen)
      window.removeEventListener('storage', schedule)
    }
    function invalidate() {
      stop()
      request.current = Promise.resolve(null)
      setOffer(null)
      setOpen(false)
      concluir(true)
    }
    function cancelSeen(event: Event) {
      const d = (event as CustomEvent).detail
      if (d?.actor === actor && d?.film === offer?.film.id) invalidate()
    }
    function check() {
      if (!offer) return stop()
      if (shown.current) {
        // A checkout or login can mount asynchronously after the notice.
        if (anotherDialog()) { setOpen(false); stop() }
        return
      }
      if (reserved(path) || document.querySelector(delivery) || suppressed(offer.film.id)) return invalidate()
      const delay = lastEdit.current + 10_000 - Date.now()
      if (delay > 0) { timer = setTimeout(check, delay); return }
      concluir(true)
      if (!blocked()) setOpen(true)
    }
    function schedule() {
      clearTimeout(timer)
      timer = setTimeout(check, 0)
    }
    observer.observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['open', 'hidden', 'aria-hidden', 'aria-modal', 'class', 'style'] })
    document.addEventListener('visibilitychange', schedule)
    document.addEventListener('fullscreenchange', schedule)
    window.addEventListener(FIRST_FILM_READY_VIEWED, cancelSeen)
    window.addEventListener('storage', schedule)
    schedule()
    return stop
  }, [offer, eligible, path, actor])

  if (!vez || !open || !offer || !eligible) return coordenada
    ? <div role="status" aria-live="polite" aria-atomic="true" style={{ display: 'contents' }} />
    : null
  const { Notice, film } = offer
  function measure(event: 'film_return_shown' | 'film_return_watched' | 'film_return_closed' | 'video_ready_viewed') {
    try {
      if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl || parseConsentCookie(document.cookie) === 'denied') return
    } catch { return }
    void trackClosedEvent(event, {
      video_id: film.id, surface: path, minutes_since_ready: Math.max(0, Math.floor((Date.now() - film.readyAt) / 60_000)),
    }, path)
  }
  function close() {
    setOpen(false)
    concluir(true)
    setOffer(null)
    measure('film_return_closed')
    if (watched.current) rememberReadyView(actor, film.id)
  }
  if (coordenada && !assistir) return (
    <div role="status" aria-live="polite" aria-atomic="true" className="kineo-render-notice render-film" data-maestro-strip="film" style={{ position: 'static' }}>
      <button type="button" className="render-open" onClick={() => abrir(true)}>
        <span className="render-heading"><UiLabel>Your film is ready</UiLabel></span><span className="render-primary"><UiLabel>Watch</UiLabel></span>
      </button>
      <button type="button" className="render-close" aria-label={t('Close')} onClick={() => {
        try { localStorage.setItem(key, film.id) } catch { /* só nesta aba */ }
        setOpen(false)
        setOffer(null)
        concluir(true)
      }}>×</button>
    </div>
  )
  return <Notice src={film.src} poster={film.poster} title={film.title} videoId={film.id}
    onClose={close} inline={{
      canOpen() {
        if (shown.current) return true
        if (reserved(path) || document.querySelector(delivery) || suppressed(film.id) || blocked()) {
          setOpen(false)
          return false
        }
        return true
      },
      shown() {
        if (shown.current) return
        shown.current = true
        try { localStorage.setItem(key, film.id) } catch { /* The server also receives the impression. */ }
        measure('film_return_shown')
      },
      playing() {
        if (watched.current) return
        watched.current = true
        measure('film_return_watched')
        measure('video_ready_viewed')
      },
    }}
    onDownload={event => {
      event.preventDefault()
      setOpen(false)
      setOffer(null)
      if (watched.current) rememberReadyView(actor, film.id)
      void import('@/lib/videoDownload').then(({ downloadVideoFile }) => downloadVideoFile({
        url: film.src, filename: 'Kineo.mp4', exportType: 'current_asset', surface: 'done_screen', videoId: film.id, stayOnPage: true,
      })).catch(() => window.open(film.src, '_blank', 'noopener,noreferrer'))
    }} />
}
