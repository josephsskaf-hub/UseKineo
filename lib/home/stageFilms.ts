import type { ShowcaseExample } from './twoDoorsShowcase'
import { HOME_ENGINE_EXAMPLES } from '@/lib/homeVideoCuration'

const id = 'ff52f3d4-0786-40bc-82f9-9eba4ab996f9'
const videoPath = '/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4'
const poster = '/posters/site-novo-0812/navio-tempestade-ff52f3d4.webp'
const title = 'The empty ship in the storm'
// KINEO-TOPO-CINEMA-0812 [dono 08/12 16:05: "deixar mais vídeo, menos texto"; 16:10: "gostei do modelo todo aberto"] — sai o bloco
// "Original prompt" e o "Use this prompt"; as ideias prontas ficam em "Ready ideas". O vídeo ocupa a tela inteira.
// KINEO-SEM-SELO-HOME-0912 [dono 09/12 21:02: "Eu tiraria também o nome do motor também"] — a 1ª tela sai sem o selo do motor.

export const openingShip: ShowcaseExample = {
  kind: 'film', id, title, src: videoPath, poster,
  idea: 'A wooden sailing ship emerges from a storm. The sails are full, the deck is empty and a compass is still spinning. Where is the crew?',
}

function feature(id: string, idea: string): ShowcaseExample {
  const film = HOME_ENGINE_EXAMPLES.find(f => f.id === id && f.ownershipEvidence === 'founder_confirmed_owned')
  if (!film?.posterPath || !film.homePreviewPath) throw new Error('Missing home preview ' + id)
  const [, title, subtitle] = covers[id]
  return { id, kind: 'film', title: title + ' ' + subtitle, poster: film.posterPath, src: film.homePreviewPath, idea }
}

/** KINEO-HOME-FILME-PRONTO-2212 — o filme vertical e legendado do mesmo item da abertura; desenho não tem. */
export function finishedFilm(item: ShowcaseExample): string | null {
  if (item.kind !== 'film') return null
  if (item.id === id) return '/previews/site-novo-0812/navio-tempestade-ff52f3d4-v.mp4'
  return HOME_ENGINE_EXAMPLES.find(film => film.id === item.id)?.videoPath ?? null
}

type Copy = [string, string, string, string]
export const covers: Record<string, Copy> = {
  [openingShip.id]: ['Mystery', 'The empty ship', 'in the storm', 'A ship emerges from the mist. The sails are full. Where is the crew?'],
  'ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb': ['Thriller', 'The night', 'train', 'A woman boards the last train. Someone has left a red suitcase in her seat.'],
  'f3de57b0-3486-4400-ba72-c9390774d426': ['Adventure', 'Nine in', 'the snow', 'Nine hikers cross a mountain pass. By dawn, their tent is empty.'],
  '7ffd064e-cb37-4a97-a207-70a202bc72b6': ['History', 'The secret', 'alphabet', 'A book full of strange plants. A language no one can read.'],
  '9aacaf46-49d9-46fb-8b7e-ef7d01d77592': ['Sci-fi', 'A light', 'in the dark', 'One star blinks twice. A girl flashes her torch. The sky answers.'],
  'raposa-lanterna': ['Adventure', 'Fox and', 'the lantern', 'A little fox lights a path through the forest with a single lantern.'],
  dragaozinho: ['Adventure', 'The little dragon', 'afraid of fire', 'A tiny dragon comes face to face with the one thing he fears most.'],
  wolf: ['Adventure', 'The little', 'wolf pup', 'A young wolf sets out to find a voice of his own.'],
  pumpkin: ['Fantasy', 'The pumpkin', 'in the pointed hat', 'What kind of magic can a little pumpkin hide under a hat?'],
  'boneco-de-neve': ['Adventure', 'The snowman', 'and the sun', 'Can a snowman find a way to enjoy a sunny day?'],
}

export const featuredFilms: readonly ShowcaseExample[] = [
  openingShip,
  feature('ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb', 'Shoot a quiet thriller on a night train. A woman finds a red suitcase on her seat. Push in on the luggage tag as she recognizes her own handwriting.'),
  feature('f3de57b0-3486-4400-ba72-c9390774d426', 'Tell the mystery of the Dyatlov Pass expedition through a silent mountain landscape. Follow nine tracks to an empty tent in the snow and leave the ending open.'),
  feature('7ffd064e-cb37-4a97-a207-70a202bc72b6', 'Make a short about the Voynich manuscript. Follow a fingertip across the unknown script, then reveal a strange botanical drawing as the page turns. Warm light, close details.'),
  feature('9aacaf46-49d9-46fb-8b7e-ef7d01d77592', 'Make a sci-fi short about a girl watching the stars. She blinks a flashlight twice. Pull back as the same pattern travels across the night sky.'),
]
