// ═══════════════════════════════════════════════════════════════════════════
// KINEO-DODO-2026-09-07 — concessão de direito (crédito/plano) por trilho
// ═══════════════════════════════════════════════════════════════════════════
// ESPELHO, NÃO EXTRAÇÃO. app/api/stripe/webhook/route.ts está fora do alcance
// desta rotação (outra pista mexe nele), então as escritas de coluna abaixo
// foram COPIADAS do que o webhook da Stripe faz em `checkout.session.completed`
// (pack: lê video_credits, soma, grava {video_credits, has_paid:true}; plano:
// {is_pro, plan, video_credits somado uma vez por subscription id,
// cinematic_tokens 1 só no pro, has_paid:true}) e de `invoice.payment_succeeded`
// (renovação = saldo ABSOLUTO = TIER_CREDITS). A Stripe ainda NÃO chama este
// arquivo; quem quiser unificar, troca o miolo de lá por estas funções.
//
// TODA falha aqui é `RetryableGrantError`: o chamador (webhook) SOLTA o guard
// de idempotência e responde 500 para o fornecedor reenviar. Nunca engolir —
// é exatamente o bug que a auditoria de 28/08 achou no webhook do PayPal
// ("claim antes do grant, erro engolido").
import type { SupabaseClient } from '@supabase/supabase-js'
import { applePlanOnTop } from '@/lib/payments/apple/viva' // KINEO-COMPRA-APPLE-2312
import { siteRenewalMark } from '@/lib/credits/renewalBalance'
import { porContaNaRegra, regraGravada } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { cotaNaConta, creditosNaRegra, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { sobreOLido } from '@/lib/payments/sobreOLido' // KINEO-CREDITO-POR-SEGUNDO-2612
import { creditosDoTrilhoAlternativo0812, type CheckoutTier } from '@/lib/checkoutPricing' // KINEO-STUDIO39-OMNI16-0812 — era TIER_CREDITS direto: a fatura do Studio de US$ 59 segue com 470

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AdminClient = SupabaseClient<any, any, any>

export class RetryableGrantError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RetryableGrantError'
  }
}

/** Coluna que guarda o id da assinatura no fornecedor. Só a Dodo usa esta lib hoje. */
export type SubscriptionColumn = 'dodo_subscription_id'

export type GrantResult = { userId: string; before: number; after: number; resumed: boolean }

/** Uma assinatura da Dodo para conceder. KINEO-CREDITO-POR-SEGUNDO-2612: `regra` = a regra com que ela foi vendida (regraDaAssinaturaDodo), a mesma na compra e na renovação. */
export type SubscriptionGrantInput = {
  userId: string
  tier: CheckoutTier
  subscriptionId: string
  subscriptionColumn: SubscriptionColumn
  /** KINEO-STUDIO39-OMNI16-0812 — o valor cobrado em centavos de dólar (Dodo: recurring_pre_tax_amount); ausente = o grant de hoje. */
  valorPagoUsdMinor?: number | null
  regra: RegraDoCredito
}

/** KINEO-CREDITO-POR-SEGUNDO-2612 — a regra gravada na linha que acabou de ser lida. Sem ela nada é somado, e o fornecedor reenvia. */
function regraDaLinha(row: Record<string, unknown>, userId: string): RegraDoCredito {
  const regra = regraGravada(row.credit_rule)
  if (!regra) throw new RetryableGrantError(`Failed to confirm the account credit rule (${userId})`)
  return regra
}
/** A conta passa para a regra da assinatura, com o saldo convertido, antes de o saldo ser lido. Repetir não converte de novo; assinatura vendida por filme não muda conta nenhuma. */
async function levaParaARegra(admin: AdminClient, input: SubscriptionGrantInput): Promise<void> {
  try { await porContaNaRegra(admin, input.userId, input.regra, { source: 'dodo', reference: input.subscriptionId }) }
  catch { throw new RetryableGrantError(`Failed to confirm the account credit rule (${input.userId})`) }
}
// A cota da assinatura, na unidade da conta. KINEO-STUDIO39-OMNI16-0812: a de US$ 59 segue com 470, na compra e na renovação, como na Stripe.
const cotaDodo = (input: SubscriptionGrantInput, conta: RegraDoCredito): number =>
  cotaNaConta(input.tier, { credit_rule: input.regra }, creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor), conta)

/** Pacote único: SOMA créditos e marca pagante (saída sem marca d'água). */
export async function grantOneTimePackCredits(
  admin: AdminClient,
  input: { userId: string; credits: number },
): Promise<GrantResult> {
  if (!Number.isFinite(input.credits) || input.credits <= 0) {
    throw new RetryableGrantError(`pack credits must be > 0, got ${input.credits}`)
  }
  const { data: profile, error: fetchErr } = await admin
    .from('profiles')
    .select('video_credits')
    .eq('id', input.userId)
    .single()
  if (fetchErr) {
    throw new RetryableGrantError(`Failed to fetch profile for pack grant (${input.userId}): ${fetchErr.message}`)
  }
  const before = typeof profile?.video_credits === 'number' ? profile.video_credits : 0
  const after = before + input.credits
  const { data: updated, error: updateErr } = await admin
    .from('profiles')
    .update({ video_credits: after, has_paid: true })
    .eq('id', input.userId)
    .select('id')
    .maybeSingle()
  if (updateErr || !updated?.id) {
    throw new RetryableGrantError(
      `Pack credit grant failed (${input.userId}): ${updateErr?.message ?? 'profile row missing'}`,
    )
  }
  return { userId: input.userId, before, after, resumed: false }
}

/**
 * Assinatura ATIVADA: idempotente por subscription id. A primeira concessão é
 * aditiva (créditos de pacote pagos ficam); um reenvio com o MESMO id vê o
 * plano já gravado e não soma de novo.
 */
export async function grantSubscriptionPlan(
  admin: AdminClient,
  input: SubscriptionGrantInput,
): Promise<GrantResult> {
  await levaParaARegra(admin, input) // KINEO-CREDITO-POR-SEGUNDO-2612
  // KINEO-CREDITO-POR-SEGUNDO-2612 — a soma só é gravada sobre o que foi lido: um débito, um estorno, outra compra ou o mesmo aviso no meio faz ler de novo.
  for (let volta = 1; ; volta++) {
    const { data: current, error: readErr } = await admin
      .from('profiles')
      .select(`video_credits, plan, is_pro, credit_rule, ${input.subscriptionColumn}`)
      .eq('id', input.userId)
      .single()
    if (readErr) {
      throw new RetryableGrantError(`Failed to read subscription profile (${input.userId}): ${readErr.message}`)
    }
    const row = (current ?? {}) as Record<string, unknown>
    const before = typeof row.video_credits === 'number' ? row.video_credits : 0
    const resumed =
      row[input.subscriptionColumn] === input.subscriptionId &&
      row.is_pro === true &&
      (row.plan === input.tier || (await applePlanOnTop(admin, input.userId, { sameSubscription: true, isPro: row.is_pro })))
    if (resumed) return { userId: input.userId, before, after: before, resumed: true }
    const after = before + cotaDodo(input, regraDaLinha(row, input.userId))

    // Push #088 espelhado: só o pro ganha 1 token cinematográfico/mês.
    const cinematicTokens = input.tier === 'pro' ? 1 : 0
    const patch: Record<string, unknown> = {
      is_pro: true,
      plan: input.tier,
      video_credits: after,
      cinematic_tokens: cinematicTokens,
      has_paid: true,
      [input.subscriptionColumn]: input.subscriptionId,
    }
    const { data: updated, error: updateErr } = await sobreOLido(admin.from('profiles').update(patch).eq('id', input.userId), {
      video_credits: row.video_credits,
      [input.subscriptionColumn]: row[input.subscriptionColumn],
      credit_rule: row.credit_rule,
    }).select('id').maybeSingle()
    if (updated?.id) return { userId: input.userId, before, after, resumed: false }
    if (updateErr || volta >= 5) {
      throw new RetryableGrantError(
        `Subscription grant failed (${input.userId}): ${updateErr?.message ?? 'the account kept changing'}`,
      )
    }
  }
}

/** Renovação: saldo ABSOLUTO = créditos do plano (espelho de invoice.payment_succeeded). */
export async function renewSubscriptionCredits(
  admin: AdminClient,
  input: SubscriptionGrantInput,
): Promise<GrantResult> {
  await levaParaARegra(admin, input) // KINEO-CREDITO-POR-SEGUNDO-2612
  const { data: current, error: readErr } = await admin
    .from('profiles')
    .select('video_credits, credit_rule')
    .eq('id', input.userId)
    .single()
  if (readErr) {
    throw new RetryableGrantError(`Failed to read profile for renewal (${input.userId}): ${readErr.message}`)
  }
  const before = typeof current?.video_credits === 'number' ? current.video_credits : 0
  const credits = cotaDodo(input, regraDaLinha(current ?? {}, input.userId))
  // KINEO-CREDITO-POR-SEGUNDO-2612 — só vale sobre a regra que foi lida: se uma compra mudou a conta no meio, o fornecedor reenvia e a cota sai na unidade certa.
  const { data: updated, error: updateErr } = await sobreOLido(admin
    .from('profiles')
    .update({
      is_pro: true,
      plan: input.tier,
      video_credits: credits,
      cinematic_tokens: input.tier === 'pro' ? 1 : 0,
      has_paid: true,
      [input.subscriptionColumn]: input.subscriptionId,
      ...siteRenewalMark(credits, 'zera'),
    })
    .eq('id', input.userId), { credit_rule: current?.credit_rule })
    .select('id')
    .maybeSingle()
  if (updateErr || !updated?.id) {
    throw new RetryableGrantError(
      `Renewal grant failed (${input.userId}): ${updateErr?.message ?? 'the account changed during the renewal'}`,
    )
  }
  return { userId: input.userId, before, after: credits, resumed: false }
}

/** Assinatura cancelada/expirada: volta para free SÓ quem tem ESTE id gravado. */
export async function revokeSubscriptionPlan(
  admin: AdminClient,
  input: { subscriptionId: string; subscriptionColumn: SubscriptionColumn },
): Promise<{ revoked: number }> {
  const { data, error } = await admin
    .from('profiles')
    .update({ is_pro: false, plan: 'free', [input.subscriptionColumn]: null })
    .eq(input.subscriptionColumn, input.subscriptionId)
    .select('id')
  if (error) {
    throw new RetryableGrantError(`Subscription revoke failed (${input.subscriptionId}): ${error.message}`)
  }
  return { revoked: Array.isArray(data) ? data.length : 0 }
}

/**
 * KINEO-INDIA-B-0912 — o plano do preço indiano (opção B): MESMAS escritas de grantSubscriptionPlan (ativação, aditiva e
 * idempotente pelo id da assinatura) e de renewSubscriptionCredits (renovação, saldo absoluto), com os créditos que vêm de
 * INDIA_CREDITS pelo produto indiano (lib/indiaPrice0912.ts), nunca TIER_CREDITS. Função à parte para não mexer nas duas acima.
 */
export async function grantIndiaPlan0912(
  admin: AdminClient,
  input: {
    userId: string
    tier: CheckoutTier
    credits: number
    subscriptionId: string
    subscriptionColumn: SubscriptionColumn
    renewal: boolean
  },
): Promise<GrantResult> {
  if (!Number.isInteger(input.credits) || input.credits <= 0) {
    throw new RetryableGrantError(`india plan credits must be a positive integer, got ${input.credits}`)
  }
  const { data: current, error: readErr } = await admin
    .from('profiles')
    .select(`video_credits, plan, is_pro, credit_rule, ${input.subscriptionColumn}`)
    .eq('id', input.userId)
    .single()
  if (readErr) {
    throw new RetryableGrantError(`Failed to read india plan profile (${input.userId}): ${readErr.message}`)
  }
  const row = (current ?? {}) as Record<string, unknown>
  const before = typeof row.video_credits === 'number' ? row.video_credits : 0
  const resumed = !input.renewal &&
    row[input.subscriptionColumn] === input.subscriptionId &&
    row.is_pro === true &&
    (row.plan === input.tier || (await applePlanOnTop(admin, input.userId, { sameSubscription: true, isPro: row.is_pro })))
  if (resumed) return { userId: input.userId, before, after: before, resumed: true }
  const credits = creditosNaRegra(input.credits, 'filme', regraDaLinha(row, input.userId)) // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço indiano só foi vendido por filme
  const after = input.renewal ? credits : before + credits
  const { data: updated, error: updateErr } = await sobreOLido(admin
    .from('profiles')
    .update({
      is_pro: true,
      plan: input.tier,
      video_credits: after,
      cinematic_tokens: input.tier === 'pro' ? 1 : 0,
      has_paid: true,
      [input.subscriptionColumn]: input.subscriptionId,
      ...(input.renewal ? siteRenewalMark(credits, 'zera') : {}),
    })
    .eq('id', input.userId), { credit_rule: row.credit_rule })
    .select('id')
    .maybeSingle()
  if (updateErr || !updated?.id) {
    throw new RetryableGrantError(
      `India plan grant failed (${input.userId}): ${updateErr?.message ?? 'profile row missing'}`,
    )
  }
  return { userId: input.userId, before, after, resumed: false }
}
