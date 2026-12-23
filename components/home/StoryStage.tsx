'use client'

import { useRef, useState, type ReactNode } from 'react'
import { SHOWCASE_ROTATION, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { stageCover, stageLanguage } from '@/lib/home/stageLocale'
import { featuredFilms } from '@/lib/home/stageFilms'
import { CARTOON_WORLDS } from '@/lib/create/cartoonWorld'
import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import HomeIdeaBox from './HomeIdeaBox'
import './story-stage.css'

export { featuredFilms }

type StageProps = {
  signedIn: boolean
  openingOwner?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  editorLink: (kind: ShowcaseKind, style: string, label: string, position: number, item: ShowcaseExample) => ReactNode
}

export function heroName(item: ShowcaseExample) {
  if (item.kind !== 'cartoon') return ''
  return kidsCharacter(CARTOON_WORLDS.find(w => w.example === item.id)?.id)?.name ?? ''
}

export function continueLabel(item: ShowcaseExample, language: string) {
  const lead = heroName(item)
  return (language === 'pt' ? 'Continuar com ' : language === 'es' ? 'Seguir con ' : 'Continue with ') + lead
}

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
  const [genre, title, italic, logline] = stageCover(active.id, language)
  const coverTitle = (id: string) => stageCover(id, language).slice(1, 3).join(' ')
  const position = kind === 'film' ? 1 : 2
  const lead = heroName(active)
  const label = kind === 'film' ? copy('Use this idea')
    : copy('Continue with {name}').replace('{name}', heroName(active))
  const watch = language === 'pt' ? 'Assistir' : copy('Watch')
  const choose = language === 'pt' ? 'Escolha uma história' : language === 'es' ? 'Elige una historia' : copy('Choose a story')
  const chooseLead = language === 'pt' ? 'Quem ganha o próximo episódio?' : language === 'es' ? '¿Quién protagoniza el próximo episodio?' : copy('Who gets the next episode?')
  const prompt = lead ? chooseLead : choose
  const install = ({ es: 'Instalar', de: 'Installieren', fr: 'Installer', it: 'Installa', pt: 'Instalar' } as Record<string, string>)[language] ?? 'Install'
  const head = <div className="ks-header">
    <a href="/install" className="ks-install" target="_blank" rel="noopener" aria-label={install + ' Kineo'}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
      </svg>
      <span className="ks-install-full">{language === 'de' ? 'Kineo installieren' : install + ' Kineo'}</span>
      <span className="ks-install-short">{install}</span>
    </a>
    <div className="ks-nav" role="group" aria-label={choose}>
      {(['film','cartoon'] as const).map(k => <button type="button" data-kind={k} key={k} aria-pressed={kind === k} onClick={() => { setKind(k); revealCard(indices[k]) }}>{copy(k === 'film' ? 'Film' : 'Cartoon')}</button>)}
    </div>
  </div>
  const story = <>
    <div aria-live="polite" aria-atomic="true" lang={stageLanguage(language)} className="ks-story">
      <div className="ks-tag">{copy('Made with Kineo')} · {lead || genre}</div>
      <h1 id="edition-film-title">{title}{' '}<span>{italic}</span></h1>
      <p>{logline}</p>
    </div>
    <div className="ks-actions">
      <button type="button" className="ks-play" data-showcase-play={active.id} aria-label={watch + ' · ' + title + ' ' + italic}
        onClick={event => play(active, position, event.currentTarget)}>
        <svg viewBox="0 0 16 18" fill="currentColor" aria-hidden="true"><path d="M2 1Q1 .5 1 2v14q0 1.5 1 .9l13-7q1.3-.9 0-1.8z" /></svg>{watch}
      </button>
      {editorLink(kind, 'ks-cta', label, position, active)}
    </div>
  </>
  const rail = <div className="ks-footer">
      <div className="ks-railhead"><span>{prompt}</span><div className="ks-bar" aria-hidden="true"><b>0{index + 1}</b><i/><span>0{group.length}</span></div></div>
      <div ref={strip} className="ks-rail" role="group" aria-label={prompt}>
        {group.map((item, i) => <button className="ks-thumb" key={item.id} type="button" data-id={item.id} aria-pressed={index === i}
          aria-label={lead ? heroName(item) + ' · ' + coverTitle(item.id) : coverTitle(item.id)} onClick={() => { setIndices(prev => ({ ...prev, [kind]: i })); revealCard(i) }}>
          <img alt="" src={item.poster} loading={lead ? "eager" : "lazy"} decoding="async" />
          <strong>{lead ? heroName(item) : <><small>{stageCover(item.id, language)[0]}</small>{coverTitle(item.id)}</>}</strong>
          {index === i && <span aria-hidden="true" className="ks-selected">✓</span>}
        </button>)}
      </div>
    </div>
  return <HomeIdeaBox signedIn={signedIn} openingOwner={openingOwner ?? null} stage={{ head, story, rail, active, line: (active.idea ?? logline).match(/^[^.!?]+[.!?]?/)?.[0] ?? logline }} />
}
