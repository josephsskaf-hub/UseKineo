import type { FilmEntry } from './publicEditor'
import { featuredFilms } from '@/lib/home/stageFilms'
import { SHOWCASE_FEATURED, SHOWCASE_FILMS } from '@/lib/home/twoDoorsShowcase'
import { HOME_CARD_CAMPAIGN } from '@/lib/ui/homeThreeCards'

export type FilmReference = { id: string; title: string; src: string; poster: string; fromExample?: true; originalPrompt?: boolean; full?: string }

// The Radio used the same house film as SalviaOpening. The suggested ending is editable,
// not the script of the preview. Never read media URLs or a film title from the query.
const radioIdea = 'Aboard an empty ship, the radio whispers your name. You answer. Every chair at the candlelit dinner table turns toward you at once.'
const radio = {
  id: 'radio', title: 'The Radio',
  src: '/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4',
  poster: '/posters/site-novo-0812/navio-tempestade-ff52f3d4.webp',
}

export function filmReferenceFor(entry: FilmEntry | undefined, campaign: string, text = entry?.text): FilmReference | undefined {
  // Ready ideas arrive after the existing, owner-checked home handoff. Do not read storage again.
  if (!entry || !text || entry.draftId || entry.verbatim || (entry.text && text !== entry.text)) return
  if (entry.exampleFilm) return entry.exampleFilm
  if (campaign === 'radio_1212' && entry.text === radioIdea) return radio
  if (campaign !== HOME_CARD_CAMPAIGN) return
  return [...featuredFilms, ...SHOWCASE_FILMS, ...SHOWCASE_FEATURED].find(item =>
    item.kind === 'film' && item.idea === text)
}
