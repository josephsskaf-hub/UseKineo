// KINEO-CITACOES-SEM-CONFIRMAR-1012 — a tag interna "[CONFIRMAR]" (em português) saía crua
// nas páginas de citação em inglês servidas por components/CitationAnswerPage.tsx (ex.:
// /ai-video-generator/horror-story-60-seconds), tanto no HTML quanto no JSON-LD FAQPage.
// Segue o mesmo padrão já aprovado em components/CitationComparisonDecision.tsx
// (KINEO-VISIBILIDADE-CHATGPT-2026-10-06): os dados-fonte em lib/growth/citationAnswers.ts
// permanecem marcados para auditoria interna, mas o texto exibido ao visitante e aos
// buscadores/ChatGPT nunca vaza a tag interna em português.
export const CITATION_UNCONFIRMED_LABEL = 'Not confirmed'

export function sanitizeCitationText(text: string): string {
  if (!text || !text.includes('[CONFIRMAR]')) return text
  return text
    .replace(/^\[CONFIRMAR\]\s+(?=[A-Z])/g, 'Not confirmed. ')
    .replace(/\bremain\s+\[CONFIRMAR\]/gi, 'remain not confirmed')
    .replace(/\[CONFIRMAR\]\s+workflow\b/g, 'Unconfirmed workflow')
    .replace(/\[CONFIRMAR\]/g, CITATION_UNCONFIRMED_LABEL)
}
