// Affiliate self-serve — "my dashboard" data.
// GET, auth required. Looks up the affiliate row owned by the signed-in user
// (service-role, since RLS on the affiliate_* tables is deny-all) and returns
// their share link, lifetime stats and commission earnings. Commissions are
// in cents. The separate paidViews amounts are already in USD.

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { AFFILIATE_COUPON_PERCENT, mintCouponIfMissing, type AffiliateCouponAdminDb } from '@/lib/affiliateCoupon'
import { BRL_PER_USD_HOUSE } from '@/lib/settlementCurrency'
// KINEO-AFILIADOS-40-2026-10-06 — o painel mostra a taxa que o webhook paga (programa = piso), não a gravada na linha.
import { effectiveAffiliateCommissionRate } from '@/lib/affiliateCommission'
// KINEO-PARTNERS-PACOTE-2026-10-03 — estado do pacote de demonstração no painel do parceiro.
import {
  partnerPackStage,
  PARTNER_PACK_DAYS,
  PARTNER_PACK_LIVE,
  PARTNER_PACK_STAGE1_CREDITS,
  PARTNER_PACK_STAGE2_CREDITS,
  type PartnerPackRow,
} from '@/lib/partnerPack'
// KINEO-AFILIADO-POR-POST-1610 — "Your links": desempenho por post (`&p=`) e origem, 30 dias, só contagens do próprio.
import { readAffiliateLinkStats } from '@/lib/affiliatePostStats'
import { readAll } from '@/lib/supabase/readAll'
import { partnerStatement } from '@/lib/partnerStatement'
import { readPaidViews, type PaidView } from '@/lib/affiliatePaidViews'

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

interface CommissionRow {
  created_at: string | null
  type: string | null
  amount_gross: number | null
  commission_amount: number | null
  currency: string | null
  status: string | null
}

// KINEO-AFILIADOS-FABLE-0912 — a oferta pública do programa (desconto do 1º mês para quem chega pelo link) sai daqui
// para a página /affiliate, que é de cliente e não pode importar lib/affiliateCoupon.ts (ela carrega a Stripe).
// Só o percentual: nenhum dado de pessoa, e por isso vai também no 401 e para quem ainda não é afiliado.
const PUBLIC_OFFER = { first_month_percent: AFFILIATE_COUPON_PERCENT } as const

export async function GET() {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated', offer: PUBLIC_OFFER }, { status: 401 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Service role not configured' }, { status: 500 })
    }

    const admin = createSupabaseAdmin(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Find the affiliate owned by this user.
    const { data: affiliate, error: affiliateError } = await admin
      .from('affiliates')
      .select('id, code, status, commission_rate, coupon_code, created_at')
      .eq('user_id', user.id)
      .maybeSingle()

    if (affiliateError) return NextResponse.json({ error: 'Account unavailable' }, { status: 503 })
    if (!affiliate) {
      return NextResponse.json({ isAffiliate: false, offer: PUBLIC_OFFER })
    }

    const affiliateId = affiliate.id

    // Cunha o cupom na primeira visita ao painel (ver bloco no topo do arquivo).
    const couponCode = await mintCouponIfMissing(admin as unknown as AffiliateCouponAdminDb, {
      id: affiliate.id,
      code: affiliate.code as string,
      status: affiliate.status as string,
      coupon_code: (affiliate.coupon_code as string | null) ?? null,
    })

    // Lifetime click + referral counts.
    const [{ count: clicks, error: clickError }, { count: signups, error: signupError }, { count: paid, error: paidError }] = await Promise.all([
      admin
        .from('affiliate_clicks')
        .select('id', { count: 'exact', head: true })
        .eq('affiliate_id', affiliateId),
      admin
        .from('affiliate_referrals')
        .select('id', { count: 'exact', head: true })
        .eq('affiliate_id', affiliateId),
      admin
        .from('affiliate_referrals')
        .select('id', { count: 'exact', head: true })
        .eq('affiliate_id', affiliateId)
        .eq('status', 'paid'),
    ])

    // Keep the entire ledger owner-scoped and paginated, including when it exceeds
    // PostgREST's default page. Never present a failed or partial read as zero.
    let rows: CommissionRow[] = []
    let statement: ReturnType<typeof partnerStatement> = null
    try {
      const ledger = await readAll<CommissionRow>(
        () => admin.from('affiliate_commissions')
          .select('id, created_at, type, amount_gross, commission_amount, currency, status')
          .eq('affiliate_id', affiliateId),
        { route: '/api/affiliate/me', table: 'affiliate_commissions' },
      )
      rows = (ledger.data ?? []).sort((a, b) => Date.parse(b.created_at ?? '') - Date.parse(a.created_at ?? ''))
      statement = partnerStatement(rows, BRL_PER_USD_HOUSE)
    } catch {
      console.warn('[affiliate/me] commission statement unavailable')
    }

    const recent = rows.slice(0, 20).map((c) => ({
      created_at: c.created_at,
      type: c.type,
      amount_gross: c.amount_gross ?? 0,
      commission_amount: c.commission_amount ?? 0,
      currency: c.currency ?? 'usd',
      status: c.status,
    }))

    // KINEO-PARTNERS-PACOTE-2026-10-03 — pacote de demonstração (etapas, post, prazo). Tabela ausente = indisponível.
    let partnerPack: Record<string, unknown> = { available: false }
    try {
      const { data: pack, error: packErr } = await admin
        .from('partner_packs')
        .select('id, affiliate_id, user_id, courtesy_grant_id, stage1_at, post_url, post_status, post_submitted_at, post_reviewed_at, stage2_at')
        .eq('affiliate_id', affiliateId)
        .maybeSingle()
      if (!packErr) {
        const row = (pack as PartnerPackRow | null) ?? null
        let endsAt: string | null = null
        if (row?.courtesy_grant_id) {
          const { data: grant } = await admin.from('courtesy_grants').select('ends_at, status').eq('id', row.courtesy_grant_id).maybeSingle()
          endsAt = grant?.status === 'active' ? ((grant.ends_at as string | null) ?? null) : null
        }
        partnerPack = {
          available: true,
          live: PARTNER_PACK_LIVE,
          stage: partnerPackStage(row),
          post_status: row?.post_status ?? 'none',
          post_url: row?.post_url ?? null,
          courtesy_ends_at: endsAt,
          stage1_credits: PARTNER_PACK_STAGE1_CREDITS,
          stage2_credits: PARTNER_PACK_STAGE2_CREDITS,
          days: PARTNER_PACK_DAYS,
        }
      }
    } catch {
      partnerPack = { available: false }
    }

    // KINEO-AFILIADO-POR-POST-1610 — escopo = o affiliate_id achado pelo user_id da SESSÃO (acima), nunca parâmetro do
    // navegador. Leitura paginada; se falhar, o painel mostra "indisponível" em vez de um zero que mente.
    let links: Record<string, unknown> = { available: false }
    try {
      links = await readAffiliateLinkStats(admin, affiliateId)
    } catch (err) {
      console.warn('[affiliate/me] links unavailable:', err instanceof Error ? err.message.slice(0, 160) : 'unknown')
      links = { available: false }
    }

    // KINEO-AFILIADOS-FABLE-0912 — filmes prontos na conta do PRÓPRIO afiliado (só a contagem). O painel usa para
    // mandar quem nunca fez um filme fazer o primeiro: 33 de 54 afiliados nunca tinham feito (banco, 09/12).
    let ownFilms: number | null = null
    try {
      const { count, error: filmsErr } = await admin
        .from('videos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'completed')
      ownFilms = filmsErr ? null : (count ?? 0)
    } catch {
      ownFilms = null
    }

    let paidViews: PaidView[] | undefined
    try {
      const posts = await readPaidViews(admin, { userId: user.id, code: affiliate.code })
      paidViews = posts.slice(0, 5).map(post => post.view)
    } catch {
      console.warn('[affiliate/me] paid views unavailable')
    }

    return NextResponse.json({
      offer: PUBLIC_OFFER,
      paidViews,
      own_films: ownFilms,
      partner_pack: partnerPack,
      links,
      isAffiliate: true,
      affiliate: {
        code: affiliate.code,
        status: affiliate.status,
        commission_rate: effectiveAffiliateCommissionRate(affiliate.commission_rate, affiliate.created_at),
        coupon_code: couponCode,
      },
      link: 'https://www.usekineo.com/a/' + affiliate.code,
      stats: clickError || signupError || paidError || clicks == null || signups == null || paid == null
        ? undefined : { clicks, signups, paid },
      earnings: statement?.earnings,
      commission_days: statement?.days,
      recent,
    })
  } catch (err) {
    console.error('[affiliate/me] unexpected:', err)
    return NextResponse.json({ error: 'Failed to load affiliate' }, { status: 500 })
  }
}
