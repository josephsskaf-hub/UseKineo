'use client'

import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { signalFilmReady } from '@/lib/filmReadySignal1312'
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
    try { void Notification.requestPermission().then(permission => setAvailable(permission === 'default')).catch(() => {}) } catch { /* generation continues */ }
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

export function FilmReadyNotice({ src, poster, videoId, onClose, onWatch, onDownload }: {
  src: string
  poster: string | null
  videoId: string
  onClose: () => void
  onWatch: () => void
  onDownload: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [motion, setMotion] = useState(false)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal()
    else if (!dialog.open) dialog.setAttribute('open', '')
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setMotion(!preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])

  function watch() {
    void trackEvent('film_ready_notice_action', { action: 'watch', video_id: videoId })
    onClose()
    onWatch()
  }

  return <dialog ref={ref} className="film-ready-notice" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="film-ready-notice-preview">
      <video src={src} poster={poster ?? undefined} autoPlay={motion} muted loop playsInline preload="metadata" aria-hidden="true" />
      <button className="film-ready-close" type="button" aria-label="Close" onClick={onClose}>×</button>
    </div>
    <div className="film-ready-notice-content">
      <h2 id={titleId}><UiLabel>Your film is ready</UiLabel></h2>
      <div className="film-ready-notice-actions">
        <button className="film-ready-watch" type="button" onClick={watch}><UiLabel>Watch</UiLabel></button>
        <a className="film-ready-download" href={src} download data-ready-download=""
          onClick={event => {
            void trackEvent('film_ready_notice_action', { action: 'download', video_id: videoId })
            onClose()
            onDownload(event)
          }}><UiLabel>Download</UiLabel></a>
      </div>
    </div>
  </dialog>
}
