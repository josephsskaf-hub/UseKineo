'use client'

import { useState } from 'react'
import type { CompletedParent } from '@/lib/offers/continuationEpisodeChoice'

export default function EpisodeFilmPreview({ film, label }: { film: CompletedParent; label: string }) {
  const [watching, setWatching] = useState(false)
  const [failed, setFailed] = useState(false)
  return <>
    <div className="episode-credit-film">
      <button className="episode-credit-preview" type="button" aria-label={watching ? 'Close film player' : 'Play ' + film.title}
        aria-expanded={watching} onClick={() => { setFailed(false); setWatching(open => !open) }}>
        {film.poster ? <img src={film.poster} alt="" /> : <video muted playsInline preload="metadata" src={film.video} aria-hidden="true" />}
        <span aria-hidden="true">{watching ? '−' : '▶'}</span>
      </button>
      <div><small>{label}</small><strong>{film.title}</strong></div>
    </div>
    {watching && <video className="episode-credit-player" controls playsInline autoPlay src={film.video} aria-label={film.title} onError={() => setFailed(true)} />}
    {failed && <p role="status">Return to your episode to reopen the film in the Studio.</p>}
  </>
}
