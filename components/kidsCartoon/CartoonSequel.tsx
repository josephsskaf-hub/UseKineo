'use client'

import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { chapterTheme, nextCartoonIdeas, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import ChapterArt from './ChapterArt'
import './cartoonSequel.css'

const copy = {
  en: ['Next episode', 'What happens next?', 'Choose an idea to edit. No credits used.', 'Open my episode plan'],
  pt: ['Próximo episódio', 'E agora, o que acontece?', 'Escolha uma ideia para editar sem usar créditos.', 'Abrir meu plano de episódios'],
  es: ['Próximo episodio', '¿Qué pasa ahora?', 'Elige una idea para editar sin usar créditos.', 'Abrir mi plan de episodios'],
}

export default function CartoonSequel({ memory, surface, onChoose, onPlan, ui = 'en' }: {
  memory: CartoonMemory; surface: 'library' | 'delivery'
  onChoose: (choice: NextCartoon) => void; onPlan?: () => void; ui?: keyof typeof copy
}) {
  const [label, heading, hint, plan] = copy[ui]
  const theme = chapterTheme(memory.ending)
  const cast = memory.cast.map(id => kidsCharacter(id, true)!)
  const names = [...cast.map(c => c.name), ...(memory.guests ?? []).map(g => g.kind ? g.name + ' (' + g.kind + ')' : g.name)]
  return (
    <section className="kcs12" aria-label={label} data-cartoon-sequel={surface}>
      <header className="kcs12-head">
        <div>
          <div className="kcs12-line">{label} <span>·</span> {names.join(' & ')}</div>
          <h3>{heading}</h3>
        </div>
        <span className="kcs12-cast">{cast.slice(0, 3).map(c => <img alt="" src={c.portrait} key={c.id} />)}</span>
      </header>
      <div className="kcs12-end" lang={memory.language}>“{memory.ending}”</div>
      <div className="kcs12-choices">
        {nextCartoonIdeas(memory, ui).map((choice, index) => (
          <button className="kcs12-choice" key={choice.title} type="button" data-cartoon-choice={index + 1}
            onClick={() => onChoose(choice)}>
            <ChapterArt theme={theme} index={index} />
            <span><b>{choice.title}</b><span className="kcs12-hint">{choice.hint}</span></span>
            <span aria-hidden="true" className="kcs12-arrow">→</span>
          </button>
        ))}
      </div>
      <div className="kcs12-edit">{hint}</div>
      {onPlan && <button type="button" className="kcs12-plan" onClick={onPlan}>{plan} →</button>}
    </section>
  )
}
