'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { trackClosedEvent } from '@/lib/analytics'
import { parseConsentCookie } from '@/lib/consent'
import { rememberReadyView } from '@/lib/growth/firstFilmReadyGate1012'
import { useVoltarFecha } from '@/lib/ui/voltarFecha'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { buildStudioSeriesReviewHref } from '@/lib/navigation/studioSeriesReview'
import { FilmReadyNotice } from './FilmReadyNotice1112'
import './waiting-film-3112.css'

type Props = {
  actor: string; id: string; src: string; poster?: string; title: string | null
  readyAt: number; onde: string; onSeen: () => void; onOpen: (aberta: boolean) => void
}

// Mesmo limite de privacidade do ReturnFilm. Não herdar UTM nem a query do editor.
function record(name: string, meta: Record<string, unknown>, path: string) {
  try {
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ||
        parseConsentCookie(document.cookie) === 'denied') return
    void trackClosedEvent(name, meta, path)
  } catch { /* não interromper a entrega */ }
}

function Delivery({ film, close }: { film: Props; close: () => void }) {
  const t = useFluxoCopy()
  useVoltarFecha(finish)
  const watched = useRef(false)
  function finish() {
    if (!watched.current) return close()
    film.onOpen(false)
    rememberReadyView(film.actor, film.id)
    film.onSeen()
  }
  return <FilmReadyNotice videoId={film.id} src={film.src} poster={film.poster ?? null} title={film.title}
    next={film.title && <a className="waiting-next" href={buildStudioSeriesReviewHref(film.title, 'returning_ready_banner')}>{t('Build episode 2')} →</a>}
    onClose={finish} inline={{
      requestedPlay: true, canOpen: () => true, shown() {},
      playing() {
        if (watched.current) return
        watched.current = true
        // "Já assistiu" é estado da conta, como na Library: é ele que impede o cartão de voltar em outro aparelho.
        void trackClosedEvent('video_ready_viewed', { video_id: film.id, surface: 'film_waiting_card' }, film.onde)
      },
    }}
    onDownload={event => {
      event.preventDefault()
      void import('@/lib/videoDownload').then(({ downloadVideoFile }) => downloadVideoFile({
        url: film.src, filename: 'Kineo.mp4', surface: 'done_screen', exportType: 'current_asset',
        videoId: film.id, stayOnPage: true,
      })).catch(() => window.open(film.src, '_blank', 'noopener,noreferrer'))
    }} />
}

export default function WaitingFilm(film: Props) {
  const t = useFluxoCopy()
  const key = 'kineo:waiting:3112:' + film.actor + ':' + film.id
  const [small, collapse] = useState(() => {
    try { return sessionStorage.getItem(key) === '1' } catch { return false }
  })
  const [open, show] = useState(false)
  const [broken, fallback] = useState(false)
  const shown = useRef(false)
  const aoAbrir = useRef(film.onOpen)
  aoAbrir.current = film.onOpen
  useEffect(() => () => aoAbrir.current(false), [])
  function measure(action: 'shown' | 'opened' | 'closed') {
    record('film_waiting_card_' + action, {
      onde: film.onde, horas_depois: Math.max(0, Math.floor((Date.now() - film.readyAt) / 3600000)),
    }, film.onde)
  }
  useEffect(() => {
    if (shown.current || small) return
    shown.current = true
    measure('shown')
  }, [small])
  function close() {
    film.onOpen(false)
    show(false)
    collapse(true)
    try { sessionStorage.setItem(key, '1') } catch { /* ainda vale nesta página */ }
    measure('closed')
  }
  function play() {
    measure('opened')
    document.querySelectorAll<HTMLMediaElement>('video,audio').forEach(m => {
      if (!m.paused && !m.muted) m.pause()
    })
    film.onOpen(true)
    // O diálogo monta e pede play ainda no gesto, inclusive no Safari.
    flushSync(() => show(true))
  }

  const ready = t('Your film is ready')
  return createPortal(<>
    <section className="waiting-film" data-small={small || undefined} aria-label={ready}>
      {!small && (film.poster && !broken
        ? <img src={film.poster} alt="" onError={() => fallback(true)} />
        : <video src={comPrimeiroQuadro(film.src)} muted playsInline preload="metadata" aria-hidden="true" />)}
      <div role="status"><strong>{ready}</strong>{!small && <bdi>{film.title || t('Untitled film')}</bdi>}</div>
      <button type="button" onClick={play}><span aria-hidden="true">▶</span> {t(small ? 'Watch it' : 'Watch your film')}</button>
      {!small && <button type="button" className="waiting-close" aria-label={t('Close')} onClick={close}>×</button>}
    </section>
    {open && <Delivery film={film} close={close} />}
  </>, document.body)
}
