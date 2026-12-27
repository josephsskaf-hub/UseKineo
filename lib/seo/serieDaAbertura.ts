import { CENAS_ZERO, type CenaZero } from '@/lib/home/homeZeroCenas'
import { creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'

/** Um episódio na fita da abertura. `cena` é o fundo da tela. Sem `imagem`, a carta é só texto: não há filme nosso sobre o assunto. */
export type EpisodioDaAbertura = { frase: string; cena: CenaZero; imagem?: string }
export type NomeDaSerie = 'raposinha' | 'dinheiro' | 'reels' | 'nichos' | 'tiktok' | 'ia' | 'redes' | 'motores' | 'ferramentas' | 'estudo'

const cena = (nome: string) => CENAS_ZERO.find(c => c.nome === nome)!

// Três ideias prontas por página, cada uma inteira sozinha: tocar numa carta põe a frase na caixa, e o episódio 1 abre a página.
// O produto faz um filme por vez. Aqui não entra promessa de série automática, de postagem nem de ganho.
export const SERIES_DA_ABERTURA: Readonly<Record<NomeDaSerie, readonly EpisodioDaAbertura[]>> = {
  raposinha: [
    { frase: cena('raposinha').frase, cena: cena('raposinha'), imagem: '/home-zero/serie/raposinha-1.webp' },
    { frase: 'The wind blows the little fox and the paper bird away.', cena: cena('raposinha'), imagem: '/home-zero/serie/raposinha-2.webp' },
    { frase: 'The little fox and the paper bird find the way home.', cena: cena('raposinha'), imagem: '/home-zero/serie/raposinha-3.webp' },
  ],
  dinheiro: [
    { frase: 'Why cash in a drawer can buy less every year.', cena: cena('capitao') },
    { frase: 'Why minimum payments can keep a card debt alive.', cena: cena('rancho') },
    { frase: 'How interest starts earning interest of its own.', cena: cena('carro') },
  ],
  // Quem paga pelo que se assiste de graça.
  reels: [
    { frase: 'Who pays when you watch for free.', cena: cena('cao') },
    { frase: 'Why one ad seems to follow you from app to app.', cena: cena('carro') },
    { frase: 'What a brand really buys when it hires a creator.', cena: cena('rancho') },
  ],
  // O nicho do topo da tabela; o episódio 1 é a ideia da primeira linha dela.
  nichos: [
    { frase: 'The small bank fee most people never notice.', cena: cena('carro') },
    { frase: 'Why a sale price can make you spend more.', cena: cena('rancho') },
    { frase: 'Why free trials are so easy to forget.', cena: cena('cao') },
  ],
  tiktok: [
    { frase: 'What people used as money before coins.', cena: cena('rancho') },
    { frase: 'Why people once refused to trust paper money.', cena: cena('capitao') },
    { frase: 'Why most money today is only a number on a screen.', cena: cena('carro') },
  ],
  ia: [
    { frase: 'Why AI used to draw hands with too many fingers.', cena: cena('carro') },
    { frase: 'How a short recording can copy a human voice.', cena: cena('capitao') },
    { frase: 'Who owns a picture that nobody drew.', cena: cena('rancho') },
  ],
  redes: [
    { frase: 'How an app learns what you like in one evening.', cena: cena('cao') },
    { frase: 'Why it is so hard to stop scrolling at night.', cena: cena('capitao') },
    { frase: 'Why one short clip leaves a song stuck in your head.', cena: cena('rancho') },
  ],
  // Três cenas difíceis, para quem compara motores: água e luz, corpo em movimento, mão e fogo.
  motores: [
    { frase: 'A storm breaks over a lighthouse at night.', cena: cena('capitao') },
    { frase: 'A horse runs through the surf at first light.', cena: cena('rancho') },
    { frase: 'A street cook tosses noodles over an open flame.', cena: cena('carro') },
  ],
  ferramentas: [
    { frase: 'How a glue that failed became the sticky note.', cena: cena('carro') },
    { frase: 'Why the save button still looks like a floppy disk.', cena: cena('cao') },
    { frase: 'Why keyboards do not start with A, B and C.', cena: cena('capitao') },
  ],
  estudo: [
    { frase: 'The empire that collapsed in a single generation.', cena: cena('rancho') },
    { frase: 'The ship found drifting with no one on board.', cena: cena('capitao') },
    { frase: 'The country almost nobody is allowed to enter.', cena: cena('cao') },
  ],
}

/** O que cada episódio custa, com o valor do código. `gratis`: a oferta do primeiro filme aparece nesta tela. */
export function custoDaSerie(gratis: boolean, segundos = TRIAL_FREE_FILM_SECONDS) {
  const creditos = creditCostForDuration('cinematic_ai', true, segundos)
  return gratis
    ? `First film on the free offer, then ${creditos} credits each.`
    : `Each ${segundos}-second episode uses ${creditos} credits.`
}
