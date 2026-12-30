'use client'

import { useRef, useState } from 'react'
import CinemaHero from '@/components/library/CinemaHero'
import { trocarContaDoFilme } from '@/lib/auth/sairDaContaCliente'

type Props = { id: string; title: string; next: string | null; library: string | null }

// played measures playback, not the cursor: seeking past 3s is not a watch.
export default function EmailPlayer({ id, title, next, library }: Props) {
  const src = '/v/' + id + '/play'
  const [watched, setWatched] = useState(false)
  const counted = useRef(false)
  const player = <video src={src} autoPlay muted loop playsInline preload="metadata" onTimeUpdate={event => {
    const video = event.currentTarget
    if (counted.current || video.seeking || document.visibilityState !== 'visible') return
    const ranges = video.played
    let seconds = 0
    for (let i = 0; i < ranges.length; i++) seconds += ranges.end(i) - ranges.start(i)
    if (seconds < 3) return
    counted.current = true
    setWatched(true)
    void fetch(src, { method: 'POST', keepalive: true, headers: { 'X-Kineo-Watched': '3' } }).catch(() => {})
  }} />

  return <>
    <div className="kc-projection">
      <CinemaHero title={title} label="Your film is ready" publicFilm watch="Play with sound">
        {player}
      </CinemaHero>
    </div>
    <div style={{ display: 'grid', justifyItems: 'center', gap: 18, marginTop: 22 }}>
      {next && <a href={next} style={{
        border: '1px solid ' + (watched ? '#ffb65b' : '#ffffff57'),
        background: watched ? '#ffb65b' : 'transparent', color: watched ? '#17120d' : '#fff9ef',
        textDecoration: 'none', fontWeight: 700, padding: '14px 25px', borderRadius: 99,
      }}>See what happens next</a>}
      {library ? <a style={{ color: '#fff9ef' }} href={library}>Save it to your library</a> :
        <div style={{ textAlign: 'center', maxWidth: 340, lineHeight: 1.45 }}>
          <p style={{ margin: 0 }}>This film belongs to another account. Sign in to that one to save it.</p>
          <button type="button" onClick={() => void trocarContaDoFilme(id)} style={{
            font: 'inherit', fontWeight: 700, color: '#ffe0b8', background: 'transparent',
            cursor: 'pointer', border: 0, padding: '12px 16px', textDecoration: 'underline',
          }}>Sign out and switch accounts</button>
        </div>}
      <a style={{ color: '#c6c6ca', fontSize: 14 }} href={src + '?download=1'} download="kineo-film.mp4">Download the file</a>
    </div>
  </>
}
