// FALA-GRATIS-ANTES-2312 — a fala do filme grátis de 15 s, estimada ANTES do plano de cenas e das imagens. Sem rede: serve à tela e ao servidor.
//
// A conta por palavras (2,5 por segundo) não vê palavras compridas: 30 delas davam 12 s e a voz mediu 17,8 s. Aqui a estimativa é a MAIOR de duas,
// cada uma na voz mais RÁPIDA já medida (então ela erra para menos, e só avisa quem dificilmente caberia):
//   · letras: as falas medidas em docs/DEFEITOS-KINEO1-10-ANUNCIOS-2026-09-28.md deram de 13,3 a 13,76 letras por segundo a 1,0 de velocidade;
//   · palavras: a voz real mais rápida medida na língua (K4_PASSO_REAL_MAIS_RAPIDO).
// Quem decide de verdade continua sendo a voz medida no servidor. A tela avisa e deixa a pessoa filmar o texto como está, se quiser.
import { falaNaReguaDaTela, narracaoDoContador, reguaDoServidorNaTela } from '@/lib/contadorVoz'
import { parseSpeed } from '@/lib/scriptParser'
import { K4_PASSO_REAL_MAIS_RAPIDO } from '@/lib/shortNarrationGuide'
import { narrationWordCount, type NarrationLanguage } from '@/lib/textLanguage'
import { segundosDaVoz2512, vozEnche2512 } from '@/lib/create/vozDeVerdade2512'
import { falaQueCabeLigada2712 } from '@/lib/cinematic/falaQueCabe2712'

/** A voz cabe no filme de 15 s até aqui (K4_TETO_MEDIDO_SEGUNDOS) e, com a fala 1,08x mais rápida, até o teto (GRATIS_TETO_DO_RITMO_S_2212). */
export const GRATIS_CABE_S = 15.5
export const GRATIS_TETO_S = 16.74
export const LETRAS_POR_SEGUNDO = 13.76

/** Quantas palavras cabem no ritmo em que ESTE texto é falado. Sempre menos do que a pessoa mandou; sem medida, nada é sugerido. */
export function palavrasNoRitmo(palavras: number, segundos: number | null | undefined): number | undefined {
  if (!(palavras > 1) || !(typeof segundos === 'number' && segundos > 0)) return undefined
  return Math.max(1, Math.min(palavras - 1, Math.floor((palavras * GRATIS_CABE_S) / segundos)))
}

/** A fala deste texto, em segundos, pela conta de cima. Fora do inglês, pelas letras por segundo medidas na língua. null = sem medida para afirmar (língua ou escrita sem medida, ou velocidade escrita no texto). */
export function falaEstimadaDoGratis(texto: string, language: string): number | null {
  if (parseSpeed(texto) !== null) return null
  if (language !== 'en') return segundosDaVoz2512(texto, language, 'depressa')
  const fala = narracaoDoContador(texto).narration.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
  const letras = fala.match(/\p{L}/gu)?.length ?? 0
  if (!letras || (fala.match(/\p{Script=Latin}/gu)?.length ?? 0) < letras * 0.9) return null
  const regua = reguaDoServidorNaTela({ engine: 'seedance', script: texto, language: language as NarrationLanguage, seconds: 15 })
  if (!(falaNaReguaDaTela(texto, regua) > 0)) return null
  const velocidade = Math.max(1, regua.persona?.defaultSpeed ?? 1)
  return Math.max(fala.length / (LETRAS_POR_SEGUNDO * velocidade), narrationWordCount(fala, language) / K4_PASSO_REAL_MAIS_RAPIDO.en)
}

export interface FalaLongaDoGratis { segundos: number; palavras: number; palavrasQueCabem: number }
/** O texto não cabe no filme grátis nem com a fala um pouco mais rápida? null = segue, sem aviso. */
export function falaLongaDoGratis(texto: string, language: string): FalaLongaDoGratis | null {
  const s = falaEstimadaDoGratis(texto, language)
  if (s === null || s <= GRATIS_TETO_S) return null
  // FALA-QUE-CABE-2712 — o aviso usa a voz mais rápida, para não dar alarme falso; o número que vai ao encurtador usa a do meio. Com a rápida, em 25/12 a tela pediu 33 palavras húngaras onde cabiam 25: a versão curta seria recusada outra vez
  const palavras = narrationWordCount(narracaoDoContador(texto).narration, language), cabem = palavrasNoRitmo(palavras, falaQueCabeLigada2712() ? Math.max(s, segundosDaVoz2512(texto, language, 'meio') ?? 0) : s)
  return cabem === undefined ? null : { segundos: Math.round(s), palavras, palavrasQueCabem: cabem }
}

/**
 * PEDIDO-FECHADO-2412 — o servidor MEDIU a voz e recusou por passar de 15 s: quantas palavras pedir ao encurtador. Usa a medida dele quando ela veio na
 * resposta; na reconexão ela não vem, e vale a estimativa daqui, nunca abaixo do que é preciso para a recusa existir. null = curto demais para encurtar.
 */
export function falaDaRecusa(texto: string, language: string, medido: { segundos?: number; palavras?: number } = {}): FalaLongaDoGratis | null {
  const palavras = narrationWordCount(narracaoDoContador(texto).narration, language)
  // Sem a medida dele, a velocidade do meio: pedir palavras demais ao encurtador seria recusado outra vez.
  const s = medido.segundos ?? Math.max(falaEstimadaDoGratis(texto, language) ?? 0, segundosDaVoz2512(texto, language, 'meio') ?? 0, palavras / 2.5, GRATIS_TETO_S)
  const cabem = Math.min(palavrasNoRitmo(palavras, s) ?? 0, medido.palavras ?? 60, 60)
  return cabem >= 8 && cabem < palavras ? { segundos: Math.max(16, Math.round(s)), palavras, palavrasQueCabem: cabem } : null
}

/** Letras por segundo que nenhuma voz medida alcançou (a mais rápida fez 14,8): serve de prova de que o texto ENCHE o filme. */
export const LETRAS_POR_SEGUNDO_LIMITE = 17
/** Poucas palavras, mas compridas: a fala enche `segundos` mesmo na voz mais rápida? Quem encurtou até o número sugerido não pode ouvir "curto demais". */
export function letrasEnchem(narracao: string, segundos: number, language?: string): boolean {
  if (language && vozEnche2512(narracao, language, segundos)) return true // fora do inglês, a medida da língua
  const fala = narracao.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(), letras = fala.match(/\p{L}/gu)?.length ?? 0
  // FALA-QUE-CABE-2712 — lista de palavras soltas ("Tent. Rope. Lamp."): cada ponto final é uma pausa de 0,42 a 0,45 s na voz (três listas medidas em 27/12). Na prosa, com uma frase a cada 40 letras ou mais, nada soma.
  const pontos = falaQueCabeLigada2712() ? Math.max(0, (fala.match(/[.!?…](?=\s|$)/g)?.length ?? 0) - Math.ceil(fala.length / 40)) : 0
  return letras > 0 && (fala.match(/\p{Script=Latin}/gu)?.length ?? 0) >= letras * 0.9 && fala.length / LETRAS_POR_SEGUNDO_LIMITE + pontos * 0.4 >= segundos
}
