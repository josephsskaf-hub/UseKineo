export const FILM_AUTO_NOTE_VERSION = 'nota_auto_v3_regua19'
export const FILM_NOTE_HOUR_MS = 3_600_000

export type TimedFilmNote = { score: number; at: string | null }
export type FilmNotes = { gemini: TimedFilmNote | null; claude: TimedFilmNote | null; auto: TimedFilmNote | null; autoUnavailable?: boolean }
export type ReviewerFilmNote = { link: string; fonte: string | null; nota: unknown; updated_at: string | null }
export type AutoFilmNote = { session_id: string; created_at: string; score: unknown; nota?: unknown; versao: string | null }

export function filmNoteScore(raw: unknown): number | null {
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return null
  const score = Number(raw)
  return Number.isFinite(score) && score >= 0 && score <= 10 ? score : null
}

function timedNote(score: number, raw: string | null): TimedFilmNote {
  return { score, at: raw && Number.isFinite(Date.parse(raw)) ? raw : null }
}

function newerNote(current: TimedFilmNote | null | undefined, incoming: TimedFilmNote) {
  if (!current) return true
  const prior = current.at ? Date.parse(current.at) : -Infinity
  return Boolean(incoming.at && Date.parse(incoming.at) > prior)
}

export function reviewerNotesByLink(rows: readonly ReviewerFilmNote[]) {
  const notes = new Map<string, Pick<FilmNotes, 'gemini' | 'claude'>>()
  for (const row of rows) {
    const reviewer = row.fonte === 'gemini' ? 'gemini' : row.fonte === 'revisor' || row.fonte === null ? 'claude' : null
    const score = filmNoteScore(row.nota)
    if (!reviewer || score === null || !row.link) continue
    const note = timedNote(score, row.updated_at)
    const current = notes.get(row.link) ?? { gemini: null, claude: null }
    if (newerNote(current[reviewer], note)) current[reviewer] = note
    notes.set(row.link, current)
  }
  return notes
}

export function autoNotesByVideoId(rows: readonly AutoFilmNote[]) {
  const notes = new Map<string, TimedFilmNote>()
  for (const row of rows) {
    if (row.versao !== FILM_AUTO_NOTE_VERSION || !row.session_id) continue
    const score = filmNoteScore(row.nota) ?? filmNoteScore(row.score)
    if (score === null) continue
    const note = timedNote(score, row.created_at)
    if (newerNote(notes.get(row.session_id), note)) notes.set(row.session_id, note)
  }
  return notes
}

export function filmNoteSignals(notes: FilmNotes, deliveredAt: string | null, now: number) {
  const elapsed = deliveredAt ? now - Date.parse(deliveredAt) : NaN
  const waitingMs = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : null
  const overdue = !notes.gemini && !notes.claude && waitingMs !== null && waitingMs > 6 * FILM_NOTE_HOUR_MS
  const divergent = (['gemini', 'claude'] as const).filter(reviewer => {
    const note = notes[reviewer]
    return note && notes.auto && Math.abs(note.score - notes.auto.score) >= 3
  })
  return { waitingMs, overdue, divergent }
}

type NoteAggregate = { count: number; mean: number | null; eightPlus: number }
export type FilmNoteWindow = {
  hours: 24 | 168
  engines: Array<{ engine: string | null; gemini: NoteAggregate; claude: NoteAggregate }>
}
type RatedFilm = { id: string; deliveredAt: string; engine: string | null; notes: Pick<FilmNotes, 'gemini' | 'claude'> }

export function reviewerFilmStats(films: readonly RatedFilm[], now: number): FilmNoteWindow[] {
  return ([24, 168] as const).map(hours => {
    const groups = new Map<string | null, { gemini: number[]; claude: number[] }>()
    const seen = new Set<string>()
    for (const film of films) {
      const age = now - Date.parse(film.deliveredAt)
      if (!Number.isFinite(age) || age < 0 || age > hours * FILM_NOTE_HOUR_MS || seen.has(film.id)) continue
      seen.add(film.id)
      if (!film.notes.gemini && !film.notes.claude) continue
      const group = groups.get(film.engine) ?? { gemini: [], claude: [] }
      if (film.notes.gemini) group.gemini.push(film.notes.gemini.score)
      if (film.notes.claude) group.claude.push(film.notes.claude.score)
      groups.set(film.engine, group)
    }
    const summary = (values: number[]) => ({
      count: values.length,
      mean: values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null,
      eightPlus: values.filter(n => n >= 8).length,
    })
    const engines = [...groups].map(([engine, group]) => ({ engine, gemini: summary(group.gemini), claude: summary(group.claude) }))
    engines.sort((a, b) => (a.engine ?? '\uffff').localeCompare(b.engine ?? '\uffff', 'pt-BR'))
    return { hours, engines }
  })
}
