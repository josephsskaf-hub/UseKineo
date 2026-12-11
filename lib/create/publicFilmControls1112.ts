import { FILME_15S_MOTOR_NOME_0212 } from '../cinematic/filme15sSemH30212'
import { standardFilm15Offer } from '../cinematic/standardFilmOffer0212'

/** Public choices for new films. Providers and historical receipts keep their own keys. */
export const MAX_NEW_FILM_SECONDS = 60

export function isPublicFilmEngine(engine: unknown): engine is 'seedance' | 'hollywood' {
  return engine === 'seedance' || engine === 'hollywood'
}

export function publicFilmDurations<T extends number>(seconds: readonly T[]): T[] {
  return seconds.filter(value => value <= MAX_NEW_FILM_SECONDS)
}

export function capNewFilmDuration<T extends number>(seconds: T): T | typeof MAX_NEW_FILM_SECONDS {
  return seconds > MAX_NEW_FILM_SECONDS ? MAX_NEW_FILM_SECONDS : seconds
}

export function publicStandardShortFilmLabel(duration: number, aspect: string): string | null {
  return standardFilm15Offer(duration, aspect) ? `Starts with ${FILME_15S_MOTOR_NOME_0212}` : null
}
