import {
  AI_ASSISTANT_LIKELY_SOURCE,
  inferAiAssistantLikely,
  internalSurfaceLabel,
  sanitizeAcquisitionReferrer,
  sanitizeAcquisitionUtmSource,
} from '@/lib/acquisitionSource'
import {
  CHATGPT_BUSINESS_AGENT_CAMPAIGN,
  CHATGPT_BUSINESS_AGENT_SOURCE,
  isChatgptBusinessAgentLanding,
  removeIncompleteBusinessAgentTag,
} from '@/lib/growth/landingUtmAllowlist'
import {
  CHECKOUT_AUTH_SESSION_COOKIE,
  CHECKOUT_AUTH_SESSION_MAX_AGE_SECONDS,
  EVENT_SESSION_COOKIE,
} from '@/lib/growth/checkoutAuthSessionBridge'

// Push #061 — shared client-side event tracking helper.
//
// `trackEvent` never throws and ordinary callers may keep using it as
// fire-and-forget. The boolean result exists for the few measurements whose
// own dedupe may only close after the server actually accepted the event.

// #377 — UTM / gclid first-touch preservation. Capture attribution params into
// sessionStorage so they survive the whole funnel (landing → signup → generate
// → checkout → success), even after the OAuth/login hop. Every tracked event
// then carries them for internal funnel attribution back to the Google Ads click.
// KINEO-MSCLKID-EVENTOS-1111 — msclkid (Microsoft Ads/Bing) entra junto com o gclid: sem ele, um clique pago do Bing
// cujo anúncio venha sem utm chega só com referrer bing.com e se confunde com a busca orgânica do Bing (leitura de
// 11/11). Guardião: scripts/test-msclkid-eventos-1111.mjs.
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'msclkid', 'ref'] as const
const editorTrackingKey = (key: string) => /^(?:utm_[a-z][a-z_]{0,49}|gclid|msclkid|fbclid|ttclid|ref)$/.test(key)
const EVENT_SESSION_KEY = EVENT_SESSION_COOKIE

function syncSessionCookie(name: string, sessionId: string, maxAgeSeconds?: number): void {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    const maxAge = maxAgeSeconds ? `; Max-Age=${maxAgeSeconds}` : ''
    document.cookie = `${name}=${encodeURIComponent(sessionId)}; Path=/; SameSite=Lax${secure}${maxAge}`
  } catch {
    // Cookie blocking must never affect product analytics or navigation.
  }
}

function syncEventSessionCookie(sessionId: string): void {
  syncSessionCookie(EVENT_SESSION_KEY, sessionId)
}

function eventSessionId(): string | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const existing = sessionStorage.getItem(EVENT_SESSION_KEY)
    if (existing) {
      const normalized = existing.slice(0, 64)
      syncEventSessionCookie(normalized)
      return normalized
    }
    const created = typeof window.crypto?.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 18)}`
    sessionStorage.setItem(EVENT_SESSION_KEY, created)
    syncEventSessionCookie(created)
    return created
  } catch {
    return undefined
  }
}

/**
 * Pin the current tab's existing analytics ID for one checkout-auth round
 * trip. Generic events in another tab may overwrite the global event cookie,
 * but never this short-lived companion cookie.
 */
export function pinCheckoutAuthSession(): string | undefined {
  const sessionId = eventSessionId()
  if (!sessionId) return undefined
  syncSessionCookie(
    CHECKOUT_AUTH_SESSION_COOKIE,
    sessionId,
    CHECKOUT_AUTH_SESSION_MAX_AGE_SECONDS,
  )
  return sessionId
}

export function captureUtmsOnce(): void {
  if (typeof window === 'undefined') return
  try {
    const sp = removeIncompleteBusinessAgentTag(new URLSearchParams(window.location.search))
    if (!UTM_KEYS.some((k) => sp.get(k))) return
    if (sessionStorage.getItem('sfa_utms')) return // first-touch wins
    const utms: Record<string, string> = {}
    UTM_KEYS.forEach((k) => {
      const v = sp.get(k)
      if (v) utms[k] = v
    })
    sessionStorage.setItem('sfa_utms', JSON.stringify(utms))
  } catch {
    /* sessionStorage may be unavailable — never break the page */
  }
}

function storedUtms(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const params = new URLSearchParams(JSON.parse(sessionStorage.getItem('sfa_utms') || '{}'))
    return Object.fromEntries(removeIncompleteBusinessAgentTag(params))
  } catch {
    return {}
  }
}

// PUSH #32 — remember the high-intent page that handed a visitor to signup
// without rewriting their real first-touch acquisition source. Internal UTMs
// would turn a Google/TAAFT/referral visit into a false `seo` source, so this
// campaign marker travels separately and is only used when the true source did
// not already provide a campaign.
const SIGNUP_CAMPAIGN_KEY = 'kineo_signup_campaign'
const SIGNUP_CAMPAIGN_TTL_MS = 24 * 60 * 60 * 1000

type StoredSignupCampaign = {
  campaign: string
  capturedAt: number
}

function cleanSignupCampaign(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const campaign = value.trim()
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(campaign) ? campaign : null
}

function parseSignupCampaign(raw: string | null): string | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSignupCampaign>
    const campaign = cleanSignupCampaign(parsed.campaign)
    if (!campaign || typeof parsed.capturedAt !== 'number') return null
    if (Date.now() - parsed.capturedAt > SIGNUP_CAMPAIGN_TTL_MS) return null
    return campaign
  } catch {
    return null
  }
}

function signupCampaignCookie(): string | null {
  if (typeof document === 'undefined') return null
  try {
    const match = document.cookie.match(/(?:^|;\s*)kineo_signup_campaign=([^;]+)/)
    return parseSignupCampaign(match ? decodeURIComponent(match[1]) : null)
  } catch {
    return null
  }
}

function storedSignupCampaign(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const fromSession = parseSignupCampaign(sessionStorage.getItem(SIGNUP_CAMPAIGN_KEY))
    if (fromSession) return fromSession
  } catch {
    /* fall through */
  }
  try {
    const fromLocal = parseSignupCampaign(localStorage.getItem(SIGNUP_CAMPAIGN_KEY))
    if (fromLocal) return fromLocal
  } catch {
    /* fall through */
  }
  return signupCampaignCookie()
}

export function rememberSignupCampaign(value: string): void {
  if (typeof window === 'undefined') return
  try {
    const campaign = cleanSignupCampaign(value)
    if (!campaign || storedSignupCampaign()) return // first high-intent handoff wins
    if (campaign === CHATGPT_BUSINESS_AGENT_CAMPAIGN) {
      const query = new URLSearchParams(window.location.search)
      if (!isChatgptBusinessAgentLanding(query.get('utm_source'), query.get('utm_campaign'))) return
    }
    const payload = JSON.stringify({ campaign, capturedAt: Date.now() } satisfies StoredSignupCampaign)
    try {
      sessionStorage.setItem(SIGNUP_CAMPAIGN_KEY, payload)
    } catch {
      /* ignore */
    }
    try {
      localStorage.setItem(SIGNUP_CAMPAIGN_KEY, payload)
    } catch {
      /* ignore */
    }
    try {
      const secure = window.location.protocol === 'https:' ? ';secure' : ''
      document.cookie = `${SIGNUP_CAMPAIGN_KEY}=${encodeURIComponent(payload)};path=/;max-age=86400;samesite=lax${secure}`
    } catch {
      /* ignore */
    }
  } catch {
    /* campaign attribution must never break navigation */
  }
}

// KINEO-SOURCE-TRACK-2026-07-06 — Block 3.3 acquisition source tracking.
//
// First-touch capture of where a signup came from, surviving the Google OAuth
// round-trip. The existing captureUtmsOnce() above only uses sessionStorage,
// which is per-tab and is NOT guaranteed to survive the full-navigation hop out
// to accounts.google.com and back — so this adds a belt-and-suspenders store:
// localStorage (survives tab reuse) AND a first-party cookie (survives ANY
// navigation, incl. OAuth, and is readable server-side if ever needed).
//
// Stored fields (first-touch — never overwritten once set):
//   - utm_source / utm_medium / utm_campaign  (from URL query on first landing)
//   - referrer  (document.referrer — the off-site page that sent them here;
//                empty for direct/bookmarked visits)
//
// SSR-safe (guards `window`) and never throws — a storage failure can never
// break the page. Mirrors the style of captureRefOnce() in lib/referral.ts.
const SRC_KEY = 'kineo_src'
const SRC_COOKIE = 'kineo_src'
const SRC_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign'] as const

type StoredSource = {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  referrer?: string
  editor_tracking?: Record<string, string>
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ATTRIBUTION-SURFACE-2026-08-12 — a superfície mora numa chave PRÓPRIA.
// ═══════════════════════════════════════════════════════════════════════════
// Depois que `sanitizeAcquisitionUtmSource` passou a recusar 'homepage' e
// 'sticky_cta' (lib/acquisitionSource.ts), esses rótulos sumiriam por completo
// se não fossem guardados em outro lugar — e eles valem alguma coisa: a única
// conversão da história veio de um clique rotulado `sticky_cta`. Saber QUAL
// tela converte é útil; ela só não pode ocupar a coluna de ORIGEM.
//
// POR QUE UMA CHAVE SEPARADA, e não um campo dentro de `kineo_src`:
// `captureSourceOnce()` decide o first-touch de aquisição por "gravei alguma
// coisa?" (`Object.keys(src).length === 0` → não grava, para que um pouso
// externo POSTERIOR ainda possa vencer). Se a superfície entrasse nesse mesmo
// objeto, um clique interno gravaria o marcador e CONGELARIA o first-touch em
// "só superfície" — recriando, por outro caminho, exatamente o defeito que
// esta correção existe para matar. Duas perguntas independentes, dois stores
// independentes, nenhuma interação possível entre elas.
const SURFACE_KEY = 'kineo_surface'

function readSurfaceCookie(): string | null {
  if (typeof document === 'undefined') return null
  try {
    const m = document.cookie.match(/(?:^|;\s*)kineo_surface=([^;]+)/)
    return m ? internalSurfaceLabel(decodeURIComponent(m[1])) : null
  } catch {
    return null
  }
}

/** First-touch da SUPERFÍCIE interna que originou o clique de cadastro. */
function captureSurfaceOnce(): void {
  if (typeof window === 'undefined') return
  try {
    let already: string | null = null
    try {
      already = localStorage.getItem(SURFACE_KEY)
    } catch {
      /* localStorage indisponível — o cookie decide */
    }
    if (already || readSurfaceCookie()) return

    const sp = new URLSearchParams(window.location.search)
    const surface = internalSurfaceLabel(sp.get('utm_source'))
    if (!surface) return

    try {
      localStorage.setItem(SURFACE_KEY, surface)
    } catch {
      /* ignore */
    }
    try {
      // Mesma janela de 90 dias do `kineo_src`: precisa sobreviver ao round-trip
      // do OAuth e a uma confirmação de e-mail que só volta dias depois.
      document.cookie = `${SURFACE_KEY}=${encodeURIComponent(surface)};path=/;max-age=7776000;samesite=lax`
    } catch {
      /* ignore */
    }
  } catch {
    /* silent — captura de superfície nunca pode quebrar a página */
  }
}

function storedSurface(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(SURFACE_KEY)
    if (raw) return internalSurfaceLabel(raw)
  } catch {
    /* cai no cookie */
  }
  return readSurfaceCookie()
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ORIGEM-IA-LOJAS-1610 — ESTIMATIVA "ai_assistant_likely" em chave própria.
// ═══════════════════════════════════════════════════════════════════════════
// Regra em lib/acquisitionSource.ts (inferAiAssistantLikely): referrer CRU vazio, sem utm/click-id, pouso direto numa
// página de conteúdo. First-touch da estimativa (não troca uma já gravada) e só é escrita quando `kineo_src` está
// vazio. No cadastro ela só vira `signup_utm_source` se o perfil e o pedido não trouxerem NENHUMA origem conhecida.
const SRC_GUESS_KEY = 'kineo_src_guess'

function readSourceGuessCookie(): string | null {
  if (typeof document === 'undefined') return null
  try {
    const m = document.cookie.match(/(?:^|;\s*)kineo_src_guess=([^;]+)/)
    const v = m ? decodeURIComponent(m[1]) : null
    return v === AI_ASSISTANT_LIKELY_SOURCE ? v : null
  } catch {
    return null
  }
}

function captureSourceGuessOnce(): void {
  if (typeof window === 'undefined') return
  try {
    let already: string | null = null
    try {
      already = localStorage.getItem(SRC_GUESS_KEY)
    } catch {
      /* localStorage indisponível — o cookie decide */
    }
    if (already || readSourceGuessCookie()) return
    const guess = inferAiAssistantLikely({
      path: window.location.pathname,
      rawReferrer: document.referrer,
      search: window.location.search,
    })
    if (!guess) return
    try {
      localStorage.setItem(SRC_GUESS_KEY, guess)
    } catch {
      /* ignore */
    }
    try {
      document.cookie = `${SRC_GUESS_KEY}=${encodeURIComponent(guess)};path=/;max-age=7776000;samesite=lax`
    } catch {
      /* ignore */
    }
  } catch {
    /* silent — estimativa nunca pode quebrar a página */
  }
}

function storedSourceGuess(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(SRC_GUESS_KEY)
    if (raw === AI_ASSISTANT_LIKELY_SOURCE) return raw
  } catch {
    /* cai no cookie */
  }
  return readSourceGuessCookie()
}

function readSourceCookie(): StoredSource | null {
  if (typeof document === 'undefined') return null
  try {
    const m = document.cookie.match(/(?:^|;\s*)kineo_src=([^;]+)/)
    if (!m) return null
    return JSON.parse(decodeURIComponent(m[1])) as StoredSource
  } catch {
    return null
  }
}

export function captureSourceOnce(): void {
  if (typeof window === 'undefined') return
  // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — a superfície é capturada ANTES do
  // `return` de first-touch abaixo. Se ficasse depois, todo visitante com fonte
  // já gravada (o caso normal de quem chegou do TAAFT) nunca teria a superfície
  // registrada, e o placar de "qual tela converte" nasceria enviesado para
  // quem NÃO tem origem.
  captureSurfaceOnce()
  try {
    const query = removeIncompleteBusinessAgentTag(new URLSearchParams(window.location.search))
    if (query.has('intent_campaign') && !/^\/(?:api|auth|checkout|account|admin|billing|login|signup)(?:\/|$)/.test(window.location.pathname)) {
      rememberSignupCampaign(query.get('intent_campaign')!)
    }
    // A campaign on an internal link identifies the page, not where the
    // visitor came from. Let the first actual referrer or UTM source win.
    const first = storedSource()
    if (first.utm_source || first.referrer) return

    const sp = query
    const src: StoredSource = {}
    const internalTag = internalSurfaceLabel(sp.get('utm_source'))
    SRC_FIELDS.forEach((k) => {
      const v = (sp.get(k) ?? '').trim()
      if (!v || internalTag) return
      if (k === 'utm_source') {
        const source = sanitizeAcquisitionUtmSource(v)
        if (source) src[k] = source
        return
      }
      src[k] = v.slice(0, 255)
    })
    // document.referrer is the off-site URL that linked here (directory, social,
    // search). Same-origin internal navigations set it to our own domain — skip
    // those so "referrer" only ever reflects a genuine external acquisition source.
    try {
      const ref = sanitizeAcquisitionReferrer(document.referrer, window.location.hostname)
      if (ref) src.referrer = ref
      // Our organic links carry this generic label across pages.
      if (ref && src.utm_source === 'seo') delete src.utm_source
    } catch {
      /* referrer may be unavailable — ignore */
    }

    // Nothing to record (organic/direct with no UTMs and no external referrer) —
    // don't write an empty marker, so a later UTM landing this session can still win.
    // KINEO-ORIGEM-IA-LOJAS-1610 — a estimativa mora numa chave PRÓPRIA (kineo_src_guess), pelo mesmo motivo da
    // superfície: se entrasse em `kineo_src` ela CONGELARIA o first-touch e um pouso real posterior (utm chatgpt,
    // TAAFT, Google) não conseguiria mais vencer. Ela só é lida no cadastro quando NÃO há origem nenhuma.
    if (!src.utm_source && !src.referrer) {
      if (src.utm_campaign) rememberSignupCampaign(src.utm_campaign)
      captureSourceGuessOnce()
      return
    }

    const extra: Record<string, string> = {}
    for (const [key, value] of sp) {
      if (editorTrackingKey(key) && !['utm_source','utm_medium','utm_campaign'].includes(key) && value.length <= 255) extra[key] = value
    }
    if (Object.keys(extra).length) src.editor_tracking = extra
    const json = JSON.stringify(src)
    try {
      localStorage.setItem(SRC_KEY, json)
    } catch {
      /* ignore */
    }
    try {
      // 90-day first-party cookie so the source survives the OAuth redirect and a
      // delayed email-confirmation → login. SameSite=Lax keeps it on the top-level
      // return navigation from Google's OAuth callback.
      const encoded = encodeURIComponent(json)
      const cookieValue = encoded.length <= 3500 ? encoded : encodeURIComponent(JSON.stringify({ ...src, editor_tracking: undefined }))
      document.cookie = `${SRC_COOKIE}=${cookieValue};path=/;max-age=7776000;samesite=lax`
    } catch {
      /* ignore */
    }
  } catch {
    /* silent — source capture must never break the page */
  }
}

// Older stores can contain a menu label or a campaign without a source.
// Neither should hide a genuine first touch in the cookie or on a new visit.
function usableSource(saved: StoredSource | null): StoredSource | null {
  if (!saved || typeof saved !== 'object') return null
  const referrer = typeof saved.referrer === 'string'
    ? sanitizeAcquisitionReferrer(saved.referrer, window.location.hostname) : null
  const source = typeof saved.utm_source === 'string' ? sanitizeAcquisitionUtmSource(saved.utm_source) : null
  if (!source && !referrer) return null
  if (!source && saved.utm_source && referrer) return { referrer }
  return {
    ...saved,
    utm_source: source === 'seo' && referrer ? undefined : source ?? undefined,
    referrer: referrer ?? undefined,
  }
}

function storedSource(): StoredSource {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(SRC_KEY)
    const local = raw && usableSource(JSON.parse(raw))
    if (local) return local
  } catch {
    /* fall through to cookie */
  }
  return usableSource(readSourceCookie()) ?? {}
}

/** Preserve acquisition separately from the editor's preset and the visitor's saved draft. */
export function editorSignupAttribution(): URLSearchParams {
  const attrs = new URLSearchParams()
  if (typeof window === 'undefined') return attrs
  captureUtmsOnce()
  captureSourceOnce()
  const here = removeIncompleteBusinessAgentTag(new URLSearchParams(window.location.search))
  const first = storedSource()
  const tab = storedUtms()
  for (const group of [here, new URLSearchParams(tab), new URLSearchParams(first.editor_tracking ?? {})]) {
    const internal = internalSurfaceLabel(group.get('utm_source'))
    for (const [key, value] of group) {
      if (internal && key.startsWith('utm_')) continue
      if (editorTrackingKey(key) && value.length <= 255) attrs.set(key, value)
    }
  }
  if (!internalSurfaceLabel(first.utm_source)) {
    for (const key of SRC_FIELDS) if (first[key]) attrs.set(key, first[key]!)
  }
  if (!first.utm_source && first.referrer) {
    // An internal CTA can have its own SEO tag after an untagged ChatGPT referral.
    if (attrs.get('utm_source') === 'seo' || internalSurfaceLabel(attrs.get('utm_source'))) attrs.delete('utm_source')
  }
  if (internalSurfaceLabel(attrs.get('utm_source'))) attrs.delete('utm_source')
  const intent = storedSignupCampaign() ?? cleanSignupCampaign(here.get('intent_campaign'))
  if (intent) attrs.set('intent_campaign', intent)
  return removeIncompleteBusinessAgentTag(attrs)
}

export function publicEditorSignup(path: string, draft: URLSearchParams): string {
  const attrs = editorSignupAttribution()
  for (const [key, value] of attrs) draft.set(key, value)
  const query = new URLSearchParams({ redirect: path + '?' + draft })
  for (const [key, value] of attrs) query.set(key, value)
  return '/signup?' + query
}

// #383 — persist first-touch signup attribution to the user's profile row so
// we can measure how much of the US Ads spend becomes a real signup.
// Sends the first-touch gclid + utm_source (from sessionStorage); the server
// route adds signup_country from Vercel's IP header and only fills columns that
// are still null (first-touch wins — never overwritten).
//
// Robust across ANY signup flow: call this at every authenticated entry point
// (signup-success, OAuth landing, first login after email confirmation, app
// mount). It de-dupes itself per browser session, but ONLY marks itself done
// once the server confirms a real session processed it (ok:true). If there was
// no session yet (e.g. email-confirmation pending), it does NOT mark done, so a
// later login will retry and finally record the attribution.
//
// Fire-and-forget: NEVER awaited by callers, NEVER throws — a failure here can
// never block or break signup or login.
export function trackSignupSource(): void {
  if (typeof window === 'undefined') return
  try {
    // Already recorded with a real session this browser session — skip.
    if (sessionStorage.getItem('sfa_src_sent') === '1') return
    const utms = storedUtms()
    // KINEO-SOURCE-TRACK-2026-07-06 — Block 3.3: also send the first-touch
    // acquisition source (utm_source/medium/campaign + external referrer) so the
    // server can persist it to signup_* columns. Read from the OAuth-durable
    // localStorage/cookie store, falling back to the sessionStorage UTMs for
    // utm_source when the source store is empty (belt-and-suspenders).
    const src = storedSource()
    const eventSource = internalSurfaceLabel(utms.utm_source) || (!src.utm_source && src.referrer && utms.utm_source === 'seo') ? null : utms.utm_source
    const signupSource = internalSurfaceLabel(src.utm_source) ? null : src.utm_source
    const tagged = removeIncompleteBusinessAgentTag(new URLSearchParams({
      utm_source: signupSource || (!src.referrer && eventSource) || '',
      utm_campaign: src.utm_campaign || storedSignupCampaign() || utms.utm_campaign || '',
    }))
    const attributionSource = tagged.get('utm_source') || null
    const tabSource = eventSource === CHATGPT_BUSINESS_AGENT_SOURCE ? attributionSource : eventSource
    fetch('/api/track-signup-source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gclid: utms.gclid || null,
        utm_source: tabSource || null,
        // Block 3.3 first-touch source fields:
        signup_utm_source: attributionSource,
        signup_utm_medium: src.utm_medium || utms.utm_medium || null,
        signup_utm_campaign: tagged.get('utm_campaign') || null,
        // Older browser storage may still contain the complete referring URL.
        signup_referrer: typeof src.referrer === 'string'
          ? sanitizeAcquisitionReferrer(src.referrer, window.location.hostname) : null,
        // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — a tela nossa onde o clique de
        // cadastro começou ('homepage' | 'sticky_cta'). Vai para a coluna
        // `profiles.signup_surface`; NUNCA para `signup_utm_source`, que
        // responde de ONDE a pessoa veio.
        signup_surface: storedSurface(),
        // KINEO-ORIGEM-IA-LOJAS-1610 — estimativa 'ai_assistant_likely'; o servidor só a usa sem origem conhecida.
        signup_source_guess: storedSourceGuess(),
      }),
      keepalive: true,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        // Only stop retrying once a real session processed it. ok:false
        // (no-session) leaves the flag unset so a later login retries.
        if (res && res.ok) {
          try {
            sessionStorage.setItem('sfa_src_sent', '1')
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {
        /* silent — attribution must never break the flow */
      })
  } catch {
    /* silent — attribution must never break the flow */
  }
}

export type BrowserEventPersistence = 'stored' | 'not_stored' | 'ambiguous'

// A duplicated tab inherits sessionStorage. The admin journey additionally
// requires this document-local ID; the acquisition session keeps its old ID.
let visitDocument: string | null = null
let visitObserved = false
let visitActor: string | undefined
export function observeVisitDocument(active: boolean, actor?: string) {
  visitObserved = active
  if (active && actor !== visitActor) {
    visitActor = actor
    visitDocument = null
  }
  if (active && !visitDocument && typeof window !== 'undefined') {
    visitDocument = window.crypto?.randomUUID?.() ?? null
  }
}

async function persistBrowserEvent(
  event_name: string,
  metadata: Record<string, unknown>,
  path?: string,
): Promise<BrowserEventPersistence> {
  try {
    const body = JSON.stringify({
      event_name,
      // keep `name` for backward compat with Push #060 server logic
      name: event_name,
      metadata: visitObserved && visitDocument && /^(visit_page_seen|visit_tab_hidden|visit_active_heartbeat|image_result_seen|image_downloaded|image_to_video_clicked|nav_item_clicked|pricing_view|inline_pricing_checkout_clicked|upgrade_modal_opened|film_credit_plans_opened|second_film_plans_opened|mrr_idea_entered|generate_started|video_generation_started|clip_generate_clicked|next_episode_requested|video_downloaded|film_feedback|visit_credit_offer_visible|film_return_shown|film_return_watched|film_return_closed|example_film_shown|example_film_sound)$/.test(event_name)
        ? { ...metadata, visit_document: visitDocument } : metadata,
      path: path ?? (typeof window !== 'undefined' ? window.location?.pathname : undefined),
      session_id: event_name === 'piece_load_failed' ? undefined : eventSessionId(),
    })
    const response = await fetch('/api/events', {
      ...((event_name === 'film_voice_switched' || event_name === 'piece_load_failed' || event_name === 'legacy_block_seen' || event_name === 'page_crashed' || event_name === 'dom_trocado_contido' || event_name === 'espera_do_filme_2912' || event_name === 'espera_momento_visto' || event_name === 'espera_momento_tocado') && { referrerPolicy: 'no-referrer' as const }),
      ...((event_name === 'film_voice_switched' || event_name === 'piece_load_failed' || event_name === 'legacy_block_seen' || event_name === 'page_crashed' || event_name === 'dom_trocado_contido' || event_name === 'analise_na_revisao_3112' || event_name === 'espera_do_filme_2912') && { referrerPolicy: 'no-referrer' as const }),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    })
    if (!response.ok) return 'ambiguous'
    const result = await response.json().catch(() => null) as { stored?: unknown } | null
    if (result?.stored === true) return 'stored'
    if (result?.stored === false) return 'not_stored'
    return 'ambiguous'
  } catch {
    // silent — analytics must never break the calling page
    return 'ambiguous'
  }
}

export async function trackEvent(
  event_name: string,
  metadata?: Record<string, unknown>,
  path?: string,
): Promise<boolean> {
  try {
    if (event_name === 'legacy_block_seen') return (await trackClosedEvent(event_name, metadata ?? {}, path ?? '/…')) === 'stored'
    captureUtmsOnce()
    captureSourceOnce() // KINEO-SOURCE-TRACK-2026-07-06 — first-touch acquisition source
    return (await persistBrowserEvent(event_name, { ...storedUtms(), ...(metadata ?? {}) }, path)) === 'stored'
  } catch {
    return false
  }
}

/**
 * Persists an event with exactly the metadata supplied by its caller. Use only
 * for privacy-bounded contracts whose payload must not inherit free-form UTM
 * values captured from the address bar.
 */
export async function trackClosedEvent(
  event_name: string,
  metadata: Record<string, unknown>,
  path?: string,
): Promise<BrowserEventPersistence> {
  return persistBrowserEvent(event_name, metadata, path)
}
