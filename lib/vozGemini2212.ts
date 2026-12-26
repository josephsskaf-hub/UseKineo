// VOZ-GEMINI-2212 [Joseph, 22/12: "pode ficar com a voz Gemini"] — a voz dos filmes fora do inglês é a Gemini 3.8 Flash, na fal.
// Desde 14/12 a tts-1-hd lia as outras línguas e 10 de 29 filmes saíram com a fala embolada; nas 18 amostras do Gemini, nenhuma. O inglês segue
// na tts-1-hd por enquanto. Aqui só a escolha (sem rede: a tela também importa); a gravação está em lib/vozGeminiServidor2212.ts.
import { GENERO_DA_VOZ_0112 } from '@/lib/narration/generoDoNarrador0112'
import { NARRATION_LANGUAGES, narrationLanguage } from '@/lib/textLanguage'

export const VOZ_GEMINI_LIVE_2212 = true
export const VOZ_GEMINI_MODELO_2212 = 'google/gemini-3.8-flash-tts'
export const VOZ_GEMINI_EVENTO_2212 = 'voz_gemini_2212'
export type VozGemini2212 = 'Charon' | 'Kore'

/** Língua conhecida e diferente do inglês. Sem língua declarada, a voz de sempre. */
export function usaVozGemini2212(lingua: unknown): boolean {
  const codigo = VOZ_GEMINI_LIVE_2212 ? narrationLanguage(lingua) : null
  return codigo !== null && codigo !== 'en'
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
export function ritmoGemini2212(voz: VozGemini2212, velocidade: number): number {
  const v = Number.isFinite(velocidade) && velocidade > 0 ? velocidade : 1
  return Math.max(0.75, Math.min(1.35, Math.max(0.7, Math.min(1.3, v)) * VOZ_GEMINI_PASSO_2212[voz]))
}

/** VOZ-INGLES-2612 — em inglês as duas vozes falam tão rápido quanto as da OpenAI (57 palavras em 15 s de fala), mas param mais: 16 pausas e 5,1 s de silêncio contra 10 pausas e 2,5 s, no mesmo texto. Encurtar as
 *  pausas devolve o tempo sem acelerar a fala. As outras línguas ficam como Joseph ouviu e aprovou em 22/12. */
export const apertoDasPausas2612 = (lingua: unknown): number => (narrationLanguage(lingua) === 'en' ? 0.3 : 1)

/** A identidade na chave da voz guardada: nunca se mistura com a da tts-1-hd nem entre línguas. */
export const chaveDaVozGemini2212 = (voz: VozGemini2212, lingua: unknown): string => `gemini38:${voz}:${narrationLanguage(lingua) ?? '?'}:v1`

/** A voz de antes que cobriu uma falha da Gemini mora em chave própria: só a medição da fala a lê, e o próximo filme do roteiro tenta a Gemini. */
export const chaveDaReserva2212 = (chave: string): string => `${chave}-reserva`

const NOME: Partial<Record<string, string>> = { pt: 'Brazilian Portuguese', es: 'Latin American Spanish', ar: 'Arabic' }
/** O modelo não tem campo de língua: ela vai no estilo, com as mesmas palavras das amostras aprovadas. */
export function estiloGemini2212(lingua: unknown): string {
  const codigo = narrationLanguage(lingua), nome = NOME[codigo ?? ''] ?? (NARRATION_LANGUAGES.find((l) => l.code === codigo)?.name ?? 'English').replace(/\s*\(.*\)$/, '')
  return `Native ${nome} narrator, ${codigo === 'ar' ? 'Modern Standard Arabic, ' : ''}natural storytelling voice, clear and lively pace`
}
