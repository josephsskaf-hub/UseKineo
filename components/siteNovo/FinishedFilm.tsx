'use client'

// KINEO-HOME-FILME-PRONTO-2212 [dono 22/12 22:28] — no computador, ao lado do título, o MESMO filme da abertura do jeito que ele sai:
// na vertical, com a legenda queimada. Só monta depois da hidratação, em tela larga e sem movimento reduzido ou economia de dados; no
// celular nada muda e nada a mais é baixado. O desenho já ocupa esse lado da tela e não recebe a moldura.
import { useEffect, useRef, useState } from 'react'
import { finishedFilm } from '@/lib/home/stageFilms'
import type { ShowcaseExample } from '@/lib/home/twoDoorsShowcase'

export default function FinishedFilm({ item }: { item: ShowcaseExample }) {
  const [wide, setWide] = useState(false)
  const [ready, setReady] = useState('')
  const player = useRef<HTMLVideoElement>(null)
  const src = finishedFilm(item)

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (!window.matchMedia || connection?.saveData) return
    const queries = [window.matchMedia('(min-width: 1200px) and (min-height: 700px)'), window.matchMedia('(prefers-reduced-motion: reduce)')]
    const check = () => setWide(queries[0].matches && !queries[1].matches)
    check()
    queries.forEach(query => query.addEventListener?.('change', check))
    return () => queries.forEach(query => query.removeEventListener?.('change', check))
  }, [])

  // Follows the big film: it plays and pauses with it, so the pause button and the open player rule both.
  useEffect(() => {
    const film = player.current
    const screen = film?.closest('.ks-stage')?.querySelector<HTMLVideoElement>('video.edition-screen')
    if (!film || !screen) return
    const follow = () => {
      if (screen.paused) film.pause()
      else void film.play().catch(() => undefined)
    }
    follow()
    screen.addEventListener('play', follow)
    screen.addEventListener('pause', follow)
    return () => {
      screen.removeEventListener('play', follow)
      screen.removeEventListener('pause', follow)
      film.pause()
    }
  }, [wide, src])

  if (!wide || !src) return null
  return <div className="edition-finished" data-ready={ready === src || undefined} aria-hidden="true">
    <video key={src} ref={player} src={src} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setReady(src)} />
  </div>
}
