'use client'

import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { chapterTheme, nextCartoonIdeas, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import { useStoryStills } from '../library/useStoryStills'
import type { SeasonGuide } from '@/lib/library/seasonGuide'
import ChapterArt from './ChapterArt'
import { useEffect, useRef, useState } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { NEXT_STEP_CLICKED, NEXT_STEP_SHOWN } from '@/lib/growth/filmNextSteps'
import './cartoonSequel.css'
import InviteSlot from '@/components/originals/InviteSlot'
import { EpisodeArt } from '@/components/originals/EpisodeArt'
import { artwork, cartoonStory, ORIGINALS_PREVIEW } from '@/lib/originals/story'

const copy = {
  en: ['Next episode', 'What happens next?', 'Choose an idea to edit. No credits used.', 'Open my episode plan'],
  pt: ['Próximo episódio', 'E agora, o que acontece?', 'Escolha uma ideia para editar sem usar créditos.', 'Abrir meu plano de episódios'],
  es: ['Próximo episodio', '¿Qué pasa ahora?', 'Elige una idea para editar sin usar créditos.', 'Abrir mi plan de episodios'],
}

export default function CartoonSequel({ nextPart, watchCurrent, source, memory, surface, onChoose, onPlan, ui = 'en', videoId, guide, translate: t = text => text }: {
  guide?: SeasonGuide; translate?: (text:string)=>string
  nextPart?: number
  watchCurrent?: () => void
  memory: CartoonMemory; surface: 'library' | 'delivery'
  source?: string; videoId?: string
  onChoose: (choice: NextCartoon) => void; onPlan?: () => void; ui?: keyof typeof copy
}) {
  const [label, heading, hint, plan] = copy[ui]
  const group = guide?.group
  const part = guide?.part
  const season = group === 'guide' ? guide : undefined
  const choices = useRef<HTMLDivElement>(null)
  const ideas = nextCartoonIdeas(memory, ui)
  const [picked, pick] = useState<number | null>(null)
  const preview = nextPart && picked != null ? ideas[picked] : undefined
  const opening = useRef(false)
  const art = ORIGINALS_PREVIEW ? artwork(cartoonStory(memory)) : null
  const stills = useStoryStills(choices,art ? undefined : source)
  const seen = useRef(new Set<string>())
  const parent = videoId && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(videoId) ? videoId : null
  useEffect(() => {
    const root = choices.current
    const key = surface + '/' + parent + '/' + (group ?? '')
    if (!parent || !root || seen.current.has(key) || typeof IntersectionObserver === 'undefined') return
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!active || document.visibilityState !== 'visible' || seen.current.has(key) ||
          !entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      seen.current.add(key)
      observer.disconnect()
      void trackClosedEvent(NEXT_STEP_SHOWN, {video_id: parent, surface, suggestion:'continue', format:'cartoon',
        ...(group ? {season_1512:group, chapter:part} : {})})
    }, {threshold:0.5})
    const observe = () => {
      observer.disconnect()
      if (!seen.current.has(key) && document.visibilityState === 'visible') observer.observe(root)
    }
    observe()
    document.addEventListener('visibilitychange',observe)
    return () => { active = false; observer.disconnect(); document.removeEventListener('visibilitychange',observe) }
  }, [parent,surface,group,part])
  const ending = <div className="kcs12-end" translate="no" dir="auto" lang={memory.language}>“{memory.ending}”</div>
  const theme = chapterTheme(memory.ending)
  const cast = memory.cast.map(id => kidsCharacter(id, true)!)
  function edit(choice: NextCartoon, index: number) {
    if (parent) void trackClosedEvent(NEXT_STEP_CLICKED, {video_id: parent, surface, suggestion:'continue', format:'cartoon', choice:index+1, ...(group ? {season_1512:group, chapter:part} : {})})
    onChoose({ ...choice, title: t(choice.title) })
  }
  const names = [...cast.map(c => c.name), ...(memory.guests ?? []).map(g => g.kind ? g.name + ' (' + g.kind + ')' : g.name)]
  return (
    <section className="kcs12 kc-story" aria-label={t(label)} data-cartoon-sequel={surface}>
      <header className="kcs12-head">
        <div>
          <div className="kcs12-line">{nextPart ? t('Chapter') + ' ' + nextPart + ' · ' + t('Story ideas') : t(label)} <span>·</span> {names.join(' & ')}</div>
          <h3>{season ? t(season.part === 1 ? 'Make this a trilogy' : 'Plan the finale') : t(heading)}</h3>
        </div>
        <span className="kcs12-cast">{cast.slice(0, 3).map(c => <img alt="" src={c.portrait} key={c.id} />)}</span>
      </header>
      <p style={{fontSize:14,margin:'4px 0 10px',fontWeight:600}} data-cartoon-setup="">Standard · {memory.duration} s · {memory.language.toUpperCase()}</p>
      {season && <div className="kcs12-season" data-season-plan={season.part}>
        <ol aria-label={t('Three chapters')}>
          {[1,2,3].map(n => <li key={n} aria-current={n === season.part + 1 ? 'step' : undefined}>
            <span>{n <= season.part ? '✓' : '0' + n}</span>
            <b>{t(n <= season.part ? 'Ready' : n === 2 ? 'Next episode' : 'Finale')}</b>
          </li>)}
        </ol>
        <div>{t(season.part === 1 ? 'Two more chapters' : 'One more chapter')} · <strong>{season.remaining} {t('credits')}</strong>
          {season.part === 1 && <> ({season.each} {t('each')})</>}</div>
        <small>{t('Review each chapter before generating.')}</small>
      </div>}
      <details className="kcs12-original">
        <summary>{t('Original ending')} · {memory.language.toUpperCase()}</summary>
        {ending}
      </details>
      <div className="kcs12-choices" ref={choices}>
        {ideas.map((choice, index) => (
          <button className="kcs12-choice" key={choice.title} type="button" data-cartoon-choice={index + 1}
            aria-pressed={nextPart ? picked === index : undefined}
            onClick={() => {
              if (nextPart) { pick(index); return }
              edit(choice,index)
            }}>
            {art ? <EpisodeArt art={art} index={index}/> : stills[index] || cast.length ? <img alt="" src={stills[index] || cast[index % cast.length].portrait} /> : <ChapterArt theme={theme} index={index} />}
            <span><b>{t(choice.title)}</b><span className="kcs12-hint">{t(choice.hint)}</span></span>
            <span aria-hidden="true" className="kcs12-arrow">→</span>
          </button>
        ))}
      </div>
      {preview && picked !== null ? <div className="story-draft" aria-live="polite">
        <div><b>{t('Draft')} · {t(preview.title)}</b>
          <p lang={memory.language} dir="auto" translate="no">{preview.plot}</p>
          <small>{t('No credits used.')}</small>
          {watchCurrent && <button type="button" style={{display:'block',color:'#fff',background:'none',padding:'10px 0',fontSize:13}} onClick={watchCurrent}>▶ {t('Watch film')} · {t('Chapter')} {(nextPart ?? 2) - 1}</button>}
        </div>
        <button type="button" onClick={() => {
          if (opening.current) return
          opening.current = true
          edit(preview,picked)
          // Storage may be disabled or the user may return here from the editor.
          window.setTimeout(() => { opening.current = false }, 1000)
        }}>{t('Edit chapter')} {nextPart} →</button>
      </div> : <div className="kcs12-edit">{t(nextPart ? 'Preview an idea here. No credits used.' : hint)}</div>}
      {onPlan && <button type="button" className="kcs12-plan" onClick={onPlan}>{t(plan)} →</button>}
      {ORIGINALS_PREVIEW && parent && source && <InviteSlot key={parent} film={parent} name={cast[0]?.name || 'My cartoon'} story={cartoonStory(memory)} src={source} edit={index=>onChoose(nextCartoonIdeas(memory,ui)[index])}/>}
    </section>
  )
}
