import { createEntryHref } from '@/lib/create/entry'
import { CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
import { FREE_FILM_COUNTRY_CLAUSE } from '@/lib/freeFilmPolicy'
import { TRIAL_FREE_FILM_SECONDS, TRIAL_SEEDANCE15_FILMS } from '@/lib/freeTierOffer'
import { HOME_ENGINE_EXAMPLES } from '@/lib/homeVideoCuration'
import { MARS_FILM_PREVIEW, WOLF_CARTOON_PREVIEW } from '@/lib/ui/homeFocusedShowcase2511'
import { HOME_CARD_CAMPAIGN } from '@/lib/ui/homeThreeCards'
import { HOME_FEATURED_PLAYLISTS } from '@/lib/ui/homeFeaturedFilms'
import { WATCH_PREVIEW_MAP } from './watchMedia'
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
  /** object-position no cartão grande (horizontal no computador, vertical no celular). */
  focus?: string
}

const mars: ShowcaseExample = {
  id: 'mars', kind: 'film', title: 'The door on Mars', ...MARS_FILM_PREVIEW,
  idea: 'An astronaut on Mars finds a sealed door and hears three knocks from the other side.',
}

// KINEO-HOME-FILMES-REAIS-0812 — o pedido editável dos 4 filmes realistas da home (cenas reais, sem número inventado). Fica aqui, e não em
// WATCH_PUBLIC_STARTERS: aquela lista é fechada (os 6 filmes do WATCH e os clipes ativos; guardião test-watch-entry-1311).
const HOUSE_FILM_IDEAS_0812: Readonly<Record<string, string>> = {
  '56984ae2-d0e0-4f62-87ae-84838cd4ecfb': 'Create a realistic cinematic short set in a tiny ramen shop in Tokyo before dawn. The owner lifts the metal shutter, steam fills the narrow alley, and a tired nurse sits at the counter. He serves her first and refuses her money. Warm, quiet, intimate.',
  'dc7dc8a9-48f8-4fd1-aacc-4346566cb2fa': 'Create a realistic cinematic short about a lone surfer riding a giant wave at Nazaré, Portugal. Open on the wall of water at sunrise, follow the ride for a few breathless seconds, then the surfer comes out with arms raised into the sun.',
  '05dfd7b2-eed4-446a-8558-ea147d41223b': 'Create a realistic wildlife short about a snow leopard high in the Himalayas. Open on the leopard watching from snowy rocks, show wild blue sheep crossing the cliff below, and end as the leopard vanishes into the falling snow.',
  'b00c9ae8-0741-4726-aa44-763689a23c9f': 'Create a quiet, realistic drama about an old fisherman in Porto who waits on the pier every evening for his brother’s boat. Tonight, as the city lights come on, a small wooden boat drifts into the harbor.',
}

function houseFilm(id: string, key: string): ShowcaseExample {
  const film = HOME_ENGINE_EXAMPLES.find(item => item.id === id && item.ownershipEvidence === 'founder_confirmed_owned')
  if (!film?.homePreviewPath || !film.posterPath) throw new Error('Missing approved home film: ' + key)
  return {
    id: key, kind: 'film', title: film.title, src: film.homePreviewPath, poster: film.posterPath,
    idea: HOUSE_FILM_IDEAS_0812[id] || WATCH_PUBLIC_STARTERS['home-' + id] || WATCH_PUBLIC_STARTERS['filme-mary-celeste'],
  }
}

// KINEO-HOME-GIRA-3011 — os 9:16 limpos da home de 24/09, na versão leve já aprovada (lib/home/watchMedia.ts).
function cleanFilm(id: string, asset: string, key: string, focus: string): ShowcaseExample {
  const film = HOME_FEATURED_PLAYLISTS.flat().find(item => item.id === id && item.posterUrl === '/posters/home-clean-sep24/' + asset + '.webp')
  const src = WATCH_PREVIEW_MAP['/previews/home-clean-sep24/' + asset + '.mp4']
  const idea = WATCH_PUBLIC_STARTERS['home-' + id]
  if (!film?.posterUrl || !src || !idea) throw new Error('Missing approved home film: ' + key)
  return { id: key, kind: 'film', title: film.title, src, poster: film.posterUrl, idea, focus }
}

const fox: ShowcaseExample = {
  id: 'raposa-lanterna', kind: 'cartoon', title: 'Fox and the lantern', example: 'raposa-lanterna',
  src: '/previews/galeria/raposa-lanterna.mp4', poster: '/posters/galeria/raposa-lanterna.webp',
}

const pumpkin: ShowcaseExample = { id: 'pumpkin', kind: 'cartoon', title: 'The pumpkin in the pointed hat', src: '/previews/home-card-novo-pumpkin.mp4', poster: '/posters/home-card-novo-pumpkin.webp' }

/** Os exemplos das demonstrações de baixo (a ideia de Marte e o capítulo da raposa). */
export const SHOWCASE_FEATURED = [mars, fox] as const

// KINEO-HOME-GIRA-3011 — os 8 da fase 1 (30/11), ordem = movimento medido nos 3 primeiros segundos (a porta de Marte marcava
// 2,6; estes vão de 6,9 a 22). AGUARDAM O SIM DO DONO (vídeo novo na vitrine): com o sim, SHOWCASE_ROTATION passa a ser esta.
export const SHOWCASE_ROTATION_FASE1: Readonly<Record<ShowcaseKind, readonly ShowcaseExample[]>> = {
  film: [
    { ...houseFilm('cbd676d0-340a-4728-8a5f-439fd9dd64c5', 'mary'), focus: '50% 50%' },
    { ...houseFilm('6b9b363c-3185-4db7-a877-46b77e334f06', 'volcano'), focus: '50% 50%' },
    cleanFilm('b5434412-62b9-48f5-9a10-c36e2e725c9f', 'lighthouse-scene', 'lighthouse', '50% 28%'),
    cleanFilm('36a04f7b-65f7-42d9-a2ab-198b5a7f115e', 'robot-action', 'robots', '50% 35%'),
  ],
  cartoon: [
    { id: 'knight-kitten', kind: 'cartoon', title: 'The knight kitten', src: '/previews/home-card-novo-knight_kitten.mp4', poster: '/posters/home-card-novo-knight_kitten.webp', focus: '50% 42%' },
    { ...pumpkin, focus: '50% 60%' },
    { id: 'baby-puppy', kind: 'cartoon', title: 'The baby and the puppy', src: '/previews/home-card-novo-baby_puppy.mp4', poster: '/posters/home-card-novo-baby_puppy.webp', focus: '50% 20%' },
    { ...fox, focus: '50% 36%' },
  ],
}
// KINEO-HOME-GIRA-3011 — CEO 30/11: a linha do grátis sob o botão do cartão Film, só se a regra do código valer.
// Vale: o cadastro grátis (sem cartão enquanto CARD_ENTRY_ONLY = false) paga o filme de 15 s, mas só nos países da lista
// (FREE_FILM_POLICY = 'pais_rico'), por isso a cláusula, a mesma da caixinha do visitante desde a faxina de cloaking de 10/11.
// Nada aqui lê país, referrer ou navegador. Se o grátis deixar de pagar o filme ou a entrada pedir cartão, a linha some.
export const SHOWCASE_FREE_FILM_LINE: string | null = !CARD_ENTRY_ONLY && TRIAL_SEEDANCE15_FILMS >= 1
  ? `1st ${TRIAL_FREE_FILM_SECONDS} s film free${FREE_FILM_COUNTRY_CLAUSE} · No credit card`
  : null

// KINEO-HOME-FILMES-REAIS-0812 [dono 08/12 15:50: "deixa os videos do home mais reais, algumas cenas reais ( ai ) ta tudo parecendo o
// mesmo"] — saem os 4 mistérios escuros (vulcão, Mary Celeste, Tunguska, Marte); entram cidade, mar, bicho e drama, todos da conta da casa
// no Gemini Omni Flash. Marte continua nas demonstrações de baixo (SHOWCASE_FEATURED).
export const SHOWCASE_FILMS: readonly ShowcaseExample[] = [
  houseFilm('56984ae2-d0e0-4f62-87ae-84838cd4ecfb', 'lamen'),
  houseFilm('dc7dc8a9-48f8-4fd1-aacc-4346566cb2fa', 'nazare'),
  houseFilm('05dfd7b2-eed4-446a-8558-ea147d41223b', 'leopardo'),
  houseFilm('b00c9ae8-0741-4726-aa44-763689a23c9f', 'pescador'),
]
export const SHOWCASE_CARTOONS: readonly ShowcaseExample[] = [
  pumpkin,
  { id: 'wolf', kind: 'cartoon', title: 'The little wolf pup', ...WOLF_CARTOON_PREVIEW },
  { id: 'dragaozinho', kind: 'cartoon', title: 'The little dragon afraid of fire', example: 'dragaozinho', src: '/previews/galeria/dragaozinho.mp4', poster: '/posters/galeria/dragaozinho.webp' },
  fox,
]

// KINEO-HOME-GIRA-3011 — dono 01/12 de manhã: "Eu pedi para ficar 4 vídeos trocando nesses 2 cards principais." Até o sim dele
// aos 8 novos, cada cartão gira os 4 que JÁ estão na vitrine logo abaixo (Films e Cartoons, aprovados), sem vídeo novo.
// Ordem: o que mais se mexe nos 3 primeiros segundos primeiro (Mary 22, vulcão 15,8, Tunguska 13,1, Marte 2,6; abóbora 17,4 abre os desenhos).
const fromShelf = (shelf: readonly ShowcaseExample[], id: string, focus: string): ShowcaseExample => {
  const item = shelf.find(x => x.id === id)
  if (!item) throw new Error('Missing showcase shelf item: ' + id)
  return { ...item, focus }
}
export const SHOWCASE_ROTATION: Readonly<Record<ShowcaseKind, readonly ShowcaseExample[]>> = {
  film: [
    fromShelf(SHOWCASE_FILMS, 'nazare', '50% 50%'),
    fromShelf(SHOWCASE_FILMS, 'lamen', '50% 40%'),
    fromShelf(SHOWCASE_FILMS, 'leopardo', '50% 45%'),
    fromShelf(SHOWCASE_FILMS, 'pescador', '50% 40%'),
  ],
  cartoon: [
    fromShelf(SHOWCASE_CARTOONS, 'pumpkin', '50% 60%'),
    fromShelf(SHOWCASE_CARTOONS, 'dragaozinho', '50% 56%'),
    fromShelf(SHOWCASE_CARTOONS, 'raposa-lanterna', '50% 36%'),
    fromShelf(SHOWCASE_CARTOONS, 'wolf', '50% 50%'),
  ],
}

export function showcaseEditorHref(kind: ShowcaseKind, signedIn: boolean, item?: ShowcaseExample) {
  if (kind === 'film') {
    const query = new URLSearchParams({ intent_campaign: HOME_CARD_CAMPAIGN })
    if (item?.idea) query.set('ideia', item.idea)
    return createEntryHref('film', '/studio?' + query.toString(), signedIn)
  }
  const origin = createEntryHref('cartoon', '/kids-cartoon?utm_source=' + HOME_CARD_CAMPAIGN, signedIn)
  const character = item?.id === 'pumpkin' ? 'pipa' : item?.id === 'wolf' ? 'nori' : item?.id === 'boneco-de-neve' ? 'tico' : null
  if (character) return origin + '&' + new URLSearchParams({ character }).toString()
  return item?.example ? origin + '&' + new URLSearchParams({ example: item.example }).toString() : origin
}
