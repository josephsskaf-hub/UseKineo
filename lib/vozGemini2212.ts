// VOZ-GEMINI-2212 [Joseph, 22/12: "pode ficar com a voz Gemini"; em inglês, 26/12: "Está boa"] — a voz dos filmes é a Gemini 3.8 Flash, na fal.
// Desde 14/12 a tts-1-hd lia as outras línguas e 10 de 29 filmes saíram com a fala embolada; nas 18 amostras do Gemini, nenhuma. O inglês segue
// na tts-1-hd por enquanto. Aqui só a escolha (sem rede: a tela também importa); a gravação está em lib/vozGeminiServidor2212.ts.
import { GENERO_DA_VOZ_0112 } from '@/lib/narration/generoDoNarrador0112'
import { NARRATION_LANGUAGES, narrationLanguage } from '@/lib/textLanguage'

export const VOZ_GEMINI_LIVE_2212 = true
/** VOZ-INGLES-TEMPO-2612 — o inglês também. false = o inglês volta à tts-1-hd, que a OpenAI desliga em 06/01/2027. */
export const VOZ_GEMINI_INGLES_2612 = true
export const VOZ_GEMINI_MODELO_2212 = 'google/gemini-3.8-flash-tts'
export const VOZ_GEMINI_EVENTO_2212 = 'voz_gemini_2212'
export type VozGemini2212 = 'Charon' | 'Kore'

/** Língua conhecida. Sem língua declarada, a voz de sempre. */
export function usaVozGemini2212(lingua: unknown): boolean {
  const codigo = VOZ_GEMINI_LIVE_2212 ? narrationLanguage(lingua) : null
  return codigo !== null && (codigo !== 'en' || VOZ_GEMINI_INGLES_2612)
}

/** As duas vozes que Joseph ouviu: homem para as vozes de homem da casa, mulher para as de mulher e a neutra. */
export function vozGemini2212(vozDaCasa: string): VozGemini2212 {
  return GENERO_DA_VOZ_0112[vozDaCasa] === 'male' ? 'Charon' : 'Kore'
}

/**
 * O passo de cada voz. Nas amostras o Gemini falou de 8% a 20% mais devagar que a fala dos filmes de hoje na mesma língua; sem isto a fala que
 * cabia em 15 s passaria do fim. A velocidade da persona da OpenAI NÃO entra: ela foi calibrada para outra voz.
 */
export const VOZ_GEMINI_PASSO_2212: Readonly<Record<VozGemini2212, number>> = { Charon: 1.04, Kore: 1.1 }
export function ritmoGemini2212(voz: VozGemini2212, velocidade: number, passo = VOZ_GEMINI_PASSO_2212[voz]): number {
  const v = Number.isFinite(velocidade) && velocidade > 0 ? velocidade : 1
  return Math.max(0.75, Math.min(1.35, Math.max(0.7, Math.min(1.3, v)) * passo))
}

/** VOZ-INGLES-TEMPO-2612 — quanto a fala deste texto deve durar em velocidade 1, em segundos: 2,85 palavras por segundo, a régua que já mede os filmes. Um corte fixo das pausas deixou o texto
 *  de frases curtas até 16% mais rápido que a voz de hoje (114 palavras: 30,8 s contra 36,5 s, 26/12); agora cada texto perde só a pausa que sobra. null = outra língua: fica como Joseph ouviu em 22/12. */
export const PALAVRAS_POR_SEGUNDO_EN_2612 = 2.85
/** Sem língua declarada o filme é tratado como inglês. Se o texto não for, a voz não o lê com sotaque de inglês nem cabe na régua do inglês. Texto de menos de 8 palavras: vale o que foi dito. */
const LIGACOES_EN = new Set('the and a an of to in is it he she was with for that on his her they you i we are this from at as but not be have had there by what when who their its our my your no if so then do does'.split(' '))
export function pareceIngles2612(texto: string): boolean {
  const p = texto.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []
  return p.length < 8 ? !/[^\p{Script=Latin}\p{M}]/u.test(p.join('')) : p.filter((x) => LIGACOES_EN.has(x)).length / p.length >= 0.18
}
export function alvoDaFala2612(texto: string, lingua: unknown): number | null {
  if (narrationLanguage(lingua) !== 'en' || !pareceIngles2612(texto)) return null
  // "1962" são três palavras ditas.
  const palavras = (texto.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? []).reduce((n, p) => n + (/^\d{3,}$/.test(p) ? 3 : 1), 0)
  return palavras > 0 ? palavras / PALAVRAS_POR_SEGUNDO_EN_2612 : null
}

/** A identidade na chave da voz guardada: nunca se mistura com a da tts-1-hd nem entre línguas. */
export const chaveDaVozGemini2212 = (voz: VozGemini2212, lingua: unknown, vozDaCasa?: string): string => `gemini38:${voz}:${narrationLanguage(lingua) ?? '?'}:v1${vozDaCasa && narrationLanguage(lingua) === 'en' ? `:${vozDaCasa}` : ''}` // VOZ-INGLES-TEMPO-2612 — no inglês, também a voz da casa e a velocidade dela ("onyx@0.92"): é o que se ouve se a Gemini faltar

/** A voz de antes que cobriu uma falha da Gemini mora em chave própria: só a medição da fala a lê, e o próximo filme do roteiro tenta a Gemini. */
export const chaveDaReserva2212 = (chave: string): string => (chave.endsWith('-reserva') ? chave : `${chave}-reserva`)
/** FALA-QUE-CABE-2712 — a mesma voz com as pausas apertadas para caber no filme grátis: outra chave, para o filme pago do mesmo texto nunca herdar a apertada, nem o grátis a comprida. */
export const chaveApertada2712 = (chave: string): string => (chave.endsWith('-justa') ? chave : `${chave}-justa`)

const NOME: Partial<Record<string, string>> = { pt: 'Brazilian Portuguese', es: 'Latin American Spanish', ar: 'Arabic' }
/** O modelo não tem campo de língua: ela vai no estilo, com as mesmas palavras das amostras aprovadas. */
export function estiloGemini2212(lingua: unknown, texto?: string): string {
  if (narrationLanguage(lingua) === 'en' && texto !== undefined && !pareceIngles2612(texto)) return 'Native narrator of the language of this text, natural storytelling voice, clear and lively pace'
  const codigo = narrationLanguage(lingua), nome = NOME[codigo ?? ''] ?? (NARRATION_LANGUAGES.find((l) => l.code === codigo)?.name ?? 'English').replace(/\s*\(.*\)$/, '')
  return `Native ${nome} narrator, ${codigo === 'ar' ? 'Modern Standard Arabic, ' : ''}natural storytelling voice, clear and lively pace`
}
