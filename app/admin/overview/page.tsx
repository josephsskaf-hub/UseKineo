// KINEO-ADMIN-HQ-2026-08-03 — this is the OLD /admin server overview
// (Push #482), moved verbatim from app/admin/page.tsx to /admin/overview so
// the consolidated Admin HQ could take over the /admin root. Linked from the
// HQ footer as "old overview".
// Push #482 — Admin Tier-1 Overview (server component).
//
// Replaces the client-side /admin (Push #410/#433). Everything is now
// computed on the server with the service role — no /api round-trip — and
// EVERY number excludes internal accounts via lib/internalAccounts (the old
// dashboard counted the founder's + his sister's test subscriptions as MRR).
//
// Sections: Revenue · Growth (14-day chart) · Activation · Retention ·
// Compact funnel (links to /admin/funnel) · Health (failed renders, refunds,
// last external signups). Metrics with no real data render "—" with a
// title-attribute tooltip explaining why — numbers are never invented.
//
// Access gate: identical to the /api/admin/* routes — cookie session +
// ADMIN_EMAILS allowlist, checked server-side before any data is fetched.

import { CARD_ENTRY_TRIAL_CREDITS } from '@/lib/entryPolicy'
import Link from 'next/link'
import { fetchAllRows } from '@/app/api/admin/_shared/db'
import type { CSSProperties, ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { isInternalEmail, INTERNAL_ACCOUNTS_LABEL } from '@/lib/internalAccounts'
import { stripeMrrUsd } from '@/app/api/admin/_shared/mrr'
import { stripeNetRevenue, type NetRevenue } from '@/app/api/admin/_shared/revenue'
import { PAID_PLANS, PLAN_PRICE_USD, isTrialPlan } from '@/app/api/admin/_shared/mrr'
// KINEO-MRR-PRECO-PAGO-2026-09-28 — o MRR é o que cada assinante PAGA (última fatura), não a tabela de hoje.
import { paidMonthlyUsdByUser, paidMrrForProfiles, paidMrrSourceLabel, type PaidAmountEvent } from '@/app/api/admin/_shared/mrr'
// KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — vendas de verdade (checkout + renovação + troca de plano), uma por fatura/sessão.
import { SALE_EVENT_NAMES, saleKindLabel, salesFromEvents, summarizeSales, type SaleEvent, type SalesSummary } from '@/app/api/admin/_shared/sales'
import { BRL_PER_USD_HOUSE } from '@/lib/settlementCurrency'
// KINEO-CORTESIA-2026-10-03 — cortesia do admin aparece com o plano real (free): fora de pagante, trial de $1 e MRR.
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'

import { funilVersaoB, VERSAO_B_SINCE, metaTrue, type EventRow, type FunilB } from '@/lib/admin/versaoBFunnel'
import { PessoaLink } from '@/components/admin/PessoaLink' // KINEO-ADMIN-PESSOA-1910 — o e-mail (mascarado) abre a tela da pessoa

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const ADMIN_EMAILS = new Set([
  'josephsskaf@gmail.com',
  'josephskaf@hotmail.com',
])

// Monthly USD per plan — sourced from lib/pricing so a price change there
// updates the MRR math automatically. Trials count at full price (card on file).
// KINEO-ADMIN-FONTE-UNICA-2026-09-08 — a tabela local morreu: PAID_PLANS e
// PLAN_PRICE_USD vêm de app/api/admin/_shared/mrr (uma fonte para todo o admin).

const DAY_MS = 24 * 60 * 60 * 1000
// KINEO-OVERVIEW-CLEAN-2026-09-21 — fundador: "tira a parte do trial de $1 que não estamos usando, deixar o overview
// mais clean". A Versão B (porta de $1) morreu na restauração de 09/09; o painel, o card "Trials $1" e as tabelas
// ficam no código (história e guardiões), mas não na tela. true reabre tudo num flag só.
const SHOW_VERSAO_B_PANEL = false

// ── formatting helpers ──────────────────────────────────────────────────────

function fmtMoney(n: number): string {
  return `$${n.toFixed(2)}`
}
function fmtPct(num: number, denom: number): string {
  if (!denom || denom <= 0) return '—'
  return `${((num / denom) * 100).toFixed(1)}%`
}
function fmtMinutes(mins: number | null): string {
  if (mins == null) return '—'
  if (mins < 60) return `${Math.round(mins)} min`
  if (mins < 48 * 60) return `${(mins / 60).toFixed(1)} h`
  return `${(mins / (24 * 60)).toFixed(1)} d`
}
function timeAgo(iso: string | null): string {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'now'
  if (min < 60) return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
// j***@gmail.com — enough to recognise a signup without exposing the address.
function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return '***'
  return `${(local ?? '').slice(0, 1)}***@${domain}`
}

// ── data layer ──────────────────────────────────────────────────────────────

type Trial1 = { id: string; email: string; paidAt: string | null; daysLeft: number | null; plan: string | null; credits: number | null; films: number }
type Entrante = { id: string; email: string; bornAt: string | null; sawDoor: boolean; clicked: boolean; checkout: boolean; paid1At: string | null; plan: string | null; credits: number | null; films: number }

type Metrics = {
  internalCount: number
  externalUsers: number
  // revenue
  payingTotal: number
  payingByPlan: { starter: number; creator: number; studio: number }
  /** KINEO-MRR-PRECO-PAGO-2026-09-28 — o grupo no preço de TABELA de hoje ("se todos pagassem o preço novo"); nunca o número do card. */
  mrrTableUsd: number
  // KINEO-PLACAR-TRIAL-2026-09-08 — trial de $1 NAO e pagante nem MRR ate o dia 8.
  trialsActive: number
  trialPotentialMrrUsd: number
  mrrStripeUsd: number | null
  mrrStripeCounted: number
  // KINEO-MRR-PRECO-PAGO-2026-09-28 — o número: soma da última fatura paga por assinante
  // (tabela só para quem não tem valor conhecido, e o rótulo diz quantos são).
  mrrPaidUsd: number
  mrrPaidLabel: string
  mrrPaidFromTable: number
  // KINEO-RECEITA-LIQUIDA-2026-09-21 — dinheiro cobrado (Stripe), assinaturas × avulsos, líquido após taxa.
  revenue: NetRevenue | null
  arpuUsd: number | null
  oneTimePurchases: number
  /** KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — "última venda" e "vendas 7 d" pela régua de vendas (_shared/sales). */
  sales: SalesSummary
  versaoB: { today: FunilB; d7: FunilB; since: string }
  // KINEO-ADMIN-ENTRANTES-2026-09-09 — quem entrou pela porta, por pessoa.
  entrantes: Entrante[]
  trial1: Trial1[]
  // growth
  signupsToday: number
  signups7d: number
  signupsPrev7d: number
  signups30d: number
  wowPct: number | null
  days14: Array<{ date: string; count: number }>
  // activation
  activatedAll: number
  activated7d: number
  avgFirstVideoMins: number | null
  videosToday: number
  videos7d: number
  // retention
  activeUsers7d: number
  week2CohortSize: number
  week2Returned: number
  creditsSpent7d: number
  // funnel
  triedCheckout: number
  // health
  failedRenders7d: number
  refunds7d: number
  recentSignups: Array<{ masked: string; at: string | null; utm: string | null }>
}

async function loadMetrics(): Promise<Metrics | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) return null

  const admin = createServiceClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // KINEO-PAINEL-VERDADE-2026-08-28 — o comentário que morava aqui dizia
  // "Small tables (≤ a few hundred rows each as of #482)". Deixou de ser
  // verdade sem ninguém avisar: profiles passou de 1.400 e videos de 1.100,
  // e o `.limit(5000)` era teatro — o PostgREST corta em 1.000 SEM ERRO
  // (db.max_rows). Resultado medido: o MRR, o ARPU, a ativação e a retenção
  // W2 desta tela eram calculados sobre as 1.000 primeiras linhas em ordem
  // FÍSICA (sem ORDER BY, nem estável entre refreshes) — 469 contas
  // simplesmente não existiam para o painel executivo. Mesma família do
  // defeito que fez o /admin mostrar 435 visitantes nas duas janelas.
  // A cura é a mesma da casa: fetchAllRows pagina de 1.000 em 1.000, com
  // ORDER BY id estável (consertado em 28/08 no próprio helper).
  const [profilesR, videosR, debitsR, abandR, clicksR, eventsR, courtesyR] = await Promise.all([
    fetchAllRows<ProfileRow>(admin, 'profiles', 'id, email, plan, plan_expires_at, created_at, utm_source, stripe_subscription_id, video_credits', undefined, '/admin/overview'),
    fetchAllRows<VideoRow>(admin, 'videos', 'user_id, created_at, status, credits_used', undefined, '/admin/overview'),
    fetchAllRows<{ user_id: string | null; refunded_at: string | null }>(admin, 'credit_debits', 'user_id, refunded_at', undefined, '/admin/overview'),
    fetchAllRows<{ user_id: string | null }>(admin, 'checkout_abandoned', 'user_id', undefined, '/admin/overview'),
    fetchAllRows<{ user_id: string | null; event: string | null }>(admin, 'click_events', 'user_id, event', undefined, '/admin/overview'),
    fetchAllRows<EventRow>(admin, 'events', 'id, name, user_id, created_at, metadata', {
      column: 'name',
      values: [
        'payment_success',
        // KINEO-VERSAO-B-PAINEL-2026-09-08 — a porta de $1, elo por elo
        'card_entry_required',
        'card_entry_banner_shown',
        'card_entry_banner_clicked',
        'checkout_started',
        'card_entry_resume_autostart',
        'card_entry_resume_confirmed', // KINEO-SEM-INICIO-AUTOMATICO-0211
        'subscription_invoice_paid',
        // KINEO-MRR-TROCA-ANUAL-2026-10-08 — a troca para o anual muda o MRR da pessoa (anual ÷ 12)
        'plan_switched_to_annual',
        // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — a fatura de troca de plano e a subida para o Business também são VENDA
        'subscription_update_invoice_paid',
        'business_upgrade_credits_granted',
        'paywall_hit',
        'starter_checkout_clicked',
        'basic_checkout_clicked',
        'pro_checkout_clicked',
        'starter_pack_checkout_clicked',
      ],
    }, '/admin/overview'),
    loadActiveCourtesyGrants(admin, '/admin/overview'),
  ])
  const profilesQ = { data: maskCourtesyPlans(profilesR, courtesyR), error: null }
  const videosQ = { data: videosR }
  const debitsQ = { data: debitsR }
  const abandQ = { data: abandR }
  const clicksQ = { data: clicksR }
  const eventsQ = { data: eventsR }

  type ProfileRow = { plan_expires_at: string | null; id: string; email: string | null; plan: string | null; created_at: string | null; stripe_subscription_id?: string | null; utm_source: string | null; video_credits: number | null }
  type VideoRow = { user_id: string | null; created_at: string | null; status: string | null; credits_used: number | null }

  const profiles = (profilesQ.data ?? []) as ProfileRow[]
  if (profilesQ.error || profiles.length === 0) return null

  // ── internal-account exclusion (the whole point of #482) ──────────────────
  const external = profiles.filter((p) => !isInternalEmail(p.email))
  const internalCount = profiles.length - external.length
  const extIds = new Set(external.map((p) => p.id))
  const createdMsById = new Map<string, number>()
  for (const p of external) createdMsById.set(p.id, p.created_at ? new Date(p.created_at).getTime() : 0)

  const now = Date.now()
  const todayStart = new Date(new Date(now).toISOString().slice(0, 10) + 'T00:00:00.000Z').getTime()
  const since7d = now - 7 * DAY_MS
  const since14d = now - 14 * DAY_MS
  const since30d = now - 30 * DAY_MS

  // ── revenue ────────────────────────────────────────────────────────────────
  const payingByPlan = { starter: 0, creator: 0, studio: 0 }
  let mrrTableUsd = 0 // tabela de hoje — referência rotulada, não o MRR
  let trialsActive = 0
  let trialPotentialMrrUsd = 0
  const payingSubscriptionIds: string[] = []
  const activePaid: ProfileRow[] = []
  for (const p of external) {
    const plan = (p.plan ?? 'free').trim().toLowerCase()
    if (!PAID_PLANS.has(plan) || plan.endsWith('_pilot') || (p.plan_expires_at && !(Date.parse(p.plan_expires_at) > now))) continue
    if (isTrialPlan(plan)) {
      // KINEO-PLACAR-TRIAL-2026-09-08 — quem pagou $1 esta em trial: conta como
      // trial, com o MRR que VIRA no dia 8, nunca como pagante de hoje.
      trialsActive += 1
      trialPotentialMrrUsd += PLAN_PRICE_USD[plan] ?? 0
      continue
    }
    activePaid.push(p)
    const sid = (p as { stripe_subscription_id?: string | null }).stripe_subscription_id
    if (typeof sid === 'string' && sid.startsWith('sub_')) payingSubscriptionIds.push(sid)
    const key = plan.replace('_trial', '')
    if (key === 'starter') payingByPlan.starter += 1
    else if (key === 'basic' || key === 'creator') payingByPlan.creator += 1
    else if (key === 'pro' || key === 'studio') payingByPlan.studio += 1
    mrrTableUsd += PLAN_PRICE_USD[plan] ?? 0
  }
  const payingTotal = activePaid.length
  // KINEO-MRR-PRECO-PAGO-2026-09-28 — `mrrTableUsd` acima é a TABELA de hoje ("se todos
  // pagassem o preço novo"). O número que a tela anuncia é o que cada assinante
  // paga de fato: última fatura (subscription_invoice_paid) ou o checkout de
  // assinatura, BRL pela taxa da casa, anual ÷ 12; tabela só para quem não tem
  // valor conhecido — e o rótulo conta quantos são. Régua única: _shared/mrr.
  const paidByUser = paidMonthlyUsdByUser((eventsQ.data ?? []) as PaidAmountEvent[])
  const paidMrr = paidMrrForProfiles(activePaid, paidByUser)
  const mrrPaidUsd = paidMrr.mrrUsd
  const mrrPaidLabel = paidMrrSourceLabel(paidMrr)
  const mrrPaidFromTable = paidMrr.fromTable
  // KINEO-PLACAR-TRIAL-2026-09-08 — a Stripe (preço da assinatura) fica como conferência
  // ao vivo no rótulo; quando não responde, a tela diz isso em vez de inventar.
  const [stripeMrr, revenue] = await Promise.all([stripeMrrUsd(payingSubscriptionIds), stripeNetRevenue()])
  const mrrStripeUsd = stripeMrr ? Math.round(stripeMrr.mrr * 100) / 100 : null
  const mrrStripeCounted = stripeMrr?.counted ?? 0
  const arpuUsd = payingTotal > 0 ? mrrPaidUsd / payingTotal : null

  const eventRows = (eventsQ.data ?? []) as EventRow[]
  const oneTimePurchases = eventRows.filter(
    // KINEO-VERSAO-B-PAINEL — o $1 do trial NÃO é compra avulsa
    (e) => e.name === 'payment_success' && e.user_id != null && extIds.has(e.user_id) && !metaTrue(e.metadata, 'card_trial')
  ).length
  // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — vendas: uma por fatura/sessão (a troca para o anual de 08/10 era invisível para
  // quem contava só payment_success). Dono sem user_id (fatura de troca) sai da assinatura do perfil; conta interna fora.
  const userBySubscription = new Map<string, string>()
  for (const p of profiles) if (typeof p.stripe_subscription_id === 'string' && p.stripe_subscription_id) userBySubscription.set(p.stripe_subscription_id, p.id)
  const internalIds = new Set(profiles.filter((p) => isInternalEmail(p.email)).map((p) => p.id))
  const saleNames = new Set<string>(SALE_EVENT_NAMES)
  const sales = summarizeSales(
    salesFromEvents(eventRows.filter((e) => saleNames.has(e.name)) as SaleEvent[], { brlPerUsd: BRL_PER_USD_HOUSE, userBySubscription, excluded: (id) => internalIds.has(id) }),
    now,
  )
  const versaoB = { today: funilVersaoB(eventRows, todayStart, extIds), d7: funilVersaoB(eventRows, Math.max(since7d, new Date(VERSAO_B_SINCE).getTime()), extIds), since: VERSAO_B_SINCE }

  // ── growth ────────────────────────────────────────────────────────────────
  let signupsToday = 0
  let signups7d = 0
  let signupsPrev7d = 0
  let signups30d = 0
  const dayBuckets = new Map<string, number>()
  for (let i = 13; i >= 0; i--) dayBuckets.set(new Date(now - i * DAY_MS).toISOString().slice(0, 10), 0)
  for (const p of external) {
    const ms = createdMsById.get(p.id) ?? 0
    if (ms >= todayStart) signupsToday += 1
    if (ms >= since7d) signups7d += 1
    else if (ms >= since14d) signupsPrev7d += 1
    if (ms >= since30d) signups30d += 1
    const day = (p.created_at ?? '').slice(0, 10)
    if (dayBuckets.has(day)) dayBuckets.set(day, (dayBuckets.get(day) ?? 0) + 1)
  }
  const wowPct = signupsPrev7d > 0 ? ((signups7d - signupsPrev7d) / signupsPrev7d) * 100 : null
  const days14: Array<{ date: string; count: number }> = []
  dayBuckets.forEach((count, date) => days14.push({ date, count }))

  // ── activation / retention / health from videos ───────────────────────────
  const videos = (videosQ.data ?? []) as VideoRow[]
  const firstVideoMs = new Map<string, number>()
  const activeUserIds7d = new Set<string>()
  const videosByUser = new Map<string, number[]>() // created_at ms per ext user
  let videosToday = 0
  let videos7d = 0
  let creditsSpent7d = 0
  let failedRenders7d = 0
  for (const v of videos) {
    if (!v.user_id || !extIds.has(v.user_id)) continue
    const ms = v.created_at ? new Date(v.created_at).getTime() : 0
    if (ms >= todayStart) videosToday += 1
    if (ms >= since7d) {
      videos7d += 1
      creditsSpent7d += v.credits_used ?? 0
      activeUserIds7d.add(v.user_id)
      if ((v.status ?? '') === 'failed') failedRenders7d += 1
    }
    const prev = firstVideoMs.get(v.user_id)
    if (prev == null || ms < prev) firstVideoMs.set(v.user_id, ms)
    const list = videosByUser.get(v.user_id) ?? []
    list.push(ms)
    videosByUser.set(v.user_id, list)
  }

  const activatedAll = firstVideoMs.size
  let activated7d = 0
  for (const p of external) {
    const ms = createdMsById.get(p.id) ?? 0
    if (ms >= since7d && firstVideoMs.has(p.id)) activated7d += 1
  }

  let firstVideoDeltaSum = 0
  let firstVideoDeltaN = 0
  firstVideoMs.forEach((vMs, userId) => {
    const cMs = createdMsById.get(userId) ?? 0
    if (cMs > 0 && vMs >= cMs) {
      firstVideoDeltaSum += vMs - cMs
      firstVideoDeltaN += 1
    }
  })
  const avgFirstVideoMins = firstVideoDeltaN > 0 ? firstVideoDeltaSum / firstVideoDeltaN / 60000 : null

  // Week-2 retention: signed up 7–14 days ago AND generated a video in their
  // second week (signup+7d … signup+14d).
  let week2CohortSize = 0
  let week2Returned = 0
  for (const p of external) {
    const cMs = createdMsById.get(p.id) ?? 0
    if (cMs < since14d || cMs >= since7d) continue
    week2CohortSize += 1
    const list = videosByUser.get(p.id) ?? []
    if (list.some((ms) => ms >= cMs + 7 * DAY_MS && ms < cMs + 14 * DAY_MS)) week2Returned += 1
  }

  // ── funnel: tried checkout = abandoned session ∪ checkout click ───────────
  const tried = new Set<string>()
  for (const r of (abandQ.data ?? []) as Array<{ user_id: string | null }>) {
    if (r.user_id && extIds.has(r.user_id)) tried.add(r.user_id)
  }
  for (const r of (clicksQ.data ?? []) as Array<{ user_id: string | null; event: string | null }>) {
    if (r.event === 'checkout_click' && r.user_id && extIds.has(r.user_id)) tried.add(r.user_id)
  }
  for (const e of eventRows) {
    if (e.name.endsWith('checkout_clicked') && e.user_id && extIds.has(e.user_id)) tried.add(e.user_id)
  }

  // ── health: automatic refunds + last external signups ─────────────────────
  let refunds7d = 0
  for (const d of (debitsQ.data ?? []) as Array<{ user_id: string | null; refunded_at: string | null }>) {
    if (!d.refunded_at || !d.user_id || !extIds.has(d.user_id)) continue
    if (new Date(d.refunded_at).getTime() >= since7d) refunds7d += 1
  }

  const recentSignups = [...external]
    .sort((a, b) => ((a.created_at ?? '') < (b.created_at ?? '') ? 1 : -1))
    .slice(0, 5)
    .map((p) => ({ masked: maskEmail(p.email ?? ''), at: p.created_at, utm: p.utm_source }))

  // KINEO-ADMIN-ENTRANTES-2026-09-09 — fundador: "as pessoas que estão entrando,
  // quem está comprando, os 80 créditos". Por pessoa, desde o marco.
  const profileById = new Map(profiles.map((p) => [p.id, p]))
  const filmsByUser = new Map<string, number>()
  for (const v of videos) if (v.user_id && (v.status ?? '') === 'completed') filmsByUser.set(v.user_id, (filmsByUser.get(v.user_id) ?? 0) + 1)
  const marcoMs = new Date(VERSAO_B_SINCE).getTime()
  const entrantesMap = new Map<string, Entrante>()
  for (const e of eventRows) {
    if (!e.user_id || !extIds.has(e.user_id) || e.name !== 'card_entry_required') continue
    const t = e.created_at ? new Date(e.created_at).getTime() : 0
    if (t < marcoMs || entrantesMap.has(e.user_id)) continue
    const p = profileById.get(e.user_id)
    entrantesMap.set(e.user_id, { id: e.user_id, email: maskEmail(p?.email ?? ''), bornAt: e.created_at ?? null, sawDoor: false, clicked: false, checkout: false, paid1At: null, plan: p?.plan ?? null, credits: p?.video_credits ?? null, films: filmsByUser.get(e.user_id) ?? 0 })
  }
  for (const e of eventRows) {
    const row = e.user_id ? entrantesMap.get(e.user_id) : undefined
    if (!row) continue
    const m = e.metadata ?? null
    const ic = typeof m?.intent_campaign === 'string' ? m.intent_campaign : ''
    if (e.name === 'card_entry_banner_shown' || e.name === 'card_entry_door_shown') row.sawDoor = true
    if (e.name === 'card_entry_banner_clicked' || e.name === 'card_entry_door_clicked') row.clicked = true
    if (e.name === 'checkout_started' && (metaTrue(m, 'card_trial') || ic === 'card_entry' || ic === 'door_v2' || ic.startsWith('trial_1usd'))) row.checkout = true
    if (e.name === 'payment_success' && metaTrue(m, 'card_trial')) row.paid1At = e.created_at ?? row.paid1At
  }
  // KINEO-ADMIN-TRIAL-1-AGORA-2026-09-09 — fundador: "um lugar só com a quantidade de
  // pessoas que pagaram 1 dólar e estão dentro do trial de 7 dias". A verdade é o
  // PERFIL: o webhook grava `${tier}_trial` no checkout do $1 e troca por `tier`
  // no dia 8 (ou `free` se o cartão falhar). Quem tem plano *_trial AGORA = pagou
  // $1 e está dentro dos 7 dias. O dia de pagamento vem do payment_success.
  const paid1ByUser = new Map<string, string>()
  for (const e of eventRows) {
    if (e.name !== 'payment_success' || !e.user_id || !metaTrue(e.metadata ?? null, 'card_trial') || !e.created_at) continue
    const prev = paid1ByUser.get(e.user_id)
    if (!prev || prev < e.created_at) paid1ByUser.set(e.user_id, e.created_at)
  }
  const trial1: Trial1[] = external
    .filter((p) => isTrialPlan((p.plan ?? '').toLowerCase()))
    .map((p) => {
      const paidAt = paid1ByUser.get(p.id) ?? null
      const daysLeft = paidAt ? Math.max(0, 7 - Math.floor((now - new Date(paidAt).getTime()) / DAY_MS)) : null
      return { id: p.id, email: maskEmail(p.email ?? ''), paidAt, daysLeft, plan: p.plan ?? null, credits: p.video_credits ?? null, films: filmsByUser.get(p.id) ?? 0 }
    })
    .sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''))
  const entrantes = [...entrantesMap.values()].sort((a, b) => (b.bornAt ?? '').localeCompare(a.bornAt ?? '')).slice(0, 40)
  return {
    internalCount,
    externalUsers: external.length,
    payingTotal,
    payingByPlan,
    mrrTableUsd: Math.round(mrrTableUsd * 100) / 100,
    trialsActive,
    trialPotentialMrrUsd: Math.round(trialPotentialMrrUsd * 100) / 100,
    mrrStripeUsd,
    revenue,
    mrrStripeCounted,
    mrrPaidUsd,
    mrrPaidLabel,
    mrrPaidFromTable,
    arpuUsd,
    oneTimePurchases,
    sales,
    versaoB,
    entrantes,
    trial1,
    signupsToday,
    signups7d,
    signupsPrev7d,
    signups30d,
    wowPct,
    days14,
    activatedAll,
    activated7d,
    avgFirstVideoMins,
    videosToday,
    videos7d,
    activeUsers7d: activeUserIds7d.size,
    week2CohortSize,
    week2Returned,
    creditsSpent7d,
    triedCheckout: tried.size,
    failedRenders7d,
    refunds7d,
    recentSignups,
  }
}

// ── UI atoms (server-safe, no handlers) ─────────────────────────────────────

const CARD: CSSProperties = { background: 'var(--card)', border: '1px solid #1F2530', borderRadius: 20 }

function Kpi({
  label,
  value,
  sub,
  accent,
  tooltip,
}: {
  label: string
  value: string
  sub?: string
  accent?: string
  tooltip?: string
}) {
  return (
    <div className="relative overflow-hidden p-4" style={CARD} title={tooltip}>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent 5%, rgba(${accent ?? '41,151,255'},.6) 50%, transparent 95%)`,
        }}
      />
      <div className="text-[10px] font-extrabold uppercase tracking-[.14em]" style={{ color: '#9AA3B2' }}>
        {label}
        {tooltip ? <span style={{ color: '#8A93A3' }}> ⓘ</span> : null}
      </div>
      <div className="mt-1 text-2xl font-semibold" style={{ color: '#F2F4F7' }}>
        {value}
      </div>
      {sub ? (
        <div className="mt-0.5 text-[11px] font-semibold" style={{ color: '#8A93A3' }}>
          {sub}
        </div>
      ) : null}
    </div>
  )
}

function Section({ emoji, title, right, children }: { emoji: string; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-bold" style={{ color: '#F2F4F7' }}>
          {emoji} {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  )
}

// ── page ────────────────────────────────────────────────────────────────────

export default async function AdminOverviewPage() {
  // Gate first — identical check to /api/admin/* (cookie session + allowlist).
  const cookieClient = createClient()
  const {
    data: { user },
  } = await cookieClient.auth.getUser()
  const email = user?.email?.toLowerCase() ?? ''

  if (!user || !ADMIN_EMAILS.has(email)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center" style={{ background: 'var(--bg)', minHeight: '100vh' }}>
        <div className="text-lg font-semibold" style={{ color: '#F2F4F7' }}>Admin</div>
        <p className="mt-2 text-sm" style={{ color: '#9AA3B2' }}>Forbidden</p>
        <Link href="/login?next=/admin" className="mt-4 inline-block text-sm font-bold" style={{ color: '#8DB4FF' }}>
          Sign in →
        </Link>
      </div>
    )
  }

  const m = await loadMetrics()

  if (!m) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center" style={{ background: 'var(--bg)', minHeight: '100vh' }}>
        <div className="text-lg font-semibold" style={{ color: '#F2F4F7' }}>Admin</div>
        <p className="mt-2 text-sm" style={{ color: '#9AA3B2' }}>Failed to load metrics (service role / profiles query).</p>
      </div>
    )
  }

  const maxDay = Math.max(1, ...m.days14.map((d) => d.count))
  const funnelSteps = [
    { label: 'Signups', count: m.externalUsers },
    { label: 'Activated (≥1 video)', count: m.activatedAll },
    { label: 'Tried checkout', count: m.triedCheckout },
    { label: 'Paying', count: m.payingTotal },
  ]

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[.16em]" style={{ color: '#8DB4FF' }}>Admin</div>
            <h1
              className="text-2xl font-semibold tracking-tight"
              style={{
                background: 'linear-gradient(180deg,#fff 35%,#9AA3B2)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Overview
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
              style={{ background: 'rgba(41,151,255,.12)', color: '#8DB4FF', border: '1px solid rgba(41,151,255,.3)' }}
              title={`${m.internalCount} founder/test accounts are excluded from every number on this page (lib/internalAccounts.ts)`}
            >
              {INTERNAL_ACCOUNTS_LABEL} · {m.internalCount}
            </span>
            <nav className="adm-legacy-nav flex flex-wrap gap-2 text-[12px] font-bold">
              {[
                ['/admin/users', 'Users'],
                ['/admin/funnel', 'Funnel'],
                ['/admin/metrics', 'Metrics'],
                ['/admin/ceo', 'CEO'],
                ['/admin/affiliates', 'Affiliates'],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="rounded-lg px-2.5 py-1.5" style={{ color: '#9AA3B2', background: 'rgba(255,255,255,0.04)', border: '1px solid #1F2530' }}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* 🚪 Versão B — porta de $1 (KINEO-VERSAO-B-PAINEL-2026-09-08) */}
        {SHOW_VERSAO_B_PANEL && (
        <Section emoji="🚪" title="Versão B — porta de $1" right={<span style={{ fontSize: 11, color: 'var(--muted2)' }}>por pessoa · desde 08/09 05:00 UTC · hoje (UTC) e 7 dias</span>}>
          {/* KINEO-ADMIN-TRIAL-1-AGORA-2026-09-09 — o número que o fundador pediu, num lugar só. */}
          <div data-testid="trial-1-agora" style={{ marginBottom: 14, borderRadius: 14, border: '1px solid rgba(52,211,153,.45)', background: 'rgba(52,211,153,.08)', padding: '14px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#5FD4A4' }}>No trial de $1 agora</div>
              <div style={{ fontSize: 44, fontWeight: 900, lineHeight: 1, color: '#5FD4A4' }} data-testid="trial-1-agora-n">{m.trial1.length}</div>
              <div style={{ fontSize: 11, color: 'var(--muted2)', marginTop: 4 }}>pagaram $1 e estão dentro dos 7 dias · viram {fmtMoney(m.trialPotentialMrrUsd)}/mês no dia 8</div>
            </div>
            <div style={{ flex: 1, minWidth: 260 }}>
              {m.trial1.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted2)' }}>Ninguém no trial de $1 neste momento.</div> : (
                <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead><tr style={{ color: 'var(--muted2)', textAlign: 'left' }}>{['Pessoa', 'Pagou $1', 'Dias restantes', 'Plano no dia 8', 'Usou dos 80', 'Filmes'].map((h) => <th key={h} style={{ padding: '3px 8px', fontWeight: 700 }}>{h}</th>)}</tr></thead>
                  <tbody>{m.trial1.map((t) => (
                    <tr key={t.id} data-testid="trial-1-pessoa" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '3px 8px', fontFamily: 'ui-monospace, monospace' }}><PessoaLink id={t.id}>{t.email}</PessoaLink></td>
                      <td style={{ padding: '3px 8px' }}>{t.paidAt ? timeAgo(t.paidAt) : '—'}</td>
                      <td style={{ padding: '3px 8px', fontWeight: 800, color: t.daysLeft != null && t.daysLeft <= 1 ? '#FFBF58' : '#5FD4A4' }}>{t.daysLeft != null ? `${t.daysLeft}d` : '—'}</td>
                      <td style={{ padding: '3px 8px' }}>{(t.plan ?? '').replace('_trial', '') || '—'}</td>
                      <td style={{ padding: '3px 8px' }}>{t.credits != null ? `${Math.max(0, CARD_ENTRY_TRIAL_CREDITS - t.credits)} de ${CARD_ENTRY_TRIAL_CREDITS}` : '—'}</td>
                      <td style={{ padding: '3px 8px' }}>{t.films}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          </div>
          {([['Hoje', m.versaoB.today], ['7 dias', m.versaoB.d7]] as Array<[string, FunilB]>).map(([label, f]) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted2)', marginBottom: 6 }}>{label}</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                <Kpi label="Nasceram na porta" value={String(f.signups)} sub="card_required" />
                <Kpi label="Viram a faixa" value={String(f.sawDoor)} />
                <Kpi label="Clicaram" value={String(f.clickedDoor)} />
                <Kpi label="Abriram checkout" value={String(f.checkout)} />
                <Kpi label="Pagaram $1" value={String(f.paid1)} accent="52,211,153" />
                <Kpi label="Filme disparou" value={String(f.autostart)} sub="na volta do Stripe" />
                <Kpi label="Viraram (dia 8)" value={String(f.converted)} accent="52,211,153" />
                <Kpi label="Bateram na porta" value={String(f.paywallHits)} sub="Generate sem crédito" />
              </div>
            </div>
          ))}
          {/* KINEO-ADMIN-ENTRANTES-2026-09-09 — a lista por pessoa, embaixo dos números. */}
          {/* KINEO-ADMIN-PAGARAM-1-2026-09-09 — fundador: "uma coluna só das pessoas que entram através de um dólar". */}
          {(() => { const pagaram = m.entrantes.filter((e) => e.paid1At); return (
            <div style={{ marginTop: 8, marginBottom: 14, borderRadius: 12, border: '1px solid rgba(52,211,153,.35)', background: 'rgba(52,211,153,.05)', padding: '10px 12px' }} data-testid="pagaram-1">
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#5FD4A4', marginBottom: 6 }}>Entraram pelo $1 · {pagaram.length} desde o marco</div>
              {pagaram.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted2)' }}>Ninguém pagou o $1 ainda desde o marco.</div> : (
                <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead><tr style={{ color: 'var(--muted2)', textAlign: 'left' }}>{['Pessoa', 'Pagou $1', 'Entrou', 'Plano', 'Usou dos 80', 'Créditos agora', 'Filmes'].map((h) => <th key={h} style={{ padding: '4px 8px', fontWeight: 700 }}>{h}</th>)}</tr></thead>
                  <tbody>{pagaram.map((e) => (
                    <tr key={e.id} data-testid="pagou-1" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '4px 8px', fontFamily: 'ui-monospace, monospace' }}><PessoaLink id={e.id}>{e.email}</PessoaLink></td>
                      <td style={{ padding: '4px 8px', color: '#5FD4A4', fontWeight: 800 }}>{timeAgo(e.paid1At)}</td>
                      <td style={{ padding: '4px 8px' }}>{timeAgo(e.bornAt)}</td>
                      <td style={{ padding: '4px 8px' }}>{e.plan ?? '—'}</td>
                      <td style={{ padding: '4px 8px' }}>{e.credits != null ? `${Math.max(0, CARD_ENTRY_TRIAL_CREDITS - e.credits)} de ${CARD_ENTRY_TRIAL_CREDITS}` : '—'}</td>
                      <td style={{ padding: '4px 8px' }}>{e.credits ?? '—'}</td>
                      <td style={{ padding: '4px 8px' }}>{e.films}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          ) })()}
          <div style={{ marginTop: 8, fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted2)', marginBottom: 6 }}>Quem entrou pela porta · últimos {m.entrantes.length} desde o marco</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead><tr style={{ color: 'var(--muted2)', textAlign: 'left' }}>{['Pessoa', 'Entrou', 'Viu', 'Clicou', 'Checkout', 'Pagou $1', 'Plano', 'Créditos', 'Filmes'].map((h) => <th key={h} style={{ padding: '4px 8px', fontWeight: 700 }}>{h}</th>)}</tr></thead>
              <tbody>
                {m.entrantes.length === 0 && <tr><td colSpan={9} style={{ padding: 8, color: 'var(--muted2)' }}>Ninguém ainda desde o marco.</td></tr>}
                {m.entrantes.map((e) => (
                  <tr key={e.id} data-testid="entrante" style={{ borderTop: '1px solid rgba(255,255,255,0.04)', background: e.paid1At ? 'rgba(52,211,153,.06)' : undefined }}>
                    <td style={{ padding: '4px 8px', fontFamily: 'ui-monospace, monospace' }}><PessoaLink id={e.id}>{e.email}</PessoaLink></td>
                    <td style={{ padding: '4px 8px' }}>{timeAgo(e.bornAt)}</td>
                    <td style={{ padding: '4px 8px' }}>{e.sawDoor ? '✓' : '—'}</td>
                    <td style={{ padding: '4px 8px' }}>{e.clicked ? '✓' : '—'}</td>
                    <td style={{ padding: '4px 8px' }}>{e.checkout ? '✓' : '—'}</td>
                    <td style={{ padding: '4px 8px', color: e.paid1At ? '#5FD4A4' : 'var(--muted2)', fontWeight: e.paid1At ? 800 : 400 }}>{e.paid1At ? timeAgo(e.paid1At) : '—'}</td>
                    <td style={{ padding: '4px 8px' }}>{e.plan ?? '—'}</td>
                    <td style={{ padding: '4px 8px' }}>{e.credits ?? '—'}{e.paid1At && e.credits != null ? ` · usou ${Math.max(0, CARD_ENTRY_TRIAL_CREDITS - e.credits)} de ${CARD_ENTRY_TRIAL_CREDITS}` : ''}</td>
                    <td style={{ padding: '4px 8px' }}>{e.films}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
        )}
        {/* 💰 Revenue */}
        <Section emoji="💰" title="Revenue">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {/* KINEO-MRR-PRECO-PAGO-2026-09-28 — o valor é o que cada assinante paga (última fatura);
                a tabela nova e a Stripe ao vivo ficam no rótulo, e o rótulo diz quantos caíram na tabela. */}
            <Kpi
              label="MRR estimado"
              value={fmtMoney(m.mrrPaidUsd)}
              sub={`Histórico · ${m.mrrPaidLabel} · tabela nova ${fmtMoney(m.mrrTableUsd)}${m.mrrStripeUsd != null ? ` · Contratos Stripe ${fmtMoney(m.mrrStripeUsd)} (${m.mrrStripeCounted} com valor, inclui atrasos)` : ' · Stripe indisponível agora'}`}
              accent="245,245,247"
            />
            {/* KINEO-RECEITA-LIQUIDA-2026-09-21 — fundador: "tem gente que faz top-up e fica comprando; o admin só mostra MRR".
                Stripe = fonte (cobranças pagas, conta interna fora, líquido = balance_transaction.net − estornos, BRL→USD
                pela taxa da casa). Assinaturas = cobrança com fatura; avulsos = checkout de pagamento único (pacotes). */}
            {/* KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — vendas pela régua nova (_shared/sales): checkout, renovação, troca de plano,
                troca para o anual e subida para o Business, UMA por fatura/sessão. Antes só payment_success contava. */}
            <Kpi
              label="Vendas · 7 d"
              value={String(m.sales.d7.count)}
              sub={`${fmtMoney(m.sales.d7.usd)}${m.sales.d7NotCheckout > 0 ? ` · ${m.sales.d7NotCheckout} fora do checkout` : ''} · 30 d: ${m.sales.d30.count} (${fmtMoney(m.sales.d30.usd)}) · última: ${m.sales.last ? `${m.sales.last.at.slice(0, 10)} · ${saleKindLabel(m.sales.last.kind)} · ${fmtMoney(m.sales.last.usd)}` : 'nenhuma'}`}
              tooltip="Conta todo pagamento confirmado pela Stripe: checkout, renovação, troca de plano (inclui a troca para o anual) e subida para o Business. Uma venda por fatura ou sessão; a mesma fatura gravada em dois eventos conta uma vez. Conta interna fora."
              accent="245,245,247"
            />
            <Kpi
              label="Receita líquida 30 d"
              value={m.revenue ? fmtMoney(m.revenue.windows.d30.netUsd) : '—'}
              sub={m.revenue
                ? `bruto ${fmtMoney(m.revenue.windows.d30.grossUsd)} · assinaturas ${fmtMoney(m.revenue.windows.d30.subscriptionsNetUsd)} · avulsos ${fmtMoney(m.revenue.windows.d30.packsNetUsd)} · ${m.revenue.windows.d30.charges} cobranças · 7 d ${fmtMoney(m.revenue.windows.d7.netUsd)} · mês ${fmtMoney(m.revenue.windows.mtd.netUsd)}`
                : 'Stripe indisponível agora — sem número inventado'}
              accent="245,245,247"
            />
            <Kpi
              label="Avulsos (pacotes) 30 d"
              value={m.revenue ? fmtMoney(m.revenue.windows.d30.packsNetUsd) : '—'}
              sub={m.revenue
                ? `${m.revenue.windows.d30.packsCount} compras · ${m.revenue.windows.d30.packsBuyers} compradores · ${m.revenue.windows.d30.packsBuyersSubscribers} já assinam · 90 d ${fmtMoney(m.revenue.windows.d90.packsNetUsd)} (${m.revenue.windows.d90.packsCount})`
                : 'Stripe indisponível agora'}
            />
            {SHOW_VERSAO_B_PANEL && (
            <Kpi
              label="Trials $1"
              value={String(m.trialsActive)}
              sub={`viram ${fmtMoney(m.trialPotentialMrrUsd)}/mês no dia 8 · não contam como pagante`}
            />
            )}
            <Kpi
              label="Paying by plan"
              value={String(m.payingTotal)}
              sub={`Starter ${m.payingByPlan.starter} · Creator ${m.payingByPlan.creator} · Studio ${m.payingByPlan.studio}`}
            />
            <Kpi
              label="One-time revenue"
              value="—"
              sub={`${m.oneTimePurchases} external one-time purchases`}
              tooltip="Starter Pack amounts are not stored in the events table (payment_success has no amount). Shows — until Stripe amounts are persisted."
            />
            <Kpi
              label="ARPU"
              value={m.arpuUsd != null ? fmtMoney(m.arpuUsd) : '—'}
              tooltip={m.arpuUsd == null ? 'No external paying users yet — ARPU is undefined (MRR ÷ 0).' : undefined}
            />
          </div>
        </Section>

        {/* 📈 Growth */}
        <Section emoji="📈" title="Growth">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Signups · today" value={String(m.signupsToday)} />
            <Kpi
              label="Signups · 7d"
              value={String(m.signups7d)}
              sub={m.wowPct != null ? `${m.wowPct >= 0 ? '+' : ''}${m.wowPct.toFixed(0)}% WoW (prev ${m.signupsPrev7d})` : `prev week ${m.signupsPrev7d}`}
            />
            <Kpi label="Signups · 30d" value={String(m.signups30d)} />
            <Kpi
              label="WoW"
              value={m.wowPct != null ? `${m.wowPct >= 0 ? '+' : ''}${m.wowPct.toFixed(0)}%` : '—'}
              tooltip={m.wowPct == null ? 'Previous week had 0 signups — week-over-week % is undefined.' : undefined}
            />
          </div>
          <div className="mt-3 p-4" style={CARD}>
            <div className="mb-2 text-[10px] font-extrabold uppercase tracking-[.14em]" style={{ color: '#9AA3B2' }}>
              External signups · last 14 days
            </div>
            <div className="flex items-end gap-1.5" style={{ height: 90 }}>
              {m.days14.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${d.date}: ${d.count} signup${d.count === 1 ? '' : 's'}`}>
                  <div className="flex w-full items-end justify-center" style={{ height: 70 }}>
                    <div
                      style={{
                        width: '60%',
                        height: d.count > 0 ? `${Math.max(6, Math.round((d.count / maxDay) * 100))}%` : 2,
                        background: d.count > 0 ? 'rgba(41,151,255,.85)' : 'rgba(134,134,139,.35)',
                        borderRadius: 3,
                      }}
                    />
                  </div>
                  <span className="text-[8px] font-bold" style={{ color: '#8A93A3' }}>{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* ⚡ Activation */}
        <Section emoji="⚡" title="Activation">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi
              label="Activation · all-time"
              value={fmtPct(m.activatedAll, m.externalUsers)}
              sub={`${m.activatedAll} of ${m.externalUsers} made ≥1 video`}
            />
            <Kpi
              label="Activation · 7d cohort"
              value={fmtPct(m.activated7d, m.signups7d)}
              sub={`${m.activated7d} of ${m.signups7d} new signups`}
              tooltip={m.signups7d === 0 ? 'No external signups in the last 7 days.' : undefined}
            />
            <Kpi
              label="Signup → 1st video"
              value={fmtMinutes(m.avgFirstVideoMins)}
              sub="average, activated users"
              tooltip={m.avgFirstVideoMins == null ? 'No activated external users yet.' : undefined}
            />
            <Kpi label="Videos" value={String(m.videosToday)} sub={`today · ${m.videos7d} last 7d`} />
          </div>
        </Section>

        {/* 🔁 Retention */}
        <Section emoji="🔁" title="Retention & engagement">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Active users · 7d" value={String(m.activeUsers7d)} sub="generated ≥1 video" />
            <Kpi
              label="Week-2 return"
              value={fmtPct(m.week2Returned, m.week2CohortSize)}
              sub={`${m.week2Returned} of ${m.week2CohortSize} (signed up 7–14d ago)`}
              tooltip={m.week2CohortSize === 0 ? 'No external signups 7–14 days ago — cohort is empty.' : 'Made a video in their 2nd week after signup.'}
            />
            <Kpi label="Credits spent · 7d" value={String(m.creditsSpent7d)} />
            <Kpi label="External users" value={String(m.externalUsers)} sub={`${m.internalCount} internal excluded`} />
          </div>
        </Section>

        {/* 🎯 Funnel */}
        <Section
          emoji="🎯"
          title="Funnel"
          right={
            <Link href="/admin/funnel" className="text-[12px] font-bold" style={{ color: '#8DB4FF' }}>
              ver completo →
            </Link>
          }
        >
          <div className="p-4" style={CARD}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {funnelSteps.map((s, i) => (
                <div key={s.label} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <div className="text-[10px] font-extrabold uppercase tracking-[.12em]" style={{ color: '#9AA3B2' }}>
                    {i > 0 ? '↳ ' : ''}{s.label}
                  </div>
                  <div className="mt-1 text-xl font-semibold" style={{ color: i === funnelSteps.length - 1 ? '#8DB4FF' : '#F2F4F7' }}>
                    {s.count}
                  </div>
                  <div className="text-[11px] font-semibold" style={{ color: '#8A93A3' }}>
                    {i === 0 ? 'external, all-time' : `${fmtPct(s.count, funnelSteps[i - 1].count)} of prev`}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10.5px]" style={{ color: '#8A93A3' }}>
              Tried checkout = abandoned Stripe session ∪ checkout click (click_events + events).
            </p>
          </div>
        </Section>

        {/* 🚨 Health */}
        <Section emoji="🚨" title="Health">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-3">
              <Kpi
                label="Failed renders · 7d"
                value={String(m.failedRenders7d)}
                accent={m.failedRenders7d > 0 ? '239,68,68' : '41,151,255'}
                sub="videos.status = failed"
              />
              <Kpi
                label="Auto refunds · 7d"
                value={String(m.refunds7d)}
                accent={m.refunds7d > 0 ? '239,68,68' : '41,151,255'}
                sub="credit_debits refunded"
              />
            </div>
            <div className="p-4" style={CARD}>
              <div className="mb-2 text-[10px] font-extrabold uppercase tracking-[.14em]" style={{ color: '#9AA3B2' }}>
                Last external signups
              </div>
              <div className="space-y-1.5">
                {m.recentSignups.map((s, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <span className="truncate text-[12.5px] font-semibold" style={{ color: '#F2F4F7' }}>{s.masked}</span>
                    <span className="flex flex-shrink-0 items-center gap-2 text-[11px] font-bold" style={{ color: '#8A93A3' }}>
                      {s.utm ? (
                        <span className="rounded px-1.5 py-0.5" style={{ background: 'rgba(41,151,255,.12)', color: '#8DB4FF' }}>{s.utm}</span>
                      ) : null}
                      {timeAgo(s.at)}
                    </span>
                  </div>
                ))}
                {m.recentSignups.length === 0 ? (
                  <p className="text-[12px]" style={{ color: '#8A93A3' }}>No external signups yet.</p>
                ) : null}
              </div>
            </div>
          </div>
        </Section>

        <p className="mt-6 text-[10.5px]" style={{ color: '#48484a' }}>
          Server-rendered on request · {INTERNAL_ACCOUNTS_LABEL} ({m.internalCount}) · sources: profiles, videos, events,
          credit_debits, checkout_abandoned, click_events.
        </p>
      </div>
    </div>
  )
}
