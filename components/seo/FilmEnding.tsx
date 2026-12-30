import type { ReactNode } from 'react'
import LinhaDeJaneiro from '@/components/growth/LinhaDeJaneiro'
import FilmeDaCena from './FilmeDaCena'
import './filmStarter.css'

/** Both buttons submit the same public form, including edits, look and campaign. */
export default function FilmEnding({ anchor, submit, idea, children }: { idea: string; anchor: string; submit: string; children: ReactNode }) {
  return <section className="cena-fim" data-conv-end="">
    <FilmeDaCena nome="estacao" />
    {children}
    <div id={anchor + '-selection'} className="film-selection" aria-live="polite"><span suppressHydrationWarning>{idea}</span></div>
    <div className="film-actions">
      <button className="cena-vai" type="submit" data-film-end="" aria-describedby={anchor + '-selection'} form={anchor + '-input-form'} formAction="/create/film">{submit} →</button>
      <a href={'#' + anchor + '-input'}>Edit the idea</a>
      <LinhaDeJaneiro lugar="answer_end" />
    </div>
  </section>
}
