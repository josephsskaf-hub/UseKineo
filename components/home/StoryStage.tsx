'use client'

import { useRef, useState, type ReactNode } from 'react'
import { SHOWCASE_ROTATION, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { HOME_ENGINE_EXAMPLES } from '@/lib/homeVideoCuration'
import HomeIdeaBox from './HomeIdeaBox'
import { openingShip } from '@/components/siteNovo/SalviaOpening'
import './story-stage.css'

type StageProps = {
  signedIn: boolean
  openingOwner?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  editorLink: (kind: ShowcaseKind, style: string, label: string, position: number, item: ShowcaseExample) => ReactNode
}

function feature(id: string, idea: string): ShowcaseExample {
  const film = HOME_ENGINE_EXAMPLES.find(f => f.id === id && f.ownershipEvidence === 'founder_confirmed_owned')
  if (!film?.posterPath || !film.homePreviewPath) throw new Error('Missing home preview ' + id)
  const [, title, subtitle] = covers[id]
  return { id, kind: 'film', title: title + ' ' + subtitle, poster: film.posterPath, src: film.homePreviewPath, idea }
}

type Copy = [string, string, string, string]
const covers: Record<string, Copy> = {
  [openingShip.id]: ['Mystery', 'The empty ship', 'in the storm', 'A ship emerges from the mist. The sails are full. Where is the crew?'],
  'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ['Thriller', 'The night', 'train', 'A woman boards the last train. Someone has left a red suitcase in her seat.'],
  'f3de57b0-3486-4400-ba72-c9390774d426': ['Adventure', 'Nine in', 'the snow', 'Nine hikers cross a mountain pass. By dawn, their tent is empty.'],
  '7ffd064e-cb37-4a97-a207-70a202bc72b6': ['History', 'The secret', 'alphabet', 'A book full of strange plants. A language no one can read.'],
  '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ['Sci-fi', 'A light', 'in the dark', 'One star blinks twice. A girl flashes her torch. The sky answers.'],
  'raposa-lanterna': ['Adventure', 'Fox and', 'the lantern', 'A little fox lights a path through the forest with a single lantern.'],
  dragaozinho: ['Adventure', 'The little dragon', 'afraid of fire', 'A tiny dragon comes face to face with the one thing he fears most.'],
  wolf: ['Adventure', 'The little', 'wolf pup', 'A young wolf sets out to find a voice of his own.'],
  pumpkin: ['Fantasy', 'The pumpkin', 'in the pointed hat', 'What kind of magic can a little pumpkin hide under a hat?'],
  'boneco-de-neve': ['Adventure', 'The snowman', 'and the sun', 'Can a snowman find a way to enjoy a sunny day?'],
}

export const featuredFilms: readonly ShowcaseExample[] = [
  openingShip,
  feature('ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', 'Shoot a quiet thriller on a night train. A woman finds a red suitcase on her seat. Push in on the luggage tag as she recognizes her own handwriting.'),
  feature('f3de57b0-3486-4400-ba72-c9390774d426', 'Tell the mystery of the Dyatlov Pass expedition through a silent mountain landscape. Follow nine tracks to an empty tent in the snow and leave the ending open.'),
  feature('7ffd064e-cb37-4a97-a207-70a202bc72b6', 'Make a short about the Voynich manuscript. Follow a fingertip across the unknown script, then reveal a strange botanical drawing as the page turns. Warm light, close details.'),
  feature('9aacaf46-49d9-46fb-8b7e-ef7d01d77592', 'Make a sci-fi short about a girl watching the stars. She blinks a flashlight twice. Pull back as the same pattern travels across the night sky.'),
]

const cartoons = SHOWCASE_ROTATION.cartoon
const stories: Record<ShowcaseKind, readonly ShowcaseExample[]> = {
  film: featuredFilms,
  cartoon: [
    ...['raposa-lanterna', 'dragaozinho', 'wolf', 'pumpkin'].flatMap(id => cartoons.filter(x => x.id === id)),
    { kind: 'cartoon', id: 'boneco-de-neve', title: 'The snowman and the sun',
      poster: '/posters/galeria/boneco-de-neve.webp', src: '/previews/galeria/boneco-de-neve.mp4' },
  ],
}

// Keep the two choices independent. Selecting a scene never generates a video.
export default function StoryStage({ play, editorLink, signedIn, openingOwner }: StageProps) {
  const [kind, setKind] = useState<ShowcaseKind>('film')
  const [indices, setIndices] = useState({ film: 0, cartoon: 0 })
  const strip = useRef<HTMLDivElement>(null)
  function revealCard(i: number) {
    const row = strip.current
    const button = row?.querySelectorAll<HTMLButtonElement>('.ks-thumb')[i]
    if (!row || !button || row.scrollWidth <= row.clientWidth) return
    row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2
  }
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
  const head = <div className="ks-header">
    <div className="ks-nav" role="group" aria-label={choose}>
      {(['film','cartoon'] as const).map(k => <button type="button" data-kind={k} key={k} aria-pressed={kind === k} onClick={() => { setKind(k); revealCard(indices[k]) }}>{copy(k === 'film' ? 'Film' : 'Cartoon')}</button>)}
    </div>
  </div>
  const story = <>
    <div aria-live="polite" aria-atomic="true" lang="en" className="ks-story">
      <div className="ks-tag">{copy('Made with Kineo')} · {genre}</div>
      <h1 id="edition-film-title">{title}{' '}<span>{italic}</span></h1>
      <p>{logline}</p>
    </div>
    <div className="ks-actions">
      <button type="button" className="ks-play" data-showcase-play={active.id} aria-label={watch + ' · ' + active.title}
        onClick={event => play(active, position, event.currentTarget)}>
        <svg viewBox="0 0 16 18" fill="currentColor" aria-hidden="true"><path d="M2 1Q1 .5 1 2v14q0 1.5 1 .9l13-7q1.3-.9 0-1.8z" /></svg>{watch}
      </button>
      {editorLink(kind, 'ks-cta', label, position, active)}
    </div>
  </>
  const rail = <div className="ks-footer">
      <div className="ks-railhead"><span>{choose}</span><div className="ks-bar" aria-hidden="true"><b>0{index + 1}</b><i/><span>0{group.length}</span></div></div>
      <div ref={strip} className="ks-rail" role="group" aria-label={choose}>
        {group.map((item, i) => <button className="ks-thumb" key={item.id} type="button" data-id={item.id} aria-pressed={index === i}
          aria-label={item.title} onClick={() => { setIndices(prev => ({ ...prev, [kind]: i })); revealCard(i) }}>
          <img alt="" src={item.poster} loading="lazy" decoding="async" />
          <strong lang="en"><small>{covers[item.id][0]}</small>{item.title}</strong>
          {index === i && <span aria-hidden="true" className="ks-selected">✓</span>}
        </button>)}
      </div>
    </div>
  return <HomeIdeaBox signedIn={signedIn} openingOwner={openingOwner ?? null} stage={{ head, story, rail, active }} />
}
