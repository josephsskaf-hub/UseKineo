// ═══════════════════════════════════════════════════════════════════════════
// CREATE-ENTRY-REDIRECTED-LEGACY-1012 (Pedido CEO Claude 10/12 23:23 · Faixa 2)
//
// Registra no servidor (`writeServerEvent`) quando `/create/film` ou
// `/create/cartoon` desvia um pouso para o destino legado (`/studio` ou
// `/kids-cartoon`). Com `CLIQUE-PAGO-DESTINO` no ar (`024cdb161`), desvios
// com `gclid`/`gbraid`/`wbraid`/`srsltid` devem ser ZERO — este evento é a
// prova contínua do conserto.
//
// CONTRATO DE PRIVACIDADE (ZERO PII):
//   - NUNCA grava URL inteira nem QUALQUER valor de query string;
//   - `query_keys` aceita APENAS nomes de chaves pertencentes à lista fechada
//     de chaves conhecidas de rastreio e de produto (nunca chave livre, que
//     poderia carregar nome em slug, e-mail, telefone ou UUID);
//   - Chaves fora da lista fechada são apenas CONTADAS em `unlisted_key_count`;
//   - Prefetch do App Router (`next-router-prefetch` / `purpose: prefetch` /
//     `sec-purpose: prefetch`) NÃO grava evento (1 evento por carga real);
//   - Timeout rígido de 500 ms + fail-open: erro ou lentidão no banco NUNCA
//     atrasa além de 500 ms nem quebra o `redirect(...)`.
//
// MÓDULO PURO no topo (só importa `./arrivalParams`): compatível com loaders
// offline como `scripts/test-entradas-tela-nova-1011.mjs`.
// ═══════════════════════════════════════════════════════════════════════════

import {
  CARTOON_FUNCTIONAL_PARAMS,
  CLIP_FUNCTIONAL_PARAMS,
  FILM_FUNCTIONAL_PARAMS,
} from './arrivalParams'

export const CREATE_ENTRY_REDIRECTED_LEGACY_EVENT = 'create_entry_redirected_legacy' as const
export const CREATE_ENTRY_REDIRECT_EVENT_TIMEOUT_MS = 500 as const

export const PAID_TRACKING_QUERY_KEYS: ReadonlySet<string> = new Set([
  'gclid',
  'gbraid',
  'wbraid',
  'gad_source',
  'gad_campaignid',
  'dclid',
  'msclkid',
  'oppref',
  'srsltid',
  'gclsrc',
  'fbclid',
  'ttclid',
  'li_fat_id',
])

const KNOWN_TRACKING_QUERY_KEYS: ReadonlySet<string> = new Set([
  ...Array.from(PAID_TRACKING_QUERY_KEYS),
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'intent_campaign',
  'ref',
  '_gl',
  'igshid',
  'si',
  'mc_cid',
  'mc_eid',
])

export const APPROVED_LEGACY_REDIRECT_QUERY_KEYS: ReadonlySet<string> = new Set([
  ...Array.from(KNOWN_TRACKING_QUERY_KEYS),
  ...Array.from(FILM_FUNCTIONAL_PARAMS),
  ...Array.from(CARTOON_FUNCTIONAL_PARAMS),
  ...Array.from(CLIP_FUNCTIONAL_PARAMS),
  'lang',
  'classic',
  'formato',
  'from',
  'source',
  'next',
  'redirect',
  'promo',
  'tier',
  'billing',
  'episode',
  'tab',
])

export type LegacyRedirectTab = 'film' | 'cartoon'
export type LegacyRedirectDest = '/studio' | '/kids-cartoon'
export type LegacyRedirectClientClass = 'human' | 'headless' | 'bot_like'

export type LegacyRedirectMetadata = {
  tab: LegacyRedirectTab
  dest: LegacyRedirectDest
  query_keys: string[]
  unlisted_key_count: number
  total_key_count: number
  has_paid_tracking_key: boolean
  has_unlisted_key: boolean
  is_bot: boolean
  client_class: LegacyRedirectClientClass
}

type HeadersLike = { get(name: string): string | null } | null | undefined

const BOT_UA_RE =
  /(bot|crawler|spider|slurp|preview|scanner|monitor|curl|wget|python-requests|headless|proxy|fetcher|validator)/i

export function classifyLegacyRedirectClient(ua: string | null | undefined): {
  is_bot: boolean
  client_class: LegacyRedirectClientClass
} {
  if (!ua || !ua.trim()) return { is_bot: true, client_class: 'bot_like' }
  if (/headless/i.test(ua)) return { is_bot: true, client_class: 'headless' }
  if (BOT_UA_RE.test(ua)) return { is_bot: true, client_class: 'bot_like' }
  return { is_bot: false, client_class: 'human' }
}

export function isPrefetchHeaders(headers: HeadersLike): boolean {
  if (!headers || typeof headers.get !== 'function') return false
  if (headers.get('next-router-prefetch') === '1') return true
  if (headers.get('x-middleware-prefetch') === '1') return true
  const purpose = (headers.get('purpose') ?? '').toLowerCase()
  const secPurpose = (headers.get('sec-purpose') ?? '').toLowerCase()
  return (
    purpose.includes('prefetch') ||
    purpose.includes('prerender') ||
    secPurpose.includes('prefetch') ||
    secPurpose.includes('prerender')
  )
}

/**
 * Monta metadata fechada (ZERO valores, ZERO URL, ZERO nome de chave fora da
 * lista fechada) para `create_entry_redirected_legacy`.
 */
export function buildLegacyCreateRedirectMetadata(input: {
  tab: LegacyRedirectTab
  dest: LegacyRedirectDest
  searchParams: Record<string, string | string[] | undefined>
  headers?: HeadersLike
}): LegacyRedirectMetadata {
  const known = new Set<string>()
  let unlistedKeyCount = 0
  let totalKeyCount = 0
  let hasPaidTrackingKey = false

  for (const [rawKey, rawVal] of Object.entries(input.searchParams ?? {})) {
    if (rawVal === undefined) continue
    totalKeyCount += 1
    const key = rawKey.trim()
    const lower = key.toLowerCase()
    const matched = APPROVED_LEGACY_REDIRECT_QUERY_KEYS.has(key)
      ? key
      : APPROVED_LEGACY_REDIRECT_QUERY_KEYS.has(lower)
        ? lower
        : null
    if (matched) {
      known.add(matched)
      if (PAID_TRACKING_QUERY_KEYS.has(lower)) hasPaidTrackingKey = true
    } else {
      unlistedKeyCount += 1
    }
  }

  const ua =
    input.headers && typeof input.headers.get === 'function'
      ? input.headers.get('user-agent')
      : null
  const client = classifyLegacyRedirectClient(ua)

  return {
    tab: input.tab,
    dest: input.dest,
    query_keys: Array.from(known).sort(),
    unlisted_key_count: unlistedKeyCount,
    total_key_count: totalKeyCount,
    has_paid_tracking_key: hasPaidTrackingKey,
    has_unlisted_key: unlistedKeyCount > 0,
    is_bot: client.is_bot,
    client_class: client.client_class,
  }
}

export type LegacyRedirectEventWriter = (input: {
  name: string
  path: string
  metadata: LegacyRedirectMetadata
}) => Promise<boolean>

export async function recordCreateEntryLegacyRedirect(input: {
  tab: LegacyRedirectTab
  dest: LegacyRedirectDest
  searchParams: Record<string, string | string[] | undefined>
  headers?: HeadersLike
  timeoutMs?: number
  writer?: LegacyRedirectEventWriter
  loadWriter?: () => Promise<LegacyRedirectEventWriter>
}): Promise<boolean> {
  try {
    if (isPrefetchHeaders(input.headers)) return false

    if (
      !input.writer &&
      !input.loadWriter &&
      (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    ) {
      return false
    }

    const metadata = buildLegacyCreateRedirectMetadata({
      tab: input.tab,
      dest: input.dest,
      searchParams: input.searchParams,
      headers: input.headers,
    })

    const timeoutMs =
      typeof input.timeoutMs === 'number' && input.timeoutMs > 0
        ? input.timeoutMs
        : CREATE_ENTRY_REDIRECT_EVENT_TIMEOUT_MS

    const explicitWriter = input.writer
    const explicitLoader = input.loadWriter

    let timer: ReturnType<typeof setTimeout> | undefined
    let timedOut = false
    try {
      const workPromise = (async (): Promise<boolean> => {
        const writer: LegacyRedirectEventWriter = explicitWriter
          ? explicitWriter
          : explicitLoader
            ? await explicitLoader()
            : await import('@/lib/serverEvents').then(
                (mod) => (payload: { name: string; path: string; metadata: LegacyRedirectMetadata }) =>
                  mod.writeServerEvent(payload),
              )
        if (timedOut) return false
        return await writer({
          name: CREATE_ENTRY_REDIRECTED_LEGACY_EVENT,
          path: `/create/${input.tab}`,
          metadata,
        })
      })().catch(() => false)

      const timeoutPromise = new Promise<boolean>((resolve) => {
        timer = setTimeout(() => {
          timedOut = true
          resolve(false)
        }, timeoutMs)
      })

      return await Promise.race([workPromise, timeoutPromise])
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  } catch {
    return false
  }
}
