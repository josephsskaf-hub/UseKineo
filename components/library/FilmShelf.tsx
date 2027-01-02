'use client'
import { useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import Take2 from '@/components/video/Take2'
import type { LibraryFilm } from '@/lib/growth/libraryFilmShelf'
import FilmNextSteps from './FilmNextSteps'

export function FirstFilmShelf() {
  return <section className="film-shelf-empty"><div aria-hidden="true" className="film-shelf-art">▷</div><div>
    <h2>Your first film starts here.</h2><p>Once it’s ready, watch it here and choose what to make next.</p>
    <a className="btn btn-primary" href="/create/film" onClick={() => void trackEvent('library_create_clicked',{tab:'videos',video_count:0,placement:'empty'})}>Create a film →</a></div></section>
}

export default function FilmShelf({films,watch,download}: {films: LibraryFilm[]; watch:(id:string)=>void; download:(film:LibraryFilm)=>void}) {
  const [selected,setSelected] = useState<string | null>(null)
  const index = selected ? films.findIndex(film => film.id === selected) : -1
  const active = index < 0 ? films.length - 1 : index
  const film = films[active]
  if (!film) return null
  const start = Math.floor(active / 3) * 3
  return <section className="film-shelf" aria-label="Your films">
    <nav className="film-shelf-strip" aria-label="Your films in creation order">
      {start > 0 && <button aria-label="Previous films" onClick={() => setSelected(films[start-1].id)}>←</button>}
      {films.slice(start,start+3).map((item,i) => <button key={item.id} aria-pressed={item.id===film.id} onClick={() => setSelected(item.id)}>
        {item.thumbnail_url && <img src={item.thumbnail_url} alt="" />}Film {start+i+1}</button>)}
      {start+3 < films.length && <button aria-label="More films" onClick={() => setSelected(films[start+3].id)}>→</button>}
    </nav>
    <article className="film-shelf-feature"><div className="film-shelf-cover">
      {film.thumbnail_url ? <img src={film.thumbnail_url} alt="" /> : <video key={film.id} src={film.video_url+'#t=0.1'} muted playsInline preload="metadata" />}
      <div><button onClick={() => watch(film.id)}>▷ Watch film</button><button onClick={() => download(film)}>Download MP4</button></div>
    </div><div className="film-shelf-info"><p>{active===0?'Your first film':`Film ${active+1}`}{film.duration ? ` · ${film.duration} seconds` : ''}</p>
      <h2>{film.title}</h2><Take2 video={film.id} /><FilmNextSteps videoId={film.id} title={film.title} surface="library" engine={film.quality_mode} duration={film.duration} showPlans />
    </div></article>
  </section>
}
