import { limpaTextoLivre } from './checkoutSaida3011'

export const PERGUNTA_DA_IA_0201: 'off' | 'internal' | 'public' = 'public'
export const fontes0201 = ['ChatGPT or another AI', 'Google', 'TikTok or Instagram', 'YouTube', 'A friend', 'Somewhere else'] as const
export type Step = 'source' | 'ask' | 'done'
export type Landing = 'home' | 'text' | 'cartoon'
export type AnswerRow = { text: string; page: string | null; country: string | null; seen: boolean; checkout: boolean }

export function cleanQuestion(raw: unknown) {
  if (typeof raw !== 'string' || raw.length > 160) return ''
  // Normalize before filtering, including international digits and short local numbers.
  const line = raw.normalize('NFKC').replace(/[\p{Cf}\u2028\u2029]/gu, ' ')
    .replace(/[^\s@]+\s*@\s*[^\s@]+(?:\s*\.\s*[^\s@]+)*/gu, '[email]')
    .replace(/\+?\p{Nd}(?:[\s()./\p{Pd}]*\p{Nd}){6,}/gu, '[number]')
  return limpaTextoLivre(line, 160)
}
