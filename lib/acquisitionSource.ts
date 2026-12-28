// PUSH #26 — one canonical acquisition-source policy for capture, persistence
// and reporting. OAuth/payment returns are navigation infrastructure, not the
// page that acquired the user, so they must never become first-touch sources.

// ⚠️ KINEO-RENAME-2026-07-27 — NÃO REMOVA OS HOSTS shortsforgeai DAQUI.
// Esta lista responde "o referrer é a gente mesmo?". Os três hosts legados
// continuam servindo tráfego (middleware.ts faz 308 deles para www.usekineo.com),
// então um clique interno que passe por um deles ainda chega com esse referrer.
// Tirá-los daqui não renomeia nada: faz a própria Kineo virar "fonte externa" e
// sobrescrever o first-touch real de quem veio do ChatGPT, do TAAFT ou de busca
// orgânica — ou seja, envenena silenciosamente a atribuição de aquisição, que é
// justamente o número usado para decidir onde gastar. Some daqui quando os
// domínios legados forem desligados de verdade, não antes.
const OWN_HOSTS = new Set([
  'usekineo.com',
  'www.usekineo.com',
  'shortsforgeai.com',
  'www.shortsforgeai.com',
  'shortsforgeai.vercel.app',
])

const NON_ACQUISITION_HOSTS = new Set([
  'accounts.google.com',
  'appleid.apple.com',
  'login.microsoftonline.com',
  'login.live.com',
  'checkout.stripe.com',
])

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ATTRIBUTION-SURFACE-2026-08-12 — RÓTULO DE SUPERFÍCIE ≠ ORIGEM.
// ═══════════════════════════════════════════════════════════════════════════
// MEDIDO EM 10/08 (docs/CAC-POR-CANAL-2026-08-10.md): **42 dos 47 perfis com
// rótulo interno têm `signup_referrer` NULO** — a origem externa dessa gente é
// irrecuperável, e a ÚNICA conversão da história do produto está nesse balde.
// Enquanto isso valer, nenhum dólar de tráfego pago é avaliável depois de
// gasto, o que trava a decisão do TAAFT por falta de instrumento, não de
// dinheiro.
//
// O MECANISMO, traçado ponta a ponta antes desta correção:
//   1. o visitante chega SEM utm e SEM referrer externo utilizável (digitação
//      direta, app in-browser que remove o Referer, política de referrer);
//   2. `captureSourceOnce()` não tem nada para gravar e, DE PROPÓSITO, não
//      escreve marcador nenhum — para que um pouso externo posterior ainda
//      possa vencer o first-touch;
//   3. ele clica num CTA NOSSO, dentro do NOSSO site: `HomeTopicForm` manda
//      `?utm_source=homepage`, `StickyFreeShortCTA` manda `?utm_source=sticky_cta`;
//   4. `captureSourceOnce()` roda de novo, agora ACHA um `utm_source`, e o
//      grava como first-touch. O `document.referrer` é a nossa própria home,
//      que `sanitizeAcquisitionReferrer` (corretamente) zera.
//   → `signup_utm_source = 'sticky_cta'`, `signup_referrer = NULL`.
//
// "sticky_cta" não é de onde a pessoa veio. É onde ela CLICOU depois de já
// estar aqui. Gravar isso na coluna de ORIGEM não é um rótulo impreciso: é uma
// origem inventada ocupando o lugar da verdadeira, e ela some para sempre.
//
// A correção é recusar esses rótulos NA ORIGEM (aqui, o ponto de estrangulamento
// que TANTO a captura no cliente QUANTO a rota do servidor já chamam) e mandá-los
// para uma coluna própria, `signup_surface`. Sem o rótulo falso, o perfil fica
// com origem NULA — que o funil já lê como `(direct)`, ou seja "não sabemos".
// Um "não sabemos" honesto é instrumento; um "sticky_cta" falso é ruído que se
// parece com sinal.
//
// ⚠️ O QUE NÃO ENTRA NESTA LISTA, e por quê — a linha é "o clique começou no
// nosso site?", não "o texto parece interno?":
//   · `kineo_user` (lib/videoShare.ts) e `watermark` (app/free/route.ts) são
//     links que o USUÁRIO cola FORA daqui. Quem clica neles é visitante novo
//     chegando de um lugar externo — isso é aquisição de verdade, e é um dos
//     poucos canais que temos. Removê-los apagaria o boca a boca do placar.
//   · `homepage` e `sticky_cta` são renderizados por páginas nossas
//     (KineoLanding, /alternatives, /free-*, /cheapest-ai-shorts-maker,
//     /youtube-shorts-from-topic). Conferido arquivo por arquivo, não suposto.
const INTERNAL_SURFACE_LABELS = new Set([
  'homepage',
  // The Cartoon and Ads editors use this internal navigation flag to restore
  // the right editor. Keep it on the route, out of first-touch sources.
  'home_card',
  'sticky_cta',
  'nav',
  'nav-mobile',
])

/**
 * Devolve o rótulo de superfície interna se `value` for um, senão null.
 * Usado para desviar o rótulo para `profiles.signup_surface` em vez de deixá-lo
 * ocupar a coluna de origem.
 */
export function internalSurfaceLabel(value: string | null | undefined): string | null {
  const token = (value ?? '').trim().toLowerCase().slice(0, 80)
  return token && INTERNAL_SURFACE_LABELS.has(token) ? token : null
}

function cleanHostname(value: string): string {
  return value.trim().replace(/^www\./, '').replace(/\.$/, '').toLowerCase()
}

function parsedReferrer(value: string | null | undefined): URL | null {
  const raw = (value ?? '').trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (!['http:', 'https:', 'android-app:'].includes(parsed.protocol)) return null
    return parsed
  } catch {
    return null
  }
}

export function isNonAcquisitionHost(
  hostname: string | null | undefined,
  currentHostname?: string | null,
): boolean {
  const host = cleanHostname(hostname ?? '')
  if (!host) return true

  const current = cleanHostname(currentHostname ?? '')
  if (current && (host === current || host.endsWith(`.${current}`) || current.endsWith(`.${host}`))) {
    return true
  }

  return OWN_HOSTS.has(host) ||
    NON_ACQUISITION_HOSTS.has(host) ||
    host.endsWith('.supabase.co')
}

export function sanitizeAcquisitionReferrer(
  value: string | null | undefined,
  currentHostname?: string | null,
): string | null {
  const parsed = parsedReferrer(value)
  if (!parsed || isNonAcquisitionHost(parsed.hostname, currentHostname)) return null
  // Channel classification needs the referring host only. Never persist paths,
  // query strings, fragments or user info from a search result or conversation.
  const source = parsed.protocol + '//' + parsed.hostname + '/'
  return source.length <= 300 ? source : null
}

// ═══ KINEO-ORIGEM-SOCIAL-2026-09-21 — TikTok, Instagram e YouTube viram UMA origem cada, com ou sem utm ═══
// Plano da semana (T4): o link do perfil passa a ser /s/<rede> (utm), mas o TikTok web e o Instagram web não deixam
// trocar o link (só no app), e o navegador embutido dessas redes chega com referrer l.instagram.com, vm.tiktok.com,
// m.youtube.com, youtu.be, t.co… Antes cada host virava uma origem diferente (ou sumia); agora a rede é a origem.
// Limite honesto: o navegador embutido do TikTok/Instagram muitas vezes NÃO manda referrer — esses continuam 'direct'
// até o link do perfil ser trocado no app.
const SOCIAL_HOSTS: Array<[RegExp, string]> = [
  [/(^|.)tiktok.com$|^vm.tiktok.com$|^vt.tiktok.com$/, 'tiktok'],
  [/(^|.)instagram.com$|^l.instagram.com$/, 'instagram'],
  [/(^|.)youtube.com$|^youtu.be$/, 'youtube'],
  [/(^|.)twitter.com$|^x.com$|^t.co$/, 'x'],
  [/(^|.)facebook.com$|^fb.me$|^l.facebook.com$|^lm.facebook.com$/, 'facebook'],
  [/(^|.)linkedin.com$|^lnkd.in$/, 'linkedin'],
  [/(^|.)reddit.com$|^redd.it$|^out.reddit.com$/, 'reddit'],
]
export function socialSourceFromHost(hostname: string): string | null {
  const host = cleanHostname(hostname)
  for (const [re, name] of SOCIAL_HOSTS) if (re.test(host)) return name
  return null
}

// KINEO-ORIGEM-GEMINI-1012 — produtos Google específicos ANTES do fallback de busca Google.
// Sem essa ordem, `host.endsWith('.google.com')` engolia `gemini.google.com`, `bard.google.com`,
// `vertexaisearch.cloud.google.com`, `mail.google.com` e deixava `keep.google.com` inalcançável.
const GEMINI_HOSTS = new Set([
  'gemini.google.com',
  'bard.google.com',
  'com.google.android.apps.bard',
  'vertexaisearch.cloud.google.com',
])

// Google Search ccTLDs oficiais (ex.: google.com, google.de, google.fr, google.es, google.co.uk, google.com.br).
// cleanHostname já remove `www.`; não casa subdomínios de outros produtos (gemini., mail., keep., accounts.).
const GOOGLE_SEARCH_HOST_RE = /^(?:encrypted\.)?google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/

function isGeminiHost(host: string): boolean {
  return GEMINI_HOSTS.has(host) || host.endsWith('.gemini.google.com')
}

/**
 * KINEO-ORIGEM-GEMINI-1012 — indica se o FRAGMENTO (`#...`) da URL de entrada trouxe diretiva
 * Scroll-to-Text Fragment (`:~:text=...`), comum em cliques de Google AI Overviews, Featured
 * Snippets e citações do Gemini web. Ignora query string e path (ex.: `/?tag=:~:text=literal`
 * sem `#` devolve `false`). Apenas booleano auxiliar: nunca armazena o texto citado nem altera `source`.
 */
function fragmentHasTextDirective(value: string): boolean {
  const hashIdx = value.indexOf('#')
  if (hashIdx === -1) return false
  const afterHash = value.slice(hashIdx + 1).toLowerCase()
  const directiveIdx = afterHash.indexOf(':~:')
  if (directiveIdx === -1) return false
  const directives = afterHash.slice(directiveIdx + 3)
  return directives.split('&').some((part) => part.startsWith('text=') && part.length > 5)
}

export function hasTextFragmentDirective(navUrl?: string | null, rawHash?: string | null): boolean {
  if (typeof navUrl === 'string' && fragmentHasTextDirective(navUrl)) return true
  if (typeof rawHash === 'string' && fragmentHasTextDirective(rawHash)) return true
  return false
}

function sourceFromHost(hostname: string): string | null {
  const host = cleanHostname(hostname)
  if (!host || isNonAcquisitionHost(host)) return null
  const social = socialSourceFromHost(host)
  if (social) return social

  if (host === 'theresanaiforthat.com' || host.endsWith('.theresanaiforthat.com')) return 'taaft'
  if (isGeminiHost(host)) return 'gemini'
  if (host === 'com.google.android.gm' || host === 'mail.google.com') return 'gmail'
  if (host === 'keep.google.com') return 'google-keep'
  if (
    host === 'google.com' ||
    host.endsWith('.google.com') ||
    GOOGLE_SEARCH_HOST_RE.test(host) ||
    host === 'com.google.android.googlequicksearchbox'
  ) return 'google'
  if (host === 'chatgpt.com' || host === 'chat.openai.com') return 'chatgpt'
  return host
}

export function sanitizeAcquisitionUtmSource(value: string | null | undefined): string | null {
  const raw = (value ?? '').trim().toLowerCase()
  if (!raw) return null

  // Be tolerant of a full URL accidentally sent as utm_source, but apply the
  // same infrastructure/self-referral filter as a normal referrer.
  const asUrl = parsedReferrer(raw)
  if (asUrl) return sourceFromHost(asUrl.hostname)

  const token = cleanHostname(raw).slice(0, 80)
  if (!token || isNonAcquisitionHost(token)) return null
  // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — um rótulo de superfície nossa nunca
  // é origem. Ele é capturado à parte (ver internalSurfaceLabel acima) e vai
  // para `signup_surface`; aqui ele vale null, e null deixa a origem vazia em
  // vez de mentir. Esta linha vem DEPOIS do filtro de host próprio de propósito:
  // são duas perguntas diferentes ("é a gente mesmo?" e "é uma tela nossa?") e
  // juntá-las faria a próxima pessoa apagar uma achando que apaga duplicata.
  if (INTERNAL_SURFACE_LABELS.has(token)) return null
  if (token === 'taaft' || token === 'theresanaiforthat.com' || token.endsWith('.theresanaiforthat.com')) return 'taaft'
  if (token === 'gemini' || isGeminiHost(token)) return 'gemini'
  if (token === 'gmail' || token === 'com.google.android.gm' || token === 'mail.google.com') return 'gmail'
  if (token === 'keep.google.com') return 'google-keep'
  if (
    token === 'google' ||
    token === 'google.com' ||
    GOOGLE_SEARCH_HOST_RE.test(token) ||
    token === 'com.google.android.googlequicksearchbox'
  ) return 'google'
  if (token === 'chatgpt' || token === 'chatgpt.com' || token === 'chat.openai.com') return 'chatgpt'
  return socialSourceFromHost(token) ?? token
}

export function acquisitionSource(input: {
  utmSource?: string | null
  legacyUtmSource?: string | null
  referrer?: string | null
}): string {
  const explicit = sanitizeAcquisitionUtmSource(input.utmSource) ||
    sanitizeAcquisitionUtmSource(input.legacyUtmSource)
  if (explicit) return explicit

  const referrer = sanitizeAcquisitionReferrer(input.referrer)
  if (!referrer) return 'direct'
  const parsed = parsedReferrer(referrer)
  return parsed ? (sourceFromHost(parsed.hostname) ?? 'direct') : 'direct'
}

export function hasCorrectableSelfReferral(value: string | null | undefined): boolean {
  const parsed = parsedReferrer(value)
  return Boolean(parsed && isNonAcquisitionHost(parsed.hostname))
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ORIGEM-IA-LOJAS-1610 — CLASSE "ai_assistant_likely" (ESTIMATIVA).
// ═══════════════════════════════════════════════════════════════════════════
// MEDIDO EM 15/10: o ChatGPT trouxe 8 de 11 pagantes recentes. Desde 09/10 as
// visitas rotuladas `chatgpt` caíram de ~25 para ~6/dia e as "sem origem"
// subiram de ~90 para 150–240/dia. Teste real no ChatGPT: o cartão "Open
// Kineo" e a pílula de citação abrem usekineo.com SEM utm, com
// `document.referrer` vazio — a visita do ChatGPT virou "direto".
//
// A REGRA (as quatro condições juntas, nenhuma sozinha basta):
//   1. `document.referrer` CRU vazio — não "sanitizado para null": navegação
//      interna e retorno de OAuth trazem o nosso próprio host e NÃO entram;
//   2. nenhum `utm_*` na URL (inclusive `homepage`/`sticky_cta`, que são
//      superfície nossa) e nenhum identificador de clique pago/afiliado
//      (gclid, gbraid, wbraid, msclkid, fbclid, ttclid, twclid, li_fat_id, ref);
//   3. o pouso é numa página de CONTEÚDO/SEO (lista abaixo, derivada das rotas
//      que existem em app/ — o guardião confere uma a uma);
//   4. NUNCA a home, /pricing, /v/*, /a/*, /s/*, telas do produto.
//
// ⚠️ É ESTIMATIVA, não atestado. Pode incluir: favoritos, link copiado e colado
// (WhatsApp/Slack/e-mail no app), navegador embutido de rede social que corta o
// Referer, Perplexity/Claude/Gemini/Copilot (também cortam) — por isso o nome
// é "assistente de IA provável", não "chatgpt". `chatgpt` continua sendo SÓ o
// que tem utm ou referrer do ChatGPT; esta classe nunca vence uma origem
// conhecida e nunca é gravada por cima de uma (ver lib/analytics.ts e
// app/api/track-signup-source/route.ts).
export const AI_ASSISTANT_LIKELY_SOURCE = 'ai_assistant_likely'

// Primeiro segmento da rota. Vale a página e as filhas (/vs/x, /ai-video-generator/for/y).
const CONTENT_LANDING_SEGMENTS = new Set([
  'agencies',
  'ai-avatar',
  'ai-baby-podcast-videos', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'ai-bedtime-story-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-bible-story-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-explainer-shorts-generator', // KINEO-ATRIBUICAO-IA-1012
  'ai-faceless-reels-generator', // KINEO-ATRIBUICAO-IA-1012
  'ai-faceless-video-generator',
  'ai-finance-shorts-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-halloween-video', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'ai-history-shorts-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-horror-story-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-image-generator',
  'ai-kids-cartoon-videos', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'ai-mythology-shorts-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-narrated-documentary-shorts', // KINEO-ATRIBUICAO-IA-1012
  'ai-photo-to-video', // KINEO-ATRIBUICAO-IA-1012 (publicada 10/12, KINEO-PHOTO-TO-VIDEO-1012)
  'ai-psychology-facts-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-robot-video-generator',
  'ai-short-film-generator',
  'ai-shorts-for-agencies',
  'ai-shorts-generator-no-watermark',
  'ai-shorts-series',
  'ai-shorts-without-filming',
  'ai-space-documentary-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-stoicism-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-true-crime-shorts-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)
  'ai-ugc-ads', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'ai-ugc-video-generator', // KINEO-ATRIBUICAO-IA-1012
  'ai-video-generator',
  'ai-video-index',
  'ai-video-upscaler',
  'ai-video-with-talking-characters',
  'ai-voice-generator',
  'alternatives',
  'anuncios-ugc-com-ia', // KINEO-ATRIBUICAO-IA-1012
  'best-ai-shorts-generators',
  'brainrot-video-generator',
  'business',
  'business-video-ads',
  'business-video-content-plan',
  'can-you-monetize-ai-videos',
  'chatgpt',
  'chatgpt-to-youtube-shorts',
  'cheapest-ai-shorts-maker',
  'client-video-brief-generator',
  'comment-to-video', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'compare',
  'desenho-infantil-3d-com-ia', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'do-shorts-count-toward-4000-watch-hours', // KINEO-ATRIBUICAO-IA-1012
  'effects',
  'faceless-channel-ideas',
  'faceless-video-generator',
  'faceless-youtube-shorts-generator',
  'facts',
  'free-ai-shorts',
  'free-ai-shorts-generator',
  'free-hook-generator',
  'free-script-generator',
  'free-shorts-generator',
  'generador-de-shorts-gratis',
  'generador-de-videos-de-terror',
  'gerador-de-shorts-gratis',
  'guides', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'how-much-do-instagram-reels-pay', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'how-much-do-youtube-shorts-pay',
  'how-much-does-tiktok-pay', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'how-to-start-a-faceless-youtube-channel',
  'kineo-in-claude', // KINEO-ORIGEM-CLAUDE-0911 — o clique real do Claude (teste do Cowork 09/11) chega aqui sem referrer; /claude-connector fica fora (tela do conector, proibida no guardião 1610)
  'kineo-vs-higgsfield',
  'kineo-vs-kineo-studio',
  'make-money-clipping-with-ai',
  'models-pricing',
  'niche-picker',
  'omni-flash-vs-sora',
  'product-to-video-script',
  'real-estate-video-maker',
  'reddit-story-video-generator',
  'reviews',
  'script-to-vertical-short-film', // KINEO-ATRIBUICAO-IA-1012
  'seedance-kling-veo-in-one-place',
  'seedance-vs-veo-vs-kling',
  'shorts-money-calculator',
  'sora-alternative',
  'state-of-ai-shorts-2026',
  'text-to-video-shorts',
  'tiktok-creator-rewards-length-checker',
  'tiktok-creator-rewards-videos',
  'tiktok-vs-youtube-shorts-monetization',
  'videos-bebe-podcast-ia', // KINEO-ATRIBUICAO-CONTEUDO-0612
  'viral-score',
  'vs',
  'when-does-youtube-pay-you', // KINEO-PAGINAS-IA-0111 — artigo de dinheiro para o Bing
  'youtube-automation',
  'youtube-automation-case-study',
  'youtube-shorts-from-topic',
  'youtube-shorts-revenue-sharing-explained', // KINEO-PAGINAS-IA-0111 — artigo de dinheiro para o Bing
  'youtube-shorts-rpm-by-niche',
  'youtube-shorts-script-timer',
  'youtube-shorts-title-generator',
])

// Rotas cujo pai é PRODUTO e só as filhas são conteúdo (/ads é o Studio Ads; /ads/for/* é SEO).
const CONTENT_LANDING_CHILD_PREFIXES = ['/ads/for/']

// KINEO-ATRIBUICAO-IA-1012 — inventário EXATO das 20 rotas de conteúdo/SEO localizadas em países compradores (/de/*, /fr/*, /es/*).
// Lista fechada (nunca prefixo genérico): impede que /de/checkout, /fr/not-an-existing-page, /es/signup ou /es/made-with-kineo
// virem ai_assistant_likely.
const LOCALIZED_CONTENT_LANDING_PATHS = new Set<string>([
  '/de/capcut-alternative-ki-shorts',
  '/de/invideo-alternative-deutsch',
  '/de/ki-erklaervideo-shorts-erstellen',
  '/de/ki-instagram-reels-ohne-gesicht',
  '/de/ki-kurzfilm-aus-skript',
  '/de/ki-story-videos-erstellen',
  '/de/ki-youtube-shorts-ohne-kamera',
  '/es/alternativa-capcut-videos-ia',
  '/es/alternativa-invideo-espanol',
  '/es/generador-cortometrajes-ia-guion',
  '/es/generador-reels-instagram-ia-faceless',
  '/es/generador-videos-historia-ia',
  '/es/generador-youtube-shorts-ia-sin-camara',
  '/fr/alternative-capcut-video-ia',
  '/fr/alternative-invideo-francais',
  '/fr/generateur-court-metrage-ia-script',
  '/fr/generateur-reels-instagram-ia-faceless',
  '/fr/generateur-video-explicative-ia-shorts',
  '/fr/generateur-youtube-shorts-ia-voix-francaise',
  '/fr/video-histoire-ia-faceless',
])

// Identificadores de clique que provam origem paga/afiliado mesmo sem utm.
const CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'ttclid', 'twclid', 'li_fat_id', 'ref']

function normalizedLandingPath(path: string | null | undefined): string {
  const raw = (path ?? '').trim().toLowerCase().split(/[?#]/)[0]
  if (!raw) return ''
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash
}

/** A rota é uma página de conteúdo/SEO (nunca a home nem tela do produto)? */
export function isContentLandingPath(path: string | null | undefined): boolean {
  const p = normalizedLandingPath(path)
  if (!p || p === '/') return false
  if (CONTENT_LANDING_CHILD_PREFIXES.some((prefix) => p.startsWith(prefix) && p.length > prefix.length)) return true
  if (LOCALIZED_CONTENT_LANDING_PATHS.has(p)) return true
  const first = p.split('/')[1] ?? ''
  return CONTENT_LANDING_SEGMENTS.has(first)
}

/** A query string carrega alguma pista de origem (utm_* ou id de clique)? */
function searchHasSourceSignal(search: string | null | undefined): boolean {
  const raw = (search ?? '').trim()
  if (!raw) return false
  let sp: URLSearchParams
  try {
    sp = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw)
  } catch {
    return true // query ilegível: não arrisca inventar origem
  }
  let signal = false
  sp.forEach((value, key) => {
    const k = key.trim().toLowerCase()
    if (!value.trim()) return
    if (k.startsWith('utm_') || CLICK_ID_KEYS.includes(k)) signal = true
  })
  return signal
}

/**
 * KINEO-ORIGEM-IA-LOJAS-1610 — pouso SEM referrer, SEM utm/click-id, direto
 * numa página de conteúdo → 'ai_assistant_likely'. Qualquer outra coisa → null
 * (quem chama mantém o que já sabia: origem real, ou "direto").
 */
export function inferAiAssistantLikely(input: {
  path: string | null | undefined
  rawReferrer: string | null | undefined
  search: string | null | undefined
}): typeof AI_ASSISTANT_LIKELY_SOURCE | null {
  if ((input.rawReferrer ?? '').trim() !== '') return null
  if (searchHasSourceSignal(input.search)) return null
  if (!isContentLandingPath(input.path)) return null
  return AI_ASSISTANT_LIKELY_SOURCE
}

/**
 * Classe de origem de UMA sessão de pouso (`landing_session_started`) para o
 * painel. Eventos novos já trazem `metadata.source`; os anteriores a 16/10
 * recebem a mesma regra aplicada em retrospecto (sem o referrer CRU, que o
 * evento antigo não guardava — por isso também é estimativa).
 */
export function landingSessionSourceClass(
  metadata: Record<string, unknown> | null | undefined,
  path: string | null | undefined,
): string {
  const m = metadata ?? {}
  const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim().toLowerCase() : null)
  const source = str(m.source)
  if (source) return sanitizeAcquisitionUtmSource(source) ?? 'direct'
  const referrerHost = str(m.referrer_host)
  if (referrerHost) return sanitizeAcquisitionUtmSource(referrerHost) ?? 'direct'
  const utm = str(m.utm_source)
  if (utm) return sanitizeAcquisitionUtmSource(utm) ?? 'direct'
  // Superfície interna sem origem = a pessoa já estava aqui; não é pouso de conteúdo "limpo".
  if (str(m.surface)) return 'direct'
  return isContentLandingPath(path) ? AI_ASSISTANT_LIKELY_SOURCE : 'direct'
}
