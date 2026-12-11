import type { ReactNode } from 'react'
import ArrivalFilmPreview from '@/components/seo/ArrivalFilmPreview'
import { VITRINE_ACERVO } from '@/lib/seo/vitrinePaginas1011'

const CSS = `
  .kpl-arrival{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,246px);grid-template-areas:"title film" "idea film" "plans film";gap:10px 26px;align-items:start;text-align:left}
  .kpl-arrival>h1{grid-area:title;color:var(--kpl-text);margin-top:0!important}
  .kpl-arrival [data-arrival-film]{grid-area:film;display:block;width:100%;height:auto;aspect-ratio:9/16;max-height:430px;object-fit:contain;border-radius:16px;background:#111827}
  .kpl-arrival-idea{grid-area:idea;min-width:0}
  .kpl-arrival-idea>section,.kpl-arrival-idea>div,.kpl-arrival-idea>form{margin-top:0!important}
  .kpl-arrival-plans{grid-area:plans;display:flex;flex-wrap:wrap;gap:6px 16px;justify-self:start;font-size:14px;font-weight:700}
  .kpl-arrival-plans a{color:var(--kpl-accent)!important}
  @media(max-width:640px){
    .kpl-arrival{grid-template-columns:minmax(0,1fr);grid-template-areas:"title" "film" "idea" "plans";gap:10px}
    .kpl-arrival>h1{font-size:26px!important;line-height:1.12!important}
    .kpl-arrival [data-arrival-film]{height:clamp(156px,23svh,200px);aspect-ratio:auto}
    .kpl-arrival-idea [role="group"][aria-labelledby$="-mode-heading"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}
    .kpl-arrival-idea button[aria-pressed]{min-height:48px!important;padding:8px!important}
    .kpl-arrival-idea button[aria-pressed] span+span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    .kpl-arrival-idea textarea{min-height:72px!important;height:72px;padding:9px 12px!important}
    .kpl-arrival-idea form~[aria-label],.kpl-arrival-idea form~p{display:none!important}
  }`

type Film = { src: string; poster: string; title: string }

export default function ArrivalFold({ heading, form, plans, film = VITRINE_ACERVO.lobisomem }: {
  heading: ReactNode
  form: ReactNode
  plans?: ReactNode
  film?: Film
}) {
  return (
    <section className="kpl-arrival" data-kineo="arrival-fold">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {heading}
      <ArrivalFilmPreview src={film.src} poster={film.poster} title={film.title} />
      <div className="kpl-arrival-idea">{form}</div>
      {plans && <div className="kpl-arrival-plans">{plans}</div>}
    </section>
  )
}
