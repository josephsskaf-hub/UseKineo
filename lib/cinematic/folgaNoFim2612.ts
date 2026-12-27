// KINEO-FOLGA-NO-FIM-2612 — todo filme narrado acaba pelo menos 0,5 s depois da voz.
//
// O defeito: o filme durava o arquivo da voz arredondado para cima em 0,1 s. Em 47 de 165 filmes de 15 s de clientes (21 dias) sobrava menos de 0,4 s, e em dois
// deles a última palavra soou cortada estando inteira no áudio. Pior: com a voz entre 15,0 e 15,5 s, a imagem depois dos 15 s era o fim do clipe tocado de novo, com
// o efeito de transição em cima da última sílaba.
//
// A regra: o filme cresce até a voz mais a folga. No filme de um clipe só, o clipe toca um pouco mais devagar (`speed` do vídeo no Creatomate, 50 a 200 %) e cobre
// tudo de uma vez: sem emenda, sem repetição e sem o efeito no fim. Nos filmes em blocos, a imagem lenta de 24/12 já mira a voz com a folga. Módulo puro.
import type { ModoDaChave2612 } from '@/lib/cinematic/chaveCasa2612'

export type ModoFolgaNoFim2612 = ModoDaChave2612
/** 'off' = o fim de antes, byte a byte; 'casa' = só a conta da casa (quem chama resolve com modoPara2612). */
export const FOLGA_NO_FIM_2612: ModoFolgaNoFim2612 = 'public'
/** Segundos de filme depois do fim da voz. */
export const FOLGA_2612 = 0.5
/** A imagem nunca toca abaixo desta velocidade (a mesma régua dos blocos). */
export const VELOCIDADE_MINIMA_2612 = 0.8

/** O tamanho do filme: nunca menor que a voz mais a folga. `vozSegundos` null = a voz não foi medida, ou o som é do próprio clipe: fica como estava. */
export function totalComFolga2612(total: number, vozSegundos: number | null | undefined, modo: ModoFolgaNoFim2612 = FOLGA_NO_FIM_2612): number {
  if (modo !== 'public' || typeof vozSegundos !== 'number' || !Number.isFinite(vozSegundos) || vozSegundos <= 0) return total
  return Math.max(total, Math.ceil((vozSegundos + FOLGA_2612) * 10 - 1e-6) / 10)
}

/**
 * Nos blocos, crescer o filme sem mexer na imagem empurraria a entrada de cada bloco para depois da fala dele (o planejador divide o que falta). `limites` = até quando cada bloco pode entrar.
 * Um bloco entra na hora quando ele e os seguintes cobrem dali até o fim; a velocidade é a maior em que isso vale para todos. 1 = nada a mudar.
 */
export function velocidadeQueGuardaAsEntradas2612(total: number, clipes: readonly number[], limites: readonly number[], trim = 0.1, overlap = 0.06): number {
  let v = 1
  for (let i = 0, filmado = clipes.reduce((t, s) => t + s - trim, 0); i < clipes.length; filmado -= clipes[i] - trim, i++) v = Math.min(v, filmado / (total - limites[i] + (clipes.length - i) * (overlap + 0.001)))
  return Math.max(VELOCIDADE_MINIMA_2612, Math.floor(v * 1000) / 1000)
}

/** A velocidade em que UM clipe cobre o filme inteiro. null = o clipe já cobre, ou precisaria ir abaixo do mínimo: vale o caminho de antes. Uma casa na porcentagem, sempre para baixo. */
export function velocidadeDoClipe2612(total: number, clipe: number, modo: ModoFolgaNoFim2612 = FOLGA_NO_FIM_2612): number | null {
  if (modo !== 'public' || !(clipe > 0) || !(total > clipe + 1e-6)) return null
  const v = Math.floor((clipe / total) * 1000) / 1000
  return v >= VELOCIDADE_MINIMA_2612 ? v : null
}
