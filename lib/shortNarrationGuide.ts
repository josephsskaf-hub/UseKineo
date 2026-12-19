import { SEEDANCE_SHORT_SECONDS, ritmoDoFilmeCurto, fatorDoRitmoDoIdioma, maxWordsForShortFilm } from '@/lib/durationByEngine'
import { minCoverageFor } from '@/lib/narrationFit'

/** Margem sobre o piso do portão (palavras). */
export const K4_MARGEM_DO_PORTAO = 1
/** Fala mínima (s) na voz real mais rápida medida. 11,1 s: com 32 palavras (11,5 s) o de7071ea (onyx, 0,470 s/palavra) passa de 15,5 s no teto. */
export const K4_FALA_MINIMA_SEGUNDOS = 11.1
/** Voz real mais rápida medida por língua (palavras/s no mp3, claims Kling 4 de 29/10–01/11). Sem medida: en × fator da língua. */
export const K4_PASSO_REAL_MAIS_RAPIDO: Readonly<Record<string, number>> = { en: 2.79, pt: 2.12, ar: 2.12, pl: 1.83, de: 2.2, el: 1.42 }

/** Palavras mínimas que o portão do Seedance de 15 s aceita numa voz de passo `wps` (já na língua): ⌈15 × 75 % × wps⌉. */
export function pisoDoPortaoNaVoz(wps: number): number {
  return Math.ceil(SEEDANCE_SHORT_SECONDS * minCoverageFor(SEEDANCE_SHORT_SECONDS) * wps - 1e-9)
}

// Shared by the editor and the writer. Only the measured track can confirm a fit.
export function shortNarrationGuide(language: string | null | undefined) {
  const lang = language?.trim().toLowerCase() || 'en'
  const measured = K4_PASSO_REAL_MAIS_RAPIDO[lang] ?? K4_PASSO_REAL_MAIS_RAPIDO.en * fatorDoRitmoDoIdioma(lang)
  const floor = Math.max(pisoDoPortaoNaVoz(ritmoDoFilmeCurto(lang)) + K4_MARGEM_DO_PORTAO, Math.ceil(K4_FALA_MINIMA_SEGUNDOS * measured - 1e-9))
  const max = Math.min(maxWordsForShortFilm(SEEDANCE_SHORT_SECONDS, lang), floor + 1)
  return { min: Math.min(floor, max), max }
}
