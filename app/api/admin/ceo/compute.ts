// KINEO-ADMIN-CEO-2026-08-03 — the CEO screen's data layer, in ONE place.
//
// Before this file the exact same ~150 lines lived twice (app/api/admin/ceo/
// route.ts for polling + app/(dashboard)/admin/ceo/page.tsx for the SSR seed)
// and had already drifted apart. Now the route, the /admin/ceo page and the
// new /admin home all call computeCeoData().
//
// WHAT CHANGED vs the old copies (all bugs, all confirmed against prod):
//   1. MRR was proUsers*9.90 + basicUsers*4.90. Neither price exists: 'basic'
//      is Creator at $24.90 and 'pro' is Studio at $37.90 ($4.90 is the one-off
//      first-month pack). Starter and Autopilot customers counted as $0.
//      Now every plan is priced from lib/pricing via _shared/mrr.
//   2. Nothing excluded internal accounts, so the founder's own autopilot_trial
//      and his family's test subscriptions showed up as revenue. Now every
//      aggregate runs on external profiles only (lib/internalAccounts).
//   3. The base table was auth.admin.listUsers({ perPage: 1000 }) — a hard cap
//      one bad week away from truncating. profiles has email + plan +
//      created_at + stripe_customer_id in one paged read.
//   4. Added the 7d/30d/all-time acquisition funnel the founder asked for
//      (signed up → first video → opened checkout → paid) and the
//      stripe_customer_id leak, which is the loudest number on the panel.

import { stripe } from '@/lib/stripe'
import { INTERNAL_ACCOUNTS_LABEL, isInternalEmail } from '@/lib/internalAccounts'
import { fetchAllRows, serviceClient } from '../_shared/db'
import { readAll } from '@/lib/supabase/readAll' // KINEO-ADMIN-3-FILTROS-0112
import { cachedAdminStripe } from '../_shared/stripeCache' // KINEO-ADMIN-RAPIDO-1710 — sessions da Stripe com cache de 10 min
// KINEO-CORTESIA-2026-10-03 — cortesia do admin entra com o plano real (free): fora de pagante e MRR.
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'
// KINEO-ADMIN-3-FILTROS-0112 — o card de 3 colunas acima do MRR (ativação 24 h, nota do 1º filme, 1º filme → pagante).
import { firstPaidSubscriptions } from '@/lib/admin/fluxoPaisComprador'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'
import { calcularTresFiltros, type NotaTF, type TresFiltros } from '@/lib/admin/tresFiltros0112'
import {
  formatUsd,
  isPaidPlan,
  isPayingPlan,
  mrrForPlan,
  stripeMrrUsd,
  pct,
  planAccent,
  planBase,
  planLabel,
  type PlanBase,
  // KINEO-MRR-PRECO-PAGO-2026-09-28 — o MRR é o que cada assinante PAGA (última fatura), não a tabela.
  MRR_PAID_EVENT_NAMES,
  paidMonthlyUsdByUser,
  paidMrrSourceLabel,
  subscriberMrr,
  type PaidAmountEvent,
} from '../_shared/mrr'

const DAY_MS = 24 * 60 * 60 * 1000

// ── shapes ──────────────────────────────────────────────────────────────────

export interface FunnelStep {
  label: string
  hint: string
  count: number
  /** % of the previous step. Can exceed 100% — see note in FunnelWindow. */
  pctOfPrev: string
  /** % of the cohort's signups (the top of the funnel). */
  pctOfTop: string
  dropAbs: number
}

export interface FunnelWindow {
  key: '7d' | '30d' | 'all'
  label: string
  signups: number
  steps: FunnelStep[]
  /** Bought without ever generating a video — sold by the landing page, not the product. */
  paidWithoutVideo: number
}

export interface PlanRevenueRow {
  base: PlanBase
  label: string
  count: number
  priceUsd: number
  mrrUsd: number
  accent: string
}

export interface CeoData {
  generatedAt: string
  scopeLabel: string
  internalExcluded: number

  // ── Revenue (official metric: ACTIVE PAID PLAN — docs/METAS.md) ──────────
  mrr: number
  mrrLabel: string
  arpu: number | null
  payingActive: number
  mrrByPlan: PlanRevenueRow[]
  /** KINEO-MRR-PRECO-PAGO-2026-09-28 — o mesmo grupo no preço de tabela de hoje ("se todos pagassem o preço novo"). */
  mrrTableUsd: number
  /** "11 pagantes · 2 por fatura · 8 por checkout · 1 pela tabela (sem valor pago conhecido)". */
  mrrSourceLabel: string
  /** Conferência ao vivo (preço da assinatura na Stripe); null quando a Stripe não responde. */
  mrrStripeUsd: number | null
  mrrFromTable: number
  stripeCheck: { checkedAt:string; covered:number; overdue:number; overdueUsd:number } | null
  /** Legacy field kept so nothing that already reads CeoData breaks. */
  paidTotal: number
  proUsers: number
  basicUsers: number
  starterUsers: number
  autopilotUsers: number
  /** Ever paid at least once, refunds included. Vanity metric — shown small. */
  hasPaidEver: number

  // ── Growth ───────────────────────────────────────────────────────────────
  totalUsers: number
  signupsToday: number
  signupsThisWeek: number
  signupsThisMonth: number

  // ── Activation ───────────────────────────────────────────────────────────
  newUsersThisWeek: number
  newActivatedThisWeek: number
  activationRateWeek: string
  videosToday: number
  videosThisWeek: number
  signupToPaidRate: string
  signupToVideoRate: string

  // ── Funnel (7d / 30d / all-time) ─────────────────────────────────────────
  funnels: FunnelWindow[]

  // ── The leak: Stripe customer created, still not paying ──────────────────
  checkoutLeak: {
    /** Contas com stripe_customer_id. NÃO é "abriu checkout" — ver o comentário
     *  em torno do cálculo. É o universo de quem tem cadastro no Stripe. */
    openedCheckout: number
    stuckFree: number
    payingActive: number
    conversion: string
    /** KINEO-PAINEL-VERDADE-2026-08-27 — pessoas que REALMENTE dispararam
     *  `checkout_started` alguma vez. Esta é a base honesta da taxa de
     *  fechamento; `openedCheckout` nunca foi. */
    reachedCheckout: number
    /** Quantas delas pagam hoje. */
    reachedCheckoutPaid: number
    /** reachedCheckoutPaid / reachedCheckout. */
    realConversion: string
  }

  // ── At-risk paid users (credits ≤ 2) ─────────────────────────────────────
  atRiskCount: number
  atRiskUsers: Array<{ email: string; plan: string; credits: number }>

  // ── Abandoned Stripe checkouts (hot leads — full table at /admin/leads) ──
  abandonedCount: number
  abandonedLeads: Array<{ email: string; plan: string | null; abandonedAt: string; daysAgo: number }>
  checkoutCreated: number
  checkoutCompleted: number
  checkoutAbandoned: number
  checkoutConversionRate: string

  /** KINEO-ADMIN-3-FILTROS-0112 — card de 3 colunas acima do MRR na tela inicial do /admin (definições em lib/admin/tresFiltros0112). */
  tresFiltros: TresFiltros
}

// ── row types ───────────────────────────────────────────────────────────────

interface ProfileRow {
  plan_expires_at: string | null
  id: string
  email: string | null
  plan: string | null
  created_at: string | null
  stripe_customer_id: string | null
  video_credits: number | null
  has_paid: boolean | null
}

interface VideoRow {
  user_id: string | null
  created_at: string | null
  // KINEO-ADMIN-3-FILTROS-0112 — status, tipo e link para o card de 3 filtros (1º filme concluído e a nota dele).
  status: string | null
  quality_mode: string | null
  video_url: string | null
}

// ── funnel ──────────────────────────────────────────────────────────────────

const WINDOWS: Array<{ key: FunnelWindow['key']; label: string; days: number | null }> = [
  { key: '7d', label: 'Last 7 days', days: 7 },
  { key: '30d', label: 'Last 30 days', days: 30 },
  { key: 'all', label: 'All time', days: null },
]

function buildFunnel(
  key: FunnelWindow['key'],
  label: string,
  cohort: ProfileRow[],
  usersWithVideo: Set<string>,
): FunnelWindow {
  const signups = cohort.length
  const madeVideo = cohort.filter((p) => usersWithVideo.has(p.id)).length
  // "Opened checkout" = has a stripe_customer_id. Stripe only creates one when
  // the user actually reaches the payment page, so this is the cleanest
  // server-side proof of intent we have — no client event can be blocked away.
  const openedCheckout = cohort.filter((p) => p.stripe_customer_id).length
  const paid = cohort.filter((p) => isPaidPlan(p.plan)).length

  const raw: Array<{ label: string; hint: string; count: number }> = [
    { label: 'Signed up', hint: 'created an account', count: signups },
    { label: 'Generated 1st video', hint: '≥ 1 video ever', count: madeVideo },
    { label: 'Opened checkout', hint: 'has a Stripe customer', count: openedCheckout },
    { label: 'Bought', hint: 'active paid plan', count: paid },
  ]

  const steps: FunnelStep[] = raw.map((s, i) => {
    const prev = i === 0 ? s.count : raw[i - 1].count
    return {
      label: s.label,
      hint: s.hint,
      count: s.count,
      pctOfPrev: i === 0 ? '100%' : pct(s.count, prev),
      pctOfTop: pct(s.count, signups),
      dropAbs: i === 0 ? 0 : Math.max(0, prev - s.count),
    }
  })

  return {
    key,
    label,
    signups,
    steps,
    paidWithoutVideo: cohort.filter((p) => isPaidPlan(p.plan) && !usersWithVideo.has(p.id)).length,
  }
}

// ── main ────────────────────────────────────────────────────────────────────

// ═══ KINEO-ADMIN-RAPIDO-1710 — a Visão geral sem fila ═══════════════════════════════════════════════════════════════
// Antes (9–12,5 s medidos em 17/10): leituras do banco → Stripe retrieve UM POR UM → checkout_started → até 1000 sessions
// da Stripe, em SÉRIE, refeito a cada 60 s. Agora: banco + checkout_started + sessions (cache de 10 min) numa onda só;
// o MRR ao vivo da Stripe em lotes paralelos (_shared/mrr, cache de 5 min). A RÉGUA do MRR não mudou: o laço abaixo
// continua somando subscriberMrr(paidMonthlyUsdByUser) de _shared/mrr, linha por linha como antes.
//
// computeCeoDataCached: a rota /api/admin/ceo (polling da Visão geral e a tela /admin/leads) reaproveita o último
// cálculo se ele tiver menos de CEO_DATA_TTL_MS; a página /admin (SSR) sempre calcula de novo e deixa o resultado aqui.
export const CEO_DATA_TTL_MS = 45_000
let ceoMemo: { at: number; data: CeoData } | null = null
let ceoInflight: Promise<CeoData | null> | null = null

export async function computeCeoDataCached(maxAgeMs: number = CEO_DATA_TTL_MS): Promise<CeoData | null> {
  if (ceoMemo && Date.now() - ceoMemo.at < maxAgeMs) return ceoMemo.data
  if (ceoInflight) return ceoInflight
  ceoInflight = computeCeoData().finally(() => { ceoInflight = null })
  return ceoInflight
}

type CompactSession = { email: string; status: string | null; expires_at: number; plan: string | null }

/** Até MAX_SESSOES sessions da Stripe, enxutas (só o que o card usa). Lança se a Stripe falhar — o chamador trata. */
async function loadCheckoutSessionsCompact(): Promise<CompactSession[]> {
  return cachedAdminStripe('ceo:checkout-sessions:1000', async () => {
    const out: CompactSession[] = []
    const MAX_SESSOES = 1000
    let lidas = 0
    await stripe.checkout.sessions.list({ limit: 100 }).autoPagingEach((s) => {
      if (++lidas > MAX_SESSOES) return false
      out.push({ email: (s.customer_details?.email ?? '').toLowerCase(), status: s.status ?? null, expires_at: s.expires_at, plan: (s.metadata?.plan ?? null) as string | null })
    })
    return out
  })
}

export async function computeCeoData(): Promise<CeoData | null> {
  const admin = serviceClient()
  if (!admin) return null

  // A Stripe começa JÁ, em paralelo com o banco; um erro dela não derruba a tela (vira null, como antes virava 0).
  const sessionsP: Promise<CompactSession[] | null> = process.env.STRIPE_SECRET_KEY
    ? loadCheckoutSessionsCompact().catch((e) => {
        console.warn('[admin/ceo] Stripe query failed:', e instanceof Error ? e.message : String(e))
        return null
      })
    : Promise.resolve(null)

  const [profilesRaw, videos, paidEvents, courtesy, checkoutEvents, compactSessions, filmNotes] = await Promise.all([
    fetchAllRows<ProfileRow>(admin, 'profiles', 'id, email, plan, plan_expires_at, created_at, stripe_customer_id, stripe_subscription_id, video_credits, has_paid', undefined, '/api/admin/ceo'
    ),
    fetchAllRows<VideoRow>(admin, 'videos', 'user_id, created_at, status, quality_mode, video_url', undefined, '/api/admin/ceo'),
    // KINEO-MRR-PRECO-PAGO-2026-09-28 — os eventos com valor pago de assinatura (checkout + faturas).
    fetchAllRows<PaidAmountEvent>(admin, 'events', 'id, user_id, name, created_at, metadata', {
      column: 'name',
      values: [...MRR_PAID_EVENT_NAMES],
    }, '/api/admin/ceo'),
    loadActiveCourtesyGrants(admin, '/api/admin/ceo'),
    // KINEO-PAINEL-VERDADE-2026-08-27 — `checkout_started` é o fato (explicação completa no card do vazamento, abaixo).
    fetchAllRows<{ user_id: string | null }>(admin, 'events', 'id, user_id', { column: 'name', values: ['checkout_started'] }, '/api/admin/ceo'),
    sessionsP,
    // KINEO-ADMIN-3-FILTROS-0112 — notas do revisor, só filme (a tabela é pequena; a régua de fonte fica em calcularTresFiltros).
    readAll<NotaTF>(() => admin.from('film_review_notes').select('link, nota, produto, fonte, updated_at').eq('produto', 'filme') as never, { route: '/api/admin/ceo', table: 'film_review_notes', key: 'link' }).then((r) => r.data ?? []),
  ])
  const confirmedFirstPayments = firstPaidSubscriptions(paidEvents.flatMap(e =>
    e.user_id && e.created_at ? [{user_id:e.user_id, name:e.name, created_at:e.created_at, metadata:e.metadata ?? null}] : []
  )).map(e => ({ user_id:e.user_id, created_at:e.created_at, name:'payment_success' }))
  const profiles = maskCourtesyPlans(profilesRaw, courtesy)
  if (profiles.length === 0) return null
  const paidByUser = paidMonthlyUsdByUser(paidEvents)

  // Internal accounts (founder + family + test) are excluded from EVERY
  // aggregate. They are 5 of the 6 non-free plans in prod — leaving them in
  // multiplies MRR by ~7x.
  const external = profiles.filter((p) => !isInternalEmail(p.email))
  const internalExcluded = profiles.length - external.length
  const externalIds = new Set(external.map((p) => p.id))

  const now = Date.now()
  const todayAgo = now - DAY_MS
  const weekAgo = now - 7 * DAY_MS
  const monthAgo = now - 30 * DAY_MS

  // ── videos ────────────────────────────────────────────────────────────────
  const usersWithVideo = new Set<string>()
  let videosToday = 0
  let videosThisWeek = 0
  for (const v of videos) {
    if (!v.user_id || !externalIds.has(v.user_id)) continue
    usersWithVideo.add(v.user_id)
    const t = v.created_at ? new Date(v.created_at).getTime() : 0
    if (t >= todayAgo) videosToday += 1
    if (t >= weekAgo) videosThisWeek += 1
  }

  // ── revenue ───────────────────────────────────────────────────────────────
  const byPlan = new Map<PlanBase, PlanRevenueRow>()
  let mrr = 0
  let mrrTableUsd = 0
  let payingActive = 0
  let hasPaidEver = 0
  const mrrSources = { counted: 0, fromInvoice: 0, fromCheckout: 0, fromTable: 0 }
  const atRiskUsers: CeoData['atRiskUsers'] = []

  const currentSubscriber = (p: ProfileRow) => isPayingPlan(p.plan) &&
    !p.plan?.trim().toLowerCase().endsWith('_pilot') && (!p.plan_expires_at || Date.parse(p.plan_expires_at) > now)
  for (const p of external) {
    if (p.has_paid) hasPaidEver += 1
    if (!currentSubscriber(p)) continue // KINEO-ADMIN-FONTE-UNICA: trial de $1 não é pagante
    payingActive += 1
    // KINEO-MRR-PRECO-PAGO-2026-09-28 — o que ESTA pessoa paga (última fatura);
    // a tabela só quando não há valor conhecido, e isso vai contado no rótulo.
    const sub = subscriberMrr(p.plan, paidByUser.get(p.id))
    const price = sub.usd
    mrr += price
    mrrTableUsd += sub.tableUsd
    if (sub.tableUsd > 0) {
      mrrSources.counted += 1
      if (sub.source === 'invoice') mrrSources.fromInvoice += 1
      else if (sub.source === 'checkout') mrrSources.fromCheckout += 1
      else mrrSources.fromTable += 1
    }
    const base = planBase(p.plan)
    const row = byPlan.get(base)
    if (row) {
      row.count += 1
      row.mrrUsd += price
    } else {
      byPlan.set(base, {
        base,
        label: planLabel(p.plan),
        count: 1,
        priceUsd: mrrForPlan(p.plan),
        mrrUsd: price,
        accent: planAccent(p.plan),
      })
    }
    if ((p.video_credits ?? 999) <= 2) {
      atRiskUsers.push({
        email: p.email ?? p.id,
        plan: planLabel(p.plan),
        credits: p.video_credits ?? 0,
      })
    }
  }
  atRiskUsers.sort((a, b) => a.credits - b.credits)

  // ⚠️ KINEO-MRR-STRIPE-2026-08-19 — A VERDADE SOBRE RECEITA MORA NA STRIPE.
  // Assinante antigo mantém o valor que assinou; a tabela de hoje não sabe
  // responder quanto ele paga. Medido em 19/08: $66.00 na tela, $94.40 reais.
  // KINEO-MRR-PRECO-PAGO-2026-09-28 — a Stripe caía em null ao menor tropeço e a
  // tela voltava à tabela em silêncio ($276,90 no preço V8 contra ~$170 pagos).
  // O laço acima já soma o que cada um PAGA (última fatura, régua única em
  // _shared/mrr); a Stripe fica como conferência ao vivo, no rótulo.
  const subIds = external
    .filter(currentSubscriber)
    .map((p) => (p as { stripe_subscription_id?: string | null }).stripe_subscription_id ?? '')
    .filter(Boolean)
  const reviewed = new Set(filmNotes.filter(n => n.fonte === 'gemini' && n.nota != null &&
    n.updated_at && Date.parse(n.updated_at) >= now - 30 * 86400000).map(n => n.link))
  const owners = videos.flatMap(v => v.user_id && externalIds.has(v.user_id) && v.status === 'completed' && v.video_url && reviewed.has(v.video_url) ? [v.user_id] : [])
  const [stripeMrr, bloqueados] = await Promise.all([
    stripeMrrUsd(subIds), readBlockedUserIds(admin, owners, now, true).catch(() => null),
  ])
  const mrrStripeUsd = stripeMrr ? Math.round(stripeMrr.mrr * 100) / 100 : null
  mrr = Math.round(mrr * 100) / 100
  mrrTableUsd = Math.round(mrrTableUsd * 100) / 100

  const mrrByPlan = [...byPlan.values()].sort((a, b) => b.mrrUsd - a.mrrUsd)
  const countFor = (b: PlanBase) => byPlan.get(b)?.count ?? 0

  // ── growth ────────────────────────────────────────────────────────────────
  let signupsToday = 0
  let signupsThisWeek = 0
  let signupsThisMonth = 0
  const newThisWeek: ProfileRow[] = []
  for (const p of external) {
    const t = p.created_at ? new Date(p.created_at).getTime() : 0
    if (t >= todayAgo) signupsToday += 1
    if (t >= weekAgo) {
      signupsThisWeek += 1
      newThisWeek.push(p)
    }
    if (t >= monthAgo) signupsThisMonth += 1
  }
  const newActivatedThisWeek = newThisWeek.filter((p) => usersWithVideo.has(p.id)).length

  // ── funnels ───────────────────────────────────────────────────────────────
  const funnels = WINDOWS.map((w) => {
    const cutoff = w.days === null ? 0 : now - w.days * DAY_MS
    const cohort =
      w.days === null
        ? external
        : external.filter((p) => (p.created_at ? new Date(p.created_at).getTime() : 0) >= cutoff)
    return buildFunnel(w.key, w.label, cohort, usersWithVideo)
  })

  // ── the leak ──────────────────────────────────────────────────────────────
  // Everyone who ever reached Stripe vs everyone who actually pays today.
  const openedCheckout = external.filter((p) => p.stripe_customer_id).length
  const stuckFree = external.filter((p) => p.stripe_customer_id && !isPaidPlan(p.plan)).length

  // ── KINEO-PAINEL-VERDADE-2026-08-27 — o card estava contando fantasma ─────
  //
  // O texto do card afirmava: "cada uma das 37 digitou o e-mail numa página de
  // pagamento e foi embora". Auditado no banco em 27/08: das 36 contas com
  // stripe_customer_id e ainda no free, UMA disparou `checkout_started`.
  // Dezesseis não têm NENHUM evento registrado — nunca clicaram em nada.
  //
  // O motivo é conhecido e já está documentado no PUSH #97: prefetch de
  // navegador e varredor de link abrem a rota de checkout sozinhos e o Stripe
  // cria o customer. Ter `stripe_customer_id` prova que uma SESSÃO existiu,
  // não que uma PESSOA quis comprar.
  //
  // Isso não é preciosismo: `conversion` = 7/44 = 15.9% era a taxa de
  // fechamento que a casa estava usando para decidir campanha. A taxa contra a
  // base real de quem tentou comprar é outra, e a lista de "leads" mandava
  // e-mail de resgate para gente que nunca viu uma página de preço — o jeito
  // mais rápido de queimar domínio em spam.
  //
  // `checkout_started` é o fato: só o clique do cliente o emite.
  // KINEO-ADMIN-RAPIDO-1710 — checkoutEvents já veio na fase 1 (mesma leitura: values: ['checkout_started']).
  const reachedIds = new Set(
    checkoutEvents.map((e) => e.user_id).filter((id): id is string => !!id && externalIds.has(id)),
  )
  const reachedCheckout = reachedIds.size
  const reachedCheckoutPaid = external.filter((p) => reachedIds.has(p.id) && isPaidPlan(p.plan)).length

  // ── Stripe abandoned checkouts ────────────────────────────────────────────
  let checkoutCreated = 0
  let checkoutCompleted = 0
  let checkoutAbandoned = 0
  const leadMap = new Map<string, CeoData['abandonedLeads'][number]>()
  try {
    if (process.env.STRIPE_SECRET_KEY) {
      // ── KINEO-PAINEL-VERDADE-2026-08-27 — dois defeitos nesta leitura ─────
      //
      // 1) `list({ limit: 100 })` sem paginação: 100 é o MÁXIMO por página da
      //    API da Stripe, não o total. "Abandoned 65" e "Checkout → paid 4.0%"
      //    eram calculados sobre as 100 sessões mais recentes e apresentados
      //    como se fossem a história inteira. Agora paginamos com
      //    autoPagingEach, com teto explícito para não travar a rota.
      // 2) Os contadores subiam ANTES de checar o e-mail — as sessões de teste
      //    do fundador entravam na taxa que a casa usa para decidir preço.
      //    Agora a conta interna é descartada primeiro, para TODOS os três
      //    contadores, e não só para a lista de leads.
      // KINEO-ADMIN-RAPIDO-1710 — a leitura (autoPagingEach, teto MAX_SESSOES) foi para loadCheckoutSessionsCompact, que roda
      // na fase 1 com cache de 10 min. Aqui só a CONTA, na mesma ordem de sempre: conta interna sai ANTES dos contadores.
      ;(compactSessions ?? []).forEach((s) => {
        const custEmail = s.email
        if (custEmail && isInternalEmail(custEmail)) return
        checkoutCreated += 1
        if (s.status === 'complete') {
          checkoutCompleted += 1
          return
        }
        if (s.status !== 'expired') return
        checkoutAbandoned += 1
        if (!custEmail) return
        const at = new Date(s.expires_at * 1000).toISOString()
        const lead = {
          email: custEmail,
          plan: s.plan,
          abandonedAt: at,
          daysAgo: Math.floor((now - new Date(at).getTime()) / DAY_MS),
        }
        const existing = leadMap.get(custEmail)
        if (!existing || lead.daysAgo < existing.daysAgo) leadMap.set(custEmail, lead)
      })
    }
  } catch (e) {
    console.warn('[admin/ceo] Stripe query failed:', e instanceof Error ? e.message : String(e))
  }
  // Anyone who has since paid is not a lead any more.
  const paidEmails = new Set(
    external.filter((p) => isPaidPlan(p.plan)).map((p) => (p.email ?? '').toLowerCase()),
  )
  const abandonedLeads = [...leadMap.values()]
    .filter((l) => !paidEmails.has(l.email))
    .sort((a, b) => a.daysAgo - b.daysAgo)

  const totalUsers = external.length

  const result: CeoData = {
    generatedAt: new Date().toISOString(),
    scopeLabel: INTERNAL_ACCOUNTS_LABEL,
    internalExcluded,

    mrr,
    mrrLabel: formatUsd(mrr),
    arpu: payingActive > 0 ? mrr / payingActive : null,
    payingActive,
    mrrByPlan,
    mrrTableUsd,
    mrrSourceLabel: paidMrrSourceLabel(mrrSources),
    mrrStripeUsd,
    mrrFromTable: mrrSources.fromTable,
    stripeCheck: stripeMrr ? {
      checkedAt: stripeMrr.checkedAt,
      covered: stripeMrr.perSubscription.length,
      overdue: stripeMrr.perSubscription.filter(s => s.status === 'past_due').length,
      overdueUsd: stripeMrr.perSubscription.reduce((sum,s) => sum + (s.status === 'past_due' ? s.usd : 0),0),
    } : null,
    paidTotal: payingActive,
    proUsers: countFor('studio'),
    basicUsers: countFor('creator'),
    starterUsers: countFor('starter'),
    autopilotUsers: countFor('autopilot'),
    hasPaidEver,

    totalUsers,
    signupsToday,
    signupsThisWeek,
    signupsThisMonth,

    newUsersThisWeek: newThisWeek.length,
    newActivatedThisWeek,
    activationRateWeek: pct(newActivatedThisWeek, newThisWeek.length),
    videosToday,
    videosThisWeek,
    signupToPaidRate: pct(payingActive, totalUsers),
    signupToVideoRate: pct(usersWithVideo.size, totalUsers),

    funnels,

    checkoutLeak: {
      openedCheckout,
      stuckFree,
      payingActive,
      conversion: pct(payingActive, openedCheckout),
      reachedCheckout,
      reachedCheckoutPaid,
      realConversion: pct(reachedCheckoutPaid, reachedCheckout),
    },

    atRiskCount: atRiskUsers.length,
    atRiskUsers: atRiskUsers.slice(0, 10),

    abandonedCount: abandonedLeads.length,
    abandonedLeads: abandonedLeads.slice(0, 15),
    checkoutCreated,
    checkoutCompleted,
    checkoutAbandoned,
    checkoutConversionRate: pct(checkoutCompleted, checkoutCompleted + checkoutAbandoned),

    // KINEO-ADMIN-3-FILTROS-0112 — perfis crus (a conta tira as internas pela mesma lista do admin) e os payment_success que já vieram.
    tresFiltros: calcularTresFiltros({ perfis: profiles, videos, notas: filmNotes, bloqueados, eventos: confirmedFirstPayments }, now),
  }
  ceoMemo = { at: Date.now(), data: result } // KINEO-ADMIN-RAPIDO-1710 — o /admin (SSR) deixa o cálculo para a rota e para /admin/leads
  return result
}
