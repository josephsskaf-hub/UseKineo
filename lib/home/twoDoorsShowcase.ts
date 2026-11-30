import { createEntryHref } from '@/lib/create/entry'
import { HOME_ENGINE_EXAMPLES } from '@/lib/homeVideoCuration'
import { MARS_FILM_PREVIEW, WOLF_CARTOON_PREVIEW } from '@/lib/ui/homeFocusedShowcase2511'
import { HOME_CARD_CAMPAIGN } from '@/lib/ui/homeThreeCards'
import { WATCH_PUBLIC_STARTERS } from './watchStarters'

export type ShowcaseKind = 'film' | 'cartoon'
export type ShowcaseExample = {
  id: string
  kind: ShowcaseKind
  title: string
  src: string
  poster: string
  idea?: string
  example?: string
}

const mars: ShowcaseExample = {
  id: 'mars', kind: 'film', title: 'The door on Mars', ...MARS_FILM_PREVIEW,
  idea: 'An astronaut on Mars finds a sealed door and hears three knocks from the other side.',
}

function houseFilm(id: string, key: string): ShowcaseExample {
  const film = HOME_ENGINE_EXAMPLES.find(item => item.id === id && item.ownershipEvidence === 'founder_confirmed_owned')
  if (!film?.homePreviewPath || !film.posterPath) throw new Error('Missing approved home film: ' + key)
  return {
    id: key, kind: 'film', title: film.title, src: film.homePreviewPath, poster: film.posterPath,
    idea: WATCH_PUBLIC_STARTERS['home-' + id] || WATCH_PUBLIC_STARTERS['filme-mary-celeste'],
  }
}

const fox: ShowcaseExample = {
  id: 'raposa-lanterna', kind: 'cartoon', title: 'Fox and the lantern', example: 'raposa-lanterna',
  src: '/previews/galeria/raposa-lanterna.mp4', poster: '/posters/galeria/raposa-lanterna.webp',
}

export const SHOWCASE_FEATURED = [mars, fox] as const
export const SHOWCASE_FILMS: readonly ShowcaseExample[] = [
  houseFilm('6b9b363c-3185-4db7-a877-46b77e334f06', 'volcano'),
  houseFilm('cbd676d0-340a-4728-8a5f-439fd9dd64c5', 'mary'),
  houseFilm('1b8e12f9-83e5-411c-8fda-0b277d289934', 'tunguska'),
  mars,
]
export const SHOWCASE_CARTOONS: readonly ShowcaseExample[] = [
  { id: 'pumpkin', kind: 'cartoon', title: 'The pumpkin in the pointed hat', src: '/previews/home-card-novo-pumpkin.mp4', poster: '/posters/home-card-novo-pumpkin.webp' },
  { id: 'wolf', kind: 'cartoon', title: 'The little wolf pup', ...WOLF_CARTOON_PREVIEW },
  { id: 'dragaozinho', kind: 'cartoon', title: 'The little dragon afraid of fire', example: 'dragaozinho', src: '/previews/galeria/dragaozinho.mp4', poster: '/posters/galeria/dragaozinho.webp' },
  fox,
]

export function showcaseEditorHref(kind: ShowcaseKind, signedIn: boolean, item?: ShowcaseExample) {
  if (kind === 'film') {
    const query = new URLSearchParams({ intent_campaign: HOME_CARD_CAMPAIGN })
    if (item?.idea) query.set('ideia', item.idea)
    return createEntryHref('film', '/studio?' + query.toString(), signedIn)
  }
  const origin = createEntryHref('cartoon', '/kids-cartoon?utm_source=' + HOME_CARD_CAMPAIGN, signedIn)
  return item?.example ? origin + '&' + new URLSearchParams({ example: item.example }).toString() : origin
}
