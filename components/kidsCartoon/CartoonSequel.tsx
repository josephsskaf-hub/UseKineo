'use client'

import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { nextCartoonIdeas, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import './cartoonSequel.css'

const copy = {
  en: ['Next episode', 'What happens next?', 'Choose an idea to edit. No credits used.', 'Open my episode plan'],
  pt: ['Próximo episódio', 'E agora, o que acontece?', 'Escolha uma ideia para editar sem usar créditos.', 'Abrir meu plano de episódios'],
  es: ['Próximo episodio', '¿Qué pasa ahora?', 'Elige una idea para editar sin usar créditos.', 'Abrir mi plan de episodios'],
}

function Mark({ index }: { index: number }) {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6">
      {index === 0 ? <path d="M11 2q.3 9 9 10-8.7 1-9 10Q10 13 2 12 10 11 11 2Zm8 0v5m-2.5-2.5h5" /> :
        index === 1 ? <><circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/></> :
          <path d="M3 12h18v9H3zM2 8h20v4H2zM12 8v13M12 8C-2 8 8-5 12 8c14 0 4-13 0 0Z"/>}
    </svg>
  )
}

export default function CartoonSequel({ memory, surface, onChoose, onPlan, ui = 'en' }: {
  memory: CartoonMemory; surface: 'library' | 'delivery'
  onChoose: (choice: NextCartoon) => void; onPlan?: () => void; ui?: keyof typeof copy
}) {
  const [label, heading, hint, plan] = copy[ui]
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
            <span className="kcs12-icon"><Mark index={index} /></span>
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
