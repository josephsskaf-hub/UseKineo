'use client'

import { useEffect, useRef, useState } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { availableKitFilms, kitCaption } from '@/lib/affiliateKit0201'
import './affiliate-kit-0201.css'

type Props = { baseLink: string; rate: string; collapsed: boolean }
type Film = typeof availableKitFilms[number]

function FilmPost({ film, caption }: { film: Film; caption: string }) {
  const player = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')
  const [download, setDownload] = useState<'idle' | 'busy' | 'failed'>('idle')

  useEffect(() => {
    const video = player.current
    if (!video) return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      observer.disconnect()
      void trackClosedEvent('affiliate_kit_viewed', { film_id: film.id })
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [film.id])

  async function copyPost() {
    try {
      await navigator.clipboard.writeText(caption)
      setCopy('done')
      void trackClosedEvent('affiliate_kit_copied', { film_id: film.id })
    } catch { setCopy('failed') }
  }

  async function saveFilm() {
    setDownload('busy')
    try {
      // The download attribute alone is ignored for cross-origin MP4s.
      const response = await fetch(film.url)
      if (!response.ok) throw new Error()
      const file = await response.blob()
      if (!file.size || file.type.startsWith('text/')) throw new Error()
      const anchor = document.createElement('a')
      anchor.href = URL.createObjectURL(file)
      anchor.download = film.id + '.mp4'
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(anchor.href), 60000)
      setDownload('idle')
      void trackClosedEvent('affiliate_kit_downloaded', { film_id: film.id })
    } catch { setDownload('failed') }
  }

  return (
    <div className="ak-post">
      <div className="ak-screen">
        <video ref={player} playsInline preload="metadata" controls={playing}
          src={film.url + '#t=0.1'} poster={film.poster || undefined} aria-label={film.title}
          onPlay={() => setPlaying(true)} onEnded={() => setPlaying(false)} />
        {!playing && <button type="button" aria-label={'Play ' + film.title}
          onClick={() => player.current?.play().catch(() => setPlaying(true))}>
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="27" fill="#0009" stroke="#fffc" />
            <path d="M23 17L40 28L23 39Z" fill="white" />
          </svg>
        </button>}
      </div>
      <div className="ak-copy">
        <h3>{film.title}</h3>
        <button type="button" className="ak-action" disabled={download === 'busy'} onClick={saveFilm}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
          </svg>
          {download === 'busy' ? 'Downloading…' : 'Download film'}
        </button>
        {download === 'failed' && <p role="status">Download unavailable. <a href={film.url} target="_blank" rel="noopener noreferrer">Open film to save it</a></p>}
        <div className="ak-caption" dir="ltr">{caption}</div>
        <button type="button" className="ak-action ak-primary" onClick={copyPost} aria-live="polite">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="8" y="8" width="13" height="13" rx="3" /><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
          </svg>
          {copy === 'done' ? 'Caption and link copied' : 'Copy caption and link'}
        </button>
        {copy === 'failed' && <p role="status">Select the caption above and copy it manually.</p>}
      </div>
    </div>
  )
}

export default function AffiliateKit0201({ baseLink, rate, collapsed }: Props) {
  const [film, select] = useState(availableKitFilms[0])
  const [open, setOpen] = useState(!collapsed)
  const root = useRef<HTMLElement>(null)
  const scrolled = useRef(false)
  useEffect(() => {
    if (scrolled.current || !root.current || new URLSearchParams(window.location.search).get('kit') !== '1') return
    if (!open) {
      setOpen(true)
      return
    }
    scrolled.current = true
    root.current.scrollIntoView({ block: 'start' })
  }, [open])
  if (!film) return null
  const caption = kitCaption(film, baseLink)
  if (!caption) return null

  return (
    <section id="affiliate-film-kit" className="ak-kit" ref={root} aria-label="Film sharing kit">
      {collapsed ? (
        <button type="button" className="ak-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Your first post is ready <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      ) : <h2>Your first post is ready</h2>}
      {open && <>
        <p><strong>{rate} recurring commission</strong> on eligible Creator and Studio payments</p>
        <FilmPost key={film.id} film={film} caption={caption} />
        {availableKitFilms.length > 1 && <div className="ak-options">
          <h3>Choose another film</h3>
          {availableKitFilms.filter(item => item !== film).map(item => (
            <button type="button" key={item.id} onClick={() => select(item)}>
              <video muted playsInline preload="metadata" src={item.url + '#t=0.1'} poster={item.poster || undefined} aria-hidden="true" />
              {item.title}<span aria-hidden="true">→</span>
            </button>
          ))}
        </div>}
      </>}
    </section>
  )
}
