import type { ShowcaseExample, ShowcaseKind } from './twoDoorsShowcase'

// As oito cenas da abertura, quatro de filme e quatro de desenho. Este é o único lugar que diz quais filmes a primeira tela mostra.
// Vídeo novo: grave public/home-zero/<nome>-d.mp4 (computador, 16:9) e <nome>-p.mp4 (celular, em pé), sem som, com as capas .webp tiradas do primeiro quadro,
// e troque `pronto` para true. Enquanto for false a tela usa só a capa e não pede o arquivo.
export type CenaZero = {
  nome: string
  tipo: ShowcaseKind
  frase: string
  /** Cor da luz da tela quando a cena está aberta. */
  cor: string
  /** object-position da capa e do vídeo: computador e celular. */
  foco: string
  focoCelular: string
  /** Personagem da casa que abre no editor de Cartoon. */
  personagem?: string
  pronto: boolean
}

export const CENAS_ZERO: readonly CenaZero[] = [
  { nome: 'rancho', tipo: 'film', frase: 'After eleven years, a truck turns up her road.', cor: '#f2b98a', foco: '51% 35%', focoCelular: '62% 35%', pronto: true },
  { nome: 'capitao', tipo: 'film', frase: 'An old fisherman sees a light where no boat should be.', cor: '#e8bf72', foco: '56% 35%', focoCelular: '60% 35%', pronto: true },
  { nome: 'carro', tipo: 'film', frase: 'She was about to drive away when the upstairs light came on.', cor: '#8fd0c8', foco: '50% 32%', focoCelular: '40% 40%', pronto: true },
  { nome: 'cao', tipo: 'film', frase: 'Every night he waits for the same train. Tonight it stops.', cor: '#a9c6f0', foco: '50% 40%', focoCelular: '60% 45%', pronto: true },
  { nome: 'raposinha', tipo: 'cartoon', frase: 'A little fox crosses the night sky on a paper bird.', cor: '#7fd0ff', foco: '50% 45%', focoCelular: '50% 40%', personagem: 'lumi', pronto: true },
  { nome: 'robo', tipo: 'cartoon', frase: 'An old robot finds the last green leaf in the world.', cor: '#9be39a', foco: '50% 45%', focoCelular: '50% 40%', personagem: 'otto', pronto: true },
  { nome: 'menina', tipo: 'cartoon', frase: 'A girl with a lantern wakes the giant of the forest.', cor: '#ffc46b', foco: '50% 40%', focoCelular: '50% 40%', personagem: 'tilly', pronto: true },
  { nome: 'fynn', tipo: 'cartoon', frase: 'A tiny dragon meets his very first flame.', cor: '#ffc873', foco: '62% 45%', focoCelular: '50% 45%', personagem: 'fynn', pronto: true },
]

/** Saíram da abertura em 23/12 e seguem no fundo de Criar, no fim da home, na Library vazia e em Made with Kineo. */
const FORA_DA_ABERTURA: readonly CenaZero[] = [
  { nome: 'baleia', tipo: 'film', frase: 'A whale rises beside a sailor who stopped believing.', cor: '#f3b66a', foco: '50% 38%', focoCelular: '50% 30%', pronto: true },
  { nome: 'tigre', tipo: 'film', frase: 'A tiger runs out of the winter forest, straight at you.', cor: '#ffb27a', foco: '50% 40%', focoCelular: '50% 30%', pronto: true },
  { nome: 'astronauta', tipo: 'film', frase: 'The last astronaut walks toward a planet that should not be there.', cor: '#a9cdf5', foco: '50% 50%', focoCelular: '50% 40%', pronto: true },
  { nome: 'estacao', tipo: 'film', frase: 'The midnight train stops for one passenger.', cor: '#ffb768', foco: '60% 50%', focoCelular: '50% 45%', pronto: true },
]

/** Qualquer cena da casa, esteja ou não na abertura. */
export const cenaZero = (nome?: string | null) => [...CENAS_ZERO, ...FORA_DA_ABERTURA].find(c => c.nome === nome)

// CURIOSIDADE-NA-HOME-2712 — duas das quatro ideias de filme da abertura da home viram perguntas de curiosidade, com filmes que já são nossos. A tela só pergunta: nenhum fato é afirmado.
// Saem o carro e o cão, as duas menos escolhidas. Quase todo mundo que aperta o botão sem escrever leva a primeira ideia da tela, então a ordem pesa mais do que a lista:
//   'abre' = a pergunta da baleia abre a página;   'meio' = o rancho continua abrindo, e as perguntas são a segunda e a quarta;   'off' = a abertura de sempre.
export type Curiosidade2712 = 'off' | 'meio' | 'abre'
export const CURIOSIDADE_NA_HOME_2712 = 'abre' as Curiosidade2712
const comPergunta = (nome: string, frase: string): CenaZero => ({ ...cenaZero(nome)!, frase })
/** Só na home, e no criar para quem chega com uma delas. Nos outros lugares estes dois filmes seguem com a frase de sempre.
 *  Escolhidas pelo filme que geram: a resposta é um fato certo que os dois escritores acertam, e cada cena mostra o que a voz diz. A que abre vira o filme mais feito da casa, então trocar uma pergunta pede o mesmo ensaio. */
export const PERGUNTAS_ZERO: readonly CenaZero[] = [
  comPergunta('baleia', 'How does a whale jump out of the water?'),
  comPergunta('astronauta', 'Does it rain on Saturn’s biggest moon?'),
]
/** As oito cenas da abertura da home, na ordem da tela. As páginas de busca seguem com CENAS_ZERO: as séries delas usam as quatro cenas de filme. */
export function cenasDaHome(modo: Curiosidade2712 = CURIOSIDADE_NA_HOME_2712): readonly CenaZero[] {
  if (modo === 'off') return CENAS_ZERO
  const [baleia, astronauta] = PERGUNTAS_ZERO, rancho = cenaZero('rancho')!, capitao = cenaZero('capitao')!
  return [...(modo === 'abre' ? [baleia, rancho, astronauta, capitao] : [rancho, baleia, capitao, astronauta]), ...CENAS_ZERO.filter(c => c.tipo === 'cartoon')]
}

const PASTA = '/home-zero/'
export const capaZero = (nome: string, celular = false) => `${PASTA}${nome}${celular ? '-p' : '-d'}.webp`
export const miniZero = (nome: string) => `${PASTA}${nome}-t.webp`
export const videoZero = (nome: string, celular = false) => `${PASTA}${nome}${celular ? '-p' : '-d'}.mp4`

/** A cena no formato que o editor e a prévia já conhecem. `frase` chega no idioma da tela. */
export function exemploDaCena(cena: CenaZero, frase = cena.frase): ShowcaseExample {
  return { id: cena.nome, kind: cena.tipo, title: frase, src: videoZero(cena.nome), poster: capaZero(cena.nome), idea: frase, character: cena.personagem }
}

// O navio aberto: cada andar é um recorte da mesma imagem, com a altura (em fração da altura da carta) a que ele sobe.
export const NAVIO = PASTA + 'navio.webp'
export const NAVIO_VIVO = PASTA + 'navio.mp4'
export const ANDARES_DO_NAVIO: readonly (readonly [number, string])[] = [
  [.064, 'polygon(18.5% 71.8%,84.5% 61.6%,84.5% 73%,80% 76%,25% 85%,20% 81%)'],
  [.122, 'polygon(19% 59.4%,84.3% 50.6%,84.3% 59.4%,19.6% 70%)'],
  [.18, 'polygon(18.7% 51.4%,84.6% 44.3%,84.6% 50%,19% 58.8%)'],
  [.239, 'polygon(18.4% 40%,84.8% 34.6%,84.8% 43.6%,18.8% 50.7%)'],
  [.297, 'polygon(18% 27.6%,45% 25%,46% 27.4%,65% 25.8%,66% 24.4%,85% 23.4%,85% 34%,18.4% 39.2%)'],
  [.356, 'polygon(0 22.5%,52% 20%,86% 20.6%,86% 23.2%,66% 24.2%,65% 27%,46% 27.4%,45% 24.8%,17% 26%,0 23.6%)'],
]
