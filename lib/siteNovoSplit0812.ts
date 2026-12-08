// KINEO-SITE-NOVO-0812 — 50/50 split behind SITE_NOVO_SALVIA_0712 = false + SITE_NOVO_SPLIT_MODE = 'off'.
// Covers ALL HTML GET requests (never just '/'), excludes bots/internal accounts from experiment denominators,
// preserves anti-cloaking parity, and stamps experiment arm into signup, Stripe checkout, and server events.

import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'

export type SiteNovoSplitMode = 'off' | 'internal' | 'ab50' | 'all'
export type SiteNovoArm = 'control' | 'luz_de_set'

// KINEO-SITE-NOVO-INTERNO-0812 — 'internal': só conta da casa exata (logada) vê o site novo.
// KINEO-SITE-NOVO-TODOS-0812 [dono 08/12 15:07: "Agora, para todos"] — 'all': todo visitante, conta e robô veem o Luz de set
// (mesma página para humano e robô: paridade anti-cloaking). Reverter = voltar para 'internal' ou 'off'.
export const SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = 'all'
export const SITE_NOVO_VISITOR_COOKIE = 'kineo_sn_vid'
export const SITE_NOVO_VISITOR_COOKIE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60
export const SITE_NOVO_AB_SALT = 'site_novo_luz_de_set_v1'
export const SITE_NOVO_BUCKETS = 10_000
export const SITE_NOVO_VARIANT_SHARE = 5_000

const VISITOR_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{15,63}$/
const BOT_UA_RE =
  /(?<!cu)bot\b|(?<!cu)bot\/|crawler|crawling|spider|slurp|googleother|google-inspectiontool|google-extended|feedfetcher|mediapartners|adsbot|apis-google|bingpreview|google web preview|facebookexternalhit|facebookcatalog|meta-externalagent|embedly|quora link preview|whatsapp\/|telegrambot|discordbot|slackbot|twitterbot|linkedinbot|pinterestbot|vkshare|redditbot|skypeuripreview|applebot|yandex|baiduspider|duckduckbot|petalbot|semrush|ahrefs|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|claude-user|anthropic-ai|perplexity|ccbot|bytespider|amazonbot|lighthouse|pagespeed|headlesschrome|phantomjs|python-requests|curl\/|wget\/|node-fetch|axios\/|undici/i
const STATIC_EXT_RE = /\.(?:css|js|mjs|map|json|png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|mp4|webm|xml|txt)$/i

export function isSiteNovoSplitActive(
  mode: SiteNovoSplitMode = SITE_NOVO_SPLIT_MODE,
  flag: boolean = SITE_NOVO_SALVIA_0712,
): boolean {
  return flag === true || mode === 'internal' || mode === 'ab50' || mode === 'all'
}

export function normalizeSiteNovoVisitorId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const v = raw.trim()
  return VISITOR_ID_RE.test(v) ? v : null
}

export function isSiteNovoBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim()
  if (!ua) return true
  return BOT_UA_RE.test(ua)
}

export function siteNovoHash32(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

export function siteNovoBucket(id: string, salt: string = SITE_NOVO_AB_SALT): number {
  return siteNovoHash32(`${salt}:${id}`) % SITE_NOVO_BUCKETS
}

export function shouldMintSiteNovoCookie(input: {
  mode?: SiteNovoSplitMode
  flag?: boolean
  method: string
  pathname: string
  accept?: string | null
  purpose?: string | null
  existing?: unknown
}): boolean {
  const mode = input.mode ?? SITE_NOVO_SPLIT_MODE
  const flag = input.flag ?? SITE_NOVO_SALVIA_0712
  if (!isSiteNovoSplitActive(mode, flag)) return false
  if (mode === 'internal' && !flag) return false
  if (normalizeSiteNovoVisitorId(input.existing)) return false
  const method = (input.method || '').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') return false
  const p = input.pathname || ''
  if (
    p.startsWith('/api/') ||
    p.startsWith('/_next/') ||
    p.startsWith('/auth/') ||
    p.startsWith('/admin') ||
    STATIC_EXT_RE.test(p)
  ) {
    return false
  }
  const purpose = (input.purpose ?? '').toLowerCase()
  if (purpose.includes('prefetch')) return false
  const accept = (input.accept ?? '').toLowerCase()
  if (accept && !accept.includes('text/html') && !accept.includes('*/*') && !accept.includes('application/xhtml')) {
    return false
  }
  return true
}

export interface SiteNovoAssignment {
  arm: SiteNovoArm
  assignment: 'user' | 'visitor' | null
  assignmentId: string | null
  reason: 'off' | 'internal' | 'no_id' | 'ab50' | 'all'
  expose: boolean
}

export function resolveSiteNovoUiExposure(input: {
  mode?: SiteNovoSplitMode
  flag?: boolean
  exactHouse?: boolean
}): boolean {
  const mode = input.mode ?? SITE_NOVO_SPLIT_MODE
  const flag = input.flag ?? SITE_NOVO_SALVIA_0712
  if (flag === true || mode === 'all') return true
  if (mode === 'internal') return input.exactHouse === true
  return false
}

export function assignSiteNovoArm(input: {
  mode?: SiteNovoSplitMode
  flag?: boolean
  userId?: string | null
  visitorId?: string | null
  userAgent?: string | null
  isInternal?: boolean
  exactHouse?: boolean
}): SiteNovoAssignment {
  const mode = input.mode ?? SITE_NOVO_SPLIT_MODE
  const flag = input.flag ?? SITE_NOVO_SALVIA_0712
  if (!isSiteNovoSplitActive(mode, flag)) {
    return { arm: 'control', assignment: null, assignmentId: null, reason: 'off', expose: false }
  }
  const userId = normalizeSiteNovoVisitorId(input.userId)
  const visitorId = normalizeSiteNovoVisitorId(input.visitorId)
  const assignmentId = userId ?? visitorId
  const assignment = userId ? 'user' : visitorId ? 'visitor' : null
  const isBot = isSiteNovoBotUserAgent(input.userAgent)
  if (mode === 'internal' && !flag) {
    if (input.exactHouse === true) {
      return { arm: 'luz_de_set', assignment, assignmentId, reason: 'internal', expose: !isBot }
    }
    return { arm: 'control', assignment: null, assignmentId: null, reason: 'off', expose: false }
  }
  if (input.isInternal) {
    return { arm: 'luz_de_set', assignment, assignmentId, reason: 'internal', expose: false }
  }
  if (flag || mode === 'all') {
    return { arm: 'luz_de_set', assignment, assignmentId, reason: 'all', expose: !isBot }
  }
  if (!assignmentId) {
    return { arm: 'control', assignment: null, assignmentId: null, reason: 'no_id', expose: false }
  }
  const arm: SiteNovoArm = siteNovoBucket(assignmentId) < SITE_NOVO_VARIANT_SHARE ? 'luz_de_set' : 'control'
  return { arm, assignment, assignmentId, reason: 'ab50', expose: !isBot }
}

export function siteNovoMetadata(input: {
  mode?: SiteNovoSplitMode
  flag?: boolean
  userId?: string | null
  visitorId?: string | null
  userAgent?: string | null
  isInternal?: boolean
  exactHouse?: boolean
}): Record<string, string> {
  const assigned = assignSiteNovoArm(input)
  if (assigned.reason === 'off' || assigned.reason === 'no_id') return {}
  return {
    site_novo_arm: assigned.arm,
    ...(assigned.assignment ? { site_novo_assignment: assigned.assignment } : {}),
    site_novo_reason: assigned.reason,
  }
}
