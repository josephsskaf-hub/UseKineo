import { capaDaIdeia, IDEIAS_DE_FILME, trechoDaIdeia } from '@/components/fluxoA/ideiasProntas'
import { capaZero, CENAS_ZERO, videoZero } from './homeZeroCenas'
import type { ShowcaseExample } from './twoDoorsShowcase'

// Os filmes da página Made with Kineo. Regras de quem entra: feito pela casa, 720 de largura ou mais vindos do original
// (1920 nas cartas largas), sem letra nem marca gravada no trecho, sem marca de terceiros e sem produto parado.
// Trecho: até 5 s, sem som, 60 quadros por segundo, com a capa .webp do primeiro quadro. Só acrescente filme que passe nisso.
export type FilmeDaVitrine = ShowcaseExample & {
  /** Trecho mudo que toca na parede e na grade. `src` é o que abre em tela cheia. */
  trecho: string
  /** Cena deitada, em 1920 x 1080: ocupa duas colunas e, aberta, a tela inteira. */
  larga?: boolean
  /** `src` é o filme completo, com narração. */
  inteiro?: boolean
}

const PASTA = '/home-zero/vitrine/'
const proprio = (id: string) => ({ poster: `${PASTA}${id}.webp`, trecho: `${PASTA}${id}.mp4` })
const fraseDaIdeia = (id: string) => IDEIAS_DE_FILME.find(i => i.id === id)!.frase

/** Filme de "More ideas": o trecho, a capa e a frase já são de lá. */
const ideia = (id: string, title: string): FilmeDaVitrine => ({ id, kind: 'film', title, idea: fraseDaIdeia(id), poster: capaDaIdeia(id), trecho: trechoDaIdeia(id), src: trechoDaIdeia(id) })
const novo = (id: string, title: string, idea: string, inteiro = false): FilmeDaVitrine => {
  const midia = proprio(id)
  return { id, kind: 'film', title, idea, ...midia, src: inteiro ? `${PASTA}${id}-inteiro.mp4` : midia.trecho, ...(inteiro ? { inteiro } : {}) }
}
/** Cena da abertura da home, deitada. */
const cena = (nome: string, title: string): FilmeDaVitrine => {
  const c = CENAS_ZERO.find(x => x.nome === nome)!
  return { id: nome, kind: c.tipo, title, idea: c.frase, character: c.personagem, focus: c.foco, larga: true, poster: capaZero(nome), trecho: videoZero(nome), src: videoZero(nome) }
}
const desenho = (id: string, title: string): FilmeDaVitrine => { const midia = proprio(id); return { id, kind: 'cartoon', title, character: id, ...midia, src: midia.trecho } }

export const FILMES: readonly FilmeDaVitrine[] = [
  cena('baleia', 'The whale'),
  novo('foguete', 'The launch', 'An engineer checks the code one last time before the rocket leaves Florida.', true),
  ideia('leao', 'The lion walks up'),
  ideia('trem', 'The last train'),
  novo('naufragio', 'The ship below', 'A diver follows the light down to a ship nobody was looking for.'),
  novo('leopardo', 'Ghost of the mountains', 'A snow leopard watches from the rocks, then vanishes into the snow.', true),
  ideia('gigantes', 'Giants in the city'),
  novo('ramen', 'Ramen before dawn', 'A tired nurse sits down in a tiny ramen shop and the owner refuses her money.', true),
  ideia('cavalo', 'Horse on the shore'),
  cena('tigre', 'The winter tiger'),
  novo('pescador', 'The fisherman of Porto', 'An old fisherman waits on the pier every evening for his brother’s boat.', true),
  ideia('manta', 'Under the giant'),
  novo('templo', 'The temple in the trees', 'An explorer touches a stone wall and the whole temple answers.'),
  ideia('clarao', 'The sky over Siberia'),
  ideia('aguia', 'Ahead of the storm'),
  novo('oleiro', 'The potter of Kyoto', 'An old potter in Kyoto finally finds someone to teach.', true),
  ideia('observatorio', 'The volcano watchers'),
  ideia('surfe', 'One perfect wave'),
  novo('chama', 'The last flame', 'On the worst night of the year, the lighthouse has one match left.'),
  cena('astronauta', 'The last astronaut'),
  ideia('carta', 'The last letter'),
  novo('veleiro', 'Racing the rain', 'A sailboat races home with the storm right behind it.'),
  novo('trigo', 'Above the wheat', 'A girl in the wheat fields hears an engine and runs to meet it.'),
  ideia('navio', 'A city at sea'),
  novo('planador', 'Above the clouds', 'A paraglider jumps from the highest ridge to chase the last light.'),
  ideia('farol', 'The lighthouse keeper'),
  ideia('cratera', 'The burning crater'),
  novo('paraquedas', 'The jump', 'A soldier jumps into a burning sky with a letter in his pocket.'),
  ideia('deriva', 'The empty ship'),
  ideia('neve', 'The last jump'),
  ideia('antena', 'The desert signal'),
  ideia('aviao', 'The last plane out'),
  ideia('penhasco', 'The door in the cliff'),
]
export const ORIGINAIS: readonly FilmeDaVitrine[] = [cena('raposinha', 'Lumi'), cena('robo', 'Otto'), cena('menina', 'Tilly')]
export const DESENHOS: readonly FilmeDaVitrine[] = [
  desenho('leo', 'Leo'), desenho('fynn', 'Fynn'), desenho('mia', 'Mia'), desenho('ollie', 'Ollie'),
  desenho('dino', 'Dino'), desenho('pip', 'Pip'),
  { id: 'lumi', kind: 'cartoon', title: 'Lumi', character: 'lumi', poster: capaDaIdeia('lumi'), trecho: trechoDaIdeia('lumi'), src: trechoDaIdeia('lumi') },
  desenho('bibi', 'Bibi'), desenho('amora', 'Amora'), desenho('preta', 'Preta'), desenho('guilhermina', 'Guilhermina'),
]

/** Na parede, as cenas dos originais entram em pé. */
const emPe = (f: FilmeDaVitrine): FilmeDaVitrine => ({ ...f, poster: capaDaIdeia(f.id), trecho: trechoDaIdeia(f.id) })
export const PAREDE_DA_VITRINE: Readonly<Record<string, FilmeDaVitrine>> = Object.fromEntries(
  [...FILMES.filter(f => !f.larga), ...ORIGINAIS.map(emPe), ...DESENHOS].map(f => [f.id, f]))
/** Três fileiras de dez. O primeiro da fileira do meio abre no centro da tela. */
export const FILEIRAS_DA_VITRINE: readonly (readonly string[])[] = [
  ['cavalo', 'dino', 'trem', 'ramen', 'raposinha', 'manta', 'foguete', 'leo', 'navio', 'templo'],
  ['leao', 'mia', 'naufragio', 'gigantes', 'fynn', 'carta', 'leopardo', 'pip', 'observatorio', 'robo'],
  ['aguia', 'ollie', 'farol', 'clarao', 'amora', 'veleiro', 'oleiro', 'menina', 'surfe', 'bibi'],
]

/** A mesma capa, menor: 480 de largura em pé, 960 deitada. */
export const capasDaVitrine = (f: Pick<FilmeDaVitrine, 'id' | 'poster' | 'larga'>) => f.larga
  ? `${PASTA}${f.id}-l.webp 960w, ${f.poster} 1920w`
  : `${PASTA}${f.id}-m.webp 480w, ${f.poster} 720w`
