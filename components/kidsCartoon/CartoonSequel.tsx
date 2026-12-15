'use client'

import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { chapterTheme, nextCartoonIdeas, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import { useStoryStills } from '../library/useStoryStills'
import ChapterArt from './ChapterArt'
import { useEffect, useRef } from 'react'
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

export default function CartoonSequel({ source, memory, surface, onChoose, onPlan, ui = 'en', videoId }: {
  memory: CartoonMemory; surface: 'library' | 'delivery'
  source?: string; videoId?: string
  onChoose: (choice: NextCartoon) => void; onPlan?: () => void; ui?: keyof typeof copy
}) {
  const [label, heading, hint, plan] = copy[ui]
  const choices = useRef<HTMLDivElement>(null)
  const art = ORIGINALS_PREVIEW ? artwork(cartoonStory(memory)) : null
  const stills = useStoryStills(choices,art ? undefined : source)
  const seen = useRef(new Set<string>())
  const parent = videoId && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(videoId) ? videoId : null
  useEffect(() => {
    const root = choices.current
    const key = surface + '/' + parent
    if (!parent || !root || seen.current.has(key) || typeof IntersectionObserver === 'undefined') return
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!active || document.visibilityState !== 'visible' || seen.current.has(key) ||
          !entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      seen.current.add(key)
      observer.disconnect()
      void trackClosedEvent(NEXT_STEP_SHOWN, {video_id: parent, surface, suggestion:'continue', format:'cartoon'})
    }, {threshold:0.5})
    const observe = () => {
      observer.disconnect()
      if (!seen.current.has(key) && document.visibilityState === 'visible') observer.observe(root)
    }
    observe()
    document.addEventListener('visibilitychange',observe)
    return () => { active = false; observer.disconnect(); document.removeEventListener('visibilitychange',observe) }
  }, [parent,surface])
  const theme = chapterTheme(memory.ending)
  const cast = memory.cast.map(id => kidsCharacter(id, true)!)
  const names = [...cast.map(c => c.name), ...(memory.guests ?? []).map(g => g.kind ? g.name + ' (' + g.kind + ')' : g.name)]
  return (
    <section className="kcs12 kc-story" aria-label={label} data-cartoon-sequel={surface}>
      <header className="kcs12-head">
        <div>
          <div className="kcs12-line">{label} <span>·</span> {names.join(' & ')}</div>
          <h3>{ui === 'en' ? <>What happens <em>next?</em></> : heading}</h3>
        </div>
        <span className="kcs12-cast">{cast.slice(0, 3).map(c => <img alt="" src={c.portrait} key={c.id} />)}</span>
      </header>
      <p style={{fontSize:14,margin:'4px 0 10px',fontWeight:600}} data-cartoon-setup="">Standard · {memory.duration} s · {memory.language.toUpperCase()}</p>
      <div className="kcs12-end" lang={memory.language}>“{memory.ending}”</div>
      <div className="kcs12-choices" ref={choices}>
        {nextCartoonIdeas(memory, ui).map((choice, index) => (
          <button className="kcs12-choice" key={choice.title} type="button" data-cartoon-choice={index + 1}
            onClick={() => {
              if (parent) void trackClosedEvent(NEXT_STEP_CLICKED, {video_id: parent, surface, suggestion:'continue', format:'cartoon', choice:index+1})
              onChoose(choice)
            }}>
            {art ? <EpisodeArt art={art} index={index}/> : stills[index] || cast.length ? <img alt="" src={stills[index] || cast[index % cast.length].portrait} /> : <ChapterArt theme={theme} index={index} />}
            <span><b>{choice.title}</b><span className="kcs12-hint">{choice.hint}</span></span>
            <span aria-hidden="true" className="kcs12-arrow">→</span>
          </button>
        ))}
      </div>
      <div className="kcs12-edit">{hint}</div>
      {onPlan && <button type="button" className="kcs12-plan" onClick={onPlan}>{plan} →</button>}
      {ORIGINALS_PREVIEW && parent && source && <InviteSlot key={parent} film={parent} name={cast[0]?.name || 'My cartoon'} story={cartoonStory(memory)} src={source} edit={index=>onChoose(nextCartoonIdeas(memory,ui)[index])}/>}
    </section>
  )
}
