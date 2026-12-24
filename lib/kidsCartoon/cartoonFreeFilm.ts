import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'

/** The free film lives in Film, not in Cartoon. Plain link: right place and drawn look, no idea. */
export const CARTOON_FREE_FILM_HREF = '/create/film?look=animated3d'

/** Keeps the idea in this tab, as the Cartoon landing already does. The address only gets an opaque id, never the text. */
export function cartoonFreeFilmDraftHref(idea: string, storage: () => Storage): string {
  const text = idea.trim()
  if (!text) return CARTOON_FREE_FILM_HREF
  try {
    return '/create/film?' + saveGuestFilmDraft({
      text, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto', verbatim: false,
      engine: 'seedance', look: 'animated3d', dialogue: null,
    }, storage())
  } catch {
    return CARTOON_FREE_FILM_HREF // Blocked storage must not block the free film.
  }
}
