import { EXAMPLES_SELECTION_SEP24 } from './examplesSelectionSep24'
import type { WallVideo } from '@/lib/engineWall'

// Founder-approved home composition, 24 September: robots lead, then these
// three films. These are film previews, not promises of engine availability.
const HOME_FILM_IDS = [
  '36a04f7b-65f7-42d9-a2ab-198b5a7f115e',
  '1b8e12f9-83e5-411c-8fda-0b277d289934',
  '19e317fe-6838-4edc-9fbf-d830d62be140',
  '6b9b363c-3185-4db7-a877-46b77e334f06',
]

function selectedFilm(id: string, asset?: string, focalPoint?: string): WallVideo {
  const video = EXAMPLES_SELECTION_SEP24.find(item => item.id === id)
  if (!video) throw new Error(`Missing approved home film: ${id}`)
  return { ...video, href: '/studio', ...(focalPoint ? { focalPoint } : {}), ...(asset ? {
    videoUrl: `/previews/home-clean-sep24/${asset}.mp4`,
    previewUrl: `/previews/home-clean-sep24/${asset}.mp4`,
    posterUrl: `/posters/home-clean-sep24/${asset}.webp`,
  } : {}) }
}

const robot: WallVideo = { ...selectedFilm(HOME_FILM_IDS[0], 'robot-action', '50% 47%'), previewOpening: { seconds: 3, focalPoint: '50% 15%' } }
// Keep the four approved openers. Add strong shots from the previous home and
// the founder's collection, without repeating a film across simultaneous cards.
// The older hoodie render has baked-in captions and no recovered clean source;
// omit it while the founder's latest request is for entirely text-free previews.
export const HOME_FEATURED_PLAYLISTS: WallVideo[][] = [
  [robot, selectedFilm('90bd8367-60c6-4811-8fdd-3a5b0200eec6', 'castle')],
  [selectedFilm(HOME_FILM_IDS[1], 'tunguska-globe')],
  [selectedFilm(HOME_FILM_IDS[2], 'lituya-h3'), selectedFilm('b5434412-62b9-48f5-9a10-c36e2e725c9f', 'lighthouse-scene', '50% 28%')],
  [selectedFilm(HOME_FILM_IDS[3], 'volcano-scene'), selectedFilm('ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', 'train-scene', '50% 30%')],
]
export const HOME_FEATURED_FILMS = HOME_FEATURED_PLAYLISTS.map(playlist => playlist[0])

// KINEO-MWK-20-FILMES-0912 [dono 09/12 21:04, olhando o /made-with-kineo: "coloca os 20 melhores filmes que a gente ja fez nesse mesmo
// modelo"] — os 6 filmes de sempre do mosaico + estes 14, todos da conta da casa (e92d81bf) feitos no motor omni, na ordem da nota do
// revisor (film_review_notes: 9,0 → 8,5 → 8,0). Só a página Made with Kineo (HomeMosaic em modo full) mostra estes; a home segue com 6.
// Prévia = um trecho de ~4–5 s do master do nosso bucket, recortado na faixa LIMPA do quadro (abaixo da marca "usekineo.com/free" e
// acima da legenda queimada), 540 px, mudo; pôster .webp do mesmo recorte. Nenhum nome de motor no título; o clique é o dos outros filmes.
const mwkFilm = (id: string, asset: string, title: string, focalPoint: string): WallVideo => ({
  id, title, engine: 'cinematic_omni', badge: 'AI FILM', href: '/studio', focalPoint,
  videoUrl: `/previews/mwk-20-0912/${asset}.mp4`,
  previewUrl: `/previews/mwk-20-0912/${asset}.mp4`,
  posterUrl: `/posters/mwk-20-0912/${asset}.webp`,
  publicSource: 'founder_owned_engine_example',
})
export const MWK_EXTRA_FILMS: readonly WallVideo[] = [
  // nota 9,0
  mwkFilm('8f729758-79e9-40bf-b0ba-4aaf1e97cbe7', 'diver-1912', 'The diver and the sunken wreck', '38% 20%'), // 20–24,6 s
  mwkFilm('95607624-c4d1-497f-8f8f-5ee03c795044', 'potter-kyoto', 'The potter of Kyoto', '55% 35%'), // 22–27 s
  mwkFilm('56984ae2-d0e0-4f62-87ae-84838cd4ecfb', 'ramen-tokyo', 'The ramen shop at 4 a.m.', '65% 15%'), // 11,3–15 s (quadro inteiro: trecho sem legenda)
  mwkFilm('b00c9ae8-0741-4726-aa44-763689a23c9f', 'fisherman-porto', 'The fisherman of Porto', '70% 50%'), // 10–15 s
  mwkFilm('ff52f3d4-0786-40bc-82f9-9eba4ab996f9', 'ship-storm', 'The empty ship in the storm', '50% 25%'), // 0,2–5,2 s
  // nota 8,5
  mwkFilm('6a8eb58c-324e-45ca-a462-d8bce76de50b', 'amazon-1925', 'Amazon, 1925: the hidden temple', '50% 70%'), // 39–44 s
  mwkFilm('6e502790-3c0e-49c0-8610-453ff9b08019', 'grace-houston', 'Houston, 1969: the night of the landing', '45% 50%'), // 0,4–5,4 s
  mwkFilm('6d15f4a4-9f31-4878-ad8a-ca2688e02e79', 'pilot-frozen-lake', 'The pilot on the frozen lake', '55% 45%'), // 29–34 s
  mwkFilm('f97869ee-d0f6-4c89-8962-40d472eb7c69', 'mary-celeste-1872', 'The captain of the Mary Celeste', '60% 25%'), // 10,2–15 s
  mwkFilm('29bf96ac-7129-436b-acb8-e023c3f8f35b', 'lighthouse-dawn', 'One more night at the lighthouse', '55% 50%'), // 10–15 s
  // nota 8,0
  mwkFilm('648215fd-6bae-4cf0-8b90-d6a36af14a38', 'farm-girl-1936', 'Kansas, 1936: the girl who flew', '12% 50%'), // 27,5–32,5 s
  mwkFilm('82cb704f-1009-4b34-b834-18abf67cf66a', 'smokejumper-1953', 'The smokejumper of 1953', '50% 25%'), // 17,3–21,2 s
  mwkFilm('3f4e1a01-bcba-42de-bc64-b4530994ecc7', 'dark-lighthouse', 'The night the lighthouse went dark', '55% 50%'), // 0–5 s
  mwkFilm('0d7eee45-9a63-406c-a8ee-dc7e15799009', 'mission-control', 'Mission control: the launch', '35% 50%'), // 5,2–9,8 s
]
