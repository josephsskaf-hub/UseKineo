import { CENAS_ZERO, type CenaZero } from '@/lib/home/homeZeroCenas'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'

/** Um episódio na fita da abertura. `cena` é o fundo da tela. Sem `imagem`, a carta é só texto: não há filme nosso sobre o assunto. */
export type EpisodioDaAbertura = { frase: string; cena: CenaZero; imagem?: string }
export type NomeDaSerie = 'raposinha' | 'dinheiro'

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
    { frase: 'Why cash in a drawer can buy less every year.', cena: cena('rancho') },
    { frase: 'Why minimum payments can keep a card debt alive.', cena: cena('carro') },
    { frase: 'How interest starts earning interest of its own.', cena: cena('capitao') },
  ],
}

/** O que cada episódio custa, com o valor do código. `gratis`: a oferta do primeiro filme aparece nesta tela. */
export function custoDaSerie(gratis: boolean, segundos = TRIAL_FREE_FILM_SECONDS) {
  const creditos = creditCostForDuration('cinematic_ai', true, segundos)
  return gratis
    ? `First film on the free offer, then ${creditos} credits each.`
    : `Each ${segundos}-second episode uses ${creditos} credits.`
}
