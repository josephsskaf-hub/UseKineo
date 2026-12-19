import {
  filmNoteScore,
  type ActiveEngineWindow,
  type FilmNotes,
  type FilmNoteWindow,
  type OrdinalDurationSegment,
} from './filmNotes'
import { engineLabelFor, isLegacyFreeFilmFallback, recordedFilmEngine, verifiedFilmEngine, type FilmEngineEvent } from '../engineLabel'

export const MONITOR_LIMIT = 30
export const MONITOR_DEFAULT_RECENT_LIMIT = 5

export type MonitorFilm = {
  id: string
  title: string
  userId?: string | null
  userEmail?: string | null
  country?: string | null
  paying?: boolean | null
  filmNumber?: number | null
  requestedDuration?: number | null
  deliveredDuration?: number | null
  reserveAlert?: boolean
  engine: string | null
  secondary: string | null
  engineNote: string | null
  reviewEngine?: string | null
  film15CostUsd?: number | null
  film15Reserve?: boolean
  created: string | null
  reviewed: string | null
  score: number | null
  notes?: FilmNotes
  defects: string[] | null
  url: string | null
}

export interface FilmMonitorSnapshot {
  recent: MonitorFilm[]
  reviews: MonitorFilm[]
  checked: string
  noteStats?: FilmNoteWindow[] | null
  engineWindows?: ActiveEngineWindow[] | null
  ordinalDurationStats?: OrdinalDurationSegment[] | null
}

// Keep the summary and the client on the same revision. A new automatic
// preview can refresh the cards without forcing a full seven-day recount.
export function filmNoteRevision(snapshot: FilmMonitorSnapshot, includePreview = false) {
  return JSON.stringify([...snapshot.recent, ...snapshot.reviews].map(film => [
    film.id, film.reviewed, film.score, film.notes?.gemini, film.notes?.claude,
    includePreview ? film.notes?.auto : null,
  ]))
}

export const reviewerScore = filmNoteScore

/** A mixed receipt lists verified renderers alphabetically, without assigning roles. */
export function filmEngineProfile(receipt: string | null | undefined, event?: FilmEngineEvent) {
  const eventCode = typeof event?.engine_used === 'string' ? recordedFilmEngine(event.engine_used) : null
  // The fallback budget may be stamped "seedance15_fallback" even when the clip receipt proves H3.
  const actual = verifiedFilmEngine(receipt, event)
  const profile = { engine: engineLabelFor(null, actual), secondary: null as string | null, engineNote: null as string | null }
  if (actual?.startsWith('mixed:')) {
    const labels = [...new Set(actual.slice(6).split(',').map(code => engineLabelFor(null, code)).filter((x): x is string => !!x))]
    profile.engine = labels[0] || null
    profile.secondary = labels.slice(1).join(' + ') || null
    profile.engineNote = 'Render conjunto. O registro não distingue os papéis dos motores.'
  } else if (Array.isArray(event?.motores) && event.motores.length === 2 && recordedFilmEngine(typeof event.motores[1] === 'string' ? event.motores[1] : null) === eventCode && actual && eventCode &&
      (actual === eventCode || (isLegacyFreeFilmFallback(eventCode) && (actual === 'h3_max_turbo' || actual === 'seedance')))) {
    const previous = event.motores[0]
    const attempted = typeof previous === 'string' ? engineLabelFor(null, previous) : null
    if (attempted && attempted !== profile.engine) {
      profile.secondary = attempted
      profile.engineNote = 'Tentativa anterior registrada. O motor de render entregou o filme.'
    }
  }
  return profile
}
