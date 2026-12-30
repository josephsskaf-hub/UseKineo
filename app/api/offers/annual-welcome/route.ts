// KINEO-OFERTA-3H-0411 — a oferta do anual desta conta, para o /pricing. O servidor decide: a janela é o created_at da conta (getUser) + 3 h, e has_paid.
// Só lê; nada cobra nem grava. Quem cobra é /api/stripe/checkout, com a MESMA régua (resolveAnnualOffer). Leitura que falha = sem oferta e sem relógio:
// nunca se mostra um relógio que não seja real. Resposta privada: muda por conta e não pode ir para cache nenhum.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { resolveAnnualOffer } from '@/lib/billing/annualWelcomeOffer'
import { BF2026_ENDS_AT, bf2026CheckoutEligible } from '@/lib/billing/blackFriday2026'
import { MONTHLY_FIRST_MONTH_3H_LIVE, MONTHLY_FIRST_MONTH_OFFER_KIND, monthlyFirstMonthWindow } from '@/lib/billing/monthlyFirstMonthOffer' // KINEO-MENSAL-3H-0911

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(request?: Request) {
  const nowMs = Date.now()
  let quoteFor: { db: ReturnType<typeof createClient>; user: { id: string; email?: string } } | null = null
  let conta: { db: ReturnType<typeof createClient>; id: string } | null = null
  let signedIn = false
  let accountCreatedAt: string | null = null
  let hasPaid: boolean | null = true // sem leitura confirmada, a janela fica fechada
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    // No session at all is a visitor, who may see an offer that needs no account. Any other failed read stays closed.
    if (!user && (!authError || authError.name === 'AuthSessionMissingError')) hasPaid = null
    if (user) {
      signedIn = true
      conta = { db: supabase, id: user.id }
      accountCreatedAt = user.created_at
      const { data, error } = await supabase.from('profiles').select('has_paid').eq('id', user.id).single()
      if (!error && data) hasPaid = (data as { has_paid?: boolean | null }).has_paid ?? null
      if (request && new URL(request.url).searchParams.get('surface') === 'same_film_download') {
        quoteFor = { db: supabase, user }
      }
    }
  } catch {
    signedIn = false
    hasPaid = true
  }
  // KINEO-BF-SO-STARTER-2311 [fundador 16/11] — a Black Friday vale só no Starter. Dois campos, cada um com o seu relógio:
  //   · `offer`/`endsAtMs`: o MESMO de antes (com a Black Friday aberta, 'black_friday_2026' até BF2026_ENDS_AT; fora dela, as 3 h ou nada). A barra do
  //     topo, a caixa de presente e o /pricing recebem o que sempre receberam; o /pricing só pinta a Black Friday nos planos de bf2026CoversTier.
  //   · `welcomeOffer`/`welcomeEndsAtMs`: SÓ com a Black Friday aberta — as 3 h da conta nova nos planos que a Black Friday não cobre (o Creator), com o
  //     fim em created_at + 3 h, pelo MESMO portão por plano do checkout. Fora da Black Friday é sempre null (as 3 h já estão em `offer`).
  // KINEO-BF-TODOS-ANUAIS-2611 [dono 26/11] — com os 3 anuais na Black Friday o Creator também sai 'black_friday_2026', então `welcomeOffer` fica null na
  // janela (o campo segue aqui para o dia em que a lista da BF encolher de novo). Fora da Black Friday nada muda.
  const base = { isAnnual: true, signedIn, accountCreatedAt, hasPaid, bfEndsAtMs: Date.parse(BF2026_ENDS_AT), nowMs }
  const offer = resolveAnnualOffer({ ...base, tier: 'starter', bfOpen: bf2026CheckoutEligible({ tier: 'starter', isAnnual: true, nowMs }) })
  const creator = offer?.kind === 'black_friday_2026'
    ? resolveAnnualOffer({ ...base, tier: 'basic', bfOpen: bf2026CheckoutEligible({ tier: 'basic', isAnnual: true, nowMs }) })
    : null
  const welcomeOffer = creator?.kind === 'welcome_3h' ? creator : null
  // KINEO-MENSAL-3H-0911 [fundador 09/11: "vai para 30% nas 3 primeiras horas"] — os 30% do 1º mês no mensal: o MESMO relógio (created_at + 3 h) e a mesma
  // leitura de has_paid. Independe da Black Friday (que só mexe no anual). Quem cobra é o checkout, que confere de novo (parceiro, cupom, uso anterior).
  let monthly = monthlyFirstMonthWindow({ live: MONTHLY_FIRST_MONTH_3H_LIVE, signedIn, accountCreatedAt, hasPaid, nowMs })
  // JANEIRO 2027 — a oferta é uma vez por conta. has_paid fecha quem pagou; aqui se confere, como o checkout, a conta que já levou o 1º mês com desconto e
  // perdeu essa marca: a tela não pode mostrar a metade que a cobrança vai recusar. Só lê a Stripe de quem já tem cliente nela.
  if (monthly?.campaign === 'january' && conta) {
    const { firstMonthAlreadyUsed } = await import('@/lib/billing/monthlyFirstMonthUsed')
    if (await firstMonthAlreadyUsed(conta.db, conta.id)) monthly = null
  }
  let starterQuote: { actor: string; eligible: boolean } | null = null
  if (quoteFor) {
    const { sameFilmStarterQuote } = await import('@/lib/billing/sameFilmStarterQuote0712')
    starterQuote = await sameFilmStarterQuote(quoteFor.db, quoteFor.user, hasPaid === false && monthly !== null, monthly?.campaign === 'january')
  }
  return NextResponse.json(
    {
      nowMs, offer: offer?.kind ?? null, endsAtMs: offer?.endsAtMs ?? null,
      welcomeOffer: welcomeOffer ? welcomeOffer.kind : null, welcomeEndsAtMs: welcomeOffer?.endsAtMs ?? null, // KINEO-BF-SO-STARTER-2311
      monthlyOffer: monthly ? MONTHLY_FIRST_MONTH_OFFER_KIND : null, monthlyEndsAtMs: monthly?.endsAtMs ?? null,
      ...(monthly?.campaign === 'january' ? { monthlyPercentOff: monthly.percentOff, monthlyCampaign: monthly.campaign } : {}), // só em janeiro: sem isto a tela usa o percentual de sempre (monthlyFirstMonthAnswer)
      ...(starterQuote ? { starterQuote } : {}),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
