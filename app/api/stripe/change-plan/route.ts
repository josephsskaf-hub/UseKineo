// KINEO-TROCA-DE-PLANO-2026-09-09 — a pessoa troca de plano SEM cancelar.
//
// Ordem do fundador (09/09 00h, auditoria V7): "depois de sete dias ela pode
// migrar pra qualquer plano". Até aqui o $1 era amarrado ao Creator e o único
// jeito de ir para Starter ou Studio era cancelar e comprar de novo — e o
// checkout recusa uma segunda assinatura ("You already have a Kineo
// subscription"). Esta rota fecha o buraco:
//
//   · GET  → { subscribed, tier, status, subscription_ref }  (só do perfil; zero chamada à Stripe)
//   · POST { tier, subscription_ref?, credits?, resume? } → atualiza o ITEM da assinatura na Stripe com price_data
//     inline do plano novo (a casa não tem Price no dashboard), carimba
//     metadata.tier/plan_credits (é de lá que a renovação lê o grant) e
//     atualiza o perfil na hora.
//
// Regras de dinheiro (honestas, sem mágica):
//   · trialing: troca sem proration e sem cobrança; os 80 créditos do trial
//     ficam; no dia 8 a fatura cobra o preço do plano novo e o webhook concede
//     o grant desse plano (renewalCreditsFor lê metadata.tier + amount_paid).
//   · active, upgrade: SUBIDA-MES-NOVO-2612 (CEO, 26/12) — um mês novo começa
//     hoje. A Stripe cobra AGORA o plano novo cheio menos o que sobrou do
//     atual: a menor das duas partes, dias ou créditos do plano
//     (lib/billing/descontoDaSubida2712.ts). O que é do plano no saldo vai à
//     cota inteira do novo, e o resto (recarga, presente, temporada) fica por
//     cima. A tela mostra antes o valor de hoje e o motivo dele, os créditos e a
//     nova data (preview: true, sem escrita), e a confirmação traz de volta o
//     que ela mostrou. Vale para todo
//     plano, inclusive o Business. Voltar a um plano que ela já teve neste mês
//     pago não é subida: segue sem cobrança hoje e sem crédito.
//   · active, downgrade: proration (crédito) na próxima fatura; os créditos
//     que a pessoa já tem não são retirados; o grant menor vale na renovação.
//   · anual: fora do escopo desta rota (409) — é raro e a proration anual
//     merece decisão humana.
//
// KINEO-TROCA-BUSINESS-2026-10-10 — a cobrança da subida e a descida do Business moram em lib/billing/trocaBusiness.ts;
// aqui só a orquestração (businessSwitch, no fim do arquivo):
//   · subida (qualquer plano mensal ATIVO): um pedido só, com o mês novo ('now'), sem rateio da Stripe ('none'), a
//     linha do desconto e 'error_if_incomplete' (cartão recusado = nada muda, nem a linha entra). O plano e os créditos
//     entram juntos com a fatura paga, aqui ou pelo aviso dela, uma vez por troca.
//     O Business não aceita promoção: a subida para ele REMOVE todo desconto da assinatura e do item (discounts ''), e a
//     prévia também ignora desconto — o valor mostrado é o preço cheio. Nos outros planos o desconto continua.
//   · descida (Business → Studio/Creator/Starter): agendada para o fim do período pago (Subscription Schedule,
//     proration 'none'); nada devolvido, nada cobrado hoje, nenhum crédito retirado; a renovação dá a cota nova.
//   · anual → 409 business_annual_needs_support (o Business não tem anual; o suporte troca). Teste → 409.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { writeServerEvent } from '@/lib/serverEvents'
import { BUSINESS_PRICES, TIER_PRICES, type CheckoutTier } from '@/lib/checkoutPricing'
import { creditosDoPlano, creditosNaRegra, lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612 — era TIER_CREDITS direto
import { regraGravada } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { PLANS } from '@/lib/pricing'
// KINEO-TROCA-BUSINESS-2026-10-10 — a regra da troca do Business (cobrança agora, créditos só com a fatura paga).
import type Stripe from 'stripe'
import { planSettlementAmountMinor } from '@/lib/settlementCurrency'
import { sobreOLido } from '@/lib/payments/sobreOLido' // TROCA-DE-PLANO-SALDO-2612
import { referenciaDaAssinatura, reservaDaTroca2612 } from '@/lib/billing/reservaDaTroca2612' // TROCA-DE-PLANO-SALDO-2612
import { creditosDaSubida, creditosDaTroca, creditosDaTrocaParada } from '@/lib/billing/cotaDoPeriodo2612' // TROCA-SOBE-E-DESCE-2612
import { cotaDaRenovacao } from '@/lib/billing/cotaDaRenovacao2612'
import { descontoDaSubida, doAjuste, esperandoFatura, pagoPeloMes } from '@/lib/billing/descontoDaSubida2712'
import { houseProductFor } from '@/lib/billing/annualSwitchCore'
import {
  BUSINESS_CLEAR_DISCOUNTS,
  BUSINESS_DOWNGRADE_PRORATION,
  BUSINESS_DOWNGRADE_SCHEDULED_EVENT,
  BUSINESS_SCHEDULE_SOURCE,
  BUSINESS_TIER,
  BUSINESS_UPGRADE_PAYMENT_BEHAVIOR,
  BUSINESS_UPGRADE_PRORATION,
  PLAN_ADJUSTMENT,
  TROCA_BUSINESS_TAG,
  TROCA_BUSINESS_VERSION,
  applyBusinessUpgradeGrant,
  businessDowngradeIdempotencyKey,
  discountRefsOf,
  businessDowngradePhaseMetadata,
  businessDowngradePhases,
  businessSwitchDirection,
  businessUpgradeIdempotencyKey,
  businessUpgradeMetadata,
  chargedUpgrade,
  isOwnBusinessSchedule,
  type ChargedUpgrade,
} from '@/lib/billing/trocaBusiness'

export const dynamic = 'force-dynamic'
/** TROCA-DE-PLANO-SALDO-2612 — menos que a vida da reserva (lib/billing/reservaDaTroca2612.ts): quando ela vence, quem a fez já parou. */
export const maxDuration = 60

const SWITCHABLE = new Set<CheckoutTier>(['starter', 'basic', 'pro'])
const PLAN_CHANGED_EVENT = 'plan_changed'

async function productIdForTier(tier: CheckoutTier | typeof BUSINESS_TIER, name: string): Promise<string> {
  const found = await stripe.products.search({ query: `active:'true' AND metadata['kineo_tier']:'${tier}'`, limit: 1 })
  const hit = found.data[0]
  if (hit) return hit.id
  const created = await stripe.products.create({ name: `Kineo ${name}`, metadata: { kineo_tier: tier, kineo_source: 'change-plan' } })
  return created.id
}

function tierOfPlan(plan: string | null | undefined): CheckoutTier | null {
  const raw = String(plan ?? '').toLowerCase().replace(/_trial$/, '')
  if (raw === 'creator') return 'basic'
  if (raw === 'studio') return 'pro'
  return SWITCHABLE.has(raw as CheckoutTier) ? (raw as CheckoutTier) : null
}

// KINEO-TROCA-BUSINESS-2026-10-10 — o Business fica FORA do SWITCHABLE (as linhas de sempre não o conhecem): é
// reconhecido à parte e desviado para businessSwitch. Não existe 'business_trial'.
function planIsBusiness(plan: string | null | undefined): boolean {
  return String(plan ?? '').toLowerCase() === BUSINESS_TIER
}

type AnyTier = CheckoutTier | typeof BUSINESS_TIER
/** O plano como a troca o conhece, com o Business. */
const anyTierOfPlan = (plan: string | null | undefined): AnyTier | null => tierOfPlan(plan) ?? (planIsBusiness(plan) ? BUSINESS_TIER : null)

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ subscribed: false, tier: null, status: null })
  const { data: profile } = await supabase
    .from('profiles')
    .select('plan, stripe_subscription_id')
    .eq('id', user.id)
    .maybeSingle()
  const plan = String(profile?.plan ?? '').toLowerCase()
  const tier = anyTierOfPlan(plan) // KINEO-TROCA-BUSINESS-2026-10-10
  const subscribed = Boolean(profile?.stripe_subscription_id) && tier !== null
  return NextResponse.json({
    subscribed,
    tier: subscribed ? tier : null,
    status: subscribed ? (plan.endsWith('_trial') ? 'trialing' : 'active') : null,
    subscription_ref: subscribed ? referenciaDaAssinatura(String(profile?.stripe_subscription_id)) : null, // TROCA-SOBE-E-DESCE-2612
  })
}

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: { tier?: unknown; preview?: unknown; subscription_ref?: unknown; from?: unknown; credits?: unknown; charge?: unknown; effective_at?: unknown; resume?: unknown } = {}
  try { body = await req.json() } catch { /* vazio */ }
  const target = String(body.tier ?? '').toLowerCase() as CheckoutTier
  const wantsBusiness = (target as string) === BUSINESS_TIER // KINEO-TROCA-BUSINESS-2026-10-10
  if (!SWITCHABLE.has(target) && !wantsBusiness) return NextResponse.json({ error: 'invalid_tier' }, { status: 400 })
  const wantsPreview = body.preview === true

  const { data: profile } = await supabase
    .from('profiles')
    .select(SWITCH_COLUMNS)
    .eq('id', user.id)
    .maybeSingle()
  const pedido: SwitchRequest = {
    user, target, wantsBusiness, wantsPreview,
    seenRef: typeof body.subscription_ref === 'string' ? body.subscription_ref : null,
    seenFrom: typeof body.from === 'string' ? body.from : null,
    seenCredits: typeof body.credits === 'number' ? body.credits : null,
    seenCharge: seenChargeOf(body.charge),
    seenDate: typeof body.effective_at === 'string' ? body.effective_at : null,
    resumeOnly: body.resume === true,
  }
  const recusado = refusedByProfile(profile, pedido)
  if (recusado) return recusado
  const subscriptionId = String(profile?.stripe_subscription_id)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !svc) return NextResponse.json({ error: 'env_missing' }, { status: 500 })
  const admin = createAdminClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })
  if (wantsPreview) return runSwitch({ ...pedido, subscriptionId, profile: profile as SwitchProfile, admin, writeUntil: 0 }) // a prévia só lê

  // TROCA-DE-PLANO-SALDO-2612 — uma troca por vez em cada assinatura: a reserva vem ANTES de ler a assinatura na Stripe e só sai depois de a conta gravar. Outra aba que peça outro plano no
  // meio é recusada sem chegar à Stripe. Com a reserva na mão o perfil é lido de novo, porque outra troca pode ter acabado de terminar.
  const reserva = await reservaDaTroca2612(admin, subscriptionId)
  if (reserva === 'ocupada') return NextResponse.json({ error: 'switch_in_progress' }, { status: 409 })
  if (reserva === 'falhou') return NextResponse.json({ error: 'try_again' }, { status: 503 })
  try {
    const { data: agora, error } = await admin.from('profiles').select(SWITCH_COLUMNS).eq('id', user.id).maybeSingle()
    if (error || !agora) return NextResponse.json({ error: 'try_again' }, { status: 503 })
    if (agora.stripe_subscription_id && agora.stripe_subscription_id !== subscriptionId) return NextResponse.json({ error: 'subscription_changed' }, { status: 409 })
    return refusedByProfile(agora, pedido) ?? (await runSwitch({ ...pedido, subscriptionId, profile: agora, admin, writeUntil: reserva.gravaAte }))
  } finally {
    await reserva.solta()
  }
}

type SwitchProfile = { plan?: string | null; stripe_subscription_id?: string | null; paypal_subscription_id?: string | null; video_credits?: number | null; credit_rule?: string | null }
/**
 * TROCA-SOBE-E-DESCE-2612 — `seenRef`, `seenFrom` e `seenCredits` = a assinatura, o plano de antes e os créditos que a tela mostrou quando a pessoa confirmou. Se já não são esses, nada é feito
 * e a tela pede nova confirmação. Vale para o Business também. `seenCharge` = a cobrança de hoje que ela mostrou, conferida antes de cobrar, e `seenDate` = o dia em que ela disse que a descida agendada começa (businessSwitch).
 * `resumeOnly` = "aperte de novo": só termina uma troca que a Stripe já fez para este plano nesta assinatura, e nunca pede nada novo a ela.
 */
type SwitchRequest = { user: { id: string }; target: CheckoutTier; wantsBusiness: boolean; wantsPreview: boolean; seenRef: string | null; seenFrom: string | null; seenCredits: number | null; seenCharge: SeenCharge | null; seenDate: string | null; resumeOnly: boolean }
/** TROCA-SOBE-E-DESCE-2612 — a cobrança que a prévia mostrou: o valor, a moeda, o fim do período, o instante da conta, o saldo com que ela foi feita e o dia da próxima cobrança. A tela a devolve como veio. */
type SeenCharge = { minor: number; currency: string; period_end: number; at: number; balance: number; renews: string }
/** Por quanto tempo, em segundos, uma cobrança mostrada ainda pode ser confirmada. */
const CHARGE_SHOWN_FOR_S = 30 * 60
function seenChargeOf(value: unknown): SeenCharge | null {
  const c = (value ?? {}) as Partial<SeenCharge>
  return Number.isInteger(c.minor) && typeof c.currency === 'string' && Number.isInteger(c.period_end) && Number.isInteger(c.at) && Number.isInteger(c.balance) && typeof c.renews === 'string' ? (c as SeenCharge) : null
}
const SWITCH_COLUMNS = 'plan, stripe_subscription_id, paypal_subscription_id, video_credits, credit_rule'

/** O que o perfil já decide sozinho, sem a Stripe. null = pode seguir. */
function refusedByProfile(profile: SwitchProfile | null, { target, wantsBusiness, seenRef }: SwitchRequest): NextResponse | null {
  if (!profile?.stripe_subscription_id) {
    return NextResponse.json({ error: profile?.paypal_subscription_id ? 'paypal_subscription' : 'no_subscription' }, { status: 409 })
  }
  if (seenRef && seenRef !== referenciaDaAssinatura(profile.stripe_subscription_id)) return NextResponse.json({ error: 'subscription_changed' }, { status: 409 })
  if (tierOfPlan(profile.plan) === target) return NextResponse.json({ error: 'same_plan', tier: target }, { status: 409 })
  // KINEO-TROCA-BUSINESS-2026-10-10 — de/para o Business: a regra própria.
  if (planIsBusiness(profile.plan) && wantsBusiness) return NextResponse.json({ error: 'same_plan', tier: BUSINESS_TIER }, { status: 409 })
  return null
}

/** A troca (com a reserva na mão) ou a prévia (wantsPreview: nada é gravado). */
async function runSwitch(input: SwitchRequest & { subscriptionId: string; profile: SwitchProfile; admin: SupabaseClient; writeUntil: number }): Promise<NextResponse> {
  const { user, target, wantsBusiness, wantsPreview, subscriptionId, admin, writeUntil } = input
  let profile = input.profile
  let currentTier = tierOfPlan(profile.plan)
  const inTrial = String(profile.plan ?? '').toLowerCase().endsWith('_trial')
  const onBusiness = planIsBusiness(profile.plan)
  const businessMove = wantsBusiness || onBusiness
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ['latest_invoice'] }) // TROCA-SOBE-E-DESCE-2612 — a fatura diz se o período de agora já foi cobrado
  // KINEO-CREDITO-POR-SEGUNDO-2612 — `regra` = a da assinatura, que trocar de plano não muda: o carimbo segue no ...sub.metadata. As cotas e a marca do período são contadas nela, e o que a tela
  // promete sai na unidade da conta, como entra. Sem ler a regra da conta, nada é pedido à Stripe.
  const regra = lerRegraDoCredito(sub.metadata?.credit_rule), naConta = regraGravada(profile.credit_rule)
  if (!naConta) return NextResponse.json({ error: 'try_again' }, { status: 503 })
  if (sub.metadata?.supabase_user_id && sub.metadata.supabase_user_id !== user.id) {
    return NextResponse.json({ error: 'not_owner' }, { status: 403 })
  }
  if (sub.status !== 'active' && sub.status !== 'trialing') {
    return NextResponse.json({ error: 'subscription_not_active', status: sub.status }, { status: 409 })
  }
  const item = sub.items?.data?.[0]
  const interval = item?.price?.recurring?.interval ?? null
  if (!item || interval !== 'month') {
    // KINEO-TROCA-BUSINESS-2026-10-10 — o Business é só mensal: quem paga anual segue pelo suporte, com o motivo certo.
    if (businessMove) return NextResponse.json({ error: 'business_annual_needs_support', interval }, { status: 409 })
    return NextResponse.json({ error: 'annual_needs_support', interval }, { status: 409 })
  }
  // TROCA-DE-PLANO-SALDO-2612 — a Stripe já está num plano e a conta ficou no de antes: uma troca parou entre as duas. A Stripe é a verdade: a conta acompanha primeiro, sem nova cobrança, e
  // só então o pedido de agora segue. Se era este mesmo pedido, está feito.
  // SUBIDA-MES-NOVO-2612 — se a troca parada foi uma subida, ela já foi cobrada: a conta acompanha com o plano e os créditos dela, pela mesma função e com a mesma marca do aviso da fatura. Enquanto
  // isso nada novo é pedido à Stripe, porque outro pedido trocaria o número que aquela fatura ainda vai dar.
  const parada = stoppedSwitch(sub, currentTier)
  const subida = parada ? chargedUpgrade(sub) : null
  // TROCA-SOBE-E-DESCE-2612 — o que a troca parada ainda deve à conta, o que a troca pedida dá a partir dela, e a marca que ela deixa na assinatura. A prévia e a troca dizem o mesmo número.
  const devidos = subida ? subida.credits : parada && currentTier ? creditosDaTrocaParada(sub, creditosDoPlano(currentTier, regra), creditosDoPlano(parada, regra)) : 0
  const porDar = creditosNaRegra(devidos, regra, naConta)
  // a cota que este mês deu é a do preço que a pessoa paga: quem assinou noutra época recebe a daquela época, para mais ou para menos (a mesma conta da renovação)
  const noPlano = parada ?? currentTier
  const { creditos, jaDada, marca } = creditosDaTroca(sub, noPlano ? cotaDaRenovacao(noPlano, sub).creditos : creditosDoPlano(target, regra), creditosDoPlano(target, regra))
  // SUBIDA-MES-NOVO-2612 — uma cota que este mês ainda não teve é uma subida: o mês começa hoje, com a cota inteira. As outras trocas não dão crédito. A assinatura guarda o número na regra dela.
  const sobe = creditos > 0 && !subida
  let ganha = 0, sobrou = { cota: 0, sobra: 0 } // o que sobrou da cota deste mês, na unidade da conta: a parte dos créditos no desconto
  if (sobe) {
    const lido = await creditosDaSubida(admin, {
      userId: user.id, sub, naConta, agora: Math.floor(Date.now() / 1000), saldo: Number(profile.video_credits ?? 0) + porDar,
      cotaNova: creditosNaRegra(creditosDoPlano(target, regra), regra, naConta), jaDada: creditosNaRegra(jaDada, regra, naConta),
    })
    if (lido === 'renovando') return NextResponse.json({ error: 'renewal_in_progress' }, { status: 409 })
    if (lido === 'sem pagar') return NextResponse.json({ error: 'payment_needs_support' }, { status: 409 })
    if (lido === null) return NextResponse.json({ error: 'try_again' }, { status: 503 })
    ganha = regra === 'filme' && naConta === 'segundo' ? Math.min(Math.ceil((lido.ganha * 35) / 60), creditosDoPlano(target, regra)) : lido.ganha
    sobrou = lido
  }
  const prometidos = porDar + creditosNaRegra(ganha, regra, naConta)
  const mudou = (input.resumeOnly && parada !== target) || (input.seenFrom !== null && input.seenFrom !== anyTierOfPlan(profile.plan)) || (input.seenCredits !== null && input.seenCredits !== prometidos)
  if ((mudou && !wantsPreview) || (subida && parada !== target)) return NextResponse.json({ error: 'confirm_again' }, { status: 409 })
  if (subida) {
    const ultima = typeof sub.latest_invoice === 'object' ? sub.latest_invoice : null
    const cobranca = ultima?.billing_reason === 'subscription_update' ? ultima : null
    if (cobranca && cobranca.status !== 'paid') return notWritten('pending', subida.to) // ainda em cobrança: o plano só vem com ela paga
    if (!wantsPreview) return finishUpgrade(admin, user.id, sub, subida, cobranca)
    return NextResponse.json({
      ok: true, preview: true, direction: 'upgrade', from: currentTier, to: subida.to, already_paid: true,
      currency: item.price.currency, charged_now_minor: 0, monthly_minor: item.price.unit_amount, credits_today: prometidos, credits_now: Number(profile.video_credits ?? 0),
    })
  }
  if (!wantsPreview && parada) {
    const conta = await followStripe(admin, { user, subscriptionId, profile, status: sub.status, from: currentTier, to: parada, credits: devidos, soldBy: regra, writeUntil, resumed: true })
    if (typeof conta === 'string') return notWritten(conta, parada)
    if (parada === target) return NextResponse.json({ ok: true, tier: target, plan: conta.plan, credits: conta.credits, trialing: sub.status === 'trialing' })
    profile = { ...profile, plan: conta.plan, video_credits: conta.credits }
  }
  if (parada && parada !== BUSINESS_TIER) currentTier = parada
  // KINEO-TROCA-BUSINESS-2026-10-10 — uma descida do Business deixa um Subscription Schedule pendurado na assinatura.
  //   · ainda no Business (descida pendente): o Schedule NÃO é solto aqui — a nova descida reescreve as fases DELE
  //     (se a Stripe recusar, a descida de antes continua valendo; soltar antes deixaria a pessoa pagando US$ 84);
  //   · já no plano novo (a fase final corre até a virada): o nosso é solto antes da troca (só desprende a assinatura).
  //   Schedule alheio (sem kineo_source) = a troca do Business recusa (suporte); as trocas de sempre seguem como antes.
  const scheduleRef = sub.schedule ? (typeof sub.schedule === 'string' ? sub.schedule : sub.schedule.id) : null
  let ownScheduleId: string | null = null
  if (scheduleRef && !wantsPreview) {
    let kind: 'own' | 'none' | 'foreign'
    try {
      kind = await scheduleKind(scheduleRef)
      if (kind === 'own' && !onBusiness) await stripe.subscriptionSchedules.release(scheduleRef)
    } catch (e) {
      console.error('[change-plan] schedule read/release failed:', stripeFailure(e).message)
      return NextResponse.json({ error: 'stripe_update_failed' }, { status: 502 })
    }
    if (kind === 'foreign' && (businessMove || sobe)) return NextResponse.json({ error: 'schedule_needs_support' }, { status: 409 })
    if (kind === 'own' && onBusiness) ownScheduleId = scheduleRef
  }
  if (businessMove || sobe) {
    return businessSwitch({
      admin,
      userId: user.id,
      sub,
      item,
      target: wantsBusiness ? BUSINESS_TIER : target,
      currentTier: onBusiness ? BUSINESS_TIER : currentTier,
      inTrial,
      preview: wantsPreview,
      promised: prometidos,
      sobe,
      ganha,
      sobrou,
      balanceRead: Number(input.profile.video_credits ?? 0),
      seenCharge: input.seenCharge,
      seenDate: input.seenDate,
      creditsBefore: Number(profile.video_credits ?? 0),
      planBefore: String(profile.plan ?? ''),
      naConta, // KINEO-CREDITO-POR-SEGUNDO-2612
      ownScheduleId,
    })
  }
  const trialing = sub.status === 'trialing'
  if (wantsPreview) {
    const antes = tierOfPlan(profile.plan)
    return NextResponse.json({
      ok: true, preview: true, from: antes, to: target, trialing,
      direction: antes && creditosDoPlano(target, regra) < creditosDoPlano(antes, regra) ? 'downgrade' : 'upgrade',
      credits_today: prometidos,
      credits_now: Number(profile.video_credits ?? 0),
    })
  }
  const plan = PLANS[target]

  try {
    // Na ATUALIZAÇÃO de item a Stripe aceita price_data só com `product` (id),
    // não product_data — então a casa mantém um Product por plano, achado pelo
    // metadata kineo_tier e criado uma única vez se não existir.
    const productId = await productIdForTier(target, plan.name)
    await stripe.subscriptions.update(subscriptionId, {
      items: [{
        id: item.id,
        price_data: {
          currency: 'usd',
          product: productId,
          unit_amount: TIER_PRICES[target].usd,
          recurring: { interval: 'month' },
        },
        quantity: 1,
      }],
      // trial: nada a ratear; ativo: a diferença entra na próxima fatura
      proration_behavior: trialing ? 'none' : 'create_prorations',
      metadata: {
        ...sub.metadata,
        tier: target,
        plan_credits: String(creditosDoPlano(target, regra)),
        plan_changed_from: currentTier ?? 'unknown',
        plan_changed_at: new Date().toISOString(),
        ...marca,
      },
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    console.error('[change-plan] stripe update failed:', message)
    await writeServerEvent({ name: PLAN_CHANGED_EVENT, userId: user.id, metadata: { ok: false, from: currentTier, to: target, status: sub.status, error: message.slice(0, 200) } })
    return NextResponse.json({ error: 'stripe_update_failed' }, { status: 502 })
  }

  // Perfil: plano na hora; créditos sobem só até a cota do plano novo neste período. Sem a conta gravada a resposta não é de sucesso: o próximo clique termina o que faltou.
  const conta = await followStripe(admin, { user, subscriptionId, profile, status: sub.status, from: currentTier, to: target, credits: creditos, soldBy: regra, writeUntil })
  if (typeof conta === 'string') return notWritten(conta, target)
  return NextResponse.json({ ok: true, tier: target, plan: conta.plan, credits: conta.credits, trialing })
}

/** A Stripe trocou e a conta não gravou. 'pending' = o mesmo botão termina, sem nova cobrança. 'other_subscription' = a conta já está em outra assinatura: repetir não vale para ela. */
type NotWritten = 'pending' | 'other_subscription'
const notWritten = (why: NotWritten, tier: AnyTier): NextResponse =>
  why === 'other_subscription' ? NextResponse.json({ error: 'subscription_changed' }, { status: 409 }) : NextResponse.json({ error: 'account_update_pending', tier }, { status: 503 })

/** SUBIDA-MES-NOVO-2612 — a subida cobrada entra na conta: o plano e os créditos juntos, uma vez só, por aqui ou pelo aviso da fatura. Não gravou agora = o mesmo botão termina, ou o aviso. */
async function finishUpgrade(admin: SupabaseClient, userId: string, sub: Stripe.Subscription, upgrade: ChargedUpgrade, invoice: Stripe.Invoice | null): Promise<NextResponse> {
  try {
    const grant = await applyBusinessUpgradeGrant(admin, { userId, subscription: sub, upgrade, invoice, path: '/api/stripe/change-plan' })
    if (grant.status === 'other_subscription') return notWritten('other_subscription', upgrade.to)
    if (grant.status === 'ambiguous') return notWritten('pending', upgrade.to)
    return NextResponse.json({ ok: true, tier: upgrade.to, plan: upgrade.to, credits: grant.creditsAfter, trialing: false })
  } catch (e) {
    console.error('[change-plan] charged upgrade not written in the account yet:', e instanceof Error ? e.message : String(e))
    return notWritten('pending', upgrade.to)
  }
}

/**
 * TROCA-DE-PLANO-SALDO-2612 — o plano que a Stripe já tem e a conta ainda não acompanhou, pela marca que a própria troca deixa na assinatura: ela saiu do plano em que a conta continua.
 * null = nada parado.
 */
function stoppedSwitch(sub: Stripe.Subscription, currentTier: CheckoutTier | null): AnyTier | null {
  const naStripe = anyTierOfPlan(sub.metadata?.tier)
  return currentTier && naStripe && naStripe !== currentTier && sub.metadata?.plan_changed_from === currentTier ? naStripe : null
}

/**
 * TROCA-DE-PLANO-SALDO-2612 — a conta acompanha o plano que a Stripe já tem. Os créditos da troca (`credits`) são contados uma vez, antes de a Stripe trocar, e ficam escritos nela; aqui entram
 * sobre o saldo de AGORA: a Stripe leva segundos para responder, e nesse meio tempo um filme pode ser cobrado ou devolvido. A gravação só vale enquanto a conta está naquele plano, naquela
 * assinatura e com o saldo que acabou de ser lido; saldo que mudou é lido de novo, plano ou assinatura que mudou para tudo.
 * KINEO-CREDITO-POR-SEGUNDO-2612 — os créditos são contados na regra com que a assinatura foi vendida (`soldBy`), e entram na unidade da conta.
 */
async function followStripe(admin: SupabaseClient, input: {
  user: { id: string }
  subscriptionId: string
  profile: SwitchProfile
  status: string
  from: CheckoutTier | null
  to: AnyTier
  credits: number
  soldBy: RegraDoCredito
  /** TROCA-SOBE-E-DESCE-2612 — até quando a reserva desta troca ainda é dela. */
  writeUntil: number
  resumed?: boolean
}): Promise<{ plan: string; credits: number } | NotWritten> {
  const { user, profile, from, to, soldBy } = input
  const trialing = input.status === 'trialing'
  const plan = trialing ? `${to}_trial` : to
  let before = Number(profile.video_credits ?? 0)
  let delta = 0
  let motivo: string | null = 'not tried'
  let outra = false
  for (let volta = 1, tentou = false; volta <= 5 && motivo; volta++) {
    if (volta > 1) await new Promise((pronto) => setTimeout(pronto, 100 * volta))
    const { data: agora, error } = await admin.from('profiles').select('plan, stripe_subscription_id, video_credits, credit_rule').eq('id', user.id).maybeSingle()
    if (error || !agora) { motivo = error?.message ?? 'profile row missing'; continue }
    before = Number(agora.video_credits ?? 0)
    if (tentou && agora.plan === plan && agora.stripe_subscription_id === input.subscriptionId) { before -= delta; motivo = null; break } // a gravação de antes entrou, e só a resposta dela se perdeu
    if (agora.plan !== profile.plan || agora.stripe_subscription_id !== input.subscriptionId) { motivo = 'the account changed during the switch'; outra = agora.stripe_subscription_id !== input.subscriptionId; break }
    if (Date.now() > input.writeUntil) { motivo = 'the reservation of this switch expired'; break }
    const naConta = regraGravada(agora.credit_rule)
    if (!naConta) { motivo = 'the credit rule of the account could not be read'; continue }
    delta = creditosNaRegra(input.credits, soldBy, naConta)
    const { data: gravada, error: recusa } = await sobreOLido(
      admin.from('profiles').update({ plan, is_pro: true, ...(delta > 0 ? { video_credits: before + delta } : {}) }).eq('id', user.id),
      { plan: agora.plan, stripe_subscription_id: agora.stripe_subscription_id, ...(delta > 0 ? { video_credits: agora.video_credits, credit_rule: agora.credit_rule } : {}) },
    ).select('id').maybeSingle()
    motivo = gravada?.id ? null : recusa?.message ?? 'the account kept changing'
    tentou = Boolean(recusa)
  }
  if (motivo) console.error('[change-plan] profile update failed:', motivo)
  await writeServerEvent({
    name: PLAN_CHANGED_EVENT,
    userId: user.id,
    metadata: {
      ok: !motivo,
      from,
      to,
      status: input.status,
      proration: trialing ? 'none' : 'create_prorations',
      credits_before: before,
      credits_delta: motivo ? 0 : delta,
      profile_updated: !motivo,
      ...(motivo ? { stripe_updated: true } : {}),
      ...(outra ? { other_subscription: true } : {}),
      ...(input.resumed ? { resumed: true } : {}),
    },
  })
  return motivo ? (outra ? 'other_subscription' : 'pending') : { plan, credits: before + delta }
}

// ═══ KINEO-TROCA-BUSINESS-2026-10-10 — a troca de/para o Business ════════════════════════════════════════════════════

/** 'own' (nosso e ativo), 'none' (já não está ativo) ou 'foreign' (de outra origem — não mexe). Só leitura. */
async function scheduleKind(scheduleId: string): Promise<'own' | 'none' | 'foreign'> {
  const schedule = await stripe.subscriptionSchedules.retrieve(scheduleId)
  if (schedule.status !== 'active' && schedule.status !== 'not_started') return 'none'
  return isOwnBusinessSchedule(schedule.metadata as Record<string, string> | null) ? 'own' : 'foreign'
}

function stripeFailure(e: unknown): { cardError: boolean; message: string; code: string | null } {
  const err = (e ?? {}) as { type?: unknown; code?: unknown; message?: unknown }
  return {
    cardError: err.type === 'StripeCardError',
    message: (typeof err.message === 'string' ? err.message : String(e)).slice(0, 200),
    code: typeof err.code === 'string' ? err.code : null,
  }
}

/** DESCONTO-DA-SUBIDA-2712 — o produto que dá nome à linha do desconto. A Stripe não aceita linha de um produto arquivado, e a prévia não o confere: sem ele, nem a pergunta aparece. */
async function adjustmentProductId(): Promise<string> {
  const produto = await houseProductFor(PLAN_ADJUSTMENT)
  if ('inactive' in produto) throw new Error(`the product ${produto.id} is archived`)
  return produto.id
}

/** As linhas que já esperam a próxima fatura desta assinatura. */
async function waitingItems(customer: string | null, subscriptionId: string): Promise<Stripe.InvoiceItem[]> {
  if (!customer) return []
  const { data } = await stripe.invoiceItems.list({ customer, pending: true, limit: 100 })
  return data.filter((item) => (typeof item.subscription === 'string' ? item.subscription : item.subscription?.id) === subscriptionId)
}

/** A troca recusada não muda nada, e a linha do desconto vai junto com ela. Por garantia, se alguma ficou à espera da próxima fatura, sai agora. */
async function dropLeftoverAdjustment(customer: string | null, subscriptionId: string, ajuste: string): Promise<void> {
  try {
    for (const item of await waitingItems(customer, subscriptionId)) if (doAjuste(item, ajuste)) await stripe.invoiceItems.del(item.id)
  } catch (e) {
    console.error('[change-plan] leftover adjustment not checked:', stripeFailure(e).message)
  }
}

async function recordPlanChange(eventName: string, userId: string, metadata: Record<string, unknown>) {
  await writeServerEvent({ name: eventName, userId, metadata: { tag: TROCA_BUSINESS_TAG, version: TROCA_BUSINESS_VERSION, ...metadata } })
}

async function businessSwitch(input: {
  admin: SupabaseClient
  userId: string
  sub: Stripe.Subscription
  item: Stripe.SubscriptionItem
  target: string
  currentTier: string | null
  inTrial: boolean
  preview: boolean
  /** TROCA-SOBE-E-DESCE-2612 — os créditos que a tela mostra e confirma: os desta subida e os de uma troca parada, que entram antes dela. */
  promised: number
  /** SUBIDA-MES-NOVO-2612 — é uma subida, e quantos créditos só ela dá (na regra da assinatura). */
  sobe: boolean
  ganha: number
  /** DESCONTO-DA-SUBIDA-2712 — quantos créditos a cota deste mês deu e quantos dela sobraram, e o saldo que foi lido para dizer isso. */
  sobrou: { cota: number; sobra: number }
  balanceRead: number
  seenCharge: SeenCharge | null
  seenDate: string | null
  creditsBefore: number
  planBefore: string
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — a regra da conta: o que a tela promete sai na unidade em que o crédito entra. */
  naConta: RegraDoCredito
  /** Descida já agendada (Schedule nosso, ativo): a nova descida reescreve as fases dele em vez de criar outro. */
  ownScheduleId: string | null
}): Promise<NextResponse> {
  const { sub, item, userId } = input
  const direction = input.sobe ? 'upgrade' : businessSwitchDirection(input.currentTier, input.target)
  if (!direction) return NextResponse.json({ error: 'plan_not_switchable', from: input.currentTier, to: input.target }, { status: 409 })
  // Não existe 'business_trial': a troca no teste ficaria sem regra de dinheiro honesta. Depois do 1º pagamento, troca.
  if (sub.status === 'trialing' || input.inTrial) return NextResponse.json({ error: 'business_after_trial' }, { status: 409 })
  const currency = String(item.price?.currency ?? 'usd').toLowerCase()
  if (currency !== 'usd' && currency !== 'brl') return NextResponse.json({ error: 'currency_needs_support', currency }, { status: 409 })
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null
  const nowMs = Date.now()
  const regra = lerRegraDoCredito(sub.metadata?.credit_rule) // KINEO-CREDITO-POR-SEGUNDO-2612

  if (direction === 'upgrade') {
    const from = input.currentTier as CheckoutTier
    const to = input.target as AnyTier
    // A cobrança é AGORA, no cartão salvo: assinatura que não cobra sozinha, ou com a cobrança em pausa, não tem como cumprir a regra. A que está para acabar pagaria um mês novo e acabaria assim mesmo.
    if (sub.collection_method !== 'charge_automatically' || sub.pause_collection) return NextResponse.json({ error: 'payment_needs_support' }, { status: 409 })
    if (sub.cancel_at_period_end || sub.cancel_at) return NextResponse.json({ error: 'subscription_canceling' }, { status: 409 })
    const amountMinor = planSettlementAmountMinor(to, 'monthly', currency, to === BUSINESS_TIER ? BUSINESS_PRICES.usd : TIER_PRICES[to].usd)
    // TROCA-SOBE-E-DESCE-2612 — a conta do desconto é a de um instante (`at`). A prévia a mostra; a confirmação a traz de volta, e aqui ela é refeita para o mesmo instante, com o saldo lido agora,
    // antes de cobrar. Saldo, moeda, período ou valor que não são mais os que a pessoa leu pedem outra confirmação, e nada é cobrado.
    const seen = input.preview ? null : input.seenCharge
    const nowSec = Math.floor(nowMs / 1000)
    const at = seen?.at ?? nowSec
    const confirmAgain = () => NextResponse.json({ error: 'confirm_again' }, { status: 409 })
    if (!input.preview && (!seen || seen.currency !== currency || seen.period_end !== sub.current_period_end || seen.balance !== input.balanceRead || at > nowSec || nowSec - at > CHARGE_SHOWN_FOR_S)) return confirmAgain()
    const upgradeAt = new Date(at * 1000).toISOString()
    let productId: string, ajuste: string, itens: Stripe.InvoiceItem[]
    try {
      [productId, ajuste, itens] = await Promise.all([productIdForTier(to, PLANS[to].name), adjustmentProductId(), waitingItems(customerId, sub.id)])
    } catch (e) {
      return NextResponse.json({ error: 'stripe_update_failed', detail: stripeFailure(e).message }, { status: 502 })
    }
    // Business sem promoção: o item novo nasce SEM desconto ('' apaga os do item) e a assinatura perde os dela. Nos outros planos o desconto da pessoa continua, e a prévia já o conta.
    const noPromotion = to === BUSINESS_TIER ? { discounts: BUSINESS_CLEAR_DISCOUNTS } : {}
    const newItem = {
      id: item.id,
      price_data: { currency, product: productId, unit_amount: amountMinor, recurring: { interval: 'month' as const } },
      quantity: 1,
      ...noPromotion,
    }
    // SUBIDA-MES-NOVO-2612 — o mês novo começa hoje, e a Stripe não faz rateio. DESCONTO-DA-SUBIDA-2712 — o que sai do preço é uma linha nossa, na mesma fatura.
    const newMonth = { proration_behavior: BUSINESS_UPGRADE_PRORATION, billing_cycle_anchor: 'now' as const }
    const discountsRemoved = to === BUSINESS_TIER ? discountRefsOf(sub, item) : []
    let dueMinor: number
    let renewsAt: string
    let conta: ReturnType<typeof descontoDaSubida>
    try {
      const pago = pagoPeloMes([sub.latest_invoice], sub) ?? pagoPeloMes((await stripe.invoices.list({ subscription: sub.id, status: 'paid', limit: 10 })).data, sub)
      if (pago === null) throw new Error('no paid invoice opened this month')
      const espera = esperandoFatura(itens, ajuste) // o que uma troca de antes deixou para a próxima fatura entra nesta
      const falta = (desde: number) => (sub.current_period_end - desde) / (sub.current_period_end - sub.current_period_start)
      conta = descontoDaSubida({ pago, preco: Number(item.price.unit_amount ?? 0), dias: falta(at), diasNaDescida: falta(espera.desde ?? at), creditos: input.sobrou.sobra / input.sobrou.cota, ...espera })
      const pv = await stripe.invoices.createPreview({
        customer: customerId ?? undefined,
        subscription: sub.id,
        // '' = a prévia não herda desconto da assinatura nem do cliente: o "agora" é o preço cheio do Business.
        ...noPromotion,
        ...(conta.linha ? { invoice_items: [{ amount: conta.linha, currency }] } : {}),
        subscription_details: { items: [newItem], ...newMonth },
      })
      const month = pv.lines.data.find((line) => line.type === 'subscription' && !line.proration)
      if (!month) throw new Error('the preview has no new month')
      // Um cupom que ainda vale a Stripe aplica também à nossa linha, na troca mas não na prévia (só a versão 2026-05-27 da API deixa desligar): cobraria mais do que a pergunta diz. Sem linha, não há diferença.
      if (conta.linha && month.discount_amounts?.some((d) => d.amount)) return NextResponse.json({ error: 'payment_needs_support' }, { status: 409 })
      dueMinor = Math.max(0, Number(pv.amount_due ?? 0))
      renewsAt = new Date((month.period.start > nowSec + 3600 ? month.period.start : month.period.end) * 1000).toISOString() // a prévia mostra a fatura de hoje ou a seguinte: nos dois casos, a próxima cobrança
    } catch (e) {
      return NextResponse.json({ error: 'preview_failed', detail: stripeFailure(e).message }, { status: 502 })
    }
    if (input.preview) {
      return NextResponse.json({
        ok: true, preview: true, direction, from: anyTierOfPlan(input.planBefore), to, currency, // o plano em que a conta está, que é o que a tela mostra
        charged_now_minor: dueMinor,
        charge: { minor: dueMinor, currency, period_end: sub.current_period_end, at, balance: input.balanceRead, renews: renewsAt.slice(0, 10) } satisfies SeenCharge,
        discount_minor: conta.desconto,
        discount_by: conta.por,
        credits_used: input.sobrou.cota - input.sobrou.sobra,
        credits_quota: input.sobrou.cota,
        monthly_minor: amountMinor,
        renews_at: renewsAt,
        credits_today: input.promised,
        credits_now: input.creditsBefore,
      })
    }
    if (dueMinor !== seen?.minor || renewsAt.slice(0, 10) !== seen?.renews) return confirmAgain() // TROCA-BONITA-2712 — o dia virou com a pergunta aberta: a próxima cobrança já não cai na data que ela leu
    let updated: Stripe.Subscription
    try {
      updated = await stripe.subscriptions.update(sub.id, {
        items: [newItem],
        ...newMonth,
        ...(conta.linha ? { add_invoice_items: [{ price_data: { currency, product: ajuste, unit_amount: conta.linha }, quantity: 1 }] } : {}),
        payment_behavior: BUSINESS_UPGRADE_PAYMENT_BEHAVIOR,
        ...noPromotion, // Business sem promoção: cupom/código da assinatura sai na subida
        metadata: businessUpgradeMetadata(sub.metadata as Record<string, string>, from, to, upgradeAt, input.ganha),
        expand: ['latest_invoice'],
      }, { idempotencyKey: businessUpgradeIdempotencyKey(sub.id, item.id, from, amountMinor, at) })
    } catch (e) {
      const f = stripeFailure(e)
      console.error('[change-plan] upgrade refused by Stripe:', f.code, f.message)
      if (f.cardError) await dropLeftoverAdjustment(customerId, sub.id, ajuste) // só com a recusa na mão: sem resposta, a Stripe ainda pode estar montando a fatura com essa linha
      await recordPlanChange(PLAN_CHANGED_EVENT, userId, { ok: false, from, to, direction, status: sub.status, card_error: f.cardError, error: f.message })
      return NextResponse.json({ error: f.cardError ? 'payment_failed' : 'stripe_update_failed' }, { status: f.cardError ? 402 : 502 })
    }
    const latest = typeof updated.latest_invoice === 'object' ? updated.latest_invoice : null
    const invoice = latest && latest.id !== (typeof sub.latest_invoice === 'object' ? sub.latest_invoice?.id : sub.latest_invoice) ? latest : null // a fatura desta troca, e não a de antes
    const upgrade = chargedUpgrade(updated)
    // error_if_incomplete garante a fatura paga no cartão. Sem ela paga, nada entra aqui: quem entrega é o aviso da fatura.
    const answer = invoice?.status === 'paid' && upgrade ? await finishUpgrade(input.admin, userId, updated, upgrade, invoice) : notWritten('pending', to)
    const written = answer.status === 200
    await recordPlanChange(PLAN_CHANGED_EVENT, userId, {
      ok: true, from, to, direction, status: sub.status,
      proration: BUSINESS_UPGRADE_PRORATION,
      new_month: true, // SUBIDA-MES-NOVO-2612
      discounts_removed: discountsRemoved,
      stripe_invoice_id: invoice?.id ?? null,
      invoice_status: invoice?.status ?? null,
      charged_now_minor: Number(invoice?.amount_paid ?? 0),
      discount_minor: conta.desconto,
      discount_by: conta.por,
      plan_credits_left: input.sobrou.sobra,
      plan_credits_quota: input.sobrou.cota,
      currency,
      credits_before: input.creditsBefore,
      credits_delta: written ? creditosNaRegra(input.ganha, regra, input.naConta) : 0,
      grant_key: upgrade?.key ?? null,
      profile_updated: written,
      ...(answer.status === 409 ? { other_subscription: true } : {}),
    })
    return answer
  }

  // ── descida: Business até o fim do período pago, plano novo na renovação ────────────────────────────────────────
  const target = input.target as CheckoutTier
  if (sub.cancel_at_period_end) return NextResponse.json({ error: 'subscription_canceling' }, { status: 409 })
  const periodStart = sub.current_period_start
  const periodEnd = sub.current_period_end
  const effectiveAt = new Date(periodEnd * 1000).toISOString()
  const amountMinor = planSettlementAmountMinor(target, 'monthly', currency, TIER_PRICES[target].usd)
  if (input.preview) {
    return NextResponse.json({
      ok: true, preview: true, direction, from: BUSINESS_TIER, to: target, currency,
      charged_now_minor: 0,
      monthly_minor: amountMinor,
      credits_per_month: creditosNaRegra(creditosDoPlano(target, regra), regra, input.naConta),
      credits_now: input.creditsBefore,
      effective_at: effectiveAt,
    })
  }
  if (input.seenDate !== null && input.seenDate !== effectiveAt) return NextResponse.json({ error: 'confirm_again' }, { status: 409 }) // SUBIDA-MES-NOVO-2612 — o mês virou depois da pergunta
  let scheduleId: string | null = input.ownScheduleId
  let createdHere = false
  try {
    const productId = await productIdForTier(target, PLANS[target].name)
    // Descida já agendada: reescreve as fases do MESMO Schedule (se a Stripe recusar, a de antes segue valendo).
    const schedule = input.ownScheduleId
      ? await stripe.subscriptionSchedules.retrieve(input.ownScheduleId)
      : await stripe.subscriptionSchedules.create(
        { from_subscription: sub.id },
        { idempotencyKey: businessDowngradeIdempotencyKey(sub.id, target, periodEnd, nowMs) },
      )
    createdHere = !input.ownScheduleId
    scheduleId = schedule.id
    const current = schedule.phases?.find((p) => p.start_date === schedule.current_phase?.start_date) ?? schedule.phases?.[0]
    const currentPrice = current?.items?.[0]?.price
    const currentPriceId = typeof currentPrice === 'string' ? currentPrice : currentPrice?.id ?? item.price.id
    await stripe.subscriptionSchedules.update(schedule.id, {
      end_behavior: 'release',
      proration_behavior: BUSINESS_DOWNGRADE_PRORATION,
      metadata: { kineo_source: BUSINESS_SCHEDULE_SOURCE, kineo_tag: TROCA_BUSINESS_TAG, downgrade_from: BUSINESS_TIER, downgrade_to: target },
      phases: businessDowngradePhases({
        currentPriceId,
        currentStart: current?.start_date ?? periodStart,
        currentEnd: current?.end_date ?? periodEnd,
        target,
        currency,
        productId,
        unitAmount: amountMinor,
        phaseMetadata: businessDowngradePhaseMetadata(target, effectiveAt, new Date(nowMs).toISOString(), regra),
      }),
    })
  } catch (e) {
    const f = stripeFailure(e)
    console.error('[change-plan] business downgrade schedule failed:', f.code, f.message)
    // Schedule criado AQUI pela metade = solta, para a assinatura seguir exatamente como estava. O que já existia
    // (descida anterior) fica intocado: a Stripe recusou a reescrita, então a descida de antes continua valendo.
    if (scheduleId && createdHere) await stripe.subscriptionSchedules.release(scheduleId).catch(() => null)
    await recordPlanChange(BUSINESS_DOWNGRADE_SCHEDULED_EVENT, userId, { ok: false, from: BUSINESS_TIER, to: target, direction, error: f.message })
    return NextResponse.json({ error: 'stripe_update_failed' }, { status: 502 })
  }
  await recordPlanChange(BUSINESS_DOWNGRADE_SCHEDULED_EVENT, userId, {
    ok: true, from: BUSINESS_TIER, to: target, direction, status: sub.status,
    proration: BUSINESS_DOWNGRADE_PRORATION,
    effective_at: effectiveAt,
    schedule_id: scheduleId,
    charged_now_minor: 0,
    credits_before: input.creditsBefore,
    credits_delta: 0,
  })
  return NextResponse.json({
    ok: true, tier: BUSINESS_TIER, direction,
    plan: BUSINESS_TIER,
    scheduled_tier: target,
    effective_at: effectiveAt,
    credits: input.creditsBefore,
    charged_now_minor: 0,
    currency,
    trialing: false,
  })
}
