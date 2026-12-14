// Push #410 — Admin Overview API (one-page dashboard).
// Single round-trip payload for /admin: top KPIs, recent logins, and
// purchase-intent leads (started checkout / has Stripe customer but never
// paid). Service-role only, gated to admin emails, returns ONLY safe fields.

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { isInternalEmail } from '@/lib/internalAccounts'
import { fetchAllRows } from '@/app/api/admin/_shared/db'
import { PAID_PLANS, PLAN_PRICE_USD, isTrialPlan } from '@/app/api/admin/_shared/mrr'
// KINEO-MRR-PRECO-PAGO-2026-09-28 — o MRR é o que cada assinante PAGA (última fatura), não a tabela de hoje.
import { MRR_PAID_EVENT_NAMES, paidMonthlyUsdByUser, paidMrrSourceLabel, subscriberMrr, type PaidAmountEvent, type PaidMonthly } from '@/app/api/admin/_shared/mrr'
// KINEO-CORTESIA-2026-10-03 — conta cortesia (creator_trial/studio_trial do admin) entra com o plano REAL de antes:
// nem pagante, nem trial de $1, nem MRR potencial.
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'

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

const ADMIN_EMAILS = new Set([
  'josephsskaf@gmail.com',
  'josephskaf@hotmail.com',
])

// Monthly prices in USD for the MRR estimate.
//
// KINEO-PILOT-99-2026-07-26 — este mapa estava digitado à mão e tinha DOIS
// defeitos que faziam a rota subestimar a receita:
//   1. starter valia 11.9 aqui e 9.90 em lib/pricing — número morto de uma
//      tabela de preço anterior, nunca atualizado.
//   2. NÃO existia nenhuma entrada de autopilot. Como PAID_PLANS era uma lista
//      literal separada, um assinante de $299 JÁ EXISTENTE não contava nem
//      como cliente pago nem como MRR nesta rota — enquanto /admin (que usa
//      seu próprio mapa) contava. Duas telas de dinheiro discordando é pior
//      que uma errada, porque nenhuma das duas parece suspeita sozinha.
// Agora deriva de lib/pricing, igual /admin, e PAID_PLANS deriva das chaves.
// KINEO-ADMIN-FONTE-UNICA-2026-09-08 — a tabela local morreu: PAID_PLANS e
// PLAN_PRICE_USD vêm de app/api/admin/_shared/mrr (uma fonte para todo o admin).

// Push #417 — keep founder/test/throwaway accounts out of every dashboard
// number so Joseph sees only REAL customers.
// Push #482 — delegated to lib/internalAccounts (single source of truth; the
// old inline patterns missed victoriaskaf96@gmail.com and joseph+%@gmail.com,
// which made internal test subscriptions count as MRR).
function isTestEmail(email: string): boolean {
  return isInternalEmail(email)
}

export async function GET() {
  try {
    const cookieClient = createClient()
    const {
      data: { user },
    } = await cookieClient.auth.getUser()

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

    const now = Date.now()
    const dayMs = 24 * 60 * 60 * 1000
    const since7d = new Date(now - 7 * dayMs).toISOString()
    const since24h = new Date(now - 1 * dayMs).toISOString()

    // ── auth.users (emails, created_at, last_sign_in_at) ────────────────
    // KINEO-ADMIN-1000-2026-09-01 — TRUNCAMENTO SISTEMICO (item 3 da auditoria
    // de 28/08, consertado hoje porque o fundador viu o MRR errado ao vivo):
    // `listUsers({ perPage: 1000 })` lia SO a primeira pagina. Com 1.400+
    // usuarios, totalUsers dizia 999 e 4 dos 7 pagantes nao existiam para o
    // painel (3 pagantes / $51 na tela contra 7 / $109 no banco). Agora
    // percorre TODAS as paginas ate uma vir curta.
    const allAuthUsers: Array<{ id: string; email?: string | null; created_at?: string; last_sign_in_at?: string | null }> = []
    for (let page = 1; page <= 50; page++) {
      const { data: authData, error: authErr } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
      if (authErr) {
        console.error('[admin/overview] listUsers error:', authErr.message)
        return NextResponse.json({ error: 'Failed to list users' }, { status: 500 })
      }
      const batch = authData?.users ?? []
      allAuthUsers.push(...batch)
      if (batch.length < 1000) break
    }
    // Push #417 — drop test/founder accounts from EVERYTHING below.
    const excludedIds = new Set(
      allAuthUsers.filter((u) => isTestEmail(u.email ?? '')).map((u) => u.id)
    )
    const authUsers = allAuthUsers.filter((u) => !excludedIds.has(u.id))
    const emailById = new Map<string, string>()
    for (const u of authUsers) emailById.set(u.id, u.email ?? '')

    // ── profiles (plan, credits, stripe customer) ────────────────────────
    const planById = new Map<string, string>()
    const hasStripeById = new Map<string, boolean>()
    const creditsById = new Map<string, number>()
    try {
      // KINEO-ADMIN-1000-2026-09-01 — select sem paginacao = 1000 linhas em
      // silencio (db.max_rows). fetchAllRows percorre em paginas ordenadas.
      const profs = await fetchAllRows<{ id: string; plan: string | null; plan_expires_at: string | null; stripe_customer_id: string | null; video_credits: number | null }>(admin, 'profiles', 'id, plan, plan_expires_at, stripe_customer_id, video_credits', undefined, '/api/admin/overview'
      )
      for (const p of maskCourtesyPlans(profs, await loadActiveCourtesyGrants(admin, '/api/admin/overview'))) {
        if (excludedIds.has(p.id)) continue // #417 — skip test/founder accounts
        const plan = (p.plan ?? 'free').trim().toLowerCase()
        const expired = p.plan_expires_at && !(Date.parse(p.plan_expires_at) > Date.now())
        planById.set(p.id, expired || plan.endsWith('_pilot') ? 'free' : plan)
        hasStripeById.set(p.id, !!p.stripe_customer_id)
        creditsById.set(p.id, p.video_credits ?? 0)
      }
    } catch (e) {
      console.warn('[admin/overview] profiles query failed:', e)
      throw e // incomplete reads must not become zero-valued metrics
    }

    // ── videos (totals + first video per user for the activation funnel) ──
    // Push #433 — also aggregate per-user credit spend (Joseph: "quero saber
    // quais vídeos essas pessoas estão fazendo e como o crédito tá sendo
    // gasto"). quality_mode + credits_used live on the videos row.
    let videosTotal = 0
    let videos7d = 0
    const firstVideoByUser = new Map<string, string>() // Push #426
    type VideoLite = { title: string; engine: string; credits: number; at: string | null }
    type Spend = { videosCount: number; creditsSpent: number; fast: number; ai: number; kling: number; other: number; recent: VideoLite[] }
    const spendByUser = new Map<string, Spend>()
    const engineLabel = (q: string | null): 'fast' | 'ai' | 'kling' | 'other' => {
      if (q === 'fast') return 'fast'
      if (q === 'cinematic_ai' || q === 'basic_ai') return 'ai'
      if (q === 'cinematic_kling') return 'kling'
      return 'other' // legacy null/basic/pro rows
    }
    try {
      // #417 — count client-side so test/founder videos are excluded.
      // KINEO-ADMIN-1000-2026-09-01 — videos ja passa de 1.100 linhas: sem
      // paginacao o total do painel parava em 1000 para sempre.
      const vids = await fetchAllRows<{
        user_id: string | null
        created_at: string | null
        title: string | null
        topic: string | null
        quality_mode: string | null
        credits_used: number | null
      }>(admin, 'videos', 'user_id, created_at, title, topic, quality_mode, credits_used', undefined, '/api/admin/overview')
      for (const v of vids) {
        if (v.user_id && excludedIds.has(v.user_id)) continue
        videosTotal += 1
        if ((v.created_at ?? '') >= since7d) videos7d += 1
        if (v.user_id && v.created_at) {
          const prev = firstVideoByUser.get(v.user_id)
          if (!prev || v.created_at < prev) firstVideoByUser.set(v.user_id, v.created_at)
        }
        if (v.user_id) {
          const s = spendByUser.get(v.user_id) ?? {
            videosCount: 0, creditsSpent: 0, fast: 0, ai: 0, kling: 0, other: 0, recent: [],
          }
          const eng = engineLabel(v.quality_mode)
          s.videosCount += 1
          s.creditsSpent += v.credits_used ?? 0
          s[eng] += 1
          // First non-empty line of title/topic, trimmed for the panel.
          const rawTitle = (v.title || v.topic || '').split('\n').find((l) => l.trim()) ?? ''
          s.recent.push({
            title: rawTitle.replace(/^HOOK:?\s*/i, '').slice(0, 90) || '(untitled)',
            engine: eng,
            credits: v.credits_used ?? 0,
            at: v.created_at,
          })
          spendByUser.set(v.user_id, s)
        }
      }
      // Keep only the 5 most recent videos per user in the payload.
      for (const s of spendByUser.values()) {
        s.recent.sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? 1 : -1))
        s.recent = s.recent.slice(0, 5)
      }
    } catch (e) {
      console.warn('[admin/overview] videos count failed:', e)
      throw e // incomplete reads must not become zero-valued metrics
    }

    // ── Activation funnel (Push #426) ─────────────────────────────────────
    // Cohort view per signup day (last 14 days): how many signed up, how many
    // of THOSE ever generated a video, how many of those are now paying.
    // Answers "is the green gift banner working?" at a glance.
    const funnel: Array<{ date: string; signups: number; activated: number; paying: number }> = []
    {
      const byDay = new Map<string, { signups: number; activated: number; paying: number }>()
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now - i * dayMs).toISOString().slice(0, 10)
        byDay.set(d, { signups: 0, activated: 0, paying: 0 })
      }
      for (const u of authUsers) {
        const day = (u.created_at ?? '').slice(0, 10)
        const bucket = byDay.get(day)
        if (!bucket) continue
        bucket.signups += 1
        if (firstVideoByUser.has(u.id)) bucket.activated += 1
        if (PAID_PLANS.has(planById.get(u.id) ?? 'free') && !isTrialPlan(planById.get(u.id))) bucket.paying += 1
      }
      for (const [date, b] of byDay) funnel.push({ date, ...b })
    }
    const activatedTotal = authUsers.filter((u) => firstVideoByUser.has(u.id)).length

    // ── KPIs ─────────────────────────────────────────────────────────────
    const totalUsers = authUsers.length
    const newUsers7d = authUsers.filter((u) => (u.created_at ?? '') >= since7d).length
    const logins24h = authUsers.filter(
      (u) => ((u as { last_sign_in_at?: string | null }).last_sign_in_at ?? '') >= since24h
    ).length

    // KINEO-MRR-PRECO-PAGO-2026-09-28 — o valor que cada assinante paga vem dos eventos com
    // valor (checkout de assinatura + faturas); a tabela de hoje só para quem não tem valor
    // conhecido, e o rótulo diz quantos são. Mesma régua de _shared/mrr em todo o admin.
    let paidByUser = new Map<string, PaidMonthly>()
    try {
      const paidEvents = await fetchAllRows<PaidAmountEvent>(admin, 'events', 'id, user_id, name, created_at, metadata', {
        column: 'name',
        values: [...MRR_PAID_EVENT_NAMES],
      }, '/api/admin/overview')
      paidByUser = paidMonthlyUsdByUser(paidEvents)
    } catch (e) {
      console.warn('[admin/overview] paid events query failed:', e)
      throw e // incomplete reads must not become zero-valued metrics
    }

    let payingByPlan: Record<string, number> = {}
    let mrrUsd = 0
    let mrrTableUsd = 0
    const mrrSources = { counted: 0, fromInvoice: 0, fromCheckout: 0, fromTable: 0 }
    let trialsActive = 0
    let trialPotentialMrrUsd = 0
    for (const [id, plan] of planById) {
      if (PAID_PLANS.has(plan)) {
        if (isTrialPlan(plan)) { trialsActive += 1; trialPotentialMrrUsd += PLAN_PRICE_USD[plan] ?? 0; continue }
        const key = plan.replace('_trial', '')
        payingByPlan[key] = (payingByPlan[key] ?? 0) + 1
        const sub = subscriberMrr(plan, paidByUser.get(id))
        mrrUsd += sub.usd
        mrrTableUsd += sub.tableUsd
        if (sub.tableUsd > 0) {
          mrrSources.counted += 1
          if (sub.source === 'invoice') mrrSources.fromInvoice += 1
          else if (sub.source === 'checkout') mrrSources.fromCheckout += 1
          else mrrSources.fromTable += 1
        }
      }
    }
    const payingTotal = Object.values(payingByPlan).reduce((a, b) => a + b, 0)

    // ── Subscribers (Push #418 — paying customers and their plan) ────────
    const subscribers = authUsers
      .filter((u) => PAID_PLANS.has(planById.get(u.id) ?? 'free') && !isTrialPlan(planById.get(u.id)))
      .map((u) => ({
        email: u.email ?? '',
        plan: planById.get(u.id) ?? 'free',
        credits: creditsById.get(u.id) ?? 0,
        signed_up_at: u.created_at ?? null,
        last_sign_in_at: (u as { last_sign_in_at?: string | null }).last_sign_in_at ?? null,
      }))
      .sort((a, b) => ((a.signed_up_at ?? '') < (b.signed_up_at ?? '') ? 1 : -1))

    // ── Recent logins (top 20 by last_sign_in_at) ────────────────────────
    const logins = authUsers
      .filter((u) => !!(u as { last_sign_in_at?: string | null }).last_sign_in_at)
      .sort((a, b) => {
        const la = (a as { last_sign_in_at?: string }).last_sign_in_at ?? ''
        const lb = (b as { last_sign_in_at?: string }).last_sign_in_at ?? ''
        return la < lb ? 1 : la > lb ? -1 : 0
      })
      .slice(0, 20)
      .map((u) => {
        // Push #433 — credit X-ray per login: current balance, what they
        // spent and on which engine, plus their 5 most recent videos.
        const s = spendByUser.get(u.id)
        return {
          email: u.email ?? '',
          last_sign_in_at: (u as { last_sign_in_at?: string | null }).last_sign_in_at ?? null,
          plan: planById.get(u.id) ?? 'free',
          signed_up_at: u.created_at ?? null,
          credits: creditsById.get(u.id) ?? 0,
          videosCount: s?.videosCount ?? 0,
          creditsSpent: s?.creditsSpent ?? 0,
          engines: { fast: s?.fast ?? 0, ai: s?.ai ?? 0, kling: s?.kling ?? 0, other: s?.other ?? 0 },
          videos: s?.recent ?? [],
        }
      })

    // ── Purchase intent ──────────────────────────────────────────────────
    // Source 1: checkout_abandoned table (started a Stripe checkout that expired)
    type IntentRow = {
      email: string
      kind: 'abandoned_checkout' | 'warm_lead'
      tier: string | null
      amount: string | null
      at: string | null
    }
    const intent: IntentRow[] = []
    const intentEmails = new Set<string>()
    try {
      const { data: aband } = await admin
        .from('checkout_abandoned')
        .select('user_id, tier, currency, amount_total, expired_at')
        .order('expired_at', { ascending: false })
        .limit(30)
      for (const r of (aband ?? []) as Array<{
        user_id: string | null
        tier: string | null
        currency: string | null
        amount_total: number | null
        expired_at: string | null
      }>) {
        const em = r.user_id ? emailById.get(r.user_id) ?? '' : ''
        if (!em) continue
        // skip if they ended up paying
        const plan = r.user_id ? planById.get(r.user_id) ?? 'free' : 'free'
        if (PAID_PLANS.has(plan)) continue
        intent.push({
          email: em,
          kind: 'abandoned_checkout',
          tier: r.tier,
          amount:
            typeof r.amount_total === 'number' && r.currency
              ? `${(r.amount_total / 100).toFixed(2)} ${r.currency.toUpperCase()}`
              : null,
          at: r.expired_at,
        })
        intentEmails.add(em)
      }
    } catch (e) {
      console.warn('[admin/overview] checkout_abandoned query failed:', e)
    }

    // Source 2: warm leads — Stripe customer created but never paid
    for (const u of authUsers) {
      const plan = planById.get(u.id) ?? 'free'
      if (PAID_PLANS.has(plan)) continue
      if (!hasStripeById.get(u.id)) continue
      const em = u.email ?? ''
      if (!em || intentEmails.has(em)) continue
      intent.push({ email: em, kind: 'warm_lead', tier: null, amount: null, at: u.created_at ?? null })
      intentEmails.add(em)
    }
    intent.sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? 1 : -1))

    return NextResponse.json({
      kpis: {
        totalUsers,
        newUsers7d,
        logins24h,
        payingTotal,
        payingByPlan,
        trialsActive,
        trialPotentialMrrUsd,
        mrrUsd: Math.round(mrrUsd * 100) / 100,
        // KINEO-MRR-PRECO-PAGO-2026-09-28 — a tabela nova ao lado, e de onde veio cada pagante.
        mrrTableUsd: Math.round(mrrTableUsd * 100) / 100,
        mrrSourceLabel: paidMrrSourceLabel(mrrSources),
        mrrSources,
        videosTotal,
        videos7d,
        purchaseIntent: intent.length,
        // Push #426 — overall activation: users who ever generated ≥1 video
        activatedTotal,
        activationRate: totalUsers > 0 ? Math.round((activatedTotal / totalUsers) * 100) : 0,
      },
      logins,
      intent: intent.slice(0, 30),
      subscribers,
      funnel, // Push #426 — 14-day signup cohort funnel
    })
  } catch (err) {
    console.error('[admin/overview] unexpected:', err)
    return NextResponse.json({ error: 'Failed to load overview' }, { status: 500 })
  }
}
