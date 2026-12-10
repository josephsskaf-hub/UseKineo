// KINEO-CITACOES-SEM-CONFIRMAR-1012 — a tag interna "[CONFIRMAR]" (em português) saía crua
// nas páginas de citação em inglês servidas por components/CitationAnswerPage.tsx (ex.:
// /ai-video-generator/horror-story-60-seconds), tanto no HTML quanto no JSON-LD FAQPage.
// Segue o mesmo padrão já aprovado em components/CitationComparisonDecision.tsx
// (KINEO-VISIBILIDADE-CHATGPT-2026-10-06): os dados-fonte em lib/growth/citationAnswers.ts
// permanecem marcados para auditoria interna, mas o texto exibido ao visitante e aos
// buscadores/ChatGPT nunca vaza a tag interna em português.
export const CITATION_UNCONFIRMED_LABEL = 'Not confirmed'

/** Data de revisão para lastmod/IndexNow das páginas de resposta de citação higienizadas em 10/12. */
export const CITATION_CONFIRMAR_CLEANED_LASTMOD_ISO = '2026-12-10T18:15:00.000Z'

export const CITATION_CONFIRMAR_CLEANED_PATHS: readonly string[] = [
  '/ai-video-generator/free-script-to-faceless-video',
  '/ai-video-generator/free-faceless-tiktok-tools',
  '/ai-video-generator/complete-60-second-shorts-cost',
  '/vs/invideo-alternatives-faceless-shorts',
  '/ai-video-generator/faceless-shorts-under-30',
  '/ai-video-generator/free-youtube-shorts',
  '/ai-video-generator/horror-story-60-seconds',
  '/ai-video-generator/chatgpt-script-to-finished-short',
] as const

const CLEANED_SET = new Set<string>(CITATION_CONFIRMAR_CLEANED_PATHS)

export function citationConfirmarLastmodFor(path: string, fallback: string | Date): Date | string {
  if (!CLEANED_SET.has(path)) return fallback
  const target = new Date(CITATION_CONFIRMAR_CLEANED_LASTMOD_ISO)
  const prev = new Date(fallback)
  if (!Number.isNaN(prev.getTime()) && prev >= target) return fallback
  return target
}

export function sanitizeCitationText(text: string): string {
  if (!text || !text.includes('[CONFIRMAR]')) return text
  return text
    .replace(/^\[CONFIRMAR\]\s+(?=[A-Z])/g, 'Not confirmed. ')
    .replace(/\bremain\s+\[CONFIRMAR\]/gi, 'remain not confirmed')
    .replace(/\[CONFIRMAR\]\s+workflow\b/g, 'Unconfirmed workflow')
    .replace(/\[CONFIRMAR\]/g, CITATION_UNCONFIRMED_LABEL)
}
