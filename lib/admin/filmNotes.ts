export const FILM_AUTO_NOTE_VERSION = 'nota_auto_v3_regua19'
export const FILM_NOTE_HOUR_MS = 3_600_000
export const FILM_WAIT_ALERT_MS = 60 * 60_000

export type TimedFilmNote = { score: number; at: string | null }
export type FilmNotes = { gemini: TimedFilmNote | null; claude: TimedFilmNote | null; auto: TimedFilmNote | null; autoUnavailable?: boolean }
export type ReviewerFilmNote = { link: string; fonte: string | null; nota: unknown; updated_at: string | null }
export type AutoFilmNote = { session_id: string; created_at: string; score: unknown; nota?: unknown; versao: string | null }

export type FilmDurationBucket = 'up_to_20' | '21_to_40' | '41_to_65' | 'over_65'
export type FilmOrdinalBucket = 'first' | 'second' | 'third_plus'

export type DetailedScoreStats = {
  count: number
  mean: number | null
  eightPlus: number
  ninePlus: number
}

export type ActiveEngineStatsRow = {
  engine: string | null
  delivered: number
  reserve: boolean
  gemini: DetailedScoreStats
}

export type ActiveEngineWindow = {
  hours: 24 | 168
  engines: ActiveEngineStatsRow[]
}

export type OrdinalDurationRow = {
  ordinal: FilmOrdinalBucket
  label: string
  total: DetailedScoreStats
  byDuration: Record<FilmDurationBucket, DetailedScoreStats>
}

export type OrdinalDurationSegment = {
  segment: 'free' | 'paying'
  label: string
  total: DetailedScoreStats
  byDurationTotal: Record<FilmDurationBucket, DetailedScoreStats>
  rows: OrdinalDurationRow[]
}

export const DURATION_BUCKETS: ReadonlyArray<{ key: FilmDurationBucket; label: string }> = [
  { key: 'up_to_20', label: 'Até 20 s' },
  { key: '21_to_40', label: '21 a 40 s' },
  { key: '41_to_65', label: '41 a 65 s' },
  { key: 'over_65', label: 'Mais de 65 s' },
]

export const ORDINAL_BUCKETS: ReadonlyArray<{ key: FilmOrdinalBucket; label: string }> = [
  { key: 'first', label: '1º filme' },
  { key: 'second', label: '2º filme' },
  { key: 'third_plus', label: '3º em diante' },
]

export function isH3ReserveEngine(engine: string | null | undefined): boolean {
  return typeof engine === 'string' && /\bH3\b/i.test(engine)
}

export function durationBucketFor(seconds: number | null | undefined): FilmDurationBucket | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null
  if (seconds <= 20) return 'up_to_20'
  if (seconds <= 40) return '21_to_40'
  if (seconds <= 65) return '41_to_65'
  return 'over_65'
}

export function ordinalBucketFor(ordinal: number | null | undefined): FilmOrdinalBucket | null {
  if (typeof ordinal !== 'number' || !Number.isFinite(ordinal) || ordinal < 1) return null
  if (ordinal === 1) return 'first'
  if (ordinal === 2) return 'second'
  return 'third_plus'
}

function summarizeScores(values: readonly number[]): DetailedScoreStats {
  return {
    count: values.length,
    mean: values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null,
    eightPlus: values.filter(n => n >= 8).length,
    ninePlus: values.filter(n => n >= 9).length,
  }
}

export function filmWaitingSignals(notes: Pick<FilmNotes, 'gemini' | 'auto'>, deliveredAt: string | null, now: number) {
  const elapsed = deliveredAt ? now - Date.parse(deliveredAt) : NaN
  const waitingMs = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : null
  const overdue60m = !notes.gemini && waitingMs !== null && waitingMs > FILM_WAIT_ALERT_MS
  const divergent = Boolean(notes.gemini && notes.auto && Math.abs(notes.gemini.score - notes.auto.score) >= 3)
  return { waitingMs, overdue60m, divergent }
}

export function activeDeliveredEngineWindows(
  films: readonly { id: string; deliveredAt: string; engine: string | null; notes: Pick<FilmNotes, 'gemini'> }[],
  now: number,
): ActiveEngineWindow[] {
  return ([24, 168] as const).map(hours => {
    const groups = new Map<string | null, { delivered: number; gemini: number[] }>()
    const seen = new Set<string>()
    for (const film of films) {
      const age = now - Date.parse(film.deliveredAt)
      if (!Number.isFinite(age) || age < 0 || age > hours * FILM_NOTE_HOUR_MS || seen.has(film.id)) continue
      seen.add(film.id)
      const group = groups.get(film.engine) ?? { delivered: 0, gemini: [] }
      group.delivered += 1
      if (film.notes.gemini) group.gemini.push(film.notes.gemini.score)
      groups.set(film.engine, group)
    }
    const engines: ActiveEngineStatsRow[] = [...groups]
      .filter(([, group]) => group.delivered > 0)
      .map(([engine, group]) => ({
        engine,
        delivered: group.delivered,
        reserve: isH3ReserveEngine(engine),
        gemini: summarizeScores(group.gemini),
      }))
      .sort((a, b) => (a.engine ?? '\uffff').localeCompare(b.engine ?? '\uffff', 'pt-BR'))
    return { hours, engines }
  })
}

export function summarizeGeminiOrdinalDuration(
  films: readonly { score: number | null; paying: boolean | null; ordinal: number | null; durationSeconds: number | null }[],
): OrdinalDurationSegment[] {
  const segments: Array<{ segment: 'free' | 'paying'; label: string }> = [
    { segment: 'free', label: 'Contas grátis' },
    { segment: 'paying', label: 'Assinantes' },
  ]
  return segments.map(({ segment, label }) => {
    const matching = films.filter(
      f => typeof f.score === 'number' && Number.isFinite(f.score) && f.paying === (segment === 'paying') && ordinalBucketFor(f.ordinal) !== null,
    )
    const emptyBuckets = (): Record<FilmDurationBucket, number[]> => ({
      up_to_20: [],
      '21_to_40': [],
      '41_to_65': [],
      over_65: [],
    })
    const totalScores: number[] = []
    const durationTotals = emptyBuckets()
    const rowsMap: Record<FilmOrdinalBucket, { all: number[]; byDuration: Record<FilmDurationBucket, number[]> }> = {
      first: { all: [], byDuration: emptyBuckets() },
      second: { all: [], byDuration: emptyBuckets() },
      third_plus: { all: [], byDuration: emptyBuckets() },
    }
    for (const film of matching) {
      const score = film.score as number
      const ord = ordinalBucketFor(film.ordinal) as FilmOrdinalBucket
      const dur = durationBucketFor(film.durationSeconds)
      totalScores.push(score)
      rowsMap[ord].all.push(score)
      if (dur) {
        durationTotals[dur].push(score)
        rowsMap[ord].byDuration[dur].push(score)
      }
    }
    return {
      segment,
      label,
      total: summarizeScores(totalScores),
      byDurationTotal: {
        up_to_20: summarizeScores(durationTotals.up_to_20),
        '21_to_40': summarizeScores(durationTotals['21_to_40']),
        '41_to_65': summarizeScores(durationTotals['41_to_65']),
        over_65: summarizeScores(durationTotals.over_65),
      },
      rows: ORDINAL_BUCKETS.map(b => ({
        ordinal: b.key,
        label: b.label,
        total: summarizeScores(rowsMap[b.key].all),
        byDuration: {
          up_to_20: summarizeScores(rowsMap[b.key].byDuration.up_to_20),
          '21_to_40': summarizeScores(rowsMap[b.key].byDuration['21_to_40']),
          '41_to_65': summarizeScores(rowsMap[b.key].byDuration['41_to_65']),
          over_65: summarizeScores(rowsMap[b.key].byDuration.over_65),
        },
      })),
    }
  })
}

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
