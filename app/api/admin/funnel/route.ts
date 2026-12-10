import { readAll } from '@/lib/supabase/readAll'
// Admin Funnel API — real-data growth dashboard.
//
// Everything here is computed from live tables plus verified Stripe state:
// auth.users + profiles + videos + events + click_events +
// checkout_abandoned + the Stripe API.
//
// #475 — extended the original Push #254 dashboard (realStats / rates /
// stripePayments — kept intact, the existing FunnelClient still consumes them)
// with COHORT analytics gated by ?days= : a visual funnel with per-step loss +
// biggest-leak detection, Revenue Leaks buckets, PQL Hot Leads, Source/UTM
// quality, Topic performance, Render health, and a tracking-health note.
// Returns { data: FunnelData, updatedAt }.

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { cachedAdminStripe } from '../_shared/stripeCache' // KINEO-ADMIN-RAPIDO-1710
import { stripe } from '@/lib/stripe'
import { INTERNAL_ACCOUNTS_LABEL, isInternalEmail } from '@/lib/internalAccounts'
import { acquisitionSource, AI_ASSISTANT_LIKELY_SOURCE, hasCorrectableSelfReferral, landingSessionSourceClass } from '@/lib/acquisitionSource'
import { ehPousoFrioCadastro } from '@/lib/pousoFrioCadastro' // KINEO-VISITA-REAL-1012 (módulo puro)
import { summarizeOrganicActions, uniqueOrganicActorCount } from '@/lib/organicFunnel'
import { isOrganicSignupAttribution } from '@/lib/growth/organicSignupTruth'
import {
  ACTIVATION_HANDOFF_SURFACE_VERSION,
  ONBOARDING_GOALS,
  ONBOARDING_GOAL_VARIANT,
  isOnboardingGoalId,
} from '@/lib/growth/onboardingGoals'
import { buildTrialPostVideoFunnel, type TrialPostVideoFunnel } from '@/lib/admin/trialPostVideoFunnel'
import { buildTrialBalanceBridgeFunnel, type TrialBalanceBridgeFunnel } from '@/lib/admin/trialBalanceBridgeFunnel'
import { buildChatGptQuickstartFunnel, type ChatGptQuickstartFunnel } from '@/lib/admin/chatgptQuickstartFunnel'
import { buildSourceConversionFunnel, type SourceConversionRow } from '@/lib/admin/sourceConversionFunnel'
import {
  B2B_LEAD_SOURCE,
  B2B_VOLUME_OPTIONS,
  readB2BVolumeStorageKey,
} from '@/lib/growth/b2bLead'
import { readCompanyOfferInbox } from '@/lib/growth/companyOfferInbox'
import Stripe from 'stripe'

export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const ADMIN_EMAILS = new Set([
  'josephsskaf@gmail.com',
  'josephskaf@hotmail.com',
])

export interface FunnelData {
  scopeLabel: string
  eventsAvailable: boolean
  period: string
  realStats: {
    totalUsers: number
    newThisWeek: number
    newThisMonth: number
    proUsers: number
    basicUsers: number
    starterUsers?: number
    unknownPaidUsers?: number
    freeUsers: number
    usersWithVideos: number
    totalVideos: number
    videosThisWeek: number
    paidNoCredits: number
  }
  rates: {
    signupToVideo: string
    signupToPaid: string
    videoToPaid: string
    basicToPro: string
  }
  stripePayments: {
    checkoutCreated: number
    checkoutCompleted: number
    checkoutAbandoned: number
    checkoutOpen: number
    conversionRate: string
    recentFailedPayments: number
  }
  counts: {
    homepage_view: number
    generate_page_view: number
    auth_callback_completed?: number
    auth_callback_failed?: number
    email_signup_completed?: number
    generate_arrived_server?: number
    generate_activation_auth_missing?: number
    analyze_idea_clicked: number
    video_generation_started: number
    video_generation_completed: number
    video_generation_failed: number
    pricing_view: number
    basic_checkout_clicked: number
    pro_checkout_clicked: number
    starter_checkout_clicked?: number
    agency_bulk_page_viewed?: number
    agency_margin_calculator_viewed?: number
    agency_margin_pack_selected?: number
    agency_bulk_pack_clicked?: number
    bulk_checkout_started?: number
    b2b_brief_viewed?: number
    b2b_brief_submitted?: number
    trust_page_viewed?: number
    trust_cta_clicked?: number
    checkout_attempted?: number
    checkout_attempted_raw?: number
    checkout_authenticated_attempted?: number
    checkout_auth_required?: number
    checkout_auth_required_raw?: number
    checkout_auth_page_view?: number
    checkout_auth_method_selected?: number
    checkout_auth_confirmation_required?: number
    checkout_auth_completed?: number
    checkout_auth_callback_completed?: number
    checkout_unidentified_requests?: number
    checkout_started?: number
    payment_success: number
    checkout_cancelled: number
  }
  b2bLeadInbox?: {
    total: number
    leads: Array<{
      email: string
      monthlyVolume: string
      createdAt: string | null
    }>
  }
  // ── #475 cohort analytics (gated by ?days=) ──────────────────────────────
  cohort: {
    signups: number
    createdVideo: number
    completedVideo: number
    checkoutClicked: number
    abandoned: number
    paid: number
  }
  funnelSteps: Array<{
    label: string
    count: number
    pctOfPrev: number
    pctOfSignups: number
    lossAbs: number
    lossPct: number
  }>
  biggestLeak: { label: string; stepLabel: string; lossPct: number; lossAbs: number } | null
  revenueLeaks: Array<{ label: string; count: number; action: string }>
  hotLeads: Array<{
    email: string
    score: number
    status: string
    videos: number
    checkoutClicked: boolean
    abandoned: boolean
    source: string
    country: string
  }>
  sourceQuality: Array<{
    source: string
    signups: number
    activated: number
    paid: number
    activationRate: string
    signupToPaid: string
  }>
  sourceConversion: {
    profilesAvailable: boolean
    videosAvailable: boolean
    checkoutAvailable: boolean
    paymentsAvailable: boolean
    rows: SourceConversionRow[]
  }
  acquisitionAttribution: {
    attributedSignups: number
    attributedActivated: number
    attributedPaid: number
    directOrUnknownSignups: number
    // KINEO-ORIGEM-IA-LOJAS-1610 — ESTIMATIVA, separada de "direto" e fora de "attributed".
    aiAssistantLikelySignups: number
    correctedSelfReferrals: number
    topSource: string | null
    topSourceSignups: number
  }
  // KINEO-ORIGEM-IA-LOJAS-1610 — sessões de pouso (landing_session_started) por classe de origem. ai_assistant_likely
  // é ESTIMATIVA (pouso sem referrer e sem utm direto em página de conteúdo; pode incluir favoritos/links copiados).
  landingSourceMix: {
    sessions: number
    // KINEO-ROBOS-0912 — pousos com is_bot=true deixados fora de `sessions` e das linhas.
    botSessions: number
    rows: Array<{ source: string; sessions: number; estimate: boolean }>
  }
  firstVideoOnboarding: {
    views: number
    primaryClicks: number
    skips: number
    dispatched: number
    completed: number
    failed: number
    goalRouterViews: number
    goalRouterClicks: number
    goalSelections: number
    goalRouterViewToClickRate: string
    aboveFoldViews: number
    aboveFoldClicks: number
    aboveFoldViewToClickRate: string
    goalBreakdown: Array<{
      id: string
      label: string
      clicks: number
      dispatched: number
      completed: number
    }>
    viewToClickRate: string
    clickToDispatchRate: string
    dispatchToCompleteRate: string
  }
  repeatCreatorOffer: {
    views: number
    clicks: number
    checkoutStarts: number
    activeSubscribers: number
    viewToClickRate: string
    clickToCheckoutRate: string
    checkoutToPaidRate: string
  }
  organicRecovery: {
    landingSessions: number
    ctaClicks: number
    landingVisitors: number
    handoffOpens: number
    intentActors: number
    signupHandoffViewers: number
    signupMethodSelectors: number
    ctaRate: string
    intentToHandoffRate: string
    handoffToMethodRate: string
    viralNowViews: number
    viralNowClicks: number
    viralNowViewToClickRate: string
    signups: number
    signupRate: string
    activated: number
    activationRate: string
    paid: number
    topLandingPages: Array<{ path: string; sessions: number }>
  }
  postVideoOffer: {
    offerViews: number
    watermarkedDownloads: number
    cleanExportClicks: number
    checkoutStarts: number
    payments: number
    viewToClickRate: string
    clickToCheckoutRate: string
    checkoutToPaidRate: string
  }
  trialPostVideoOffer: TrialPostVideoFunnel
  trialBalanceBridge: TrialBalanceBridgeFunnel
  chatGptQuickstart: ChatGptQuickstartFunnel & { eventsAvailable: boolean }
  planFitOffer: {
    eventsAvailable: boolean
    stripeAvailable: boolean
    exposedPeople: number
    selectedPeople: number
    checkoutPeople: number
    paidPeople: number
    exposureToSelectionRate: string
    selectionToCheckoutRate: string
    checkoutToPaidRate: string
  }
  exampleRemix: {
    eventsAvailable: boolean
    formViewers: number
    topicSubmitters: number
    attributedSignups: number
    completedCreators: number
    viewToSubmitRate: string
    submitToSignupRate: string
    signupToCompleteRate: string
  }
  creatorLoop: {
    completedVideos: number
    completedCreators: number
    deliveryPromptActors: number
    deliveryClickActors: number
    deliveryShareActors: number
    deliveryPromptToClickRate: string
    deliveryClickToShareRate: string
    deliveryPublicLandings: number
    deliveryPublicCtaClicks: number
    shareClicks: number
    shareUsers: number
    shareRate: string
    sharesCompleted: number
    publicVideoLandings: number
    publicVideoCtaClicks: number
    landingToCtaRate: string
    remixArrivals: number
    remixScripts: number
    remixSignupClicks: number
    ctaToRemixRate: string
    remixToScriptRate: string
    scriptToSignupClickRate: string
    referredSignups: number
    ctaToSignupRate: string
    qualifiedReferrals: number
    referredPaid: number
    signupToPaidRate: string
  }
  retentionLoop: {
    completedCreators: number
    oneAndDoneCreators: number
    repeatCreators: number
    secondVideoRate: string
    repeatWithin7dCreators: number
    laterDayReturnCreators: number
    laterDayReturnRate: string
    continuationClicks: number
    continuationLandings: number
    continuationStarts: number
    continuationCompletes: number
    clickToStartRate: string
    startToCompleteRate: string
  }
  topicPerformance: Array<{ topic: string; videos: number; users: number }>
  renderHealth: Array<{ engine: string; total: number; completed: number; failed: number; completionRate: string }>
  trackingHealth: { eventsTableMissing: boolean; note: string; lastVideoAt: string | null; lastClickAt: string | null; lastAbandonedAt: string | null }
}

function pct(num: number, denom: number): string {
  if (!denom || denom <= 0) return '—'
  const r = (num / denom) * 100
  if (!Number.isFinite(r)) return '—'
  return `${r.toFixed(1)}%`
}
function ratio(num: number, denom: number): number {
  if (!denom || denom <= 0) return 0
  const r = num / denom
  return Number.isFinite(r) ? r : 0
}
function maxIso(rows: Array<string | null | undefined>): string | null {
  let best: number | null = null
  let bestIso: string | null = null
  for (const iso of rows) {
    if (!iso) continue
    const t = new Date(iso).getTime()
    if (!Number.isFinite(t)) continue
    if (best === null || t > best) { best = t; bestIso = iso }
  }
  return bestIso
}

const ORGANIC_EXACT_PATHS = new Set([
  '/youtube-shorts-from-topic',
  '/cheapest-ai-shorts-maker',
  '/ai-shorts-without-filming',
  '/faceless-channel-ideas',
  '/free-ai-shorts-generator',
  '/faceless-video-generator',
  '/text-to-video-shorts',
  '/chatgpt-to-youtube-shorts',
  '/gerador-de-shorts-gratis',
  '/generador-de-shorts-gratis',
  '/from-saashub',
  '/free-ai-shorts',
  '/alternatives',
  '/free-script-generator',
  '/free-hook-generator',
  '/viral-score',
  '/viral-now',
  '/ai-avatar',
  '/facts',
  '/partners',
  '/pt',
])

function isOrganicLandingPath(path: string | null | undefined): path is string {
  if (!path) return false
  return ORGANIC_EXACT_PATHS.has(path) ||
    path.startsWith('/free-ai-shorts/') ||
    path.startsWith('/alternatives/') ||
    path.startsWith('/pt/')
}

type ProfileRow = {
  id: string; email: string | null; created_at: string | null; is_pro: boolean | null
  plan: string | null; stripe_subscription_id: string | null; stripe_customer_id: string | null
  video_credits: number | null; utm_source: string | null; signup_utm_source: string | null
  signup_utm_medium: string | null; signup_utm_campaign: string | null
  signup_referrer: string | null; signup_country: string | null
  referred_by: string | null; referral_reward_granted: boolean | null; referral_count: number | null
}
type VideoRow = { user_id: string | null; status: string | null; quality_mode: string | null; topic: string | null; niche: string | null; created_at: string | null }
type EventRow = {
  name: string
  user_id: string | null
  created_at: string | null
  session_id: string | null
  metadata: Record<string, unknown> | null
  path?: string | null
}

// KINEO-ROBOS-0912 — pouso etiquetado como robô pelo sink (/api/events): User-Agent de robô ou bot_reason do servidor.
function isBotLanding(event: Pick<EventRow, 'metadata' | 'path'>): boolean {
  const flag = event.metadata?.is_bot
  // KINEO-VISITA-REAL-1012 — o pouso frio no cadastro (sem origem, direto em /signup ou /login) também é robô, inclusive
  // nas linhas gravadas antes da etiqueta no sink.
  return flag === true || flag === 'true' || ehPousoFrioCadastro(event.path, event.metadata)
}

type PaidTier = 'starter' | 'basic' | 'pro' | 'unknown'

function normalizeTier(raw: unknown): PaidTier {
  const value = typeof raw === 'string' ? raw.toLowerCase().replace(/_trial$/, '') : ''
  if (value === 'starter') return 'starter'
  if (value === 'basic' || value === 'creator') return 'basic'
  if (value === 'pro' || value === 'studio') return 'pro'
  return 'unknown'
}

function sourceForProfile(profile: ProfileRow): string {
  return acquisitionSource({
    utmSource: profile.signup_utm_source,
    legacyUtmSource: profile.utm_source,
    referrer: profile.signup_referrer,
  })
}

function objectId(value: string | { id: string } | null): string | null {
  if (typeof value === 'string') return value
  return value?.id ?? null
}

// ═══ KINEO-ADMIN-RAPIDO-1710 — leituras pesadas do Funil, fora do GET ═══════════════════════════════════════════════
// Stripe: as mesmas três leituras de antes (sessions do período, todas as subscriptions, invoices 'uncollectible'), agora
// num cache curto de 10 min por instância (_shared/stripeCache). Cada lista é cacheada SEPARADA e só quando deu certo:
// uma lista que falhou continua "indisponível" nesta abertura e é tentada de novo na próxima — igual ao comportamento antigo.
type FunnelStripeBundle = {
  sessions: Stripe.Checkout.Session[]
  sessionsAvailable: boolean
  subscriptions: Stripe.Subscription[]
  subscriptionsAvailable: boolean
  uncollectibleInvoices: Stripe.Invoice[]
}

async function loadFunnelStripe(days: string, cohortCutoff: number): Promise<FunnelStripeBundle> {
  const out: FunnelStripeBundle = { sessions: [], sessionsAvailable: false, subscriptions: [], subscriptionsAvailable: false, uncollectibleInvoices: [] }
  if (!process.env.STRIPE_SECRET_KEY) return out
  const [sessions, subscriptions, invoices] = await Promise.all([
    cachedAdminStripe(`funnel:sessions:${days}`, async () => {
      const rows: Stripe.Checkout.Session[] = []
      let startingAfter: string | undefined
      for (let page = 0; page < 50; page++) {
        const params: Stripe.Checkout.SessionListParams = { limit: 100 }
        if (days !== 'all') params.created = { gte: Math.floor(cohortCutoff / 1000) }
        if (startingAfter) params.starting_after = startingAfter
        const batch = await stripe.checkout.sessions.list(params)
        rows.push(...batch.data)
        if (!batch.has_more || batch.data.length === 0) break
        startingAfter = batch.data[batch.data.length - 1].id
      }
      return rows
    }).catch((stripeErr) => {
      console.warn('[admin/funnel] Stripe sessions query failed:', stripeErr instanceof Error ? stripeErr.message : String(stripeErr))
      return null
    }),
    cachedAdminStripe('funnel:subscriptions:all', async () => {
      const rows: Stripe.Subscription[] = []
      let startingAfter: string | undefined
      for (let page = 0; page < 50; page++) {
        const batch = await stripe.subscriptions.list({ status: 'all', limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) })
        rows.push(...batch.data)
        if (!batch.has_more || batch.data.length === 0) break
        startingAfter = batch.data[batch.data.length - 1].id
      }
      return rows
    }).catch((stripeErr) => {
      console.warn('[admin/funnel] Stripe subscriptions query failed:', stripeErr instanceof Error ? stripeErr.message : String(stripeErr))
      return null
    }),
    cachedAdminStripe('funnel:invoices:uncollectible', async () => (await stripe.invoices.list({ limit: 100, status: 'uncollectible' })).data)
      .catch(() => null /* ignore, como antes */),
  ])
  if (sessions) { out.sessions = sessions; out.sessionsAvailable = true }
  if (subscriptions) { out.subscriptions = subscriptions; out.subscriptionsAvailable = true }
  if (invoices) out.uncollectibleInvoices = invoices
  return out
}

// Contagem por nome de evento. ANTES: 78 `count: 'exact'` (um por nome), cada um com `user_id NOT IN (internos)`.
// AGORA: UMA chamada agrupada (RPC admin_event_name_counts, supabase/migrations/20261017120000_admin_event_name_counts.sql),
// com a MESMA regra: nome na lista, created_at >= início do período, user_id nulo OU fora das contas internas.
// Enquanto o RPC não estiver aplicado no banco (precisa do "vai"), cai nas contagens exatas de antes — o número é o mesmo,
// só mais lento. Nome sem linha = 0, igual ao `count ?? 0` antigo.
async function countTrackedEvents(
  admin: SupabaseClient,
  names: string[],
  periodIso: string | null,
  internalIds: string[],
  externalEventFilter: string | null,
): Promise<Array<{ name: string; count: number }>> {
  try {
    const { data, error } = await admin.rpc('admin_event_name_counts', { p_names: names, p_since: periodIso, p_internal_ids: internalIds })
    if (!error && Array.isArray(data)) {
      const byName = new Map<string, number>()
      for (const row of data as Array<{ name: string | null; n: number | string | null }>) {
        if (row?.name) byName.set(row.name, Number(row.n ?? 0) || 0)
      }
      return names.map((name) => ({ name, count: byName.get(name) ?? 0 }))
    }
  } catch { /* RPC ausente ou fora do ar: volta às contagens exatas */ }
  return Promise.all(names.map(async (name) => {
    let query = admin.from('events').select('id', { head: true, count: 'exact' }).eq('name', name)
    if (periodIso) query = query.gte('created_at', periodIso)
    if (externalEventFilter) query = query.or(externalEventFilter)
    const result = await query
    return { name, count: result.error ? 0 : (result.count ?? 0) }
  }))
}

export async function GET(req: Request) {
  try {
    const cookieClient = createClient()
    const { data: { user } } = await cookieClient.auth.getUser()
    const email = user?.email?.toLowerCase() ?? ''
    if (!user || !ADMIN_EMAILS.has(email)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Service role not configured' }, { status: 500 })
    }
    const admin = createServiceClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { searchParams } = new URL(req.url)
    const daysParam = searchParams.get('days') ?? '30'
    const days = new Set(['1', '7', '14', '30', 'all']).has(daysParam) ? daysParam : '30'

    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000
    const cohortCutoff = days === 'all' ? 0 : now - Number(days) * 24 * 60 * 60 * 1000

    // ═══ KINEO-ADMIN-RAPIDO-1710 — FASE 1 EM PARALELO ═══════════════════════
    // Antes: auth → profiles → leads → videos → click_events → checkout_abandoned → sonda de events → … → Stripe, tudo em
    // SÉRIE (22–28 s medidos em 17/10). Nenhuma destas leituras depende da outra: os filtros de conta interna são aplicados
    // DEPOIS, em memória, exatamente como antes. A Stripe vem do cache curto (_shared/stripeCache, 10 min).
    // Leituras incompletas continuam lançando (readAll) — nada vira zero.
    const periodIsoForReads = days === 'all' ? null : new Date(cohortCutoff).toISOString()
    const [
      rawAuthUsers,
      profilesRead,
      leadsRead,
      companyRequests,
      videosRead,
      clicksRead,
      abandonedRead,
      eventsProbe,
      stripeBundle,
    ] = await Promise.all([
      // ── auth.users (all-time growth counters) ──────────────────────────────
      (async () => {
        const rows: User[] = []
        for (let page = 1; ; page++) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
          if (error) throw error
          const batch = data?.users ?? []
          rows.push(...batch)
          if (batch.length < 1000) break
        }
        return rows
      })(),
      readAll(() => admin
        .from('profiles')
        .select('id,email,created_at,is_pro,plan,stripe_subscription_id,stripe_customer_id,video_credits,utm_source,signup_utm_source,signup_utm_medium,signup_utm_campaign,signup_referrer,signup_country,referred_by,referral_reward_granted,referral_count'), { route: '/api/admin/funnel', table: 'profiles' }),
      readAll(() => {
        let query = admin
          .from('leads')
          .select('email,magnet,created_at')
          .eq('source', B2B_LEAD_SOURCE)
          .order('created_at', { ascending: false })
        if (periodIsoForReads) {
          query = query.gte('created_at', periodIsoForReads)
        }
        return query
      }, { route: '/api/admin/funnel', table: 'leads' }),
      readCompanyOfferInbox(admin, periodIsoForReads),
      readAll(() => admin
        .from('videos')
        .select('user_id,status,quality_mode,topic,niche,created_at'), { route: '/api/admin/funnel', table: 'videos' }),
      readAll(() => admin.from('click_events').select('user_id,created_at,plan'), { route: '/api/admin/funnel', table: 'click_events' }),
      readAll(() => admin.from('checkout_abandoned').select('user_id,expired_at,tier'), { route: '/api/admin/funnel', table: 'checkout_abandoned' }),
      // Sonda barata: só "a tabela responde?". A antiga era count:'exact' sobre os 218 mil eventos, a cada abertura.
      admin.from('events').select('id').limit(1),
      loadFunnelStripe(days, cohortCutoff),
    ])

    // ── profiles (plans + cohort) ──────────────────────────────────────────
    let allProfiles: ProfileRow[] = []
    let profilesAvailable = false
    try {
      const { data: profs, error: profilesError } = profilesRead
      if (!profilesError && Array.isArray(profs)) {
        allProfiles = profs as ProfileRow[]
        profilesAvailable = true
      }
    } catch (error) { throw error /* incomplete reads cannot become zero */ }

    // One shared exclusion list protects every metric below. Auth catches
    // internal accounts even when their profile e-mail is missing; profiles
    // catch legacy/test rows whose auth e-mail is unavailable.
    const internalUserIds = new Set<string>()
    for (const userRow of rawAuthUsers) {
      if (isInternalEmail(userRow.email)) internalUserIds.add(userRow.id)
    }
    for (const profile of allProfiles) {
      if (isInternalEmail(profile.email)) internalUserIds.add(profile.id)
    }
    const authUsers = rawAuthUsers.filter((userRow) => !internalUserIds.has(userRow.id))
    const externalProfiles = allProfiles.filter((profile) => !internalUserIds.has(profile.id))
    const externalKnownUserIds = new Set<string>([
      ...authUsers.map((userRow) => userRow.id),
      ...externalProfiles.map((profile) => profile.id),
    ])

    // One contact may have an agency brief and an independent offer request.
    // Count the contact once and keep both intents visible in the same inbox.
    let b2bLeadInbox: NonNullable<FunnelData['b2bLeadInbox']> = { total: 0, leads: [] }
    try {
      const { data: leadRows, error: leadError } = leadsRead // KINEO-ADMIN-RAPIDO-1710 — lida na fase 1
      if (leadError) throw leadError
      if (Array.isArray(leadRows)) {
        const externalLeads = leadRows.filter((row) => !isInternalEmail(row.email))
        b2bLeadInbox = {
          total: new Set([...externalLeads, ...companyRequests].map((row) => row.email.trim().toLowerCase())).size,
          leads: [...companyRequests, ...externalLeads.map((row) => {
            const volumeId = readB2BVolumeStorageKey(row.magnet)
            return {
              email: row.email,
              monthlyVolume: B2B_VOLUME_OPTIONS.find((option) => option.id === volumeId)?.label ?? 'Unknown volume',
              createdAt: row.created_at,
            }
          })].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
        }
      }
    } catch (error) {
      throw error // an unavailable inbox must not be reported as zero leads
    }

    let newThisWeek = 0, newThisMonth = 0
    for (const userRow of authUsers) {
      const t = userRow.created_at ? new Date(userRow.created_at).getTime() : 0
      if (t >= weekAgo) newThisWeek++
      if (t >= monthAgo) newThisMonth++
    }
    const totalUsers = authUsers.length

    // ── videos ──────────────────────────────────────────────────────────────
    let totalVideos = 0, videosThisWeek = 0
    const userWithVideoSet = new Set<string>()
    let allVideos: VideoRow[] = []
    let videosAvailable = false
    try {
      const { data: vids, error: videosError } = videosRead // KINEO-ADMIN-RAPIDO-1710 — lida na fase 1
      if (!videosError && Array.isArray(vids)) {
        videosAvailable = true
        allVideos = (vids as VideoRow[]).filter((row) => Boolean(row.user_id && externalKnownUserIds.has(row.user_id)))
        for (const row of allVideos) {
          totalVideos++
          if (row.user_id) userWithVideoSet.add(row.user_id)
          if (row.created_at && new Date(row.created_at).getTime() >= weekAgo) videosThisWeek++
        }
      }
    } catch (error) { throw error /* incomplete reads cannot become zero */ }
    const usersWithVideos = userWithVideoSet.size

    // ── click_events + checkout_abandoned (cohort signals) ──────────────────
    let allClicks: Array<{ user_id: string | null; created_at: string | null; plan: string | null }> = []
    let allAbandoned: Array<{ user_id: string | null; expired_at: string | null; tier: string | null }> = []
    let clickEventsAvailable = false
    try {
      const { data, error } = clicksRead // KINEO-ADMIN-RAPIDO-1710 — lida na fase 1
      if (!error && Array.isArray(data)) {
        clickEventsAvailable = true
        // Legacy one-time Starter Pack clicks had plan=null. Current recurring
        // Starter attempts are recorded server-side in public.events.
        allClicks = (data as typeof allClicks).filter((row) =>
          (!row.user_id || !internalUserIds.has(row.user_id)) &&
          (row.plan === 'basic' || row.plan === 'pro')
        )
      }
    } catch (error) { throw error /* incomplete reads cannot become zero */ }
    try {
      const { data } = abandonedRead // KINEO-ADMIN-RAPIDO-1710 — lida na fase 1
      if (Array.isArray(data)) {
        allAbandoned = (data as typeof allAbandoned).filter((row) =>
          (!row.user_id || !internalUserIds.has(row.user_id)) &&
          (row.tier === 'starter' || row.tier === 'basic' || row.tier === 'pro')
        )
      }
    } catch (error) { throw error /* incomplete reads cannot become zero */ }

    // public.events is live in production. Exact per-name counts avoid the
    // PostgREST 1,000-row response cap, while the smaller identity query is
    // used to join checkout/payment activity back to cohort users.
    const trackedEventNames = [
      'homepage_view', 'generate_page_view', 'analyze_idea_clicked',
      'landing_session_started', 'organic_handoff_opened', 'organic_cta_clicked', 'organic_topic_submitted',
      'organic_signup_handoff_viewed', 'organic_signup_method_selected', 'organic_signup_completed',
      'viral_now_viewed', 'viral_now_topic_clicked',
      'video_share_clicked', 'video_shared', 'video_share_channel_opened',
      'public_video_cta_clicked', 'public_video_remix_arrived',
      'public_video_remix_script_generated', 'public_video_remix_signup_clicked',
      'series_continue_clicked', 'series_continuation_landed',
      'auth_callback_completed', 'auth_callback_failed', 'email_signup_completed',
      'generate_arrived_server', 'generate_activation_auth_missing',
      'viral_onboarding_viewed', 'viral_onboarding_primary_clicked',
      'viral_onboarding_goal_selected', 'viral_onboarding_skipped', 'first_video_started_from_viral_onboarding',
      'first_video_generation_dispatched_from_viral_onboarding',
      'first_video_generation_completed_from_viral_onboarding',
      'first_video_generation_failed_from_viral_onboarding',
      'history_repeat_offer_viewed', 'history_repeat_offer_clicked',
      'history_first_video_offer_viewed', 'history_first_video_offer_clicked',
      'agency_bulk_page_viewed', 'agency_margin_calculator_viewed', 'agency_margin_pack_selected',
      'agency_bulk_pack_clicked', 'bulk_checkout_started',
      'b2b_brief_viewed', 'b2b_brief_submitted', 'b2b_brief_failed',
      'trust_page_viewed', 'trust_cta_clicked',
      'generate_started', 'video_generation_started',
      'generate_completed', 'video_generation_completed',
      'generate_failed', 'video_generation_failed',
      'pricing_view', 'basic_checkout_clicked', 'checkout_basic_click',
      'pro_checkout_clicked', 'checkout_pro_click', 'starter_checkout_clicked',
      'starter_pack_checkout_clicked', 'checkout_attempted', 'checkout_auth_required',
      'checkout_auth_page_view', 'checkout_auth_method_selected',
      'checkout_auth_confirmation_required', 'checkout_auth_completed',
      'checkout_started',
      'payment_success', 'checkout_cancelled', 'checkout_canceled',
      'plan_fit_impression', 'plan_fit_monthly_target_selected',
      'example_remix_form_viewed', 'example_remix_topic_submitted',
      'chatgpt_welcome_banner_shown', 'chatgpt_quickstart_selected', 'chatgpt_quickstart_studio_ready',
    ]
    const identityEventNames = [
      'basic_checkout_clicked', 'checkout_basic_click', 'pro_checkout_clicked',
      'checkout_pro_click', 'starter_checkout_clicked', 'starter_pack_checkout_clicked',
      'checkout_attempted', 'checkout_auth_required',
      'checkout_auth_page_view', 'checkout_auth_method_selected',
      'checkout_auth_confirmation_required', 'checkout_auth_completed',
      'auth_callback_completed', 'auth_callback_failed',
      'checkout_started', 'payment_success',
      'agency_bulk_page_viewed', 'agency_margin_calculator_viewed', 'agency_margin_pack_selected',
      'agency_bulk_pack_clicked', 'bulk_checkout_started',
      'b2b_brief_viewed', 'b2b_brief_submitted', 'b2b_brief_failed',
      'trust_page_viewed', 'trust_cta_clicked',
      'plan_fit_impression', 'plan_fit_monthly_target_selected',
      'example_remix_form_viewed', 'example_remix_topic_submitted',
    ]
    let eventsAvailable = false
    let planFitEventsAvailable = false
    let identityEventsAvailable = false
    let eventRows: EventRow[] = []
    let organicEventRows: EventRow[] = []
    let retentionEventRows: EventRow[] = []
    let retentionEventsAvailable = false
    let postVideoEventRows: EventRow[] = []
    const eventCounts = new Map<string, number>()
    try {
      // KINEO-ADMIN-RAPIDO-1710 — a sonda veio da fase 1 (sem count exact); as 5 leituras de events correm JUNTAS.
      eventsAvailable = !eventsProbe.error
      if (eventsAvailable) {
        const periodIso = days === 'all' ? null : new Date(cohortCutoff).toISOString()
        const externalEventFilter = internalUserIds.size > 0
          ? `user_id.is.null,user_id.not.in.(${Array.from(internalUserIds).join(',')})`
          : null
        const countResultsP = countTrackedEvents(admin, trackedEventNames, periodIso, Array.from(internalUserIds), externalEventFilter)
        const identitiesP = readAll(() => {
          let query = admin
            .from('events')
            .select('name,user_id,created_at,session_id,metadata')
            .in('name', identityEventNames)
            .order('created_at', { ascending: false })
          if (periodIso) query = query.gte('created_at', periodIso)
          if (externalEventFilter) query = query.or(externalEventFilter)
          return query
        }, { route: '/api/admin/funnel', table: 'events' })

        const postVideoEventsP = readAll(() => {
          let query = admin
            .from('events')
            .select('name,user_id,created_at,session_id,metadata,path')
            .in('name', [
              'post_video_offer_viewed', 'post_video_clean_export_clicked',
              'trial_post_video_offer_viewed', 'trial_post_video_offer_clicked',
              'trial_balance_bridge_viewed', 'trial_balance_bridge_clicked',
              'video_generation_completed',
              'video_downloaded',
              'checkout_started', 'payment_success',
            ])
            .order('created_at', { ascending: false })
          if (periodIso) query = query.gte('created_at', periodIso)
          if (externalEventFilter) query = query.or(externalEventFilter)
          return query
        }, { route: '/api/admin/funnel', table: 'events' })

        const organicEventsP = readAll(() => {
          let query = admin
            .from('events')
            .select('name,user_id,created_at,session_id,metadata,path')
            .in('name', [
              'landing_session_started', 'organic_handoff_opened', 'organic_cta_clicked', 'organic_topic_submitted',
              'organic_signup_handoff_viewed', 'organic_signup_method_selected', 'organic_signup_completed',
              'viral_now_viewed', 'viral_now_topic_clicked',
              'video_share_prompt_viewed', 'video_share_clicked', 'video_shared',
              'video_share_channel_opened', 'video_share_cancelled',
              'public_video_cta_clicked', 'public_video_remix_arrived',
              'public_video_remix_script_generated', 'public_video_remix_signup_clicked',
            ])
            .order('created_at', { ascending: false })
          if (periodIso) query = query.gte('created_at', periodIso)
          if (externalEventFilter) query = query.or(externalEventFilter)
          return query
        }, { route: '/api/admin/funnel', table: 'events' })

        const retentionEventsP = readAll(() => {
          let query = admin
            .from('events')
            .select('name,user_id,created_at,session_id,metadata,path')
            .in('name', [
              'series_continue_clicked', 'series_continuation_landed',
              'generate_started', 'generate_completed',
              'chatgpt_welcome_banner_shown', 'chatgpt_quickstart_selected', 'chatgpt_quickstart_studio_ready',
              'checkout_started', 'payment_success',
              'viral_onboarding_viewed', 'viral_onboarding_primary_clicked',
              'viral_onboarding_goal_selected', 'viral_onboarding_skipped', 'first_video_started_from_viral_onboarding',
              'first_video_generation_dispatched_from_viral_onboarding',
              'first_video_generation_completed_from_viral_onboarding',
              'first_video_generation_failed_from_viral_onboarding',
              'history_repeat_offer_viewed', 'history_repeat_offer_clicked',
              'history_first_video_offer_viewed', 'history_first_video_offer_clicked',
            ])
            .order('created_at', { ascending: false })
          if (periodIso) query = query.gte('created_at', periodIso)
          if (externalEventFilter) query = query.or(externalEventFilter)
          return query
        }, { route: '/api/admin/funnel', table: 'events' })

        const [countResults, identities, postVideoEvents, organicEvents, retentionEvents] = await Promise.all([
          countResultsP, identitiesP, postVideoEventsP, organicEventsP, retentionEventsP,
        ])
        for (const row of countResults) eventCounts.set(row.name, row.count)

        if (!identities.error && Array.isArray(identities.data)) {
          eventRows = (identities.data as unknown as EventRow[])
            .filter((row) => !row.user_id || !internalUserIds.has(row.user_id))
          planFitEventsAvailable = true
          identityEventsAvailable = true
        }

        if (!postVideoEvents.error && Array.isArray(postVideoEvents.data)) {
          postVideoEventRows = (postVideoEvents.data as unknown as EventRow[])
            .filter((row) => !row.user_id || !internalUserIds.has(row.user_id))
        }

        if (!organicEvents.error && Array.isArray(organicEvents.data)) {
          organicEventRows = (organicEvents.data as unknown as EventRow[])
            .filter((row) => !row.user_id || !internalUserIds.has(row.user_id))
        }

        if (!retentionEvents.error && Array.isArray(retentionEvents.data)) {
          retentionEventRows = (retentionEvents.data as unknown as EventRow[])
            .filter((row) => !row.user_id || !internalUserIds.has(row.user_id))
          retentionEventsAvailable = true
        }
      }
    } catch (error) {
      throw error // partial event windows must not become conversion metrics
    }

    // Checkout requests made without either an authenticated user or the
    // browser event-session cookie cannot be tied to a visitor. Public link
    // checkers and QA probes routinely hit every plan URL, so raw row counts
    // are useful as diagnostics but must never be presented as buyer actors.
    const checkoutActorKey = (event: EventRow): string | null => {
      if (event.user_id) return `user:${event.user_id}`
      if (event.session_id) return `session:${event.session_id}`
      return null
    }
    const uniqueCheckoutActors = (
      name: string,
      predicate?: (event: EventRow) => boolean,
    ): number => new Set(
      eventRows
        .filter((event) => event.name === name && (!predicate || predicate(event)))
        .map(checkoutActorKey)
        .filter((actor): actor is string => actor !== null)
    ).size
    const checkoutUnidentifiedRequests = eventRows.filter((event) =>
      event.name === 'checkout_auth_required' && checkoutActorKey(event) === null
    ).length
    const checkoutAuthCallbackCompleted = new Set(
      eventRows
        .filter((event) =>
          event.name === 'auth_callback_completed' && event.metadata?.is_checkout_destination === true
        )
        .map(checkoutActorKey)
        .filter((actor): actor is string => actor !== null)
    ).size

    const profileById = new Map(allProfiles.map((p) => [p.id, p]))
    const profileBySubscriptionId = new Map(
      allProfiles.filter((p) => p.stripe_subscription_id).map((p) => [p.stripe_subscription_id as string, p])
    )
    const profileByCustomerId = new Map(
      allProfiles.filter((p) => p.stripe_customer_id).map((p) => [p.stripe_customer_id as string, p])
    )

    // Stripe is the source of truth for current subscribers and completed
    // checkouts. A profile flag or a stored subscription id is never enough.
    // KINEO-ADMIN-RAPIDO-1710 — as três listas chegam da fase 1 (loadFunnelStripe, cache de 10 min por período).
    const stripeSessionsAvailable = stripeBundle.sessionsAvailable
    const stripeSubscriptionsAvailable = stripeBundle.subscriptionsAvailable
    const stripeSessions: Stripe.Checkout.Session[] = stripeBundle.sessions
    const stripeSubscriptions: Stripe.Subscription[] = stripeBundle.subscriptions
    const recentFailedInvoices: Stripe.Invoice[] = stripeBundle.uncollectibleInvoices.filter((inv) => inv.created * 1000 >= monthAgo)

    const userIdForSession = (session: Stripe.Checkout.Session): string | null => {
      const metadataId = session.metadata?.supabase_user_id
      if (metadataId && profileById.has(metadataId)) return metadataId
      const customerId = objectId(session.customer)
      return customerId ? profileByCustomerId.get(customerId)?.id ?? null : null
    }
    const externalSubscriptionSessions = stripeSessions.filter((session) => {
      if (session.mode !== 'subscription') return false
      const sessionUserId = userIdForSession(session)
      const sessionEmail = session.customer_details?.email || session.customer_email || null
      if (sessionUserId && internalUserIds.has(sessionUserId)) return false
      if (isInternalEmail(sessionEmail)) return false
      return Boolean(
        (sessionUserId && externalKnownUserIds.has(sessionUserId)) ||
        sessionEmail
      )
    })
    const recentFailedPayments = recentFailedInvoices.filter((invoice) => {
      const customerId = objectId(invoice.customer)
      const profile = customerId ? profileByCustomerId.get(customerId) : undefined
      const invoiceEmail = invoice.customer_email || profile?.email || null
      if (profile && internalUserIds.has(profile.id)) return false
      return !isInternalEmail(invoiceEmail)
    }).length

    const activeTierByUser = new Map<string, PaidTier>()
    const tierRank: Record<PaidTier, number> = { unknown: 0, starter: 1, basic: 2, pro: 3 }
    for (const subscription of stripeSubscriptions) {
      if (subscription.status !== 'active' && subscription.status !== 'trialing') continue
      const customerId = objectId(subscription.customer)
      const profile = profileBySubscriptionId.get(subscription.id) || (customerId ? profileByCustomerId.get(customerId) : undefined)
      const userId = subscription.metadata?.supabase_user_id || profile?.id || null
      if (!userId || !externalKnownUserIds.has(userId) || internalUserIds.has(userId)) continue
      const verifiedProfile = profileById.get(userId)
      if (isInternalEmail(verifiedProfile?.email)) continue
      const tier = normalizeTier(subscription.metadata?.tier || verifiedProfile?.plan || profile?.plan)
      const previous = activeTierByUser.get(userId)
      if (!previous || tierRank[tier] > tierRank[previous]) activeTierByUser.set(userId, tier)
    }
    const activePaidUserSet = new Set(activeTierByUser.keys())
    let starterUsers = 0, basicUsers = 0, proUsers = 0, unknownPaidUsers = 0, paidNoCredits = 0
    for (const [userId, tier] of activeTierByUser) {
      if (tier === 'starter') starterUsers++
      else if (tier === 'basic') basicUsers++
      else if (tier === 'pro') proUsers++
      else unknownPaidUsers++
      const profile = profileById.get(userId)
      if (!profile?.video_credits || profile.video_credits <= 0) paidNoCredits++
    }
    const paidUsers = activePaidUserSet.size
    const freeUsers = Math.max(0, totalUsers - paidUsers)
    const rates = {
      signupToVideo: pct(usersWithVideos, totalUsers),
      signupToPaid: pct(paidUsers, totalUsers),
      videoToPaid: pct(paidUsers, usersWithVideos),
      basicToPro: pct(proUsers, proUsers + basicUsers),
    }

    let checkoutCreated = 0, checkoutCompleted = 0, checkoutAbandoned = 0, checkoutOpen = 0
    for (const session of externalSubscriptionSessions) {
      checkoutCreated++
      if (session.status === 'complete') checkoutCompleted++
      else if (session.status === 'expired') checkoutAbandoned++
      else if (session.status === 'open') checkoutOpen++
    }
    const stripePayments = {
      checkoutCreated, checkoutCompleted, checkoutAbandoned, checkoutOpen,
      conversionRate: pct(checkoutCompleted, checkoutCompleted + checkoutAbandoned),
      recentFailedPayments,
    }

    // ── COHORT (signups in period, excluding admin/test) ────────────────────
    const cohort = externalProfiles.filter((p) => {
      if (days === 'all') return true
      const t = p.created_at ? new Date(p.created_at).getTime() : 0
      return t >= cohortCutoff
    })
    const cohortIds = new Set(cohort.map((p) => p.id))

    const videoCountByUser = new Map<string, number>()
    const completedByUser = new Map<string, number>()
    for (const v of allVideos) {
      if (!v.user_id || !cohortIds.has(v.user_id)) continue
      videoCountByUser.set(v.user_id, (videoCountByUser.get(v.user_id) ?? 0) + 1)
      if (v.status === 'completed') completedByUser.set(v.user_id, (completedByUser.get(v.user_id) ?? 0) + 1)
    }
    const clickUserSet = new Set<string>()
    for (const c of allClicks) if (c.user_id && cohortIds.has(c.user_id)) clickUserSet.add(c.user_id)
    const checkoutIntentEvents = new Set([
      'basic_checkout_clicked', 'checkout_basic_click', 'pro_checkout_clicked',
      'checkout_pro_click', 'starter_checkout_clicked', 'starter_pack_checkout_clicked',
      'checkout_attempted', 'checkout_auth_required', 'checkout_auth_page_view',
      'checkout_auth_method_selected', 'checkout_auth_confirmation_required',
      'checkout_auth_completed', 'checkout_started',
    ])
    for (const event of eventRows) {
      if (!checkoutIntentEvents.has(event.name)) continue
      if (event.user_id && cohortIds.has(event.user_id)) clickUserSet.add(event.user_id)
    }
    // A Stripe subscription session is authoritative proof that checkout was
    // reached even if the browser beacon was lost when the tab navigated away.
    for (const session of externalSubscriptionSessions) {
      const sessionUserId = userIdForSession(session)
      if (sessionUserId && cohortIds.has(sessionUserId)) clickUserSet.add(sessionUserId)
    }
    const abandonedUserSet = new Set<string>()
    for (const a of allAbandoned) if (a.user_id && cohortIds.has(a.user_id)) abandonedUserSet.add(a.user_id)
    const paidUserSet = new Set<string>()
    for (const id of activePaidUserSet) if (cohortIds.has(id)) paidUserSet.add(id)
    for (const event of eventRows) {
      if (event.name !== 'payment_success') continue
      const metadata = event.metadata ?? {}
      const isSubscription = metadata.checkout_mode === 'subscription' ||
        (typeof metadata.stripe_subscription_id === 'string' && metadata.stripe_subscription_id.length > 0) ||
        (typeof metadata.tier === 'string' && !metadata.pack && metadata.kind !== 'dfy') // KINEO-EMPRESAS-COCKPIT-2026-09-24: pedido Empresas não é assinatura
      if (!isSubscription) continue
      // KINEO-ADMIN-FONTE-UNICA-2026-09-08 — o $1 do trial é dinheiro, não pagante.
      if (metadata.card_trial === true || metadata.card_trial === 'true') continue
      const eventUserId = event.user_id || (typeof metadata.supabase_user_id === 'string' ? metadata.supabase_user_id : null)
      if (eventUserId && cohortIds.has(eventUserId)) paidUserSet.add(eventUserId)
    }
    for (const session of externalSubscriptionSessions) {
      if (session.status !== 'complete') continue
      if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') continue
      const sessionUserId = userIdForSession(session)
      if (sessionUserId && cohortIds.has(sessionUserId)) paidUserSet.add(sessionUserId)
    }
    // A verified payment necessarily reached checkout, even if an older
    // client-side click beacon was lost during navigation.
    for (const id of paidUserSet) clickUserSet.add(id)

    const signups = cohort.length
    let createdVideo = 0, completedVideo = 0
    for (const id of cohortIds) {
      if ((videoCountByUser.get(id) ?? 0) >= 1) createdVideo++
      if ((completedByUser.get(id) ?? 0) >= 1) completedVideo++
    }
    const checkoutClicked = clickUserSet.size
    const abandoned = abandonedUserSet.size
    const paidCohort = paidUserSet.size

    const stepDefs = [
      { label: 'Signup', count: signups },
      { label: 'Created Video', count: createdVideo },
      { label: 'Completed Video', count: completedVideo },
      { label: 'Checkout Clicked', count: checkoutClicked },
      { label: 'Paid', count: paidCohort },
    ]
    const funnelSteps = stepDefs.map((step, i) => {
      const prev = i === 0 ? step.count : stepDefs[i - 1].count
      const lossAbs = i === 0 ? 0 : Math.max(0, prev - step.count)
      return {
        label: step.label,
        count: step.count,
        pctOfPrev: i === 0 ? 1 : ratio(step.count, prev),
        pctOfSignups: ratio(step.count, signups),
        lossAbs,
        lossPct: i === 0 ? 0 : ratio(lossAbs, prev),
      }
    })
    let leakIdx = -1, leakPct = -1
    for (let i = 1; i < funnelSteps.length; i++) {
      if (funnelSteps[i].lossPct > leakPct) { leakPct = funnelSteps[i].lossPct; leakIdx = i }
    }
    const biggestLeak = leakIdx > 0 ? {
      label: `${funnelSteps[leakIdx - 1].label} → ${funnelSteps[leakIdx].label}`,
      stepLabel: funnelSteps[leakIdx].label,
      lossPct: funnelSteps[leakIdx].lossPct,
      lossAbs: funnelSteps[leakIdx].lossAbs,
    } : null

    let signedNoVideo = 0, createdNoCheckout = 0, clickedNotPaid = 0, abandonedNotPaid = 0, powerNotPaid = 0
    for (const id of cohortIds) {
      const vids = videoCountByUser.get(id) ?? 0
      const hasClick = clickUserSet.has(id)
      const isAban = abandonedUserSet.has(id)
      const paidU = paidUserSet.has(id)
      if (vids === 0) signedNoVideo++
      if (vids >= 1 && !hasClick && !paidU) createdNoCheckout++
      if (hasClick && !paidU) clickedNotPaid++
      if (isAban && !paidU) abandonedNotPaid++
      if (vids >= 2 && !paidU) powerNotPaid++
    }
    const revenueLeaks = [
      { label: 'Signed up, no video', count: signedNoVideo, action: 'Send activation email' },
      { label: 'Created video, no checkout click', count: createdNoCheckout, action: 'Show stronger post-video paywall' },
      { label: 'Checkout clicked, not paid', count: clickedNotPaid, action: 'Send transparent checkout recovery' },
      { label: 'Abandoned checkout, not paid', count: abandonedNotPaid, action: 'Send checkout recovery' },
      { label: 'Created 2+ videos, not paid', count: powerNotPaid, action: 'Manual founder message' },
    ]

    const classify = (s: number) => (s >= 100 ? 'Very Hot' : s >= 60 ? 'Hot' : s >= 30 ? 'Warm' : 'Cold')
    const hotLeads = cohort
      .filter((p) => !paidUserSet.has(p.id))
      .map((p) => {
        const vids = videoCountByUser.get(p.id) ?? 0
        const hasClick = clickUserSet.has(p.id)
        const isAban = abandonedUserSet.has(p.id)
        const score = 5 + (vids >= 1 ? 20 : 0) + (vids >= 2 ? 40 : 0) + (hasClick ? 30 : 0) + (isAban ? 50 : 0)
        return {
          email: p.email ?? '—', score, status: classify(score), videos: vids,
          checkoutClicked: hasClick, abandoned: isAban,
          source: sourceForProfile(p), country: p.signup_country || '—',
        }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 25)

    const srcMap = new Map<string, { source: string; signups: number; activated: number; paid: number }>()
    for (const p of cohort) {
      const src = sourceForProfile(p)
      let agg = srcMap.get(src)
      if (!agg) { agg = { source: src, signups: 0, activated: 0, paid: 0 }; srcMap.set(src, agg) }
      agg.signups++
      if ((videoCountByUser.get(p.id) ?? 0) >= 1) agg.activated++
      if (paidUserSet.has(p.id)) agg.paid++
    }
    const sourceQuality = Array.from(srcMap.values())
      .map((s) => ({ ...s, activationRate: pct(s.activated, s.signups), signupToPaid: pct(s.paid, s.signups) }))
      .sort((a, b) => b.signups - a.signups)
    const sourceConversion = {
      profilesAvailable,
      videosAvailable: profilesAvailable && videosAvailable,
      checkoutAvailable: profilesAvailable && videosAvailable &&
        (clickEventsAvailable || identityEventsAvailable || stripeSessionsAvailable),
      paymentsAvailable: profilesAvailable && videosAvailable &&
        (identityEventsAvailable || stripeSessionsAvailable || stripeSubscriptionsAvailable),
      rows: buildSourceConversionFunnel(
        cohort.map((profile) => ({ id: profile.id, source: sourceForProfile(profile) })),
        new Set(completedByUser.keys()),
        clickUserSet,
        paidUserSet,
      ),
    }
    // KINEO-ORIGEM-IA-LOJAS-1610 — a estimativa não entra em "attributed" (que é atestado) nem some dentro de "direto".
    const attributedSources = sourceQuality.filter((source) =>
      source.source !== 'direct' && source.source !== AI_ASSISTANT_LIKELY_SOURCE
    )
    const topAttributedSource = attributedSources[0] ?? null
    const acquisitionAttribution = {
      attributedSignups: attributedSources.reduce((sum, source) => sum + source.signups, 0),
      attributedActivated: attributedSources.reduce((sum, source) => sum + source.activated, 0),
      attributedPaid: attributedSources.reduce((sum, source) => sum + source.paid, 0),
      directOrUnknownSignups: sourceQuality.find((source) => source.source === 'direct')?.signups ?? 0,
      aiAssistantLikelySignups: sourceQuality.find((source) => source.source === AI_ASSISTANT_LIKELY_SOURCE)?.signups ?? 0,
      correctedSelfReferrals: cohort.filter((profile) => hasCorrectableSelfReferral(profile.signup_referrer)).length,
      topSource: topAttributedSource?.source ?? null,
      topSourceSignups: topAttributedSource?.signups ?? 0,
    }

    // KINEO-ORIGEM-IA-LOJAS-1610 — mistura de origem das SESSÕES de pouso (não pessoas). Evento novo traz metadata.source;
    // o antigo recebe a mesma regra em retrospecto (lib/acquisitionSource.ts, landingSessionSourceClass).
    // KINEO-ROBOS-0912 — só sessões HUMANAS: o pouso com is_bot=true (User-Agent de robô, ou o robô de navegador de
    // CN/SG/HK sem origem, bot_reason) sai da mistura e é contado à parte, para o rótulo dizer o que mede.
    const landingSourceCounts = new Map<string, number>()
    let landingSessionsTotal = 0
    let landingBotSessions = 0
    for (const event of organicEventRows) {
      if (event.name !== 'landing_session_started') continue
      if (isBotLanding(event)) { landingBotSessions += 1; continue }
      landingSessionsTotal += 1
      const cls = landingSessionSourceClass(event.metadata, event.path)
      landingSourceCounts.set(cls, (landingSourceCounts.get(cls) ?? 0) + 1)
    }
    const landingSourceMix = {
      sessions: landingSessionsTotal,
      botSessions: landingBotSessions,
      rows: Array.from(landingSourceCounts.entries())
        .map(([source, sessions]) => ({ source, sessions, estimate: source === AI_ASSISTANT_LIKELY_SOURCE }))
        .sort((a, b) => b.sessions - a.sessions || a.source.localeCompare(b.source)),
    }

    const organicLandingRows = organicEventRows.filter((event) =>
      event.name === 'landing_session_started' && isOrganicLandingPath(event.path) && !isBotLanding(event) // KINEO-ROBOS-0912
    )
    // A rolagem até o formulário mede interesse (`organic_handoff_opened`); o
    // submit mede intenção. São ações diferentes e cada numerador conta
    // PESSOAS, não linhas. O helper também ignora o espelho legado emitido pelo
    // TopicGeneratorForm, impedindo uma pessoa de virar duas conversões.
    const organicActions = summarizeOrganicActions(organicEventRows)
    const organicLandingVisitors = uniqueOrganicActorCount(organicLandingRows)
    const viralNowEventRows = organicEventRows.filter((event) => {
      const campaign = event.metadata?.campaign
      return typeof campaign === 'string' && campaign.toLowerCase() === 'push39_viral_now'
    })
    const uniqueViralNowActors = (name: 'viral_now_viewed' | 'viral_now_topic_clicked'): number => {
      const rows = viralNowEventRows.filter((event) => event.name === name)
      return new Set(rows.map((event, index) =>
        event.user_id || event.session_id || `${event.created_at ?? 'unknown'}:${index}`
      )).size
    }
    const viralNowViews = uniqueViralNowActors('viral_now_viewed')
    const viralNowClicks = uniqueViralNowActors('viral_now_topic_clicked')
    const organicPageMap = new Map<string, EventRow[]>()
    for (const event of organicLandingRows) {
      const path = event.path as string
      const rows = organicPageMap.get(path) ?? []
      rows.push(event)
      organicPageMap.set(path, rows)
    }
    const organicCohort = cohort.filter((profile) => {
      return isOrganicSignupAttribution({
        campaign: profile.signup_utm_campaign,
        source: profile.signup_utm_source ?? profile.utm_source,
        medium: profile.signup_utm_medium,
      })
    })
    const organicActivated = organicCohort.filter((profile) => (videoCountByUser.get(profile.id) ?? 0) >= 1).length
    const organicPaid = organicCohort.filter((profile) => paidUserSet.has(profile.id)).length
    const organicRecovery = {
      // Legacy aliases remain for older dashboard clients, but now carry the
      // corrected unique-person counts.
      landingSessions: organicLandingVisitors,
      ctaClicks: organicActions.intentActors,
      landingVisitors: organicLandingVisitors,
      handoffOpens: organicActions.handoffOpenActors,
      intentActors: organicActions.intentActors,
      signupHandoffViewers: organicActions.signupHandoffActors,
      signupMethodSelectors: organicActions.signupMethodActors,
      ctaRate: pct(organicActions.intentActors, organicLandingVisitors),
      intentToHandoffRate: pct(organicActions.signupHandoffActors, organicActions.intentActors),
      handoffToMethodRate: pct(organicActions.signupMethodActors, organicActions.signupHandoffActors),
      viralNowViews,
      viralNowClicks,
      viralNowViewToClickRate: pct(viralNowClicks, viralNowViews),
      signups: organicCohort.length,
      signupRate: pct(organicCohort.length, organicActions.intentActors),
      activated: organicActivated,
      activationRate: pct(organicActivated, organicCohort.length),
      paid: organicPaid,
      topLandingPages: Array.from(organicPageMap.entries())
        .map(([path, rows]) => ({ path, sessions: uniqueOrganicActorCount(rows) }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 10),
    }

    // PUSH #27 — unique authenticated actors through the compact first-video
    // handoff. User id wins; session id is the anonymous-safe fallback. A
    // generated fallback key keeps rows measurable if an older beacon lacks
    // both without joining on prompt, email or other personal data.
    const onboardingActorKey = (event: EventRow, index: number): string =>
      event.user_id || event.session_id || `${event.created_at ?? 'unknown'}:${index}`
    const onboardingRows = retentionEventRows.filter((event) =>
      event.metadata?.version === 'push27_single_choice'
    )
    const uniqueOnboardingActors = (name: string): number => {
      const rows = onboardingRows.filter((event) => event.name === name)
      return new Set(rows.map(onboardingActorKey)).size
    }
    const uniqueGoalRouterActors = (name: string, goalId?: string): number => {
      const rows = onboardingRows.filter((event) =>
        event.name === name &&
        event.metadata?.variant === ONBOARDING_GOAL_VARIANT &&
        (!goalId || (isOnboardingGoalId(event.metadata?.selected_goal) && event.metadata?.selected_goal === goalId))
      )
      return new Set(rows.map(onboardingActorKey)).size
    }
    const goalRouterViews = uniqueGoalRouterActors('viral_onboarding_viewed')
    const goalRouterClicks = uniqueGoalRouterActors('viral_onboarding_primary_clicked')
    const uniqueAboveFoldActors = (name: string): number => {
      const rows = onboardingRows.filter((event) =>
        event.name === name &&
        event.metadata?.surface_version === ACTIVATION_HANDOFF_SURFACE_VERSION
      )
      return new Set(rows.map(onboardingActorKey)).size
    }
    const aboveFoldViews = uniqueAboveFoldActors('viral_onboarding_viewed')
    const aboveFoldClicks = uniqueAboveFoldActors('viral_onboarding_primary_clicked')
    const firstVideoOnboarding = {
      views: uniqueOnboardingActors('viral_onboarding_viewed'),
      primaryClicks: uniqueOnboardingActors('viral_onboarding_primary_clicked'),
      skips: uniqueOnboardingActors('viral_onboarding_skipped'),
      dispatched: uniqueOnboardingActors('first_video_generation_dispatched_from_viral_onboarding'),
      completed: uniqueOnboardingActors('first_video_generation_completed_from_viral_onboarding'),
      failed: uniqueOnboardingActors('first_video_generation_failed_from_viral_onboarding'),
      goalRouterViews,
      goalRouterClicks,
      goalSelections: uniqueGoalRouterActors('viral_onboarding_goal_selected'),
      goalRouterViewToClickRate: pct(goalRouterClicks, goalRouterViews),
      aboveFoldViews,
      aboveFoldClicks,
      aboveFoldViewToClickRate: pct(aboveFoldClicks, aboveFoldViews),
      goalBreakdown: ONBOARDING_GOALS.map((goal) => ({
        id: goal.id,
        label: goal.shortLabel,
        clicks: uniqueGoalRouterActors('viral_onboarding_primary_clicked', goal.id),
        dispatched: uniqueGoalRouterActors('first_video_generation_dispatched_from_viral_onboarding', goal.id),
        completed: uniqueGoalRouterActors('first_video_generation_completed_from_viral_onboarding', goal.id),
      })),
      viewToClickRate: pct(
        uniqueOnboardingActors('viral_onboarding_primary_clicked'),
        uniqueOnboardingActors('viral_onboarding_viewed'),
      ),
      clickToDispatchRate: pct(
        uniqueOnboardingActors('first_video_generation_dispatched_from_viral_onboarding'),
        uniqueOnboardingActors('viral_onboarding_primary_clicked'),
      ),
      dispatchToCompleteRate: pct(
        uniqueOnboardingActors('first_video_generation_completed_from_viral_onboarding'),
        uniqueOnboardingActors('first_video_generation_dispatched_from_viral_onboarding'),
      ),
    }

    // PUSH #28 — monetization at the point where a free user has already
    // completed at least two videos. The browser event and server checkout
    // share the authenticated user id (or the browser session as fallback),
    // so a generic checkout elsewhere is never credited to this offer.
    const repeatOfferVersionRows = retentionEventRows.filter((event) =>
      event.metadata?.version === 'push28_repeat_creator'
    )
    const repeatActorKey = (event: EventRow, index = 0): string =>
      event.user_id || event.session_id || `${event.created_at ?? 'unknown'}:${index}`
    const repeatOfferViewRows = repeatOfferVersionRows.filter((event) =>
      event.name === 'history_repeat_offer_viewed'
    )
    const repeatOfferClickRows = repeatOfferVersionRows.filter((event) =>
      event.name === 'history_repeat_offer_clicked' && event.metadata?.source === 'history_repeat_offer'
    )
    const repeatOfferViewActors = new Set(
      repeatOfferViewRows.map((event, index) => repeatActorKey(event, index))
    )
    const repeatOfferClickActors = new Set(
      repeatOfferClickRows.map((event, index) => repeatActorKey(event, index))
    )
    const firstRepeatClickAt = new Map<string, number>()
    for (const [index, event] of repeatOfferClickRows.entries()) {
      const actor = repeatActorKey(event, index)
      const at = event.created_at ? new Date(event.created_at).getTime() : 0
      const prior = firstRepeatClickAt.get(actor)
      if (prior === undefined || at < prior) firstRepeatClickAt.set(actor, at)
    }
    const repeatCheckoutActors = new Set<string>()
    for (const [index, event] of eventRows.entries()) {
      if (event.name !== 'checkout_started') continue
      const actor = repeatActorKey(event, index)
      const clickedAt = firstRepeatClickAt.get(actor)
      if (clickedAt === undefined) continue
      const checkoutAt = event.created_at ? new Date(event.created_at).getTime() : 0
      // The click beacon and checkout request are concurrent. Stripe can win
      // that race by a few milliseconds, so tolerate a two-minute ordering
      // skew while still requiring the same authenticated actor/session.
      if (checkoutAt >= clickedAt - 2 * 60 * 1000) repeatCheckoutActors.add(actor)
    }
    const repeatClickedUserIds = new Set(
      repeatOfferClickRows
        .map((event) => event.user_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
    const repeatActiveSubscribers = Array.from(repeatClickedUserIds)
      .filter((userId) => activePaidUserSet.has(userId)).length
    const repeatCreatorOffer = {
      views: repeatOfferViewActors.size,
      clicks: repeatOfferClickActors.size,
      checkoutStarts: repeatCheckoutActors.size,
      activeSubscribers: repeatActiveSubscribers,
      viewToClickRate: pct(repeatOfferClickActors.size, repeatOfferViewActors.size),
      clickToCheckoutRate: pct(repeatCheckoutActors.size, repeatOfferClickActors.size),
      checkoutToPaidRate: pct(repeatActiveSubscribers, repeatCheckoutActors.size),
    }

    // PUSH #25 — the export decision directly below a finished free video.
    // A browser impression is counted only after the card is actually visible;
    // checkout and payment remain server/Stripe-authoritative. Session and
    // Stripe IDs connect the payment even when an older webhook lacks the new
    // explicit checkout_origin metadata.
    const postVideoOfferViewRows = postVideoEventRows.filter((event) => event.name === 'post_video_offer_viewed')
    const postVideoWatermarkedDownloadRows = postVideoEventRows.filter((event) =>
      event.name === 'video_downloaded' && event.metadata?.export_type === 'watermarked'
    )
    const postVideoCleanClickRows = postVideoEventRows.filter((event) => event.name === 'post_video_clean_export_clicked')
    const postVideoCheckoutRows = postVideoEventRows.filter((event) =>
      event.name === 'checkout_started' && (
        event.metadata?.checkout_origin === 'post_video_clean_export' ||
        event.metadata?.return_to === 'watermark_moment'
      )
    )
    const postVideoStripeSessionIds = new Set(
      postVideoCheckoutRows
        .map((event) => event.metadata?.stripe_session_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
    const postVideoBrowserSessionIds = new Set(
      postVideoCheckoutRows
        .map((event) => event.session_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
    const postVideoPaymentRows = postVideoEventRows.filter((event) => {
      if (event.name !== 'payment_success') return false
      if (event.metadata?.checkout_origin === 'post_video_clean_export') return true
      const stripeSessionId = event.metadata?.stripe_session_id
      if (typeof stripeSessionId === 'string' && postVideoStripeSessionIds.has(stripeSessionId)) return true
      return typeof event.session_id === 'string' && postVideoBrowserSessionIds.has(event.session_id)
    })
    const postVideoOffer = {
      offerViews: postVideoOfferViewRows.length,
      watermarkedDownloads: postVideoWatermarkedDownloadRows.length,
      cleanExportClicks: postVideoCleanClickRows.length,
      checkoutStarts: postVideoCheckoutRows.length,
      payments: postVideoPaymentRows.length,
      viewToClickRate: pct(postVideoCleanClickRows.length, postVideoOfferViewRows.length),
      clickToCheckoutRate: pct(postVideoCheckoutRows.length, postVideoCleanClickRows.length),
      checkoutToPaidRate: pct(postVideoPaymentRows.length, postVideoCheckoutRows.length),
    }

    // The recurring trial offer is a different commercial surface from the
    // one-time clean-export card above. Attribution is person-level and causal:
    // the same actor must view, click, reach checkout, then pay in that order.
    const profileSourceByUserId = new Map(
      externalProfiles.map((profile) => [profile.id, sourceForProfile(profile)]),
    )
    const trialPostVideoOffer = buildTrialPostVideoFunnel(postVideoEventRows, profileSourceByUserId)
    const trialBalanceBridge = buildTrialBalanceBridgeFunnel(postVideoEventRows)

    // ChatGPT Quick-start v1 — strict actor/time ordering prevents an old
    // generation or unrelated purchase from being credited to a new choice.
    const chatGptQuickstart = {
      ...buildChatGptQuickstartFunnel(retentionEventRows),
      eventsAvailable: retentionEventsAvailable,
    }

    // A2 Plan Fit — people, not event rows. Checkout and payment are counted
    // only from server/Stripe-authoritative rows carrying the verified origin.
    const planFitPeople = (name: string) => new Set(
      eventRows
        .filter((event) => event.name === name)
        .map((event) => event.user_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    )
    const planFitImpressed = planFitPeople('plan_fit_impression')
    const planFitSelected = planFitPeople('plan_fit_monthly_target_selected')
    const planFitStripeSessions = externalSubscriptionSessions.filter(
      (session) => session.metadata?.checkout_origin === 'plan_fit_first_delivery',
    )
    const planFitCheckout = new Set<string>()
    const planFitPaid = new Set<string>()
    for (const session of planFitStripeSessions) {
      const userId = userIdForSession(session)
      if (!userId) continue
      // Verified Stripe metadata is stronger than a best-effort browser
      // beacon. A Plan Fit checkout proves that cadence was selected even if
      // the selection event was dropped or fell outside the 5k event window.
      planFitSelected.add(userId)
      planFitCheckout.add(userId)
      if (session.status === 'complete' && (
        session.payment_status === 'paid' || session.payment_status === 'no_payment_required'
      )) {
        planFitPaid.add(userId)
      }
    }
    // A cadence click or verified checkout is itself proof that the card was
    // visible. This keeps all stages nested without depending on beacon order.
    const planFitExposed = new Set([...planFitImpressed, ...planFitSelected])
    const planFitOffer = {
      eventsAvailable: planFitEventsAvailable,
      stripeAvailable: stripeSessionsAvailable,
      exposedPeople: planFitExposed.size,
      selectedPeople: planFitSelected.size,
      checkoutPeople: planFitCheckout.size,
      paidPeople: planFitPaid.size,
      exposureToSelectionRate: planFitEventsAvailable ? pct(planFitSelected.size, planFitExposed.size) : '—',
      selectionToCheckoutRate: planFitEventsAvailable && stripeSessionsAvailable ? pct(planFitCheckout.size, planFitSelected.size) : '—',
      checkoutToPaidRate: stripeSessionsAvailable ? pct(planFitPaid.size, planFitCheckout.size) : '—',
    }

    // Example Remix v1 — a proof page now asks for the visitor's own topic.
    // Every browser stage is a unique identifiable actor, while signup and
    // completion come from profiles/videos so a remount cannot inflate them.
    const exampleRemixPeople = (name: string) => new Set(
      eventRows
        .filter((event) =>
          event.name === name && event.metadata?.version === 'example_remix_v1'
        )
        .map(checkoutActorKey)
        .filter((actor): actor is string => actor !== null),
    )
    const exampleRemixViewers = exampleRemixPeople('example_remix_form_viewed')
    const exampleRemixSubmitters = exampleRemixPeople('example_remix_topic_submitted')
    const exampleRemixSignupIds = new Set(
      externalProfiles
        .filter((profile) =>
          profile.signup_utm_source?.trim().toLowerCase() === 'example_watch' &&
          profile.signup_utm_campaign?.trim().toLowerCase() === 'example_remix_v1' &&
          (days === 'all' || (
            Boolean(profile.created_at) &&
            new Date(profile.created_at as string).getTime() >= cohortCutoff
          ))
        )
        .map((profile) => profile.id),
    )
    const exampleRemixCompletedIds = new Set(
      allVideos
        .filter((video) =>
          video.status === 'completed' &&
          Boolean(video.user_id && exampleRemixSignupIds.has(video.user_id))
        )
        .map((video) => video.user_id)
        .filter((id): id is string => Boolean(id)),
    )
    const exampleRemix = {
      eventsAvailable: planFitEventsAvailable,
      formViewers: exampleRemixViewers.size,
      topicSubmitters: exampleRemixSubmitters.size,
      attributedSignups: exampleRemixSignupIds.size,
      completedCreators: exampleRemixCompletedIds.size,
      viewToSubmitRate: planFitEventsAvailable ? pct(exampleRemixSubmitters.size, exampleRemixViewers.size) : '—',
      submitToSignupRate: planFitEventsAvailable ? pct(exampleRemixSignupIds.size, exampleRemixSubmitters.size) : '—',
      signupToCompleteRate: pct(exampleRemixCompletedIds.size, exampleRemixSignupIds.size),
    }

    // PUSH #23 — creator distribution loop. A completed video only becomes an
    // acquisition asset when the creator shares its public page, a visitor
    // clicks the CTA, signs up and eventually pays. Every stage is measured
    // independently so a zero can be acted on instead of hidden in "referrals".
    const periodVideos = allVideos.filter((video) => {
      if (days === 'all') return true
      const createdAt = video.created_at ? new Date(video.created_at).getTime() : 0
      return createdAt >= cohortCutoff
    })
    const completedPeriodVideos = periodVideos.filter((video) => video.status === 'completed')
    const completedCreatorIds = new Set(
      completedPeriodVideos.map((video) => video.user_id).filter((id): id is string => Boolean(id))
    )
    const creatorShareClickRows = organicEventRows.filter((event) => event.name === 'video_share_clicked')
    const creatorSharedRows = organicEventRows.filter((event) => event.name === 'video_shared')
    const creatorShareUserIds = new Set<string>()
    for (const event of creatorSharedRows) {
      if (event.user_id && completedCreatorIds.has(event.user_id)) {
        creatorShareUserIds.add(event.user_id)
      }
    }
    const publicVideoLandingRows = organicEventRows.filter((event) =>
      event.name === 'landing_session_started' && Boolean(event.path?.startsWith('/v/'))
    )
    const publicVideoCtaRows = organicEventRows.filter((event) => event.name === 'public_video_cta_clicked')
    const publicVideoRemixArrivalRows = organicEventRows.filter((event) => event.name === 'public_video_remix_arrived')
    const publicVideoRemixScriptRows = organicEventRows.filter((event) => event.name === 'public_video_remix_script_generated')
    const publicVideoRemixSignupRows = organicEventRows.filter((event) => event.name === 'public_video_remix_signup_clicked')
    // Public acquisition is anonymous until signup. Count one browser actor,
    // not raw rows: retries, React remounts and multiple CTA placements must
    // not make one person look like several prospects.
    const publicVideoLandingActors = uniqueOrganicActorCount(publicVideoLandingRows)
    const publicVideoCtaActors = uniqueOrganicActorCount(publicVideoCtaRows)
    const publicVideoRemixArrivalActors = uniqueOrganicActorCount(publicVideoRemixArrivalRows)
    const publicVideoRemixScriptActors = uniqueOrganicActorCount(publicVideoRemixScriptRows)
    const publicVideoRemixSignupActors = uniqueOrganicActorCount(publicVideoRemixSignupRows)
    const deliveryRows = organicEventRows.filter((event) =>
      event.metadata?.version === 'push29_share_delivery' ||
      event.metadata?.utm_content === 'push29_share_delivery'
    )
    const deliveryActorKey = (event: EventRow, index: number): string =>
      event.user_id || event.session_id || `${event.created_at ?? 'unknown'}:${index}`
    const deliveryActors = (name: string): Set<string> => new Set(
      deliveryRows
        .filter((event) => event.name === name)
        .map((event, index) => deliveryActorKey(event, index))
    )
    const deliveryPromptActors = deliveryActors('video_share_prompt_viewed')
    const deliveryClickActors = deliveryActors('video_share_clicked')
    const deliveryShareActors = new Set([
      ...deliveryActors('video_shared'),
      ...deliveryActors('video_share_channel_opened'),
    ])
    const deliveryPublicLandings = deliveryRows.filter((event) =>
      event.name === 'landing_session_started' && Boolean(event.path?.startsWith('/v/'))
    ).length
    const deliveryPublicCtaClicks = deliveryRows.filter((event) =>
      event.name === 'public_video_cta_clicked'
    ).length
    const referredProfiles = cohort.filter((profile) => {
      const source = (profile.signup_utm_source || '').trim().toLowerCase()
      const campaign = (profile.signup_utm_campaign || '').trim().toLowerCase()
      return Boolean(profile.referred_by) ||
        source === 'kineo_user' || source === 'public_video' ||
        campaign === 'referral' || campaign === 'make_one_like_this'
    })
    const qualifiedReferrals = referredProfiles.filter((profile) => profile.referral_reward_granted === true).length
    const referredPaid = referredProfiles.filter((profile) => paidUserSet.has(profile.id)).length
    const creatorLoop = {
      completedVideos: completedPeriodVideos.length,
      completedCreators: completedCreatorIds.size,
      deliveryPromptActors: deliveryPromptActors.size,
      deliveryClickActors: deliveryClickActors.size,
      deliveryShareActors: deliveryShareActors.size,
      deliveryPromptToClickRate: pct(deliveryClickActors.size, deliveryPromptActors.size),
      deliveryClickToShareRate: pct(deliveryShareActors.size, deliveryClickActors.size),
      deliveryPublicLandings,
      deliveryPublicCtaClicks,
      shareClicks: creatorShareClickRows.length,
      shareUsers: creatorShareUserIds.size,
      shareRate: pct(creatorShareUserIds.size, completedCreatorIds.size),
      sharesCompleted: creatorSharedRows.length,
      publicVideoLandings: publicVideoLandingActors,
      publicVideoCtaClicks: publicVideoCtaActors,
      landingToCtaRate: pct(publicVideoCtaActors, publicVideoLandingActors),
      remixArrivals: publicVideoRemixArrivalActors,
      remixScripts: publicVideoRemixScriptActors,
      remixSignupClicks: publicVideoRemixSignupActors,
      ctaToRemixRate: pct(publicVideoRemixArrivalActors, publicVideoCtaActors),
      remixToScriptRate: pct(publicVideoRemixScriptActors, publicVideoRemixArrivalActors),
      scriptToSignupClickRate: pct(publicVideoRemixSignupActors, publicVideoRemixScriptActors),
      referredSignups: referredProfiles.length,
      ctaToSignupRate: pct(referredProfiles.length, publicVideoRemixSignupActors || publicVideoCtaActors),
      qualifiedReferrals,
      referredPaid,
      signupToPaidRate: pct(referredPaid, referredProfiles.length),
    }

    // PUSH #24 — second-video and later-day retention. The selected period is
    // applied to completed-video activity so this answers whether creators who
    // produced value in the window repeated it, independent of signup date.
    const completedTimesByCreator = new Map<string, number[]>()
    for (const video of completedPeriodVideos) {
      if (!video.user_id || !video.created_at) continue
      const timestamp = new Date(video.created_at).getTime()
      if (!Number.isFinite(timestamp)) continue
      const times = completedTimesByCreator.get(video.user_id) ?? []
      times.push(timestamp)
      completedTimesByCreator.set(video.user_id, times)
    }
    let repeatCreators = 0
    let repeatWithin7dCreators = 0
    let laterDayReturnCreators = 0
    for (const times of completedTimesByCreator.values()) {
      times.sort((a, b) => a - b)
      if (times.length < 2) continue
      repeatCreators++
      if (times[1] - times[0] <= 7 * 24 * 60 * 60 * 1000) repeatWithin7dCreators++
      const firstDay = new Date(times[0]).toISOString().slice(0, 10)
      const returnedLaterDay = times.slice(1).some((timestamp) => {
        const within7d = timestamp - times[0] <= 7 * 24 * 60 * 60 * 1000
        return within7d && new Date(timestamp).toISOString().slice(0, 10) !== firstDay
      })
      if (returnedLaterDay) laterDayReturnCreators++
    }
    const continuationClicks = retentionEventRows.filter((event) => event.name === 'series_continue_clicked').length
    const continuationLandings = retentionEventRows.filter((event) => event.name === 'series_continuation_landed').length
    const continuationStarts = retentionEventRows.filter((event) =>
      event.name === 'generate_started' && event.metadata?.series_continuation === true
    ).length
    const continuationCompletes = retentionEventRows.filter((event) =>
      event.name === 'generate_completed' && event.metadata?.series_continuation === true
    ).length
    const retentionLoop = {
      completedCreators: completedTimesByCreator.size,
      oneAndDoneCreators: Math.max(0, completedTimesByCreator.size - repeatCreators),
      repeatCreators,
      secondVideoRate: pct(repeatCreators, completedTimesByCreator.size),
      repeatWithin7dCreators,
      laterDayReturnCreators,
      laterDayReturnRate: pct(laterDayReturnCreators, completedTimesByCreator.size),
      continuationClicks,
      continuationLandings,
      continuationStarts,
      continuationCompletes,
      clickToStartRate: pct(continuationStarts, continuationClicks),
      startToCompleteRate: pct(continuationCompletes, continuationStarts),
    }

    const topicMap = new Map<string, { topic: string; videos: number; users: Set<string> }>()
    for (const v of allVideos) {
      if (!v.user_id || !cohortIds.has(v.user_id)) continue
      const topic = v.topic || v.niche || '—'
      let agg = topicMap.get(topic)
      if (!agg) { agg = { topic, videos: 0, users: new Set() }; topicMap.set(topic, agg) }
      agg.videos++; agg.users.add(v.user_id)
    }
    const topicPerformance = Array.from(topicMap.values())
      .map((t) => ({ topic: t.topic, videos: t.videos, users: t.users.size }))
      .sort((a, b) => b.videos - a.videos)
      .slice(0, 15)

    const engMap = new Map<string, { engine: string; total: number; completed: number; failed: number }>()
    for (const v of allVideos) {
      if (!v.user_id || !cohortIds.has(v.user_id)) continue
      const engine = v.quality_mode || 'fast'
      let agg = engMap.get(engine)
      if (!agg) { agg = { engine, total: 0, completed: 0, failed: 0 }; engMap.set(engine, agg) }
      agg.total++
      if (v.status === 'completed') { agg.completed++ } else { agg.failed++ }
    }
    const renderHealth = Array.from(engMap.values())
      .map((e) => ({ ...e, completionRate: pct(e.completed, e.total) }))
      .sort((a, b) => b.total - a.total)

    const trackingHealth = {
      eventsTableMissing: !eventsAvailable,
      note: eventsAvailable
        ? (stripeSubscriptionsAvailable
            ? 'Events are live; subscriber counts are verified against active/trialing Stripe subscriptions.'
            : 'Events are live, but Stripe subscription verification is temporarily unavailable.')
        : 'public.events could not be queried; granular event counts are temporarily unavailable.',
      lastVideoAt: maxIso(allVideos.map((v) => v.created_at)),
      lastClickAt: maxIso([...allClicks.map((c) => c.created_at), ...eventRows.map((event) => event.created_at)]),
      lastAbandonedAt: maxIso(allAbandoned.map((a) => a.expired_at)),
    }

    // Stripe checkout funnel is already range-filtered by the selected period.
    const data: FunnelData = {
      scopeLabel: INTERNAL_ACCOUNTS_LABEL,
      eventsAvailable,
      period: days,
      realStats: { totalUsers, newThisWeek, newThisMonth, proUsers, basicUsers, starterUsers, unknownPaidUsers, freeUsers, usersWithVideos, totalVideos, videosThisWeek, paidNoCredits },
      rates,
      stripePayments,
      counts: {
        homepage_view: eventCounts.get('homepage_view') ?? 0,
        generate_page_view: eventCounts.get('generate_page_view') ?? 0,
        auth_callback_completed: eventCounts.get('auth_callback_completed') ?? 0,
        auth_callback_failed: eventCounts.get('auth_callback_failed') ?? 0,
        email_signup_completed: eventCounts.get('email_signup_completed') ?? 0,
        generate_arrived_server: eventCounts.get('generate_arrived_server') ?? 0,
        generate_activation_auth_missing: eventCounts.get('generate_activation_auth_missing') ?? 0,
        analyze_idea_clicked: eventCounts.get('analyze_idea_clicked') ?? 0,
        // Both aliases are emitted together today; max avoids double-counting
        // while retaining history from either instrumentation generation.
        video_generation_started: Math.max(eventCounts.get('generate_started') ?? 0, eventCounts.get('video_generation_started') ?? 0),
        video_generation_completed: Math.max(eventCounts.get('generate_completed') ?? 0, eventCounts.get('video_generation_completed') ?? 0),
        video_generation_failed: Math.max(eventCounts.get('generate_failed') ?? 0, eventCounts.get('video_generation_failed') ?? 0),
        pricing_view: eventCounts.get('pricing_view') ?? 0,
        basic_checkout_clicked: (eventCounts.get('basic_checkout_clicked') ?? 0) + (eventCounts.get('checkout_basic_click') ?? 0),
        pro_checkout_clicked: (eventCounts.get('pro_checkout_clicked') ?? 0) + (eventCounts.get('checkout_pro_click') ?? 0),
        starter_checkout_clicked: (eventCounts.get('starter_checkout_clicked') ?? 0) + (eventCounts.get('starter_pack_checkout_clicked') ?? 0),
        // B2B pack stages count identifiable people/sessions, never raw event
        // rows. A reload or a second click cannot masquerade as another buyer.
        agency_bulk_page_viewed: uniqueCheckoutActors('agency_bulk_page_viewed'),
        agency_margin_calculator_viewed: uniqueCheckoutActors('agency_margin_calculator_viewed'),
        agency_margin_pack_selected: uniqueCheckoutActors('agency_margin_pack_selected'),
        agency_bulk_pack_clicked: uniqueCheckoutActors('agency_bulk_pack_clicked'),
        bulk_checkout_started: uniqueCheckoutActors('bulk_checkout_started'),
        b2b_brief_viewed: uniqueCheckoutActors('b2b_brief_viewed'),
        b2b_brief_submitted: uniqueCheckoutActors('b2b_brief_submitted'),
        // Trust stages count identifiable people/sessions. A reload is not a
        // second prospect, and destination stays in event metadata.
        trust_page_viewed: uniqueCheckoutActors('trust_page_viewed'),
        trust_cta_clicked: uniqueCheckoutActors('trust_cta_clicked'),
        // Buyer-intent stages are unique identifiable actors. Keep raw totals
        // alongside them so crawler/QA pressure remains visible but cannot be
        // mistaken for human checkout abandonment.
        checkout_attempted: uniqueCheckoutActors('checkout_attempted'),
        checkout_attempted_raw: eventCounts.get('checkout_attempted') ?? 0,
        checkout_authenticated_attempted: uniqueCheckoutActors(
          'checkout_attempted',
          (event) => Boolean(event.user_id),
        ),
        checkout_auth_required: uniqueCheckoutActors('checkout_auth_required'),
        checkout_auth_required_raw: eventCounts.get('checkout_auth_required') ?? 0,
        checkout_auth_page_view: uniqueCheckoutActors('checkout_auth_page_view'),
        checkout_auth_method_selected: uniqueCheckoutActors('checkout_auth_method_selected'),
        checkout_auth_confirmation_required: uniqueCheckoutActors('checkout_auth_confirmation_required'),
        checkout_auth_completed: uniqueCheckoutActors('checkout_auth_completed'),
        checkout_auth_callback_completed: checkoutAuthCallbackCompleted,
        checkout_unidentified_requests: checkoutUnidentifiedRequests,
        checkout_started: uniqueCheckoutActors('checkout_started'),
        payment_success: stripeSessionsAvailable ? checkoutCompleted : (eventCounts.get('payment_success') ?? 0),
        checkout_cancelled: (eventCounts.get('checkout_cancelled') ?? 0) + (eventCounts.get('checkout_canceled') ?? 0),
      },
      b2bLeadInbox,
      cohort: { signups, createdVideo, completedVideo, checkoutClicked, abandoned, paid: paidCohort },
      funnelSteps, biggestLeak, revenueLeaks, hotLeads, sourceQuality, sourceConversion, acquisitionAttribution, landingSourceMix, firstVideoOnboarding, repeatCreatorOffer, organicRecovery, postVideoOffer, trialPostVideoOffer, trialBalanceBridge, planFitOffer, chatGptQuickstart, exampleRemix, creatorLoop, retentionLoop, topicPerformance, renderHealth, trackingHealth,
    }

    return NextResponse.json({ data, updatedAt: new Date().toISOString() })
  } catch (err) {
    console.error('[admin/funnel] unexpected:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
