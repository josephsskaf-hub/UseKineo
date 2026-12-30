import type { ReactNode } from 'react'
import FilmeDaCena from './FilmeDaCena'
import './filmStarter.css'

/** Both buttons submit the same public form, including edits, look and campaign. */
export default function FilmEnding({ anchor, submit, children }: { anchor: string; submit: string; children: ReactNode }) {
  return <section className="cena-fim" data-conv-end="">
    <FilmeDaCena nome="estacao" />
    {children}
    <div id={anchor + '-selection'} className="film-selection" />
    <div className="film-actions">
      <button className="cena-vai" type="submit" form={anchor + '-input-form'} formAction="/create/film">{submit} →</button>
      <a href={'#' + anchor}>Edit the idea</a>
    </div>
  </section>
}
