'use client'

import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { signalFilmReady } from '@/lib/filmReadySignal1312'
import { inscreverAviso2712 } from '@/lib/inscricaoDoAviso2712' // AVISO-DE-PRONTO-2712
import './film-ready-notice-1112.css'

export function useFilmReadyPermission() {
  const [available, setAvailable] = useState(false)
  const [optedIn, setOptedIn] = useState(false)
  useEffect(() => {
    setAvailable(typeof Notification !== 'undefined' && Notification.permission === 'default')
  }, [])

  function requestOnGenerate() {
    if (!optedIn || typeof Notification === 'undefined' || Notification.permission !== 'default') return
    setOptedIn(false)
    try { void Notification.requestPermission().then(permission => { setAvailable(permission === 'default'); if (permission === 'granted') void inscreverAviso2712() }).catch(() => {}) } catch { /* generation continues */ }
  }

  return {
    requestOnGenerate,
    option: available ? <label className="film-ready-permission">
      <input type="checkbox" checked={optedIn} onChange={event => setOptedIn(event.currentTarget.checked)} />
      <UiLabel>Notify me when it is ready</UiLabel>
    </label> : null,
  }
}

/** Open for a newly completed render this tab was following, never stored history. */
export function useFilmReadyReveal({
  actor, processing, readyKey, attempt, active,
}: {
  actor: string | null
  processing: boolean
  readyKey: string | null
  attempt: string | null
  active: boolean
}) {
  const pending = useRef<{ actor: string; attempt: string } | null>(null)
  const attemptOwners = useRef<Map<string, string> | null>(null)
  const signalled = useRef<string | null>(null)
  const offered = useRef<string | null>(null)
  const [open, setOpen] = useState<{ actor: string; key: string } | null>(null)

  useEffect(() => {
    if (!actor || !active || (pending.current && actor !== pending.current.actor)) pending.current = null
    if (!actor || !attempt || !active) return
    if (processing) {
      const owners = attemptOwners.current ??= new Map()
      const firstActor = owners.get(attempt)
      if (firstActor && firstActor !== actor) return
      if (!firstActor) owners.set(attempt, actor)
      pending.current = { actor, attempt }
      return
    }
    if (!readyKey || offered.current === readyKey || pending.current?.attempt !== attempt) return
    if (signalled.current !== readyKey) {
      signalled.current = readyKey
      signalFilmReady()
    }
    const reveal = () => {
      if (document.hidden) return
      offered.current = readyKey
      pending.current = null
      setOpen({ actor, key: readyKey })
    }
    if (!document.hidden) { reveal(); return }
    document.addEventListener('visibilitychange', reveal)
    return () => document.removeEventListener('visibilitychange', reveal)
  }, [actor, attempt, processing, readyKey, active])

  const canSignal = Boolean(active && readyKey && actor && attempt && attemptOwners.current?.get(attempt) === actor &&
    (pending.current?.attempt === attempt || offered.current === readyKey))
  return { canSignal, visible: Boolean(canSignal && open?.actor === actor && open?.key === readyKey), close: () => setOpen(null) }
}

/** What the file itself says, in words that need no translation. Nothing is guessed before the metadata arrives. */
export function filmFacts(file: { duration: number; videoWidth: number; videoHeight: number }): { line: string; wide: boolean } | null {
  const { duration, videoWidth: w, videoHeight: h } = file
  if (!(w > 0) || !(h > 0)) return null
  const shape = [['9:16', 9 / 16], ['16:9', 16 / 9], ['1:1', 1], ['4:5', 4 / 5]].find(([, r]) => Math.abs(w / h - Number(r)) < 0.02)?.[0]
  const edge = Math.min(w, h)
  return {
    line: [Number.isFinite(duration) && duration >= 1 ? Math.round(duration) + ' s' : null, shape, edge >= 2160 ? '4K' : edge >= 1080 ? '1080p' : edge >= 720 ? '720p' : null].filter(Boolean).join(' · '),
    wide: w > h,
  }
}

export function FilmReadyNotice({ src, poster, videoId, title, next, onClose, onWatch, onDownload, inline }: {
  src: string
  poster: string | null
  videoId: string
  /** The film's own name. Without one, the headline is the news itself. */
  title?: string | null
  /** What the person can do after this film, already wired by the page. */
  next?: ReactNode
  onClose: () => void
  onWatch?: () => void
  onDownload: (event: MouseEvent<HTMLAnchorElement>) => void
  /** A returning editor has no player underneath the notice. Use this same video. */
  inline?: { canOpen: () => boolean; shown: () => void; playing: () => void; requestedPlay?: boolean }
}) {
  const t = useUiCopy()
  const [watching, setWatching] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const preview = useRef<HTMLVideoElement>(null)
  const retries = useRef(0)
  const titleId = useId()
  const [motion, setMotion] = useState(false)
  const [facts, setFacts] = useState<ReturnType<typeof filmFacts>>(null)
  const name = title?.trim() || null
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || (inline && !inline.canOpen())) return
    const previous = document.activeElement
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal()
    else if (!dialog.open) dialog.setAttribute('open', '')
    if (inline) {
      dialog.querySelector<HTMLButtonElement>('.film-ready-watch')?.focus({ preventScroll: true })
      inline.shown()
      if (inline.requestedPlay) watch()
    }
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setMotion(!preference.matches)
    sync()
    preference.addEventListener('change', sync)
    // The file may have answered before this panel was listening.
    if (preview.current && preview.current.readyState > 0) setFacts(filmFacts(preview.current))
    const visible = () => {
      const player = preview.current
      if (player?.controls && !player.paused && !player.ended && player.readyState >= 3 && !document.hidden) inline?.playing()
    }
    if (inline) document.addEventListener('visibilitychange', visible)
    return () => {
      if (inline) document.removeEventListener('visibilitychange', visible)
      preference.removeEventListener('change', sync)
      if (inline && previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  function watch() {
    if (inline && preview.current) {
      const player = preview.current
      setWatching(true)
      player.controls = true
      player.muted = false
      player.focus({ preventScroll: true })
      void player.play().catch(() => { /* Native controls stay available. */ })
      return
    }
    void trackEvent('film_ready_notice_action', { action: 'watch', video_id: videoId })
    onClose()
    onWatch?.()
  }

  return <dialog ref={ref} className="film-ready-notice" aria-labelledby={titleId} data-return-film={inline ? '' : undefined} data-wide={facts?.wide ? '' : undefined}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <button className="film-ready-close" type="button" aria-label={t('Close')} onClick={onClose}>×</button>
    <div className="film-ready-notice-preview" onClick={watching ? undefined : watch}>
      <video ref={preview} src={src} poster={poster ?? undefined} autoPlay={!inline && motion} muted={!watching} loop={!inline} playsInline preload="metadata"
        aria-hidden={!watching} controls={watching} aria-label={watching ? name ?? t('Watch') : undefined}
        onPlaying={event => { if (event.currentTarget.controls && !document.hidden) inline?.playing() }}
        onError={inline?.requestedPlay ? event => {
          const video = event.currentTarget, ms = [2000, 4000, 8000, 16000][retries.current++]
          if (ms) setTimeout(() => { if (video.isConnected) video.load() }, ms)
        } : undefined}
        onLoadedMetadata={event => setFacts(filmFacts(event.currentTarget))} />
    </div>
    <div className="film-ready-notice-content">
      <div id={titleId}>
        {name && <p className="film-ready-news"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="M4.5 10.6l3.6 3.6 7.4-8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg><UiLabel>Your film is ready</UiLabel></p>}
        <h2 dir="auto">{name ?? <UiLabel>Your film is ready</UiLabel>}</h2>
      </div>
      <p className="film-ready-facts" data-film-facts="">{facts?.line ?? '\u00a0'}</p>
      <div className="film-ready-notice-actions">
        <button className="film-ready-watch" type="button" onClick={watch}><svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M6 3.9v12.2c0 .8.9 1.3 1.6.9l9.3-6.1c.6-.4.6-1.3 0-1.7L7.6 3C6.9 2.6 6 3.1 6 3.9z" /></svg><UiLabel>Watch</UiLabel></button>
        <a className="film-ready-download" href={src} download data-ready-download=""
          onClick={event => {
            if (!inline) {
              void trackEvent('film_ready_notice_action', { action: 'download', video_id: videoId })
              onClose()
            }
            onDownload(event)
          }}><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.2v9M6.2 8.7l3.8 3.8 3.8-3.8M4 16.6h12" /></svg><UiLabel>Download</UiLabel></a>
      </div>
      <a className="film-ready-saved" href={'/library?v=' + encodeURIComponent(videoId)}
        onClick={() => { if (!inline) void trackEvent('film_ready_notice_action', { action: 'library', video_id: videoId }) }}><UiLabel>Saved in your Library</UiLabel></a>
      {next && <div className="film-ready-next">{next}</div>}
    </div>
  </dialog>
}
