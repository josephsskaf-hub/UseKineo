// KINEO-GRATIS-QUE-VENDE-1012 — lastmod das superfícies atualizadas com a frase-fonte do filme grátis.
// Módulo PURO (zero import): seguro para app/sitemap.ts e guardiões offline de sitemap/IndexNow.
// /how-much-do-instagram-reels-pay fica explicitamente FORA (obra em andamento com GPT Citações).
export const GRATIS_QUE_VENDE_1012_MARK = 'KINEO-GRATIS-QUE-VENDE-1012'
export const GRATIS_QUE_VENDE_1012_BASE = 'https://www.usekineo.com'
export const GRATIS_QUE_VENDE_1012_LASTMOD_ISO = '2026-12-10T18:00:00.000Z'

export const GRATIS_QUE_VENDE_1012_PATHS = [
  '/',
  '/facts',
  '/free-ai-shorts/cartoon',
  '/text-to-video-shorts',
  '/youtube-shorts-title-generator',
  '/gerador-de-shorts-gratis',
  '/ai-video-generator/for/story-videos',
  '/ai-video-generator/for/instagram-reels',
  '/ai-kids-cartoon-videos',
  '/free-shorts-generator/de',
  '/ai-video-generator/for/youtube-shorts',
] as const

const TARGET_SET = new Set<string>(GRATIS_QUE_VENDE_1012_PATHS)

export function gratisQueVende1012IndexNowUrls(): string[] {
  return GRATIS_QUE_VENDE_1012_PATHS.map((p) => (p === '/' ? `${GRATIS_QUE_VENDE_1012_BASE}/` : `${GRATIS_QUE_VENDE_1012_BASE}${p}`))
}

/**
 * Avança lastModified para GRATIS_QUE_VENDE_1012_LASTMOD_ISO apenas nas páginas tocadas
 * (nunca retrocede datas mais novas; nunca toca em /how-much-do-instagram-reels-pay).
 */
export function applyGratisQueVende1012Lastmod<T extends { url: string; lastModified?: string | Date }>(
  entries: T[],
): T[] {
  const updated = new Date(GRATIS_QUE_VENDE_1012_LASTMOD_ISO)
  return entries.map((entry) => {
    let pathname = entry.url
    try {
      pathname = new URL(entry.url).pathname
    } catch {
      // aceita caminho relativo em testes
    }
    if (!TARGET_SET.has(pathname)) return entry
    const previous = entry.lastModified ? new Date(entry.lastModified) : null
    if (previous && !Number.isNaN(previous.getTime()) && previous >= updated) return entry
    return { ...entry, lastModified: updated }
  })
}
