'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { parseConsentCookie } from '@/lib/consent'
import { useSearchParams } from 'next/navigation'
import { useMensagem } from '@/components/Maestro2912'
import { jaViu2812 } from '@/lib/create/filmeEmAndamento2812'
import { dispensado, dispensarAvisos, mudouAviso, type FilmeDoAviso } from '@/lib/create/avisoUnico0201'
import { FIRST_FILM_READY_VIEWED, firstFilmReadyKey, rememberReadyView } from '@/lib/growth/firstFilmReadyGate1012'
import { useVoltarFecha } from '@/lib/ui/voltarFecha'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { useSeriesDoorSeen } from '@/lib/seriesDoorImpressions'
import { buildStudioSeriesReviewHref } from '@/lib/navigation/studioSeriesReview'
import { FilmReadyNotice } from './FilmReadyNotice1112'
import './waiting-film-3112.css'

type Props = {
  actor: string; id: string; src: string; poster: string | null; title: string | null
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
  const { registrarPorta } = useSeriesDoorSeen()
  useVoltarFecha(finish)
  const watched = useRef(false)
  function finish() {
    if (!watched.current) return close()
    film.onOpen(false)
    rememberReadyView(film.actor, film.id)
    film.onSeen()
  }
  return <FilmReadyNotice videoId={film.id} src={film.src} poster={film.poster ?? null} title={film.title}
    next={film.title && <a className="waiting-next" href={buildStudioSeriesReviewHref(film.title, 'returning_ready_banner')}
      ref={registrarPorta({ source: 'returning_ready_banner', video_id: film.id })}
      onClick={() => {
        void trackEvent('series_continue_clicked', {
          source: 'returning_ready_banner', seed_length: film.title!.length, video_id: film.id, path: film.onde,
        })
        film.onSeen()
      }}>{t('Build episode 2')} →</a>}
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

type WaitingProps = { actor: string; films: FilmeDoAviso[]; onde: string; onOpen?: (open: boolean) => void
  fallback?: ReactNode; actions?: (film: FilmeDoAviso) => ReactNode }

// Um único lugar no fluxo mesmo durante a transição entre dois leitores do App Router.
function useLugar(onde: string) {
  const [lugar, colocar] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const slot = document.createElement('div')
    slot.className = 'waiting-slot'
    const montar = () => {
      if (document.querySelector('.waiting-slot')) return
      const palco = document.querySelector('main.fa[data-fa-tela]')
      const topo = document.querySelector('.klp > nav, [data-create-moldura="topo"], .la-topo, .rc-nav.ct-nav')
      if (palco) palco.appendChild(slot)
      else if (topo) topo.after(slot)
      else document.body.prepend(slot)
      colocar(slot)
    }
    montar()
    window.addEventListener('waiting-slot-free', montar)
    return () => {
      window.removeEventListener('waiting-slot-free', montar)
      slot.remove()
      window.dispatchEvent(new Event('waiting-slot-free'))
    }
  }, [onde])
  return lugar
}

export default function WaitingFilm(props: WaitingProps) {
  const { actor, films, onde } = props
  const query = useSearchParams()
  const [revision, update] = useState(0)
  const [playing, show] = useState<FilmeDoAviso | null>(null)
  const [seen, mark] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    const sync = () => update(n => n + 1)
    const watched = (e: Event) => {
      const detail = (e as CustomEvent).detail
      const id = detail?.actor === actor ? detail.film :
        (e as StorageEvent).key === firstFilmReadyKey(actor) ? (e as StorageEvent).newValue : null
      if (id) mark(old => new Set(old).add(id))
      sync()
    }
    window.addEventListener(mudouAviso, sync)
    window.addEventListener('storage', watched)
    window.addEventListener('pageshow', sync)
    window.addEventListener('hashchange', sync)
    window.addEventListener(FIRST_FILM_READY_VIEWED, watched)
    return () => {
      window.removeEventListener(mudouAviso, sync)
      window.removeEventListener('storage', watched)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('hashchange', sync)
      window.removeEventListener(FIRST_FILM_READY_VIEWED, watched)
    }
  }, [actor])
  const current = query.get('v') || query.get('video_id') || query.get('videoId') ||
    (onde === '/library' && /^#v-(.+)$/.exec(window.location.hash)?.[1])
  const pending = useMemo(() => films.filter(({ id }) => id !== current &&
    !seen.has(id) && !jaViu2812(actor, id) && !dispensado(actor, id)), [films, actor, seen, current, revision])
  // Outra aba pode dispensar o cartão, mas nunca interromper o player desta aba.
  const film = playing ?? pending[0]
  const eligible = !!film && onde !== '/studio/film-ready' && !onde.startsWith('/v/')
  const vez = useMensagem('entrega', eligible)
  if (!eligible || !vez) return props.fallback ?? null
  return <Card key={film.id} {...props} films={playing ? [playing] : pending} open={!!playing}
    onOpen={value => { show(value ? film : null); props.onOpen?.(value) }} />
}

function Card({ actor, films, onde, open, onOpen, actions }: WaitingProps & { open: boolean; onOpen: (value: boolean) => void }) {
  const slot = useLugar(onde)
  const t = useFluxoCopy()
  const film = films[0]
  const [broken, fallback] = useState(false)
  const shown = useRef(false)
  const aoAbrir = useRef(onOpen)
  aoAbrir.current = onOpen
  useEffect(() => () => aoAbrir.current(false), [])
  function measure(action: 'shown' | 'opened' | 'closed') {
    record('film_waiting_card_' + action, {
      onde, horas_depois: Math.max(0, Math.floor((Date.now() - film.readyAt) / 3600000)),
    }, onde)
  }
  useEffect(() => {
    if (shown.current || !slot) return
    shown.current = true
    measure('shown')
  }, [slot])
  function close() {
    onOpen(false)
    dispensarAvisos(actor, films)
    measure('closed')
  }
  function play() {
    measure('opened')
    document.querySelectorAll<HTMLMediaElement>('video,audio').forEach(m => {
      if (!m.paused && !(m.muted && m.loop)) m.pause()
    })
    flushSync(() => onOpen(true))
  }
  if (!slot) return null
  if (open) return createPortal(<Delivery film={{ ...film, actor, onde, onOpen, onSeen: () => dispensarAvisos(actor, films) }} close={close} />, document.body)
  const ready = t('Your film is ready')
  return createPortal(<section className="waiting-film" aria-label={ready}>
    {film.poster && !broken
      ? <img src={film.poster} alt="" onError={() => fallback(true)} />
      : <video src={comPrimeiroQuadro(film.src)} muted playsInline preload="metadata" aria-hidden="true" />}
    <div role="status" aria-live="polite"><strong>{ready}</strong><div className="waiting-name">
      <bdi>{film.title || t('Untitled film')}</bdi>
      {films.length > 1 && <bdi dir="ltr">+{films.length - 1}</bdi>}
    </div></div>
    {films.length > 1
      ? <a className="waiting-watch" href="/library" onClick={() => { measure('opened'); dispensarAvisos(actor, films) }}>{t('Library')}</a>
      : <button className="waiting-watch" type="button" onClick={play}><span aria-hidden="true">▶</span> {t('Watch your film')}</button>}
    <button type="button" className="waiting-close" aria-label={t('Close')} onClick={close}>×</button>
    {films.length === 1 && actions?.(film)}
  </section>, slot)
}
