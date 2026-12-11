'use client'

import React, { useRef, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import { MWK_EXTRA_FILMS } from '@/lib/ui/mwkExtraFilms'
import './home-plugin-entry.css'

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

const PORTO_FILM_ID = 'b00c9ae8-0741-4726-aa44-763689a23c9f'
const porto = MWK_EXTRA_FILMS.find(film => film.id === PORTO_FILM_ID)

export function HomePluginOpening() {
  return <aside className="edition-plugin-card" aria-label="Kineo inside ChatGPT">
    <h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- small, locally served OpenAI symbol */}
      <img src="/home-images/openai-blossom.svg" width={22} height={22} alt="" />
      <UiLabel>Kineo inside ChatGPT</UiLabel>
    </h2>
    <div className="edition-plugin-scene">
      <p><UiLabel>Example in ChatGPT</UiLabel></p>
      <span>You: A film about a ship in a storm.</span>
      <span>Kineo: Script ready · Open in Kineo.</span>
    </div>
    <a className="edition-plugin-link" href={CHATGPT_SCRIPTS_LISTING_URL}
      onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing', posicao: 'hero' }) }}>
      <UiLabel>Get Kineo in ChatGPT</UiLabel><span aria-hidden="true">↗</span>
    </a>
  </aside>
}

export default function HomePluginEntry() {
  if (!porto?.previewUrl || !porto.posterUrl) return null
  const film = { previewUrl: porto.previewUrl, posterUrl: porto.posterUrl, title: porto.title }
  return <section className="wrap home-plugin-flight" aria-label={film.title}>
    <div className="flight-stage A">
      <Cabin film={film} />
    </div>
  </section>
}
