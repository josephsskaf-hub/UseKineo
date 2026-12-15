'use client'

import { useRef, useState } from 'react'
import type { FilmReference } from '@/lib/create/filmReference'
import './film-reference.css'

import { useUiCopy } from '@/components/InterfaceLanguage'

export default function FilmReferencePlayer({ film, settings }: { film: FilmReference; settings?: { format: string; seconds: number } }) {
  const t = useUiCopy()
  const player = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)

  async function play() {
    const node = player.current
    if (!node) return
    try {
      await node.play()
      node.focus({ preventScroll: true })
    } catch {
      if (node === player.current) setFailed(true)
    }
  }

  return <aside className="film-ref" aria-label="Reference film" data-playing={started || undefined}>
    {!started && <div className="film-ref-light" aria-hidden="true" style={{ backgroundImage: 'url("' + film.poster + '")' }} />}
    <video ref={player} poster={film.poster} src={film.src} aria-label={film.title}
      playsInline preload="none" controls={started} tabIndex={started ? 0 : -1}
      onPlaying={() => setStarted(true)} onEnded={() => setStarted(false)}
      onError={() => { setStarted(false); setFailed(true) }} />
    {!started && <div className="film-ref-cover">
      <span className="film-ref-credit">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="1.5" y="3" width="17" height="14" rx="2" /><path d="M5.5 3v14m9-14v14M2 7.5h3.5m9 0H18M2 12.5h3.5m9 0H18" />
        </svg>
        {t(settings ? 'Reference film' : 'Character preview')}
      </span>
      {settings && <span className="film-ref-settings" aria-live="polite" aria-atomic="true">
        <i data-frame={settings.format} aria-hidden="true" />
        {t('Your cut')} · {settings.format} · {settings.seconds}s
      </span>}
      <div className="film-ref-caption">
        <h2>{film.title}</h2>
        {failed ? <span role="status">{t('Preview unavailable')}</span> :
          <button type="button" aria-label={t('Play reference film') + ', ' + film.title} onClick={play}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.4c0-1 1.1-1.6 2-1.1l12 7.6c.85.53.85 1.67 0 2.2L9 20.7c-.9.5-2-.1-2-1.1z" /></svg>
          </button>}
      </div>
    </div>}
  </aside>
}
