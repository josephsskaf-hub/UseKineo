import type { ShowcaseExample } from './twoDoorsShowcase'

// A parede: trinta filmes da casa. Cada um tem um trecho curto e leve (public/home-zero/parede/<id>.mp4 e .webp),
// usado na parede e nos planos; o filme inteiro só é pedido quando a pessoa toca para assistir.
// Os trechos são gravados a 60 quadros por segundo: com dois ou mais vídeos a 24, o navegador baixa a tela inteira para 30.
const P = '/previews/'
type Linha = [id: string, titulo: string, src: string, ideia?: string]

const filmes: Linha[] = [
  ['mary', 'The mystery of the Mary Celeste', P + 'curation-sep07/cbd676d0-340a-4728-8a5f-439fd9dd64c5-v.mp4', 'Tell the mystery of the Mary Celeste: a ship found sailing in 1872 with its cargo intact and nobody on board.'],
  ['neve', 'Nine in the snow', P + 'curation-sep07/f3de57b0-3486-4400-ba72-c9390774d426-v.mp4', 'Tell the mystery of the Dyatlov Pass expedition through a silent mountain landscape. Follow nine tracks to an empty tent in the snow and leave the ending open.'],
  ['alfabeto', 'The secret alphabet', P + 'curation-sep07/7ffd064e-cb37-4a97-a207-70a202bc72b6-v.mp4', 'Make a short about the Voynich manuscript. Follow a fingertip across the unknown script, then reveal a strange botanical drawing as the page turns.'],
  ['vulcao', 'The volcano watcher', P + 'curation-sep16/6b9b363c-3185-4db7-a877-46b77e334f06-v.mp4', 'A scientist alone in an observatory watches the volcano wake up and has minutes to decide.'],
  ['gigantes', 'Giants in the city', P + 'leve-1111/robot-action.mp4', 'Two giant machines meet in the harbor at night while the city holds its breath.'],
  ['trem', 'The night train', P + 'curation-sep16/ed95d4a6-79f9-444e-8b29-0d6b9c1c05eb-v.mp4', 'Shoot a quiet thriller on a night train. A woman finds a red suitcase on her seat and recognizes her own handwriting on the tag.'],
  ['lua', 'Listening to the Moon', P + 'curation-sep07/ca6c04df-6c08-48cb-b1ce-a43b1b171869-v.mp4', 'A lonely antenna on the Moon picks up a signal that repeats every night.'],
  ['kungfu', 'Kung fu cat', P + 'galeria/kungfu-cat.mp4', 'An orange cat in a white kimono trains alone in a bamboo dojo before the big fight.'],
  ['farol', 'The lighthouse keeper', P + 'curation-sep16/b5434412-62b9-48f5-9a10-c36e2e725c9f-v.mp4', 'A lighthouse keeper finds a notebook that describes tomorrow.'],
  ['aviao', 'The last plane out, 1942', P + 'examples-hd-sep24/plane-1942.mp4', 'In 1942 a plane takes off in the fog and never lands. Tell the story of the last people who saw it.'],
  ['lamen', 'Ramen at midnight in Tokyo', P + 'home-real-0812/56984ae2-d0e0-4f62-87ae-84838cd4ecfb-v.mp4', 'A tiny ramen shop in Tokyo before dawn. A tired nurse sits at the counter and the owner refuses her money. Warm, quiet, intimate.'],
  ['surfe', 'Surfing at sunrise', P + 'motion-surf-0611.mp4', 'One surfer, one wave and the first light of the day.'],
  ['manta', 'Manta ray over the reef', P + 'motion-manta-0611.mp4', 'Follow a manta ray gliding over a coral reef in the morning light.'],
  ['cavalo', 'Horse on the shore', P + 'motion-horse-0611.mp4', 'A white horse runs along the shore as the tide comes in.'],
  ['aguia', 'Eagle over the valley', P + 'motion-eagle-0611.mp4', 'Fly beside an eagle over a green valley and a silver river.'],
  ['mago', 'The wizard cat at work', P + 'galeria/wizard-cat.mp4', 'A cat in a wizard hat works the night shift and fixes everything with one spell.'],
  ['onda', 'Shockwave over Earth', P + 'leve-1111/tunguska-globe.mp4', 'Tell the story of the Tunguska explosion of 1908: the shockwave, the fallen forest and the missing crater.'],
  ['marte', 'The door on Mars', P + 'home-card-novo-film_mars_door.mp4', 'An astronaut on Mars finds a sealed door and hears three knocks from the other side.'],
  ['naufragio', 'Diving to the wreck', P + 'home-card-novo-film_shipwreck.mp4', 'A diver follows a single beam of light into a lost shipwreck.'],
  ['pompeia', 'The last morning in Pompeii', P + 'home-card-novo-film_pompeii.mp4', 'The last quiet morning in Pompeii, told street by street until the mountain opens.'],
  ['cachoeira', 'Over the falls', '/home-zero/parede/cachoeira.mp4', 'First person view: a kayak reaches the edge of a giant waterfall.'],
]
const desenhos: [...Linha, Partial<ShowcaseExample>?][] = [
  ['raposa', 'Fox and the lantern', P + 'galeria/raposa-lanterna.mp4', undefined, { example: 'raposa-lanterna' }],
  ['dragaozinho', 'The dragon afraid of fire', P + 'galeria/dragaozinho.mp4', undefined, { example: 'dragaozinho' }],
  ['lobinho', 'The little wolf pup', P + 'home-card-novo-werewolf_pup.mp4', undefined, { character: 'nori' }],
  ['boneco', 'The snowman and the sun', P + 'galeria/boneco-de-neve.mp4', undefined, { character: 'tico' }],
  ['abobora', 'The pumpkin in the pointed hat', P + 'home-card-novo-pumpkin.mp4', undefined, { character: 'pipa' }],
  ['dragao', "The dragon who couldn't breathe fire", '/home-zero/parede/dragao.mp4'],
  ['cavaleiro', 'The knight kitten', P + 'home-card-novo-knight_kitten.mp4'],
  ['bebe', 'The baby and the puppy', P + 'home-card-novo-baby_puppy.mp4'],
  ['skate', 'The skating puppy', P + 'home-card-novo-skatedog.mp4'],
]

export const trechoDaParede = (id: string, grande = false) => `/home-zero/parede/${id}${grande ? '-g' : ''}.mp4`
export const capaDaParede = (id: string, grande = false) => `/home-zero/parede/${id}${grande ? '-g' : ''}.webp`

export const PAREDE_ZERO: Readonly<Record<string, ShowcaseExample>> = Object.fromEntries([
  ...filmes.map(([id, title, src, idea]): [string, ShowcaseExample] => [id, { id, kind: 'film', title, src, poster: capaDaParede(id), idea }]),
  ...desenhos.map(([id, title, src, , mais]): [string, ShowcaseExample] => [id, { id, kind: 'cartoon', title, src, poster: capaDaParede(id), ...mais }]),
])

/** Dez por fileira: a repetição do cilindro fica sempre fora da tela. */
export const FILEIRAS_ZERO: readonly (readonly string[])[] = [
  ['aviao', 'raposa', 'cavalo', 'trem', 'marte', 'boneco', 'mary', 'dragao', 'cavaleiro', 'kungfu'],
  ['alfabeto', 'lobinho', 'manta', 'neve', 'bebe', 'farol', 'pompeia', 'dragaozinho', 'surfe', 'gigantes'],
  ['aguia', 'abobora', 'naufragio', 'lamen', 'mago', 'onda', 'skate', 'lua', 'cachoeira', 'vulcao'],
]
/** Filmes com versão larga (-g), para o plano de um filme por mês. */
export const GRANDES_ZERO: readonly string[] = ['lamen', 'neve', 'mary', 'trem', 'farol', 'vulcao']
/** Ordem em que os quadros dos planos trocam de filme. */
export const PLANOS_ZERO: readonly string[] = ['lamen', 'neve', 'raposa', 'marte', 'cachoeira', 'boneco', 'mary', 'trem', 'surfe', 'dragaozinho', 'farol', 'cavaleiro', 'aguia', 'vulcao', 'abobora', 'kungfu', 'manta', 'aviao', 'bebe', 'onda', 'cavalo', 'gigantes']
