// VOZ-DE-VERDADE-2512 — quanto tempo a voz leva para falar um texto, contado em LETRAS, por língua. Puro: serve à tela e ao servidor.
//
// A régua por palavras (2,5 por segundo) erra nas línguas de palavra comprida: um pedaço que ela dava por 15 s mediu 20,5 s em húngaro (25/12) e o filme
// grátis foi recusado. Medido em events `voz_gemini_2212` (22 a 25/12), letras sem espaço por segundo, no passo 1,0 da voz. São poucas falas por língua, e a
// mesma língua varia uns 13% para cada lado (português: 13,3 a 16,7). Por isso há três velocidades:
//   · devagar: para PROMETER que cabe. A folga é maior quando só há uma ou duas falas medidas;
//   · meio: para dizer quanto tempo leva e se a fala enche o filme;
//   · depressa: para avisar que NÃO cabe, sem alarme falso. Só existe onde há medida.
// Língua sem medida: a escrita do texto decide, com a fala mais lenta já medida naquele tipo de escrita. Quem decide de verdade é a voz medida no servidor.
import { narracaoDoContador } from '@/lib/contadorVoz'
import { parseSpeed } from '@/lib/scriptParser'
import { VOZ_GEMINI_PASSO_2212 } from '@/lib/vozGemini2212'

export type Passo2512 = 'devagar' | 'meio' | 'depressa'
export const LETRAS_POR_SEGUNDO_MEDIDAS_2512: Readonly<Record<string, readonly number[]>> = {
  ar: [12.24], bg: [14.85], de: [16.69], el: [16.48], es: [15.1, 14.56], fr: [13.74], hi: [11.69], hu: [11.59], pl: [13.94], pt: [16.7, 14.58, 13.28],
}
/** A voz do inglês é outra: aqui contam também os espaços (docs/DEFEITOS-KINEO1-10-ANUNCIOS-2026-09-28.md: 13,3 a 13,76; a mais rápida, 14,8). */
const INGLES: Readonly<Record<Passo2512, number>> = { devagar: 12.8, meio: 13.5, depressa: 14.8 }
/** A persona mais lenta do inglês: vale quando a tela ainda não sabe o assunto que vai escolher a voz. */
const PERSONA_MAIS_LENTA = 0.9

type Escrita = 'alfabeto' | 'semVogal' | 'indica' | 'tailandesa' | 'cjk' | 'hangul'
const POR_ESCRITA: Readonly<Record<Escrita, { devagar: number; meio: number }>> = {
  alfabeto: { devagar: 9.85, meio: 12.3 }, semVogal: { devagar: 10.4, meio: 12.2 }, indica: { devagar: 9.9, meio: 11.7 },
  tailandesa: { devagar: 8, meio: 10 }, cjk: { devagar: 4, meio: 5 }, hangul: { devagar: 4.2, meio: 5.2 },
}
const TESTES: readonly (readonly [Escrita, RegExp])[] = [
  ['cjk', /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu], ['hangul', /\p{Script=Hangul}/gu], ['tailandesa', /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/gu],
  ['semVogal', /[\p{Script=Arabic}\p{Script=Hebrew}]/gu], ['indica', /[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Gujarati}\p{Script=Gurmukhi}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}]/gu],
]
const ESCRITA_DA_LINGUA: Readonly<Record<string, Escrita>> = { ar: 'semVogal', hi: 'indica' }
/** A escrita da maior parte das letras. */
export function escritaDe2512(texto: string): Escrita {
  const letras = texto.match(/\p{L}/gu)?.length ?? 0
  for (const [nome, re] of TESTES) if ((texto.match(re)?.length ?? 0) > letras * 0.4) return nome
  return 'alfabeto'
}

/** Só o que a voz fala: sem rótulos, sem indicação de cena, com um espaço entre as palavras. */
export const falaLimpa2512 = (texto: string): string => narracaoDoContador(texto).narration.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
/** Algarismo e sinal são lidos por extenso: um vale umas quatro letras. */
const extras = (fala: string): number => (fala.match(/\p{Nd}/gu)?.length ?? 0) * 3 + (fala.match(/[%$€£&+]/g)?.length ?? 0) * 6
export const letrasDaFala2512 = (texto: string): number => { const f = falaLimpa2512(texto); return f.replace(/\s/g, '').length + extras(f) }

function letrasPorSegundo(fala: string, language: string, passo: Passo2512): number | null {
  const medidas = LETRAS_POR_SEGUNDO_MEDIDAS_2512[language], escrita = escritaDe2512(fala)
  if (medidas && (ESCRITA_DA_LINGUA[language] ?? 'alfabeto') === escrita) {
    const media = medidas.reduce((s, n) => s + n, 0) / medidas.length
    if (passo === 'meio') return media
    return passo === 'devagar' ? (medidas.length >= 3 ? Math.min(...medidas) * 0.92 : media * 0.85) : Math.max(...medidas) * 1.1
  }
  return passo === 'depressa' ? null : POR_ESCRITA[escrita][passo]
}

/** Segundos de fala na velocidade que o texto pede (1,0 sem pedido). null = nada para falar, ou sem medida para afirmar que não cabe. */
export function segundosDaVoz2512(texto: string, language: string, passo: Passo2512, persona?: number | null): number | null {
  const fala = falaLimpa2512(texto)
  if (!fala) return null
  const velocidade = Math.max(0.7, Math.min(1.3, parseSpeed(texto) ?? 1))
  if (language === 'en' && escritaDe2512(fala) === 'alfabeto') return (fala.length + extras(fala)) / (INGLES[passo] * (persona ?? (passo === 'devagar' ? PERSONA_MAIS_LENTA : 1)) * velocidade)
  const lps = letrasPorSegundo(fala, language, passo)
  return lps === null ? null : (fala.replace(/\s/g, '').length + extras(fala)) / (lps * VOZ_GEMINI_PASSO_2212.Charon * velocidade)
}

/** O filme de 15 s: a voz cabe até 15,5 s. O servidor ainda tenta a mesma fala a 1,08x quando o texto não pede velocidade acima de 1 e a fala, na velocidade
 *  que o texto pede, não passou de 15,5 × 1,08 (ritmoDoGratis2212). O teto é o mesmo para quem pede voz lenta: não cresce com ela. */
export const CABE_NO_15_S = 15.5
export const RITMO_DO_15 = 1.08
const tetoDoTexto = (texto: string): number => CABE_NO_15_S * ((parseSpeed(texto) ?? 1) <= 1 ? RITMO_DO_15 : 1)
/** Dá para PROMETER que o servidor aceita este texto no filme de 15 s? */
export function vozCabeNo15(texto: string, language: string, persona?: number | null): boolean {
  const s = segundosDaVoz2512(texto, language, 'devagar', persona)
  return s !== null && s <= tetoDoTexto(texto)
}
/** Quantas letras cabem no filme de 15 s, no ritmo deste texto: o mesmo limite de vozCabeNo15. */
export function letrasQueCabemNo15(texto: string, language: string, persona?: number | null): number {
  const s = segundosDaVoz2512(texto, language, 'devagar', persona)
  return s ? Math.floor(letrasDaFala2512(texto) * tetoDoTexto(texto) / s) : 0
}
/** Quantas letras a fala precisa ter para encher `segundos`, fora do inglês. */
export function letrasQueEnchem2512(texto: string, language: string, segundos: number): number {
  const s = language === 'en' ? null : segundosDaVoz2512(texto, language, 'meio')
  return s ? Math.ceil(letrasDaFala2512(texto) * segundos / s) : 0
}
/** A fala enche `segundos` na velocidade do meio? Fora do inglês, onde contar palavras engana. */
export function vozEnche2512(texto: string, language: string, segundos: number): boolean {
  if (language === 'en') return false
  const s = segundosDaVoz2512(texto, language, 'meio')
  return s !== null && s >= segundos
}
