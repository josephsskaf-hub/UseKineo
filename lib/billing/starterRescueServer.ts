// ═══ KINEO-RENOVACAO-RECUSADA-0812 — a troca para o Starter depois da renovação recusada por falta de saldo (I/O) ═══
// SE pode e O QUE grava: lib/billing/starterRescue.ts (puro, com o porquê e o caminho da Stripe). Aqui só o I/O:
//   · evaluateStarterRescue — só leitura (página e /api/me/subscription): assinatura viva, fatura aberta, preço e cota;
//   · runStarterRescue      — a troca (POST da página, userId de auth.getUser): update atômico com error_if_incomplete;
//                             só com a nova fatura PAGA a fatura recusada é anulada; tudo vira evento com o desfecho real;
//   · applyStarterRescueGrant — o webhook concede a cota do Starter pela régua da renovação, idempotente por fatura.
// Preço SÓ de lib/checkoutPricing.ts (TIER_PRICES.starter → planSettlementAmountMinor na moeda da assinatura); cota SÓ de
// TIER_CREDITS (creditosDoPlano). Nada aqui debita crédito (débito só em lib/credits/debit.ts).
// SERVIDOR APENAS.
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe'
import { writeServerEvent } from '@/lib/serverEvents'
import { TIER_PRICES } from '@/lib/checkoutPricing'
import { cotaNaConta, creditosDoPlano, lerRegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612 — era TIER_CREDITS direto
import { regraGravada } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { sobreOLido } from '@/lib/payments/sobreOLido' // KINEO-CREDITO-POR-SEGUNDO-2612
import { formatSettlementMoney, planSettlementAmountMinor } from '@/lib/settlementCurrency'
import { RENEWAL_CARRY_VERSION, renewalBalance, siteRenewalMark } from '@/lib/credits/renewalBalance'
import { houseProductFor, stripeErrorShape } from '@/lib/billing/annualSwitchCore'
import {
  STARTER_RESCUE_API_PATH,
  STARTER_RESCUE_INVOICE_KEY,
  STARTER_RESCUE_SWITCH_EVENT,
  STARTER_RESCUE_TARGET_TIER,
  STARTER_RESCUE_VERSION,
  starterRescueBlockers,
  starterRescueFactsFrom,
  starterRescueIdempotencyKey,
  starterRescueMetadata,
  type StarterRescueBlocker,
} from '@/lib/billing/starterRescue'

type Admin = SupabaseClient

const idOf = (v: unknown): string | null =>
  typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string' ? (v as { id: string }).id : null

/** Preço do Starter na moeda da assinatura (usd = TIER_PRICES; brl = a tabela em reais da casa). */
export function starterAmountMinor(currency: string): number {
  return planSettlementAmountMinor('starter', 'monthly', currency === 'brl' ? 'brl' : 'usd', TIER_PRICES.starter.usd)
}

export function starterPriceLabel(currency: string): string {
  const cur = currency === 'brl' ? 'brl' : 'usd'
  return formatSettlementMoney(cur, starterAmountMinor(cur))
}

export type RescueProfile = {
  id: string
  plan?: string | null
  video_credits?: number | null
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
}
export const RESCUE_PROFILE_COLUMNS = 'id, plan, video_credits, stripe_customer_id, stripe_subscription_id'

export type StarterRescueEvaluation =
  | { state: 'no_subscription' }
  | { state: 'unavailable' }
  | {
      state: 'evaluated'
      eligible: boolean
      blockers: StarterRescueBlocker[]
      subscription: Stripe.Subscription
      invoice: Stripe.Invoice | null
      fromTier: string | null
      currency: string
      starterAmountMinor: number
      starterPriceLabel: string
      starterCredits: number
    }

/** Só leitura: a assinatura VIVA e a fatura mais recente. Nenhuma escrita, nenhuma cobrança. */
export async function evaluateStarterRescue(profile: RescueProfile, userId: string): Promise<StarterRescueEvaluation> {
  const subscriptionId = typeof profile.stripe_subscription_id === 'string' ? profile.stripe_subscription_id : ''
  if (!subscriptionId) return { state: 'no_subscription' }
  let sub: Stripe.Subscription
  let invoice: Stripe.Invoice | null = null
  try {
    sub = await stripe.subscriptions.retrieve(subscriptionId)
    const latestId = idOf(sub.latest_invoice)
    if (latestId) invoice = await stripe.invoices.retrieve(latestId)
  } catch (e) {
    console.warn('[starter-rescue] stripe read failed:', stripeErrorShape(e).message)
    return { state: 'unavailable' }
  }
  const facts = starterRescueFactsFrom({ sub, invoice, profilePlan: profile.plan ?? null, userId, profileCustomerId: profile.stripe_customer_id ?? null })
  const blockers = starterRescueBlockers(facts)
  const currency = typeof facts.currency === 'string' && facts.currency.toLowerCase() === 'brl' ? 'brl' : 'usd'
  return {
    state: 'evaluated',
    eligible: blockers.length === 0,
    blockers,
    subscription: sub,
    invoice,
    fromTier: facts.tier,
    currency,
    starterAmountMinor: starterAmountMinor(currency),
    starterPriceLabel: starterPriceLabel(currency),
    starterCredits: creditosDoPlano('starter', lerRegraDoCredito(sub.metadata?.credit_rule)),
  }
}

export type StarterRescueOutcome =
  | { kind: 'switched'; status: 200; body: Record<string, unknown> }
  | { kind: 'already_switched'; status: 200; body: Record<string, unknown> }
  | { kind: 'no_subscription' | 'blocked' | 'product_unavailable'; status: 409; body: Record<string, unknown> }
  | { kind: 'unavailable' | 'stripe_failed'; status: 502; body: Record<string, unknown> }
  | { kind: 'payment_failed'; status: 402; body: Record<string, unknown> }
  | { kind: 'charged_but_unconfirmed'; status: 200; body: Record<string, unknown> }

async function record(userId: string, metadata: Record<string, unknown>): Promise<void> {
  await writeServerEvent({
    name: STARTER_RESCUE_SWITCH_EVENT,
    userId,
    path: STARTER_RESCUE_API_PATH,
    metadata: { version: STARTER_RESCUE_VERSION, ...metadata },
  })
}

/** Anula a fatura recusada (só depois da nova paga). Relê antes: paga no meio do caminho = NÃO anula (avisa). */
/** KINEO-RESGATE-STARTER-REVISAO-0812 — alerta de conferência manual (aparece em events, nome fixo, para a CEO e o /admin). */
export const STARTER_RESCUE_ALERT_EVENT = 'billing_manual_check_needed'
async function recordAlert(userId: string, metadata: Record<string, unknown>): Promise<void> {
  try { await writeServerEvent({ name: STARTER_RESCUE_ALERT_EVENT, userId, path: STARTER_RESCUE_API_PATH, metadata: { source: 'starter_rescue', version: STARTER_RESCUE_VERSION, ...metadata } }) } catch (e) { console.error('[starter-rescue] alert insert failed', e) }
}

async function voidOldInvoice(invoiceId: string): Promise<{ voided: boolean; statusBefore: string | null; error: string | null }> {
  let statusBefore: string | null = null
  let lastError: string | null = null
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const fresh = await stripe.invoices.retrieve(invoiceId)
      statusBefore = fresh.status ?? null
      if (fresh.status === 'void') return { voided: true, statusBefore, error: null }
      if (fresh.status !== 'open') return { voided: false, statusBefore, error: `status_${fresh.status}` }
      await stripe.invoices.voidInvoice(invoiceId)
      return { voided: true, statusBefore, error: null }
    } catch (e) {
      lastError = stripeErrorShape(e).message
    }
  }
  return { voided: false, statusBefore, error: lastError }
}

/**
 * A troca. Ordem: (1) assinatura viva + bloqueios; (2) Product da casa do Starter; (3) UM update com error_if_incomplete
 * (cobrança recusada = 402 e a assinatura fica como estava — conferido relendo); (4) só com a fatura nova PAGA, anula a
 * fatura recusada; (5) plano no perfil (os créditos são do webhook); (6) evento com o desfecho real.
 */
export async function runStarterRescue(input: { admin: Admin; userId: string; nowMs?: number }): Promise<StarterRescueOutcome> {
  const { admin, userId } = input
  const { data: profile, error: profileError } = await admin.from('profiles').select(RESCUE_PROFILE_COLUMNS).eq('id', userId).maybeSingle()
  if (profileError) return { kind: 'unavailable', status: 502, body: { error: 'profile_unavailable', nothing_changed: true } }
  if (!profile?.stripe_subscription_id) return { kind: 'no_subscription', status: 409, body: { error: 'no_subscription', nothing_changed: true } }

  const evaluation = await evaluateStarterRescue(profile as RescueProfile, userId)
  if (evaluation.state === 'no_subscription') return { kind: 'no_subscription', status: 409, body: { error: 'no_subscription', nothing_changed: true } }
  if (evaluation.state === 'unavailable') return { kind: 'unavailable', status: 502, body: { error: 'stripe_unavailable', nothing_changed: true } }
  const { subscription: sub, invoice: oldInvoice, blockers } = evaluation
  const meta = (sub.metadata ?? {}) as Record<string, string>

  // Já trocou (clique duplo, ou voltou à página): a assinatura está no Starter com o nosso carimbo.
  if (blockers.includes('already_starter') && meta[STARTER_RESCUE_INVOICE_KEY]) {
    return { kind: 'already_switched', status: 200, body: { ok: true, already_switched: true, plan: STARTER_RESCUE_TARGET_TIER, subscription_status: sub.status } }
  }
  if (blockers.length > 0 || !oldInvoice?.id) {
    await record(userId, { ok: false, outcome: 'blocked', blockers, subscription_ref: sub.id, subscription_status: sub.status })
    return { kind: 'blocked', status: 409, body: { error: 'not_eligible', blockers, nothing_changed: true } }
  }

  const item = sub.items.data[0]
  const fromTier = evaluation.fromTier ?? 'unknown'
  const currency = evaluation.currency
  const amountMinor = evaluation.starterAmountMinor
  const planCredits = evaluation.starterCredits
  const nowMs = input.nowMs ?? Date.now()
  // KINEO-RESGATE-STARTER-REVISAO-0812: a hora vai na MESMA janela de 10 min da chave de idempotência; senão a 2ª tentativa
  // mudava os parâmetros e a Stripe recusava a chave ("Something went wrong" para quem pôs saldo e tentou de novo).
  const atIso = new Date(Math.floor(nowMs / 600_000) * 600_000).toISOString()
  const priceBefore = { unit_amount: item.price?.unit_amount ?? null, id: item.price?.id ?? null }
  const base = {
    subscription_ref: sub.id,
    old_invoice_id: oldInvoice.id,
    from_tier: fromTier,
    to_tier: STARTER_RESCUE_TARGET_TIER,
    currency,
    starter_amount_minor: amountMinor,
    from_amount_minor: priceBefore.unit_amount,
  }

  let productId: string
  try {
    const hp = await houseProductFor(STARTER_RESCUE_TARGET_TIER)
    if ('inactive' in hp) {
      await record(userId, { ok: false, outcome: 'product_inactive', ...base })
      return { kind: 'product_unavailable', status: 409, body: { error: 'product_unavailable', nothing_changed: true } }
    }
    productId = hp.id
  } catch (e) {
    await record(userId, { ok: false, outcome: 'product_failed', stripe: stripeErrorShape(e), ...base })
    return { kind: 'stripe_failed', status: 502, body: { error: 'stripe_failed', nothing_changed: true } }
  }

  let updated: Stripe.Subscription
  try {
    updated = await stripe.subscriptions.update(sub.id, {
      items: [{ id: item.id, price_data: { currency, product: productId, unit_amount: amountMinor, recurring: { interval: 'month' } }, quantity: 1 }],
      proration_behavior: 'none',
      billing_cycle_anchor: 'now',
      payment_behavior: 'error_if_incomplete',
      metadata: starterRescueMetadata({ existing: meta, userId, fromTier, planCredits, oldInvoiceId: oldInvoice.id, atIso }),
      expand: ['latest_invoice'],
    }, { idempotencyKey: starterRescueIdempotencyKey(sub.id, oldInvoice.id, amountMinor, nowMs) })
  } catch (e) {
    const shape = stripeErrorShape(e)
    // A doc diz que com error_if_incomplete a assinatura NÃO muda. Conferimos relendo, para a tela dizer a verdade.
    let unchanged: boolean | null = null
    try {
      const again = await stripe.subscriptions.retrieve(sub.id)
      const p = again.items?.data?.[0]?.price
      unchanged = (p?.id ?? null) === priceBefore.id && (again.metadata?.tier ?? null) === (meta.tier ?? null)
    } catch { unchanged = null }
    const cardError = shape.type === 'StripeCardError'
    await record(userId, { ok: false, outcome: cardError ? 'payment_failed' : 'stripe_failed', stripe: shape, subscription_unchanged: unchanged, ...base })
    if (unchanged === false) {
      console.error('[starter-rescue] update raised but the subscription changed — check by hand:', sub.id, shape.code)
      return { kind: 'stripe_failed', status: 502, body: { error: 'state_unclear', nothing_changed: false, subscription_unchanged: false } }
    }
    return cardError
      ? { kind: 'payment_failed', status: 402, body: { error: 'payment_failed', decline_code: shape.decline_code, nothing_changed: unchanged === true } }
      : { kind: 'stripe_failed', status: 502, body: { error: 'stripe_failed', nothing_changed: unchanged === true } }
  }

  const newInvoice = typeof updated.latest_invoice === 'object' && updated.latest_invoice ? updated.latest_invoice : null
  const newInvoicePaid = newInvoice?.status === 'paid'
  const updatedPrice = updated.items?.data?.[0]?.price
  const priceOk = updatedPrice?.unit_amount === amountMinor && updatedPrice?.recurring?.interval === 'month'
  if (!newInvoicePaid) {
    // Não deveria acontecer com error_if_incomplete. A fatura recusada NÃO é anulada: nada irreversível sem cobrança paga.
    await record(userId, { ok: false, outcome: 'switched_unpaid', new_invoice_id: newInvoice?.id ?? null, new_invoice_status: newInvoice?.status ?? null, price_ok: priceOk, ...base })
    console.error('[starter-rescue] switched without a paid invoice — check by hand:', sub.id, newInvoice?.id, newInvoice?.status)
    return { kind: 'charged_but_unconfirmed', status: 200, body: { ok: false, error: 'switched_unpaid', plan: STARTER_RESCUE_TARGET_TIER } }
  }

  const voided = await voidOldInvoice(oldInvoice.id)
  let retriesStopped: boolean | null = null
  if (!voided.voided) {
    // KINEO-RESGATE-STARTER-REVISAO-0812: sem anular, as novas tentativas da Stripe podiam cobrar o plano antigo DEPOIS do Starter
    // (cobrança dupla). Para as tentativas automáticas dessa fatura e deixa um alerta para a CEO conferir à mão.
    console.error('[starter-rescue] Starter paid but the declined invoice was NOT voided — void it by hand:', oldInvoice.id, voided.statusBefore, voided.error)
    if (voided.statusBefore === 'open') {
      try { await stripe.invoices.update(oldInvoice.id, { auto_advance: false }); retriesStopped = true } catch { retriesStopped = false }
    }
    await recordAlert(userId, { reason: voided.statusBefore === 'paid' ? 'old_invoice_paid_too_refund_check' : 'old_invoice_not_voided', old_invoice_id: oldInvoice.id, new_invoice_id: newInvoice?.id ?? null, status_before: voided.statusBefore, void_error: voided.error, retries_stopped: retriesStopped })
  }

  // Plano na hora (o webhook repete e concede a cota); créditos NUNCA aqui.
  const { error: planError } = await admin.from('profiles').update({ plan: STARTER_RESCUE_TARGET_TIER, is_pro: true }).eq('id', userId)
  if (planError) console.error('[starter-rescue] plan update failed (the webhook repeats it):', planError.message)

  await record(userId, {
    ok: true,
    outcome: 'switched',
    new_invoice_id: newInvoice?.id ?? null,
    charged_minor: newInvoice?.amount_paid ?? null,
    price_ok: priceOk,
    old_invoice_voided: voided.voided,
    old_invoice_status_before_void: voided.statusBefore,
    old_invoice_void_error: voided.error,
    profile_plan_updated: !planError,
    credits_pending: planCredits,
    ...base,
  })
  return {
    kind: 'switched',
    status: 200,
    body: {
      ok: true,
      plan: STARTER_RESCUE_TARGET_TIER,
      charged_minor: newInvoice?.amount_paid ?? null,
      charged_label: typeof newInvoice?.amount_paid === 'number' ? formatSettlementMoney(currency === 'brl' ? 'brl' : 'usd', newInvoice.amount_paid) : null,
      credits_pending: planCredits,
      old_invoice_voided: voided.voided,
    },
  }
}

export type StarterRescueGrantResult =
  | { status: 'granted'; credits: number; balance: number; carried: number }
  | { status: 'already_granted' }
  | { status: 'mismatch' }

/**
 * O webhook, com a fatura da troca PAGA (starterRescueGrantDecision deu grant): a cota do Starter pela régua da
 * renovação, idempotente pela MESMA chave da renovação (`renewal_granted:<fatura>`). SET, não soma: dois envios
 * seguidos dão o mesmo saldo. Lança em erro de banco (o webhook devolve 500 e a Stripe reenvia).
 */
export async function applyStarterRescueGrant(supabase: Admin, input: {
  userId: string
  subscriptionId: string
  customerId: string | null
  invoiceId: string | null
  amountPaid: number
  currency: string
  billingReason: string | null
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — a metadata viva da assinatura: a cota do Starter sai pela regra dela. */
  metadata: Record<string, string> | null
  path: string
}): Promise<StarterRescueGrantResult> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, stripe_customer_id, stripe_subscription_id, plan, video_credits, credit_rule')
    .eq('id', input.userId)
    .maybeSingle()
  if (profileError || !profile?.id) throw new Error(`starter rescue profile read failed (${input.userId}): ${profileError?.message ?? 'profile row missing'}`)
  if ((profile.stripe_customer_id && input.customerId && profile.stripe_customer_id !== input.customerId) ||
      (profile.stripe_subscription_id && profile.stripe_subscription_id !== input.subscriptionId)) {
    return { status: 'mismatch' }
  }
  const grantKey = input.invoiceId ? `renewal_granted:${input.invoiceId}` : null
  if (grantKey) {
    const { data: done, error: doneError } = await supabase.from('stripe_events').select('id').eq('id', grantKey).maybeSingle()
    if (doneError) throw new Error(`starter rescue grant lookup failed (${input.invoiceId}): ${doneError.message}`)
    if (done?.id === grantKey) return { status: 'already_granted' }
  }
  // KINEO-CREDITO-POR-SEGUNDO-2612 — a cota da regra com que a assinatura foi vendida, na unidade da conta. Só vale sobre a regra que foi lida: se ela mudou no meio, a Stripe reenvia.
  const conta = regraGravada(profile.credit_rule)
  if (!conta) throw new Error(`starter rescue profile read failed (${input.userId}): credit rule unknown`)
  // RENOVACAO-PELO-PLANO-2612 — a troca vende o Starter de hoje: a cota é a dele, a mesma que a tela mostrou, e não a do total da fatura, que muda com crédito guardado na Stripe.
  const credits = cotaNaConta('starter', input.metadata, creditosDoPlano('starter', 'filme'), conta)
  const bal = renewalBalance(profile.video_credits, credits)
  const { data: updated, error: updateError } = await sobreOLido(supabase
    .from('profiles')
    .update({
      video_credits: bal.balance,
      is_pro: true,
      plan: STARTER_RESCUE_TARGET_TIER,
      cinematic_tokens: 0,
      ...(input.customerId ? { stripe_customer_id: input.customerId } : {}),
      stripe_subscription_id: input.subscriptionId,
      ...siteRenewalMark(bal.grant),
    })
    .eq('id', input.userId), { credit_rule: profile.credit_rule })
    .select('id')
    .maybeSingle()
  if (updateError || !updated?.id) throw new Error(`starter rescue grant failed (${input.userId}): ${updateError?.message ?? 'profile row missing'}`)
  if (grantKey) {
    const { error: markError } = await supabase.from('stripe_events').insert({ id: grantKey })
    if (markError && markError.code !== '23505') console.error('[starter-rescue] grant marker insert failed (credit already applied):', input.invoiceId, markError.message)
  }
  await writeServerEvent({
    name: 'subscription_invoice_paid',
    userId: input.userId,
    path: input.path,
    metadata: {
      source: 'stripe_webhook',
      billing_reason: input.billingReason,
      stripe_invoice_id: input.invoiceId,
      stripe_subscription_id: input.subscriptionId,
      tier: STARTER_RESCUE_TARGET_TIER,
      previous_plan: String(profile.plan ?? '').toLowerCase() || null,
      trial_conversion: false,
      amount_paid: input.amountPaid,
      currency: input.currency,
      credits_granted: credits,
      credits_carried: bal.carried,
      balance_after: bal.balance,
      carry_version: RENEWAL_CARRY_VERSION,
      starter_rescue: true,
      starter_rescue_version: STARTER_RESCUE_VERSION,
    },
  })
  return { status: 'granted', credits, balance: bal.balance, carried: bal.carried }
}
