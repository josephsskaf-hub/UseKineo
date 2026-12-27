// ═══ KINEO-TROCA-BUSINESS-2026-10-10 — a troca de plano de/para o Business, sem crédito de graça ═══════════════════════
//
// POR QUE EXISTE: o Business (US$ 84/mês, 500 créditos — KINEO-BUSINESS-84-2026-10-09) nasceu sem troca self-serve.
// Quem já assinava Starter/Creator/Studio e clicava "Get Business" recebia "escreva para o suporte", porque a troca
// de sempre (app/api/stripe/change-plan) credita a diferença de créditos NA HORA e deixa a proration para a PRÓXIMA
// fatura. No Business isso daria ~440 créditos de graça a quem subisse, gastasse e descesse antes da fatura (a descida
// imediata devolve o rateio como crédito na Stripe). Este módulo fecha as duas pontas:
//
//   · SUBIDA (assinatura mensal ATIVA para um plano acima do que ela já teve neste mês): SUBIDA-MES-NOVO-2612, decidida
//       pela CEO em 26/12, a mesma regra para todos os planos. Os nomes e as chaves ainda dizem "business", de quando só
//       ele cobrava no dia. A Stripe cobra AGORA o plano novo cheio menos o que sobrou do atual (descontoDaSubida2712.ts), e o mês
//       novo começa hoje (billing_cycle_anchor 'now' + 'always_invoice' + 'error_if_incomplete': cartão recusado ou 3DS
//       pendente = nada muda, 402). O plano e os créditos entram juntos quando a FATURA DA TROCA está paga, pela função do
//       banco grant_purchase_2612: na própria resposta da rota e também no aviso da fatura (invoice.payment_succeeded,
//       billing_reason 'subscription_update'), o que chegar primeiro, uma vez por troca
//       (troca_business_granted:<assinatura>:<plano, menos no Business>:<business_upgrade_at>). Quantos: lib/billing/cotaDoPeriodo2612.ts.
//   · DESCIDA do Business (para Studio/Creator/Starter): NUNCA imediata. A troca vira um Subscription Schedule que
//       mantém o Business até o fim do período pago e entra no plano novo na renovação (proration 'none': nada é
//       devolvido, nada é cobrado hoje, nenhum crédito é retirado). A renovação de sempre do webhook concede a cota do
//       plano novo (a metadata da fase carimba tier/plan_credits na assinatura quando a fase começa).
//   · Anual: o Business não tem anual — a rota recusa (409 business_annual_needs_support) e o suporte segue o caminho.
//   · Teste de 7 dias (*_trial): não existe 'business_trial' (app/api/admin/_shared/mrr.ts) — recusa
//       (409 business_after_trial).
//
// Módulo de SERVIDOR (node:crypto para o id determinístico do razão em `events`). Nenhum componente 'use client'
// importa este arquivo: os textos da tela moram em lib/growth/planSwitch.ts.
import { createHash } from 'node:crypto'
import type { CheckoutTier } from '@/lib/checkoutPricing'
import { creditosDoPlano, creditosNaRegra, lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612 — era TIER_CREDITS direto
import { regraGravada } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const TROCA_BUSINESS_TAG = 'KINEO-TROCA-BUSINESS-2026-10-10'
export const TROCA_BUSINESS_VERSION = 'troca_business_v1'
export const BUSINESS_TIER = 'business' as const

/** De onde se sobe para o Business (e para onde se desce dele): a escada self-serve. */
export const BUSINESS_SWITCH_LADDER: readonly CheckoutTier[] = ['starter', 'basic', 'pro']

/** Subida: a Stripe não faz rateio. O mês novo ('now') cobra AGORA, numa fatura própria (billing_reason 'subscription_update'), e o desconto é uma linha nossa nela. */
export const BUSINESS_UPGRADE_PRORATION = 'none' as const
/** O produto da casa que dá nome a essa linha na fatura (houseProductFor: id fixo, criado uma vez). */
export const PLAN_ADJUSTMENT = 'adjustment' as const
/** Subida: cartão recusado / 3DS pendente = a Stripe NÃO aplica a troca (402). Nada de assinatura pela metade. */
export const BUSINESS_UPGRADE_PAYMENT_BEHAVIOR = 'error_if_incomplete' as const
/** Descida: na virada do período, sem rateio (nada devolvido, nada cobrado hoje). */
export const BUSINESS_DOWNGRADE_PRORATION = 'none' as const

/**
 * O Business não aceita promoção (NO_PROMOTION_PLAN_TIERS em lib/checkoutPricing.ts): na subida, todo desconto que a
 * assinatura carregava (cupom do Creator/Studio, WELCOME20, código de afiliado…) é REMOVIDO — na assinatura e no item.
 * Na API da Stripe, '' num campo Emptyable apaga a lista. A prévia usa o mesmo '' (não herda desconto nenhum), então
 * o "você paga X agora" já é o preço cheio.
 */
export const BUSINESS_CLEAR_DISCOUNTS = '' as const

/** Ids dos descontos que a assinatura carrega hoje (assinatura + item, sem dobrar o legado `discount`). */
export function discountRefsOf(
  sub: { discount?: unknown; discounts?: readonly unknown[] | null },
  item?: { discounts?: readonly unknown[] | null } | null,
): string[] {
  const idOf = (v: unknown): string | null =>
    typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string' ? (v as { id: string }).id : null
  const ids = [idOf(sub.discount), ...(sub.discounts ?? []).map(idOf), ...(item?.discounts ?? []).map(idOf)].filter((x): x is string => Boolean(x))
  return [...new Set(ids)]
}

/** Janela da chave de idempotência da descida: dois cliques juntos = um agendamento. */
export const BUSINESS_IDEMPOTENCY_WINDOW_MS = 2 * 60 * 1000
/** Folga de relógio entre o servidor e a Stripe ao conferir que a fatura é DESTA troca. */
export const BUSINESS_UPGRADE_SKEW_MS = 15 * 60 * 1000

/** Razão (events) da concessão da subida — id determinístico por troca. */
export const BUSINESS_UPGRADE_GRANTED_EVENT = 'business_upgrade_credits_granted'
/** Evento da descida agendada. */
export const BUSINESS_DOWNGRADE_SCHEDULED_EVENT = 'plan_change_scheduled'
/** Quem criou o Schedule (só os nossos são liberados automaticamente antes de outra troca). */
export const BUSINESS_SCHEDULE_SOURCE = 'change-plan'

export type BusinessSwitchDirection = 'upgrade' | 'downgrade'

export function isBusinessLadderTier(t: unknown): t is CheckoutTier {
  return typeof t === 'string' && (BUSINESS_SWITCH_LADDER as readonly string[]).includes(t)
}

/** 'upgrade' (escada → business), 'downgrade' (business → escada) ou null (não é troca do Business). */
export function businessSwitchDirection(from: unknown, to: unknown): BusinessSwitchDirection | null {
  if (to === BUSINESS_TIER && isBusinessLadderTier(from)) return 'upgrade'
  if (from === BUSINESS_TIER && isBusinessLadderTier(to)) return 'downgrade'
  return null
}

/**
 * TROCA-SOBE-E-DESCE-2612 — `at` = o instante, em segundos, da cobrança que a pessoa confirmou (é também o carimbo business_upgrade_at). A mesma confirmação enviada duas vezes = o mesmo pedido, e uma
 * cobrança. Cartão trocado = outra prévia, outro instante, outro pedido. v3 = o pedido de SUBIDA-MES-NOVO-2612, que nunca repete a chave de um pedido de antes.
 */
export function businessUpgradeIdempotencyKey(subscriptionId: string, itemId: string, from: CheckoutTier, amountMinor: number, at: number): string {
  return `kineo-troca-business-v3:${subscriptionId}:${itemId}:${from}:${amountMinor}:${at}`
}

/** Com a janela de 2 min: um Schedule liberado (outra troca no meio) nunca volta como resposta guardada da Stripe. */
export function businessDowngradeIdempotencyKey(subscriptionId: string, target: CheckoutTier, periodEndSec: number, nowMs: number): string {
  return `kineo-troca-business-desce-v1:${subscriptionId}:${target}:${periodEndSec}:${Math.floor(nowMs / BUSINESS_IDEMPOTENCY_WINDOW_MS)}`
}

/**
 * A metadata da assinatura na subida: a de sempre (tier/plan_credits — é dela que a renovação lê) + o carimbo da troca, que diz ao aviso da fatura quem subiu, de onde, quando e quantos créditos a tela
 * prometeu (na regra com que a assinatura foi vendida).
 */
export function businessUpgradeMetadata(existing: Record<string, string> | null | undefined, from: CheckoutTier, to: UpgradeTier, upgradeAtIso: string, credits: number): Record<string, string> {
  return {
    ...(existing ?? {}),
    tier: to,
    plan_credits: String(creditosDoPlano(to, lerRegraDoCredito(existing?.credit_rule))),
    plan_changed_from: from,
    plan_changed_at: upgradeAtIso,
    business_upgrade_from: from,
    business_upgrade_at: upgradeAtIso,
    business_upgrade_credits: String(credits),
    business_upgrade_version: TROCA_BUSINESS_VERSION,
  }
}

/** Metadata da fase nova da descida: a Stripe carimba na assinatura quando a fase começa (a renovação lê o tier). */
export function businessDowngradePhaseMetadata(target: CheckoutTier, effectiveAtIso: string, scheduledAtIso: string, regra: RegraDoCredito = 'filme'): Record<string, string> {
  return {
    tier: target,
    plan_credits: String(creditosDoPlano(target, regra)), // KINEO-CREDITO-POR-SEGUNDO-2612 — o carimbo credit_rule não muda na descida: a Stripe só troca as chaves daqui
    plan_changed_from: BUSINESS_TIER,
    plan_changed_at: effectiveAtIso,
    plan_change_scheduled_at: scheduledAtIso,
  }
}

/** As duas fases do Schedule da descida: o Business até o fim do período pago; depois o plano novo, sem rateio. */
export function businessDowngradePhases(input: {
  currentPriceId: string
  currentStart: number
  currentEnd: number
  target: CheckoutTier
  currency: string
  productId: string
  unitAmount: number
  phaseMetadata: Record<string, string>
}) {
  return [
    {
      items: [{ price: input.currentPriceId, quantity: 1 }],
      start_date: input.currentStart,
      end_date: input.currentEnd,
      proration_behavior: BUSINESS_DOWNGRADE_PRORATION,
    },
    {
      items: [{
        price_data: { currency: input.currency, product: input.productId, unit_amount: input.unitAmount, recurring: { interval: 'month' as const } },
        quantity: 1,
      }],
      iterations: 1,
      proration_behavior: BUSINESS_DOWNGRADE_PRORATION,
      metadata: input.phaseMetadata,
    },
  ]
}

export function isOwnBusinessSchedule(metadata: Record<string, string> | null | undefined): boolean {
  return metadata?.kineo_source === BUSINESS_SCHEDULE_SOURCE
}

/**
 * Chave da concessão: UMA por troca (assinatura, plano novo e carimbo da troca), nunca por entrega do webhook. A do Business não diz o plano, como sempre foi: o aviso de uma subida feita noutra versão
 * encontra a mesma marca.
 */
export function businessUpgradeGrantKey(subscriptionId: string, to: UpgradeTier, upgradeAtIso: string): string {
  return `troca_business_granted:${subscriptionId}:${to === BUSINESS_TIER ? '' : `${to}:`}${upgradeAtIso}`
}

/** uuid determinístico (sha256 da chave) — o mesmo desenho do razão da troca anual (lib/billing/annualSwitchCore.ts). */
export function businessLedgerId(key: string): string {
  const h = createHash('sha256').update(key).digest('hex').slice(0, 32)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export type UpgradeTier = CheckoutTier | typeof BUSINESS_TIER
/** Uma subida que cobrou no dia, como a assinatura a guarda. `credits` está na regra com que ela foi vendida (`soldBy`). */
export type ChargedUpgrade = { from: CheckoutTier; to: UpgradeTier; credits: number; soldBy: RegraDoCredito; upgradeAt: string; key: string; ledgerId: string }

/** A última troca desta metadata foi uma subida cobrada no dia? null = não: descida, volta a um plano deste mês, teste, ou outra troca depois dela. */
export function chargedUpgrade(sub: { id: string; metadata?: Record<string, string> | null }): ChargedUpgrade | null {
  const meta = sub.metadata ?? {}
  const from = meta.business_upgrade_from, to = meta.tier as UpgradeTier, upgradeAt = meta.business_upgrade_at
  if (!isBusinessLadderTier(from) || !(to === BUSINESS_TIER || isBusinessLadderTier(to)) || !Number.isFinite(Date.parse(upgradeAt)) || meta.plan_changed_at !== upgradeAt) return null
  const soldBy = lerRegraDoCredito(meta.credit_rule) // KINEO-CREDITO-POR-SEGUNDO-2612
  const cota = creditosDoPlano(to, soldBy), diferenca = cota - creditosDoPlano(from, soldBy)
  if (diferenca <= 0) return null
  // o número que a subida escreveu, até a cota inteira do plano. Sem ele, a diferença entre os dois planos
  const escrito = /^\d{1,6}$/.test(meta.business_upgrade_credits ?? '') ? Number(meta.business_upgrade_credits) : diferenca
  const key = businessUpgradeGrantKey(sub.id, to, upgradeAt)
  return { from, to, credits: Math.max(0, Math.min(escrito, cota)), soldBy, upgradeAt, key, ledgerId: businessLedgerId(key) }
}

export type BusinessGrantDecision = { grant: false; reason: 'not_subscription_update' | 'not_business_upgrade' | 'invoice_of_another_change' } | { grant: true; upgrade: ChargedUpgrade }

/**
 * O aviso pergunta: esta fatura paga é a cobrança de uma subida? billing_reason 'subscription_update' + o carimbo da subida + fatura criada na hora dela (da conta mostrada à cobrança passam no máximo
 * 30 min, na rota change-plan, mais a folga de relógio dos dois lados). A chave é por troca: duas faturas da mesma troca nunca concedem duas vezes.
 * TROCA-SOBE-E-DESCE-2612 — as marcas são as da cópia que a própria fatura guardou quando foi fechada (`subscription_details`): quem subiu, de onde e quantos créditos. A metadata viva pode já ser
 * outra quando o aviso chega tarde; ela só vale para a fatura que não traz a cópia de uma subida.
 */
export function businessUpgradeGrantDecision(input: {
  billingReason: string | null | undefined
  invoice: { created?: number | null; subscription_details?: { metadata?: Record<string, string> | null } | null }
  subscription: { id: string; metadata?: Record<string, string> | null }
}): BusinessGrantDecision {
  if (input.billingReason !== 'subscription_update') return { grant: false, reason: 'not_subscription_update' }
  const upgrade = chargedUpgrade({ id: input.subscription.id, metadata: input.invoice.subscription_details?.metadata }) ?? chargedUpgrade(input.subscription)
  if (!upgrade) return { grant: false, reason: 'not_business_upgrade' }
  const elapsed = (typeof input.invoice.created === 'number' ? input.invoice.created * 1000 : NaN) - Date.parse(upgrade.upgradeAt)
  if (!(elapsed >= -BUSINESS_UPGRADE_SKEW_MS && elapsed <= 30 * 60 * 1000 + BUSINESS_UPGRADE_SKEW_MS)) return { grant: false, reason: 'invoice_of_another_change' }
  return { grant: true, upgrade }
}

// ─── a concessão (a rota e o webhook chamam; o banco entra por injeção, para o guardião executar com um banco de mentira) ─────

type DbLike = {
  from(table: string): any // eslint-disable-line @typescript-eslint/no-explicit-any
  rpc(name: string, args: Record<string, unknown>): any // eslint-disable-line @typescript-eslint/no-explicit-any
}
export type BusinessGrantResult = { status: 'granted' | 'already_granted'; creditsBefore: number; creditsAfter: number } | { status: 'other_subscription' } | { status: 'ambiguous' }

/**
 * O que a linha desta subida em `events` diz. Antes desta versão ela era a própria marca da concessão, escrita antes do saldo, e o aviso de uma subida daquela época ainda pode voltar. Já entrou = não
 * entra de novo. Parou no meio = só entra se o saldo ainda é o que ela leu; se já é outro não dá para saber, então não entra, e uma pessoa confere em /admin/people. O que se decide fica escrito na
 * linha antes da resposta: o aviso pode voltar outra vez, com outro saldo, e encontra a mesma decisão.
 */
async function grantInTheLedger(db: DbLike, upgrade: ChargedUpgrade, conta: { video_credits: number | null; credit_rule: string | null }): Promise<'none' | 'already_granted' | 'ambiguous'> {
  const { data, error } = await db.from('events').select('metadata').eq('id', upgrade.ledgerId).maybeSingle()
  if (error) throw new Error(`grant ledger read failed: ${error.message}`)
  const marca = data?.metadata
  if (!marca) return 'none'
  if (marca.credits_granted === true) return 'already_granted'
  const saldo = (marca.credit_rule ?? null) === (conta.credit_rule ?? null) && marca.needs_review !== true ? Number(conta.video_credits ?? 0) : NaN
  if (saldo === marca.credits_before) return 'none'
  const entrou = saldo === marca.credits_after
  const { error: semMarcar } = await db.from('events').update({ metadata: { ...marca, ...(entrou ? { credits_granted: true } : { needs_review: true }) } }).eq('id', upgrade.ledgerId)
  if (semMarcar) throw new Error(`grant ledger update failed: ${semMarcar.message}`)
  return entrou ? 'already_granted' : 'ambiguous'
}

/**
 * Concede a subida UMA vez, com a função do banco que as compras usam (grant_purchase_2612): plano, créditos e a marca desta troca entram numa transação só, com a linha da conta travada, sobre a
 * conta que foi lida aqui. Um filme cobrado ou devolvido no meio faz ler de novo; o mesmo pedido outra vez encontra a marca. Erro de banco = lança: o webhook devolve 500 e a Stripe reenvia. O plano
 * que entra é o que a assinatura tem agora: um aviso que chega depois de uma descida entrega os créditos pagos e não devolve o plano. A linha em `events` é o registro para o painel.
 */
export async function applyBusinessUpgradeGrant(db: DbLike, input: {
  userId: string
  subscription: { id: string; customer?: string | { id: string } | null; metadata?: Record<string, string> | null }
  upgrade: ChargedUpgrade
  invoice?: { id?: string | null; amount_paid?: number | null; currency?: string | null } | null
  path: string
}): Promise<BusinessGrantResult> {
  const { upgrade, subscription, userId } = input
  const customer = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id ?? null
  for (let volta = 1; ; volta++) {
    const { data: conta, error } = await db.from('profiles').select('video_credits, stripe_subscription_id, stripe_customer_id, plan, is_pro, credit_rule').eq('id', userId).maybeSingle()
    const regra = regraGravada(conta?.credit_rule)
    if (error || !conta || !regra) throw new Error(`profile read failed: ${error?.message ?? (conta ? 'credit rule unknown' : 'profile row missing')}`)
    if (conta.stripe_subscription_id ? conta.stripe_subscription_id !== subscription.id : conta.stripe_customer_id && conta.stripe_customer_id !== customer) return { status: 'other_subscription' }
    if (volta === 1) { // decide uma vez, com o saldo da primeira leitura: um filme cobrado no meio não muda o que a linha diz
      const antes = await grantInTheLedger(db, upgrade, conta), saldo = Number(conta.video_credits ?? 0)
      if (antes === 'ambiguous') return { status: antes }
      if (antes === 'already_granted') return { status: antes, creditsBefore: saldo, creditsAfter: saldo }
    }
    const plan = subscription.metadata?.tier === upgrade.to ? upgrade.to : conta.plan
    const { data: feita, error: recusa } = await db.rpc('grant_purchase_2612', {
      p_user: userId, p_seen: conta, p_rule: 'filme' /* não muda a regra da conta */, p_session: upgrade.key, p_subscription: subscription.id, p_customer: customer,
      p_plan: plan, p_credits: creditosNaRegra(upgrade.credits, upgrade.soldBy, regra), p_tokens: plan === 'pro' ? 1 : 0,
    })
    if (!recusa && feita?.state === 'changed' && volta < 5) continue
    if (recusa || (feita?.state !== 'granted' && feita?.state !== 'already')) throw new Error(`upgrade grant failed: ${recusa?.message ?? feita?.state ?? 'no confirmation'}`)
    const creditsBefore = Number(feita.before ?? 0), creditsAfter = Number(feita.after ?? 0)
    if (feita.state === 'already') {
      // a função também para na marca da compra que abriu a assinatura, e essa não diz nada desta subida
      const { data: marca } = await db.from('stripe_events').select('id').eq('id', `checkout_fulfilled:${upgrade.key}`).maybeSingle()
      if (!marca) throw new Error('upgrade grant failed: stopped by the mark of another purchase')
      return { status: 'already_granted', creditsBefore, creditsAfter }
    }
    const metadata = {
      tag: TROCA_BUSINESS_TAG, version: TROCA_BUSINESS_VERSION, grant_key: upgrade.key, stripe_subscription_id: subscription.id, stripe_invoice_id: input.invoice?.id ?? null, amount_paid: input.invoice?.amount_paid ?? null,
      currency: input.invoice?.currency ?? null, from: upgrade.from, to: upgrade.to, business_upgrade_at: upgrade.upgradeAt, credits_delta: creditsAfter - creditsBefore, credits_before: creditsBefore, credits_after: creditsAfter, credits_granted: true,
    }
    let { error: semRegistro } = await db.from('events').insert({ id: upgrade.ledgerId, name: BUSINESS_UPGRADE_GRANTED_EVENT, user_id: userId, path: input.path, session_id: null, metadata })
    if (semRegistro?.code === '23505') ({ error: semRegistro } = await db.from('events').update({ metadata }).eq('id', upgrade.ledgerId)) // a linha que a versão de antes deixou por terminar
    if (semRegistro) console.error('[troca-business] grant recorded in the account and not in events:', upgrade.key, semRegistro.message)
    return { status: 'granted', creditsBefore, creditsAfter }
  }
}
