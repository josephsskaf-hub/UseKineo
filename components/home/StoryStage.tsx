'use client'

import { useState, type ReactNode } from 'react'
import { SHOWCASE_ROTATION, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import './story-stage.css'

type StageProps = {
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  editorLink: (kind: ShowcaseKind, style: string, label: string, position: number, item: ShowcaseExample) => ReactNode
}

const cartoons = SHOWCASE_ROTATION.cartoon
const stories: Record<ShowcaseKind, readonly ShowcaseExample[]> = {
  film: SHOWCASE_ROTATION.film,
  cartoon: [
    ...['raposa-lanterna', 'dragaozinho', 'wolf', 'pumpkin'].flatMap(id => cartoons.filter(x => x.id === id)),
    { kind: 'cartoon', id: 'boneco-de-neve', title: 'The snowman and the sun',
      poster: '/posters/galeria/boneco-de-neve.webp', src: '/previews/galeria/boneco-de-neve.mp4' },
  ],
}

type Copy = [string, string, string, string]
const covers: Record<string, Copy> = {
  volcano: ['Adventure', 'The volcano', 'watcher', 'A geologist watches the crater glow. Can she warn the village in time?'],
  lamen: ['Drama', 'The ramen shop', 'at 4 a.m.', 'A nurse walks in before dawn. The owner won’t take her money.'],
  leopardo: ['Wildlife', 'The snow', 'leopard', 'High in the Himalayas, a snow leopard vanishes into the snowfall.'],
  pescador: ['Drama', 'The fisherman', 'of Porto', 'Every night, he waits for his brother’s boat. Tonight, one drifts in.'],
  'raposa-lanterna': ['Adventure', 'Fox and', 'the lantern', 'A little fox lights a path through the forest with a single lantern.'],
  dragaozinho: ['Adventure', 'The little dragon', 'afraid of fire', 'A tiny dragon comes face to face with the one thing he fears most.'],
  wolf: ['Adventure', 'The little', 'wolf pup', 'A young wolf sets out to find a voice of his own.'],
  pumpkin: ['Fantasy', 'The pumpkin', 'in the pointed hat', 'What kind of magic can a little pumpkin hide under a hat?'],
  'boneco-de-neve': ['Adventure', 'The snowman', 'and the sun', 'Can a snowman find a way to enjoy a sunny day?'],
}

// Keep the two choices independent. Selecting a scene never generates a video.
export default function StoryStage({ play, editorLink }: StageProps) {
  const [kind, setKind] = useState<ShowcaseKind>('film')
  const [indices, setIndices] = useState({ film: 0, cartoon: 0 })
  const language = useInterfaceLanguage()
  const copy = useUiCopy()
  const group = stories[kind]
  const index = indices[kind]
  const active = group[index]
  const [genre, title, italic, logline] = covers[active.id]
  const position = kind === 'film' ? 1 : 2
  const label = kind === 'film' ? 'Use this idea'
    : language === 'pt' ? 'Usar este desenho' : language === 'es' ? 'Usar este dibujo' : 'Try this cartoon'
  const watch = language === 'pt' ? 'Assistir' : copy('Watch')
  const choose = language === 'pt' ? 'Escolha uma história' : language === 'es' ? 'Elige una historia' : 'Choose a story'
  return <section className="ks-stage" id="samples" data-kind={kind} data-id={active.id} aria-labelledby="ks-title">
    <div className="ks-header">
      <div className="ks-top"><svg className="ks-bolt" viewBox="0 0 18 28" fill="none" aria-hidden="true"><path d="M10 1 3 14h12L8 27" stroke="currentColor" strokeWidth="3" /></svg>{copy('Made with Kineo')}</div>
      <div className="ks-nav" role="group" aria-label={choose}>
        {(['film','cartoon'] as const).map(k => <button type="button" data-kind={k} key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{copy(k === 'film' ? 'Film' : 'Cartoon')}</button>)}
      </div>
    </div>
    <button type="button" className="ks-frame" aria-label={active.title + ' · ' + watch}
      onClick={event => play(active, position, event.currentTarget)}>
      <img className="ks-scene" alt="" src={active.poster} loading="lazy" decoding="async"
        width={kind === 'film' ? 1080 : 540} height={kind === 'film' ? 604 : 960} />
      <span aria-hidden="true"><svg viewBox="0 0 16 18" fill="currentColor"><path d="M2 1Q1 .5 1 2v14q0 1.5 1 .9l13-7q1.3-.9 0-1.8z" /></svg></span>
    </button>
    <div className="ks-article">
      <div aria-live="polite" aria-atomic="true" lang="en">
        <div className="ks-tag">{genre}</div>
        <h2 id="ks-title" className="ks-title"><span>{title}</span>{' '}<em>{italic}</em></h2>
        <p>{logline}</p>
      </div>
      <div className="ks-actions">
        <button type="button" className="ks-play" data-showcase-play={active.id} aria-label={watch + ' · ' + active.title}
          onClick={event => play(active, position, event.currentTarget)}>
          <svg viewBox="0 0 16 18" fill="currentColor" aria-hidden="true"><path d="M2 1Q1 .5 1 2v14q0 1.5 1 .9l13-7q1.3-.9 0-1.8z" /></svg>{watch}
        </button>
        {editorLink(kind, 'ks-cta', label, position, active)}
      </div>
    </div>
    <div className="ks-footer">
      <div className="ks-railhead"><span>{choose}</span><div className="ks-bar" aria-hidden="true"><b>0{index + 1}</b><i/><span>0{group.length}</span></div></div>
      <div className="ks-rail" role="group" aria-label={choose}>
        {group.map((item, i) => <button className="ks-thumb" key={item.id} type="button" data-id={item.id} aria-pressed={index === i}
          aria-label={item.title} onClick={() => setIndices(prev => ({ ...prev, [kind]: i }))}>
          <img alt="" src={item.poster} loading="lazy" decoding="async" /><strong lang="en">{item.title}</strong>
        </button>)}
      </div>
    </div>
  </section>
}
