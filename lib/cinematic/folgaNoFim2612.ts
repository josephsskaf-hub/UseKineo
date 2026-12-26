// KINEO-FOLGA-NO-FIM-2612 — todo filme narrado acaba pelo menos 0,5 s depois da voz.
//
// O defeito: o filme durava o arquivo da voz arredondado para cima em 0,1 s. Em 47 de 165 filmes de 15 s de clientes (21 dias) sobrava menos de 0,4 s, e em dois
// deles a última palavra soou cortada estando inteira no áudio. Pior: com a voz entre 15,0 e 15,5 s, a imagem depois dos 15 s era o fim do clipe tocado de novo, com
// o efeito de transição em cima da última sílaba.
//
// A regra: o filme cresce até a voz mais a folga. No filme de um clipe só, o clipe toca um pouco mais devagar (`speed` do vídeo no Creatomate, 50 a 200 %) e cobre
// tudo de uma vez: sem emenda, sem repetição e sem o efeito no fim. Nos filmes em blocos, a imagem lenta de 24/12 já mira a voz com a folga. Módulo puro.
export type ModoFolgaNoFim2612 = 'off' | 'public'
/** 'off' = o fim de antes, byte a byte. */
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

/** A velocidade em que UM clipe cobre o filme inteiro. null = o clipe já cobre, ou precisaria ir abaixo do mínimo: vale o caminho de antes. Uma casa na porcentagem, sempre para baixo. */
export function velocidadeDoClipe2612(total: number, clipe: number, modo: ModoFolgaNoFim2612 = FOLGA_NO_FIM_2612): number | null {
  if (modo !== 'public' || !(clipe > 0) || !(total > clipe + 1e-6)) return null
  const v = Math.floor((clipe / total) * 1000) / 1000
  return v >= VELOCIDADE_MINIMA_2612 ? v : null
}
