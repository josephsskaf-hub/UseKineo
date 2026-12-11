'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import { SHOWCASE_FILMS } from '@/lib/home/twoDoorsShowcase'
import { MWK_EXTRA_FILMS } from '@/lib/ui/mwkExtraFilms'
import { HOME_PLUGIN_FLIGHT_1112 } from '@/lib/home/homePluginFlightRelease1112'
import { HomePluginFlight } from './HomePluginFlight'
import './home-plugin-entry.css'

const PORTO_FILM_ID = 'b00c9ae8-0741-4726-aa44-763689a23c9f'
const porto = MWK_EXTRA_FILMS.find(film => film.id === PORTO_FILM_ID)
const story = SHOWCASE_FILMS.find(film => film.id === 'pescador')

function PortoPreview({ src, poster }: { src: string; poster: string }) {
  const player = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false)
  const [manualPlay, setManualPlay] = useState<boolean | null>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = player.current
    if (!video) return
    if (typeof IntersectionObserver !== 'function') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const video = player.current
    if (!video) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncPlayback = () => {
      if (visible && (manualPlay ?? !preference.matches)) void video.play().catch(() => setPlaying(false))
      else video.pause()
    }
    syncPlayback()
    preference.addEventListener('change', syncPlayback)
    return () => preference.removeEventListener('change', syncPlayback)
  }, [manualPlay, visible])

  return (
    <figure className="home-plugin-phone">
      <video ref={player} src={src} poster={poster} muted loop playsInline preload="none"
        aria-label={porto?.title}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <figcaption><UiLabel>Made with Kineo</UiLabel></figcaption>
      <button type="button" className="home-plugin-play"
        aria-label={playing ? 'Pause film preview' : 'Play film preview'}
        onClick={() => setManualPlay(!playing)}>
        <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
      </button>
    </figure>
  )
}

export default function HomePluginEntry() {
  if (!porto?.previewUrl || !porto.posterUrl || !story?.idea) return null
  if (HOME_PLUGIN_FLIGHT_1112) {
    const film = { previewUrl: porto.previewUrl, posterUrl: porto.posterUrl, title: porto.title }
    return <HomePluginFlight direction={HOME_PLUGIN_FLIGHT_1112} film={film} />
  }
  const studio = '/create/film?' + new URLSearchParams({ ideia: story.idea, script_mode: 'ai' }).toString()
  const cinemaStyle = { '--plugin-backdrop': 'url("' + story.poster + '")' } as CSSProperties

  return (
    <section className="wrap home-plugin-entry" aria-labelledby="home-plugin-title">
      <div className="home-plugin-cinema" style={cinemaStyle}>
        <div className="home-plugin-title">
          <span className="home-plugin-badge"><UiLabel>New · v1.2</UiLabel></span>
          <h2 id="home-plugin-title"><UiLabel>Kineo inside ChatGPT</UiLabel></h2>
          <a className="btn btn-w" href={CHATGPT_SCRIPTS_LISTING_URL}
            onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing' }) }}>
            <UiLabel>Get Kineo in ChatGPT</UiLabel>
          </a>
        </div>
        <PortoPreview src={porto.previewUrl} poster={porto.posterUrl} />
        <div className="home-plugin-glass">
          <div className="home-plugin-chat-label"><UiLabel>Example conversation</UiLabel></div>
          <p className="home-plugin-message">Write a short film about an old fisherman in Porto watching for his brother’s boat.</p>
          <div className="home-plugin-answer">
            <div className="home-plugin-author"><KineoBrandIcon size={18} /> Kineo AI</div>
            <p><strong>{porto.title}</strong><br />As the city lights come on, a small wooden boat drifts into the harbor.</p>
          </div>
          <Link className="home-plugin-studio-link" href={studio}><UiLabel>Open in Kineo Studio</UiLabel><span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  )
}
