'use client'

import { useEffect, useImperativeHandle, type Ref, useRef, useState, type ReactNode } from 'react'
import { useNaLingua } from '@/components/NaLingua'
import './cinema14.css'

export function ShareGlyph() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d="M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3" />
  </svg>
}

export default function CinemaHero({playRef, title, label, children, actions, share, followUp, publicFilm, failed, watch = 'Watch film', closeLabel = 'Close player'}:{
  title: string; label: ReactNode; children: ReactNode; actions?: ReactNode; share?: ReactNode; followUp?: ReactNode
  publicFilm?: boolean; failed?: boolean; watch?: string; closeLabel?: string
  playRef?: Ref<() => void>
}) {
  const naLingua = useNaLingua()
  const root = useRef<HTMLDivElement>(null)
  const [watching, setWatching] = useState(false)
  const full = watching || failed
  useEffect(() => {
    const video = root.current?.querySelector('video')
    if (video) video.controls = !!full
  }, [full])
  useImperativeHandle(playRef, () => start)
  const Heading = publicFilm ? 'h1' : 'h2'
  const words = title.trim().split(/\s+/)
  const tail = words.length > 1 ? words.pop() : ''
  function start() {
    const video = root.current?.querySelector('video')
    if (!video) return
    setWatching(true)
    video.controls = true
    video.loop = false
    video.muted = false
    if (video.readyState > 0) video.currentTime = 0
    void video.play().catch(() => { /* Native controls remain available. */ })
    video.focus({preventScroll:true})
    root.current?.scrollIntoView({block:playRef ? 'center' : 'nearest'})
  }
  function close() {
    root.current?.querySelector('video')?.pause()
    setWatching(false)
    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('.kc-watch')?.focus({preventScroll:true}))
  }
  return <><div ref={root} className="kc-hero" data-full={!!full} data-public={!!publicFilm}
    onKeyDown={e => { if (e.key === 'Escape' && watching) close() }}>
    <div className="kc-media" onEndedCapture={close}>{children}</div>
    {watching && !failed && <button type="button" className="kc-close" aria-label={naLingua(closeLabel)} onClick={close}>×</button>}
    <div className="kc-overlay">
      <div className="kc-label">{naLingua(label)}</div>
      <Heading dir="auto" translate="no" className="kc-name" title={title}>{words.join(' ')}{tail && <> <em>{tail}</em></>}</Heading>
      <div className="kc-actions">
        {!full && <button type="button" className="kc-watch" onClick={start}><svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14"><path fill="currentColor" d="M2 1L15 8 2 15Z"/></svg>{naLingua(watch)}</button>}
        {naLingua(actions)}{naLingua(share)}
      </div>
    </div>
  </div>{followUp}</>
}
