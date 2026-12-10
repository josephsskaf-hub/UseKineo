// KINEO-GRATIS-ONDA2-CHATGPT-1012 — lastmod das 3 páginas ChatGPT EN da Onda 2
// (/chatgpt-to-youtube-shorts, /faceless-video-generator, /text-to-video-shorts).
// Módulo PURO (zero import): seguro para app/sitemap.ts e guardiões offline.
export const GRATIS_ONDA2_CHATGPT_1012_MARK = 'KINEO-GRATIS-ONDA2-CHATGPT-1012'
export const GRATIS_ONDA2_CHATGPT_1012_LASTMOD_ISO = '2026-12-10T20:15:00.000Z'

export const GRATIS_ONDA2_CHATGPT_1012_PATHS = [
  '/chatgpt-to-youtube-shorts',
  '/faceless-video-generator',
  '/text-to-video-shorts',
] as const

const TARGET_SET = new Set<string>(GRATIS_ONDA2_CHATGPT_1012_PATHS)

export function applyGratisOnda2Chatgpt1012Lastmod<T extends { url: string; lastModified?: string | Date }>(
  entries: T[],
): T[] {
  const updated = new Date(GRATIS_ONDA2_CHATGPT_1012_LASTMOD_ISO)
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
