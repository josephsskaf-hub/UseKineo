// KINEO-SEO-INDEXNOW-0612 — carimbo honesto de lastmod para as 8 páginas de país comprador
// alteradas nos trens de 06/12 (TREM 12h: 6 páginas P1 com atalho /pricing na 1ª dobra;
// TREM 13h: /free-ai-shorts irrigado com os 10 nichos vivos seoLote0112).
// Sem avançar o lastmod, o cron submit-indexnow não reenvia essas URLs ao Bing/ChatGPT.
// Módulo PURO (zero import de React ou runtime pesado).

export const SEO_P1_UPDATED_0612_ISO = '2026-12-06T12:14:00.000Z'

export const SEO_P1_UPDATED_0612_PATHS: readonly string[] = [
  '/text-to-video-shorts',
  '/free-shorts-generator/de',
  '/free-shorts-generator/fr',
  '/generador-de-shorts-gratis',
  '/gerador-de-shorts-gratis',
  '/faceless-video-generator',
  '/chatgpt-to-youtube-shorts',
  '/free-ai-shorts',
]

const SEO_P1_UPDATED_0612_SET = new Set<string>(SEO_P1_UPDATED_0612_PATHS)

/**
 * Avança o lastModified apenas para as 8 URLs realmente alteradas em 06/12,
 * preservando datas mais novas (nunca retrocede) e deixando todas as demais URLs intocadas.
 */
export function applySeoP1Updated0612Lastmod<T extends { url: string; lastModified?: string | Date }>(
  entries: T[],
): T[] {
  const updated = new Date(SEO_P1_UPDATED_0612_ISO)
  return entries.map((entry) => {
    let pathname = entry.url
    try {
      pathname = new URL(entry.url).pathname
    } catch {
      // mantém entrada se já vier como pathname relativo em testes
    }
    if (!SEO_P1_UPDATED_0612_SET.has(pathname)) return entry
    const previous = entry.lastModified ? new Date(entry.lastModified) : null
    if (previous && !Number.isNaN(previous.getTime()) && previous >= updated) return entry
    return { ...entry, lastModified: updated }
  })
}
