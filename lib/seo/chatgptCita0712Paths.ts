// KINEO-CHATGPT-CITA-0712 — Top 10 páginas públicas indexáveis com mais chegada do ChatGPT
// (RESULTADOS-CONSULTAS-0712.md §3, Q2 de 14 dias, 07/12/2026).
// Excluídos por regra explícita:
//   · `/` (home) e `/pricing` (tela de produto — área GPT Telas);
//   · `/ai-video-generator/for/urdu` (noindex por KINEO-5-LINGUAS-0311 — nunca entra em sitemap/IndexNow).
//
// Módulo PURO (zero import): seguro para app/sitemap.ts e guardiões offline de sitemap/IndexNow.
// Todas as 10 chaves nascem OFF (false). Ao ligar qualquer página, o sitemap avança lastModified
// automaticamente para CHATGPT_CITA_0712_LASTMOD_ISO e o cron /api/cron/submit-indexnow envia ao Bing/ChatGPT.

export const CHATGPT_CITA_0712_MARK = 'KINEO-CHATGPT-CITA-0712'
export const CHATGPT_CITA_0712_BASE = 'https://www.usekineo.com'
export const CHATGPT_CITA_0712_LASTMOD_ISO = '2026-12-07T18:00:00.000Z'

export const CHATGPT_CITA_0712_FLAGS = {
  '/free-ai-shorts/cartoon': false,
  '/text-to-video-shorts': false,
  '/how-much-do-instagram-reels-pay': false,
  '/youtube-shorts-title-generator': false,
  '/gerador-de-shorts-gratis': false,
  '/ai-video-generator/for/story-videos': false,
  '/ai-video-generator/for/instagram-reels': false,
  '/ai-kids-cartoon-videos': false,
  '/free-shorts-generator/de': false,
  '/ai-video-generator/for/youtube-shorts': false,
} as const

export type ChatgptCita0712Path = keyof typeof CHATGPT_CITA_0712_FLAGS

export const CHATGPT_CITA_0712_PATHS = Object.keys(CHATGPT_CITA_0712_FLAGS) as readonly ChatgptCita0712Path[]

const PATH_SET = new Set<string>(CHATGPT_CITA_0712_PATHS)

export function isChatgptCita0712Path(pathname: string): pathname is ChatgptCita0712Path {
  return PATH_SET.has(pathname)
}

export function chatgptCita0712Enabled(pathname: ChatgptCita0712Path): boolean {
  return CHATGPT_CITA_0712_FLAGS[pathname]
}

export function chatgptCita0712EnabledPaths(): ChatgptCita0712Path[] {
  return CHATGPT_CITA_0712_PATHS.filter((p) => CHATGPT_CITA_0712_FLAGS[p])
}

/** URLs canônicas prontas para submissão IndexNow (somente as páginas ligadas). */
export function chatgptCita0712IndexNowUrls(): string[] {
  return chatgptCita0712EnabledPaths().map((p) => `${CHATGPT_CITA_0712_BASE}${p}`)
}

/**
 * Avança lastModified no sitemap APENAS para as páginas com chave ligada (nunca mente enquanto OFF,
 * nunca retrocede datas mais novas). O cron horário submit-indexnow lê essa mudança e envia ao Bing/ChatGPT.
 */
export function applyChatgptCita0712Lastmod<T extends { url: string; lastModified?: string | Date }>(
  entries: T[],
): T[] {
  const enabled = new Set<string>(chatgptCita0712EnabledPaths())
  if (enabled.size === 0) return entries
  const updated = new Date(CHATGPT_CITA_0712_LASTMOD_ISO)
  return entries.map((entry) => {
    let pathname = entry.url
    try {
      pathname = new URL(entry.url).pathname
    } catch {
      // aceita caminho relativo em testes
    }
    if (!enabled.has(pathname)) return entry
    const previous = entry.lastModified ? new Date(entry.lastModified) : null
    if (previous && !Number.isNaN(previous.getTime()) && previous >= updated) return entry
    return { ...entry, lastModified: updated }
  })
}
