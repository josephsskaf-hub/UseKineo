'use client'

import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { houseFilms } from '@/lib/seo/houseFilmIdeas'
import { PUBLIC_ENGINE_EXAMPLES } from '@/lib/publicExamples'

const id = 'fbc5d391-316f-4757-aa54-0565f698cb9f'
const poster = '/posters/showcase-sep22/' + id + '.webp'

type Props = {
  idea: string
  changeIdea: (value: string) => void
  submit: () => void
  controls: ReactNode
  error: string
  box: RefObject<HTMLDivElement>
}

export default function SalviaOpening({ idea, changeIdea, submit, controls, error, box }: Props) {
  const [film] = useState(() => houseFilms().find(item => item.id === id)!)
  const clip = PUBLIC_ENGINE_EXAMPLES.find(item => item.id === id)!
  const video = useRef<HTMLVideoElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  async function togglePreview() {
    const player = video.current
    if (!player) return
    if (!player.paused) { player.pause(); return }
    try {
      await player.play()
      void trackEvent('home_preview_opened', { clip_id: id, card: 'films', home_variant: 'film_cartoon' }, '/')
    } catch { setFailed(true) }
  }

  return <section className="sage-opening" aria-labelledby="sage-film-title">
    <video ref={video} className="sage-screen" poster={poster} src={clip.videoPath} muted playsInline loop preload="none"
      aria-label={film.title} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
    <div className="sage-screen-shade" aria-hidden="true" />
    <div className="sage-play-row">
      {failed ? <a href={clip.videoPath}><UiLabel>Open preview</UiLabel></a>
        : <button type="button" onClick={togglePreview} aria-pressed={playing}><UiLabel>{playing ? 'Pause preview' : 'Play preview'}</UiLabel></button>}
    </div>
    <div className="sage-foreground">
      <div className="sage-title-block">
        <p className="sage-credit"><UiLabel>House film</UiLabel> · {film.engineName}</p>
        <h1 id="sage-film-title">Dinner still warm.<span>Everyone gone.</span></h1>
      </div>
      <figure className="sage-prompt">
        <figcaption><UiLabel>Original prompt</UiLabel> · {film.engineName}</figcaption>
        <blockquote lang="en">{film.idea}</blockquote>
      </figure>
      <div className="sage-composer" data-home-idea-box="" ref={box}>
        <form onSubmit={event => { event.preventDefault(); submit() }}>
          <div className="sage-field-label"><label htmlFor="sage-idea"><UiLabel>Your film idea</UiLabel></label>
            <button type="button" onClick={() => { changeIdea(film.idea); field.current?.focus() }}><UiLabel>Use this prompt</UiLabel></button></div>
          <textarea id="sage-idea" ref={field} value={idea} onChange={e => changeIdea(e.target.value)} placeholder="A radio crackles aboard an empty ship…" />
          {error && <p role="alert">{error}</p>}
          <button className="sage-open-editor" type="submit"><UiLabel>Open film editor</UiLabel><span aria-hidden="true">→</span></button>
        </form>
      </div>
    </div>
    {controls}
  </section>
}

