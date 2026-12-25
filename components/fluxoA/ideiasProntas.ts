import type { KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { worldFor } from '@/lib/create/cartoonWorld'

// As ideias de "More ideas". `id` e `midia` são arquivos de public/home-zero/ideias: um trecho em pé (.mp4) com a capa do primeiro quadro (.webp).
// Regra da pasta: 720 de largura ou mais vindos do original, sem aumentar imagem pequena, e nenhuma letra gravada.
// A frase é o que entra na caixa; a tradução mora em lib/ui/fluxoACopy.json. Aqui em cima só entra filme: personagem de desenho mora em HISTORIAS.
export const IDEIAS_DE_FILME = [
  { id: 'leao', frase: 'A lion walks out of the tall grass and stops one step away.' },
  { id: 'trem', frase: 'The last train arrives at an empty station. Only one door opens.' },
  { id: 'clarao', frase: 'In 1908 the sky exploded over Siberia. Nobody ever found a crater.' },
  { id: 'cavalo', frase: 'A white horse runs along the shore to find its way home.' },
  { id: 'gigantes', frase: 'Two giant machines meet in the harbor while the city sleeps.' },
  { id: 'observatorio', frase: 'Two scientists stay behind while the volcano above them wakes up.' },
  { id: 'surfe', frase: 'A surfer waits all winter for one perfect wave.' },
  { id: 'deriva', frase: 'A ship sails on with torn sails and nobody on board.' },
  { id: 'farol', frase: 'A lighthouse keeper finds a notebook that describes tomorrow.' },
  { id: 'aguia', frase: 'An eagle crosses a green valley just ahead of the storm.' },
  { id: 'vulcao', frase: 'A lake of lava wakes up after a hundred years of silence.' },
  { id: 'carta', frase: 'A soldier writes one last letter home before sunrise.' },
  { id: 'manta', frase: 'A diver looks up. Something huge is blocking the sun.' },
  { id: 'cratera', frase: 'A hole in the desert has been burning for fifty years.' },
  { id: 'aviao', frase: 'In 1942 a plane follows the coast and disappears from the map.' },
  { id: 'navio', frase: 'An ocean liner hides a whole city below the waterline.' },
  { id: 'neve', frase: 'A snowboarder takes one last jump before the mountain closes.' },
  { id: 'mergulho', frase: 'Divers find a two-thousand-year-old machine on the sea floor.' },
  { id: 'penhasco', frase: 'A storm tears a cliff into the sea and uncovers a hidden door.' },
  { id: 'antena', frase: 'An antenna in the desert picks up the same signal every night.' },
] as const

type Historia = { id: KidsCharacterId; frase: string; /** Sem `midia`, a carta usa o retrato grande do personagem. */ midia?: string; /** A frase é a ideia inteira, como na abertura. */ daAbertura?: boolean; /** Personagem da abertura: leva a etiqueta Kineo Originals. */ original?: boolean }
const HISTORIAS: readonly Historia[] = [
  { id: 'lumi', midia: 'raposinha', daAbertura: true, original: true, frase: 'A little fox crosses the night sky on a paper bird.' },
  { id: 'otto', midia: 'robo', original: true, frase: 'Finds the last green leaf and wakes a garden.' },
  { id: 'tilly', midia: 'menina', original: true, frase: 'Shares her lantern with a sleepy giant.' },
  { id: 'fynn', midia: 'fynn', original: true, frase: 'Is afraid of his own fire.' },
  { id: 'lumi', midia: 'lumi', frase: 'Lights the way home for the last firefly.' },
  { id: 'miso', frase: 'Kneads two small doughs into one big heart.' },
  { id: 'nina', frase: 'Hears someone answer from inside a shell.' },
  { id: 'kiko', frase: 'Chases a flying seed through the clouds.' },
  { id: 'zuri', frase: 'Follows a glowing pawprint into the jungle.' },
  { id: 'orbit', frase: 'Folds a letter to the moon into a paper plane.' },
]
/** Fora da abertura, cada história é a primeira do próprio personagem: a frase resume, o editor recebe a história inteira. */
export const HISTORIAS_PRONTAS = HISTORIAS.map(h => ({ ...h, chave: h.midia ?? h.id, ideia: h.daAbertura ? h.frase : worldFor(h.id)?.paths[0].idea ?? '' }))

const PASTA = '/home-zero/ideias/'
export const capaDaIdeia = (id: string) => `${PASTA}${id}.webp`
export const trechoDaIdeia = (id: string) => `${PASTA}${id}.mp4`
/** O retrato grande de quem ainda tem o retrato antigo, de 540 de largura. */
/** O rosto de 160 px, para a ferramenta e o painel. Só a personagem privada do dono não tem um: ela usa o próprio retrato. */
export const rostoPequeno = (personagem: { id: string; portrait: string }) => personagem.id === 'cora' ? personagem.portrait : `/kids-cartoon/rosto/${personagem.id}.webp`
export const retratoGrande = (personagem: string) => ['lumi', 'fynn', 'tico'].includes(personagem) ? capaDaIdeia(personagem) : undefined
