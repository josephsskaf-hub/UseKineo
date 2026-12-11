import React, { useRef, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import type { HomePluginFlightDirection } from '@/lib/home/homePluginFlightRelease1112'
import './home-plugin-flight-1112.css'
import './home-plugin-flight-portal-1112.css'
import './home-plugin-flight-hologram-1112.css'

type Film = { previewUrl: string; posterUrl: string; title: string }

function FilmView({ film }: { film: Film }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  function togglePlayback() {
    const video = videoRef.current
    if (!video) return
    if (!video.paused) {
      video.pause()
      return
    }
    if (!video.getAttribute('src')) video.src = film.previewUrl
    void video.play().catch(() => setPlaying(false))
  }

  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- existing local light poster */}
    <img className="film-picture" src={film.posterUrl} width={540} height={528} loading="lazy"
      alt="A fisherman looks out at a boat in Porto" />
    <video ref={videoRef} className="film-picture flight-video" aria-label={film.title}
      hidden={!playing} muted loop playsInline preload="none"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button className="play" type="button" onClick={togglePlayback}
      aria-label={playing ? 'Pause film preview' : 'Play film preview'}>
      <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
    </button>
  </>
}

function FilmCaption({ film }: { film: Film }) {
  return <figcaption>{film.title} <span>· <UiLabel>Made with Kineo</UiLabel></span></figcaption>
}

function Cabin({ film }: { film: Film }) {
  return <div className="bridge">
    <div className="rail left" aria-hidden="true" /><div className="rail right" aria-hidden="true" />
    <figure className="flight-window">
      <div className="glass">
        <FilmView film={film} />
        <i className="depth-lines" aria-hidden="true" /><span className="focus" aria-hidden="true" />
      </div>
      <FilmCaption film={film} />
    </figure>
  </div>
}

function FlightDesign({ direction, film }: { direction: HomePluginFlightDirection; film: Film }) {
  if (direction === 'A') return <Cabin film={film} />
  if (direction === 'B') return <div className="space">
    <i className="streaks" aria-hidden="true" />
    <figure className="portal">
      <div className="orbit"><FilmView film={film} /></div>
      <FilmCaption film={film} />
    </figure>
  </div>
  if (direction === 'C') return <div className="projection">
    <div className="beam" aria-hidden="true" />
    <figure className="hologram">
      <div className="plane"><FilmView film={film} /><i className="scan" aria-hidden="true" /></div>
      <FilmCaption film={film} />
    </figure>
    <div className="conversation">
      <div><small><UiLabel>Example prompt</UiLabel></small><UiLabel>An old fisherman waits for his brother’s boat.</UiLabel></div>
      <div><small>Kineo AI</small><UiLabel>A quiet film set in Porto at dusk.</UiLabel></div>
    </div>
  </div>
  return null
}

export function HomePluginFlight({ direction, film }: { direction: HomePluginFlightDirection; film: Film }) {
  return <section className="wrap home-plugin-flight" aria-labelledby="home-plugin-flight-title">
    <div className={`flight-stage ${direction}`}>
      <div className="intro">
        <h2 id="home-plugin-flight-title"><UiLabel>Kineo inside ChatGPT</UiLabel></h2>
        <a className="cta" href={CHATGPT_SCRIPTS_LISTING_URL}
          onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing' }) }}>
          <UiLabel>Get Kineo in ChatGPT</UiLabel><span aria-hidden="true">↗</span>
        </a>
      </div>
      <FlightDesign direction={direction} film={film} />
    </div>
  </section>
}
