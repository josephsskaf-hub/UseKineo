// KINEO-COMPRA-APPLE-2312 — o miolo das duas portas (app e avisos da Apple). Banco, verificador e eventos entram por parâmetro.
// Crédito e plano são gravados só pelas funções da migração compra_apple_2312, que travam a conta e concedem uma vez por transação.
import { applePaymentAmount, appleProduct, type AppleProduct } from '@/lib/payments/apple/catalog'
import {
  AppleVerifyError,
  claimedEnvironment,
  type AppleEnvironment,
  type AppleNotification,
  type AppleRenewalInfo,
  type AppleTransaction,
  type AppleVerifier,
} from '@/lib/payments/apple/verify'
import { carimboDaRegra, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export type AppleEventName =
  | 'payment_success'
  | 'apple_purchase_orphan'
  | 'apple_purchase_other_account'
  | 'apple_purchase_late'
  | 'apple_purchase_ignored'
  | 'apple_two_stores'
  | 'apple_refund'

export type AppleNoticeRow = {
  id: string
  notification_type: string
  subtype: string | null
  environment: AppleEnvironment
  original_transaction_id: string | null
  transaction_id: string | null
  signed_at: string
  outcome: string
}

export interface AppleDeps {
  verifierFor(environment: AppleEnvironment): AppleVerifier
  /** Função do banco; erro vira exceção (a porta responde 500 e a Apple ou o app reenvia). */
  rpc(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>>
  noticeSeen(id: string): Promise<boolean>
  saveNotice(row: AppleNoticeRow): Promise<void>
  /** Evento da casa, uma vez por `key`. Não lança: evento não segura crédito. */
  event(name: AppleEventName, userId: string | null, key: string, metadata: Record<string, unknown>): Promise<void>
  /** KINEO-COMPRA-APPLE-2712 — a compra de teste (Sandbox) vale nesta conta? Só na lista do banco ou na janela do revisor (contaDeTeste.ts). Lança se não der para ler. O teto quem confere é o banco. */
  sandboxAllowed(userId: string): Promise<boolean>
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — os créditos desta transação, na unidade da conta, e a regra com que a assinatura foi vendida. Compra por segundo leva a conta para essa regra antes, com o
   *  saldo convertido. Lança se não der para ler: a Apple ou o app reenvia. */
  creditsFor(userId: string, product: AppleProduct, transaction: AppleCreditTransaction): Promise<{ credits: number; rule: RegraDoCredito }>
}
/** `soldAt` = quando a pessoa comprou: a hora desta compra ou, na renovação, a da compra que começou a assinatura. */
export type AppleCreditTransaction = { environment: AppleEnvironment; transactionId: string; originalId: string; reason: 'PURCHASE' | 'RENEWAL'; started: string; expires: string; soldAt: string }

export type AppleReply = { status: number; body: Record<string, unknown> }

export const MAX_TRANSACTION_BODY = 64 * 1024
export const MAX_NOTICE_BODY = 256 * 1024
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A conta de quem comprou: o appAccountToken, que o app põe na compra e a Apple assina junto. É o id da conta, e só ele. A regra do crédito não vem do app: sai da hora da compra (server.ts). */
function accountToken(token: unknown): string | null {
  const lido = typeof token === 'string' ? token.toLowerCase() : ''
  return UUID.test(lido) ? lido : null
}

type Purchase = {
  environment: AppleEnvironment
  transactionId: string
  originalId: string
  product: AppleProduct
  userId: string | null
  reason: 'PURCHASE' | 'RENEWAL'
  started: string
  soldAt: string
  expires: string
  signed: string
  revoked: boolean
  upgraded: boolean
  raw: AppleTransaction
}
type Outcome = { state: string; userId?: string | null; plan?: string | null; credits?: number | null; reason?: string }

const iso = (ms: unknown): string | null =>
  typeof ms === 'number' && Number.isFinite(ms) && ms > 0 && ms < 8.64e15 ? new Date(ms).toISOString() : null

/** Transação já conferida → compra deste catálogo. null = não é assinatura nossa. */
function readPurchase(tx: AppleTransaction): Purchase | null {
  const product = appleProduct(tx.productId)
  const environment = tx.environment === 'Sandbox' || tx.environment === 'Production' ? tx.environment : null
  const started = iso(tx.purchaseDate)
  const expires = iso(tx.expiresDate)
  const signed = iso(tx.signedDate)
  if (!product || !environment || !started || !expires || !signed || !tx.transactionId || !tx.originalTransactionId) return null
  if (tx.type !== 'Auto-Renewable Subscription' || tx.inAppOwnershipType !== 'PURCHASED') return null
  return {
    environment,
    transactionId: tx.transactionId,
    originalId: tx.originalTransactionId,
    product,
    userId: accountToken(tx.appAccountToken),
    reason: tx.transactionReason === 'RENEWAL' ? 'RENEWAL' : 'PURCHASE',
    started,
    soldAt: tx.transactionReason === 'RENEWAL' ? iso(tx.originalPurchaseDate) ?? started : started, // KINEO-COMPRA-APPLE-2712
    expires,
    signed,
    revoked: iso(tx.revocationDate) !== null,
    upgraded: tx.isUpgraded === true,
    raw: tx,
  }
}

const facts = (p: Purchase) => ({
  provider: 'apple',
  environment: p.environment,
  apple_transaction_id: p.transactionId,
  apple_original_transaction_id: p.originalId,
  product_id: p.product.productId,
  tier: p.product.tier,
  billing: p.product.yearly ? 'annual' : 'monthly',
})

const sandboxBlocked = async (p: Purchase, deps: AppleDeps) => p.environment === 'Sandbox' && !(p.userId && (await deps.sandboxAllowed(p.userId)))

async function recordPayment(p: Purchase, deps: AppleDeps, rule: RegraDoCredito): Promise<void> {
  if (p.environment !== 'Production' || p.raw.price === 0) return
  await deps.event('payment_success', p.userId, p.transactionId, {
    source: 'apple_webhook',
    rail: 'apple',
    ...facts(p),
    ...carimboDaRegra(rule), // KINEO-CREDITO-POR-SEGUNDO-2612
    checkout_mode: 'subscription',
    renewal: p.reason === 'RENEWAL',
    storefront: p.raw.storefront ?? null,
    intro: false,
    ...applePaymentAmount(p.product, p.raw.price, p.raw.currency),
  })
}

async function revert(p: Purchase, deps: AppleDeps, signed: string): Promise<Outcome> {
  // 'stale' = a Apple já decidiu outra coisa depois disto: o banco não mexeu em nada.
  const r = await deps.rpc('apple_revert_transaction', {
    p_environment: p.environment, p_transaction_id: p.transactionId, p_original_id: p.originalId, p_signed: signed,
  })
  if (r.state === 'stale') return { state: 'stale', userId: p.userId }
  await deps.event('apple_refund', p.userId, `${p.environment}/${p.transactionId}`, {
    ...facts(p), credits_removed: r.credits ?? 0, plan_dropped: r.dropped ?? false, revocation_reason: p.raw.revocationReason ?? null,
  })
  return { state: 'reverted', userId: p.userId }
}

/** Concede (ou confirma que já concedeu) a transação. As duas portas passam por aqui. */
async function grant(p: Purchase, deps: AppleDeps): Promise<Outcome> {
  if (await sandboxBlocked(p, deps)) {
    await deps.event('apple_purchase_ignored', p.userId, `${p.environment}/${p.transactionId}`, { ...facts(p), reason: 'sandbox_account_not_listed' })
    return { state: 'recorded', reason: 'sandbox' }
  }
  if (p.revoked) {
    const r = await revert(p, deps, p.signed)
    return { ...r, state: 'recorded', reason: r.state === 'stale' ? 'stale' : 'refunded' }
  }
  if (p.upgraded) return { state: 'recorded', reason: 'upgraded' }
  const chave = `${p.environment}/${p.transactionId}`
  if (!p.userId) {
    await deps.event('apple_purchase_orphan', null, chave, { ...facts(p), reason: 'no_account_token' })
    return { state: 'orphan' }
  }
  const quota = await deps.creditsFor(p.userId, p.product, p)
  const r = await deps.rpc('apple_apply_transaction', {
    p_user: p.userId, p_environment: p.environment, p_transaction_id: p.transactionId, p_original_id: p.originalId,
    p_product_id: p.product.productId, p_plan: p.product.tier, p_yearly: p.product.yearly, p_reason: p.reason,
    p_credits: quota.credits, p_started: p.started, p_expires: p.expires, p_signed: p.signed,
  })
  const state = String(r.state ?? '')
  if (state === 'orphan') {
    await deps.event('apple_purchase_orphan', null, chave, { ...facts(p), reason: 'account_not_found' })
  } else if (state === 'other_account') {
    await deps.event('apple_purchase_other_account', p.userId, chave, facts(p))
  } else if (state === 'recorded' && r.reason === 'late') {
    await deps.event('apple_purchase_late', p.userId, chave, facts(p))
  } else if (state === 'recorded' && r.reason === 'sandbox_cap') {
    // KINEO-COMPRA-APPLE-2712 — a conta de teste já recebeu o teto dela.
    await deps.event('apple_purchase_ignored', p.userId, chave, { ...facts(p), reason: 'sandbox_cap' })
  } else if (state === 'granted' || state === 'already_granted') {
    await recordPayment(p, deps, quota.rule)
    if (r.two_stores === true) await deps.event('apple_two_stores', p.userId, `${p.environment}/${p.originalId}`, facts(p))
  } else if (state !== 'recorded') {
    throw new Error(`apple_apply_transaction: unexpected state ${state}`)
  }
  return {
    state, userId: p.userId, plan: typeof r.plan === 'string' ? r.plan : null, credits: typeof r.after === 'number' ? r.after : null,
    reason: typeof r.reason === 'string' ? r.reason : undefined,
  }
}

function failure(error: unknown, where: string): AppleReply {
  if (error instanceof AppleVerifyError && error.kind === 'invalid') return { status: 400, body: { error: 'invalid_signature' } }
  console.error(`[apple ${where}]`, error instanceof Error ? error.message : 'unknown')
  return { status: error instanceof AppleVerifyError ? 503 : 500, body: { error: 'try_again' } }
}

/** Porta 1: o app manda a transação com a sessão da pessoa. 200 só depois de gravado. */
export async function handleSignedTransaction(signedTransaction: unknown, sessionUserId: string, deps: AppleDeps): Promise<AppleReply> {
  if (typeof signedTransaction !== 'string' || signedTransaction.length > MAX_TRANSACTION_BODY) return { status: 400, body: { error: 'invalid_body' } }
  const environment = claimedEnvironment(signedTransaction)
  if (!environment) return { status: 400, body: { error: 'invalid_environment' } }
  try {
    const p = readPurchase(await deps.verifierFor(environment).transaction(signedTransaction))
    if (!p) return { status: 400, body: { error: 'unknown_product' } }
    if (p.userId && p.userId !== sessionUserId.toLowerCase()) return { status: 403, body: { error: 'other_account' } }
    const r = await grant(p, deps)
    if (r.state === 'orphan') return { status: 400, body: { error: 'account_not_found' } }
    if (r.state === 'other_account') return { status: 403, body: { error: 'other_account' } }
    return { status: 200, body: { state: r.state, plan: r.plan ?? null, credits: r.credits ?? null, renewsAt: p.expires, ...(r.reason ? { reason: r.reason } : {}) } }
  } catch (error) {
    return failure(error, 'transactions')
  }
}

async function changeState(
  p: Purchase, renewal: AppleRenewalInfo | null, signed: string, deps: AppleDeps, change: { status?: string; expires?: string; grace?: string | null },
): Promise<string> {
  if (await sandboxBlocked(p, deps)) return 'sandbox'
  const args = {
    p_environment: p.environment,
    p_original_id: p.originalId,
    p_status: change.status ?? null,
    p_auto_renews: typeof renewal?.autoRenewStatus === 'number' ? renewal.autoRenewStatus === 1 : null,
    p_next_product: renewal?.autoRenewProductId ?? null,
    p_expires: change.expires ?? null,
    p_grace: change.grace ?? null,
    p_signed: signed,
  }
  let r = await deps.rpc('apple_set_state', args)
  // Aviso de uma assinatura que ainda não temos: a compra não chegou. Concede primeiro e repete a mudança.
  if (r.state === 'unknown') {
    const compra = await grant(p, deps)
    if (compra.state === 'orphan' || compra.state === 'other_account') return compra.state
    r = await deps.rpc('apple_set_state', args)
  }
  return String(r.state ?? 'recorded')
}

async function routeNotice(notice: AppleNotification, p: Purchase, renewal: AppleRenewalInfo | null, signed: string, deps: AppleDeps): Promise<string> {
  const subtype = notice.subtype ?? null
  switch (notice.notificationType) {
    case 'SUBSCRIBED':
    case 'DID_RENEW':
      return (await grant(p, deps)).state
    case 'OFFER_REDEEMED':
    case 'DID_CHANGE_RENEWAL_PREF':
      // Subir de plano vale na hora; descer (ou desistir da descida) só anota o próximo produto.
      return subtype === 'DOWNGRADE' || (notice.notificationType === 'DID_CHANGE_RENEWAL_PREF' && subtype !== 'UPGRADE')
        ? changeState(p, renewal, signed, deps, {})
        : (await grant(p, deps)).state
    case 'DID_CHANGE_RENEWAL_STATUS':
      return changeState(p, renewal, signed, deps, {})
    case 'DID_FAIL_TO_RENEW': {
      const grace = subtype === 'GRACE_PERIOD' ? iso(renewal?.gracePeriodExpiresDate) : null
      return changeState(p, renewal, signed, deps, grace ? { status: 'grace', grace } : { status: 'retry' })
    }
    case 'EXPIRED':
    case 'GRACE_PERIOD_EXPIRED':
      return changeState(p, renewal, signed, deps, { status: 'expired' })
    case 'RENEWAL_EXTENDED':
      return changeState(p, renewal, signed, deps, { expires: p.expires })
    case 'REFUND':
    case 'REVOKE':
      return (await sandboxBlocked(p, deps)) ? 'sandbox' : (await revert(p, deps, signed)).state
    case 'REFUND_REVERSED': {
      if (await sandboxBlocked(p, deps)) return 'sandbox'
      const r = await deps.rpc('apple_restore_transaction', {
        p_environment: p.environment, p_transaction_id: p.transactionId, p_original_id: p.originalId, p_signed: signed,
      })
      if (r.state === 'stale') return 'stale'
      // Se o reembolso tinha chegado antes da compra, é agora que ela é concedida; se já existia, nada soma.
      await grant({ ...p, revoked: false }, deps)
      return 'restored'
    }
    default:
      return 'recorded'
  }
}

/** Porta 2: avisos da Apple. 200 = gravado, agora ou antes. */
export async function handleNotification(signedPayload: unknown, deps: AppleDeps): Promise<AppleReply> {
  if (typeof signedPayload !== 'string' || signedPayload.length > MAX_NOTICE_BODY) return { status: 400, body: { error: 'invalid_body' } }
  const environment = claimedEnvironment(signedPayload)
  if (!environment) return { status: 400, body: { error: 'invalid_environment' } }
  try {
    const verifier = deps.verifierFor(environment)
    const notice = await verifier.notification(signedPayload)
    const id = notice.notificationUUID
    const signed = iso(notice.signedDate)
    if (!id || !signed || !notice.notificationType) return { status: 400, body: { error: 'invalid_notice' } }
    if (await deps.noticeSeen(id)) return { status: 200, body: { state: 'already_recorded' } }

    const tx = notice.data?.signedTransactionInfo ? await verifier.transaction(notice.data.signedTransactionInfo) : null
    const renewal = notice.data?.signedRenewalInfo ? await verifier.renewal(notice.data.signedRenewalInfo) : null
    if (tx && renewal?.originalTransactionId && renewal.originalTransactionId !== tx.originalTransactionId) {
      return { status: 400, body: { error: 'invalid_notice' } }
    }
    const p = tx ? readPurchase(tx) : null
    let outcome = 'recorded'
    if (p) outcome = await routeNotice(notice, p, renewal, signed, deps)
    else if (tx) {
      outcome = 'ignored'
      await deps.event('apple_purchase_ignored', null, `${environment}/${tx.transactionId ?? id}`, {
        provider: 'apple', environment, apple_transaction_id: tx.transactionId ?? null, product_id: tx.productId ?? null, reason: 'not_in_catalog',
      })
    }
    await deps.saveNotice({
      id,
      notification_type: String(notice.notificationType),
      subtype: notice.subtype ? String(notice.subtype) : null,
      environment,
      original_transaction_id: tx?.originalTransactionId ?? null,
      transaction_id: tx?.transactionId ?? null,
      signed_at: signed,
      outcome,
    })
    return { status: 200, body: { state: outcome } }
  } catch (error) {
    return failure(error, 'notifications')
  }
}
