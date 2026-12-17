import type { CinemaFilm } from './libraryCinema0912'

export type ShelfStyle = 'Film' | 'Cartoon' | 'Anime'
export function shelfStyle(f: CinemaFilm): ShelfStyle | undefined {
  return f.cartoon || f.episodeLine ? 'Cartoon' : f.shelfStyle
}

export function chapterVersions(items: Array<Pick<CinemaFilm,'id'|'title'|'created_at'> & { part: number; playable: boolean }>) {
  const counts = new Map<number,number>()
  const seen = new Map<number,number>()
  for (const c of items) counts.set(c.part,(counts.get(c.part) ?? 0) + 1)
  return [...items].sort((a,b) => a.part - b.part || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    .map(c => {
      const version = (seen.get(c.part) ?? 0) + 1
      seen.set(c.part,version)
      return { ...c, version: counts.get(c.part)! > 1 ? version : null }
    })
}

// Suggestions only. Never provide a character, permissions, settings or parent ID to the editor.
const noise = new Set('their where there about scene story episode chapter first short video movie character cartoon animated continues continue create write another little adventure follows through around finds while after before camera shots close opens starts ending final suddenly quando sobre filme personagens historia capitulo episodio depois antes entre muito mesma mesmo lugar enquanto fazer animacao encuentra donde cuento escena entonces mientras'.split(' '))
function cues(f: CinemaFilm) {
  const words = (f.title + ' ' + (f.topic ?? '')).slice(0,440).toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu,'').match(/[\p{L}]{5,}/gu) ?? []
  return new Set(words.filter(w => !noise.has(w)))
}
export function relatedFilms(active: CinemaFilm, films: CinemaFilm[], linked: Set<string>) {
  const style = shelfStyle(active)
  const words = cues(active)
  if (!style || words.size < 2) return []
  return films.flatMap(f => {
    if (f.id === active.id || linked.has(f.id) || f.status !== 'completed' || !(f.enhanced_url || f.video_url)
      || shelfStyle(f) !== style || (active.cartoon && f.cartoon && f.cartoon.character !== active.cartoon.character)) return []
    const other = cues(f)
    const common = [...other].filter(w => words.has(w)).length
    const score = common / Math.max(other.size,words.size)
    return common >= 2 && score >= 0.32 ? [{ film:f, score }] : []
  }).sort((a,b) => b.score - a.score).slice(0,3).map(match => match.film)
}
