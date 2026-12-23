import type { KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { worldFor } from '@/lib/create/cartoonWorld'

// As ideias de "More ideas". `id` é o trecho da parede da home (public/home-zero/parede), sempre sem letra gravada na imagem.
// A frase é o que entra na caixa; a tradução mora em lib/ui/fluxoACopy.json.
export const IDEIAS_DE_FILME = [
  { id: 'marte', frase: 'An astronaut finds a sealed door on Mars. Something knocks back.' },
  { id: 'leao', frase: 'A lion walks out of the tall grass and stops one step away.' },
  { id: 'trem', frase: 'The last train arrives at an empty station. Only one door opens.' },
  { id: 'farol', frase: 'A lighthouse keeper finds a notebook that describes tomorrow.' },
  { id: 'cavalo', frase: 'A white horse runs along the shore to find its way home.' },
  { id: 'gigantes', frase: 'Two giant machines meet in the harbor while the city sleeps.' },
  { id: 'aguia', frase: 'An eagle crosses a green valley just ahead of the storm.' },
  { id: 'lamen', frase: 'A tiny ramen shop at midnight. The owner refuses a tired nurse’s money.' },
  { id: 'naufragio', frase: 'A diver follows one beam of light into a lost shipwreck.' },
  { id: 'mago', frase: 'A cat in a wizard hat works the night shift and fixes everything.' },
] as const

const HISTORIAS: readonly { id: KidsCharacterId; frase: string; filme?: string }[] = [
  { id: 'lumi', filme: 'raposa', frase: 'Lights the way home for the last firefly.' },
  { id: 'fynn', filme: 'dragaozinho', frase: 'Is afraid of his own fire.' },
  { id: 'nori', filme: 'lobinho', frase: 'Tries to howl and finds a song.' },
  { id: 'tico', filme: 'boneco', frase: 'Hides from the sun and starts a shadow show.' },
  { id: 'pipa', filme: 'abobora', frase: 'Chases a runaway pointed hat.' },
  { id: 'otto', frase: 'Finds the last green leaf and wakes a garden.' },
  { id: 'tilly', frase: 'Shares her lantern with a sleepy giant.' },
  { id: 'nina', frase: 'Hears someone answer from inside a shell.' },
  { id: 'kiko', frase: 'Chases a flying seed through the clouds.' },
  { id: 'zuri', frase: 'Follows a glowing pawprint into the jungle.' },
]
/** Cada história é a primeira do próprio personagem: a frase resume, o editor recebe a história inteira. */
export const HISTORIAS_PRONTAS = HISTORIAS.map(h => ({ ...h, ideia: worldFor(h.id)?.paths[0].idea ?? '' }))
