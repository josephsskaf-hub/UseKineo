import {
  INTRO_CREDITS,
  TIER_CREDITS,
  TOPUP_CREDITS,
  type TopupId,
} from '@/lib/checkoutPricing'
import { canPurchaseCreditTopup } from '@/lib/growth/topupEligibility'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const LIMIT_PURCHASE_FIT_VERSION = 'limit_purchase_fit_v1' as const

export type LimitPurchasePlanTier = 'starter' | 'basic' | 'pro'
export type LimitPurchaseChoice =
  | { type: 'plan'; id: LimitPurchasePlanTier }
  | { type: 'topup'; id: TopupId }

export type LimitPurchaseFit = {
  version: typeof LIMIT_PURCHASE_FIT_VERSION
  accountState: 'subscriber' | 'non_subscriber'
  balance: number
  requiredCredits: number
  shortfall: number
  fittingPlanIds: LimitPurchasePlanTier[]
  fittingTopupIds: TopupId[]
  recommended: LimitPurchaseChoice | null
  /**
   * Só abrange os pacotes avulsos antigos. A recarga do assinante está
   * em /api/billing/recarga-assinante, com elegibilidade própria.
   */
  topupPurchasable: boolean
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — só na regra nova: o preço deste pedido depois de assinar, para contar quantos filmes o plano faz. */
  naCompra?: { regra: RegraDoCredito; requiredCredits: number }
  balanceBucket: CreditAmountBucket
  requiredBucket: CreditAmountBucket
  shortfallBucket: CreditAmountBucket
}

export type CreditAmountBucket =
  | 'zero'
  | '1_24'
  | '25_49'
  | '50_99'
  | '100_199'
  | '200_plus'

const SELF_SERVE_TIERS: LimitPurchasePlanTier[] = ['starter', 'basic', 'pro']
const TOPUP_IDS = Object.keys(TOPUP_CREDITS) as TopupId[]

/**
 * The first paid invoice can use an intro grant. Use the lower of the intro
 * and recurring grants so the UI never says a plan can finish the request if
 * the checkout could legally grant less on that first invoice.
 */
export function firstPurchaseCredits(tier: LimitPurchasePlanTier, regra: RegraDoCredito = 'filme'): number {
  if (regra === 'segundo') return creditosDoPlano(tier, regra) // KINEO-CREDITO-POR-SEGUNDO-2612 — nenhum plano tem mês de estreia com menos crédito
  if (tier === 'starter' || tier === 'basic') {
    return Math.min(TIER_CREDITS[tier], INTRO_CREDITS[tier])
  }
  return TIER_CREDITS[tier]
}

export function creditAmountBucket(value: number): CreditAmountBucket {
  if (value <= 0) return 'zero'
  if (value <= 24) return '1_24'
  if (value <= 49) return '25_49'
  if (value <= 99) return '50_99'
  if (value <= 199) return '100_199'
  return '200_plus'
}

export function calculateLimitPurchaseFit(input: {
  balance: number | null
  requiredCredits: number
  isSubscriber: boolean
  /**
   * KINEO-TOPUP-OFERTA-2026-09-06 — o plano da conta, lido pela MESMA funcao
   * que o /api/stripe/checkout usa para aceitar ou recusar a compra
   * (`canPurchaseCreditTopup`). Ausente = trata como NAO comprador de recarga:
   * o padrao seguro e nao oferecer o que o cobrador recusa.
   */
  plan?: unknown
  /** A regra que vale na compra (useRegraDaCompra) e o preço do mesmo pedido nela: é com ele que o plano tem de fechar. Ausentes = os de hoje. */
  regra?: RegraDoCredito
  requiredNaCompra?: number
}): LimitPurchaseFit | null {
  const { balance, requiredCredits, isSubscriber } = input
  const topupPurchasable = canPurchaseCreditTopup(input.plan)
  if (
    balance === null ||
    !Number.isFinite(balance) ||
    !Number.isFinite(requiredCredits) ||
    balance < 0 ||
    requiredCredits <= balance ||
    requiredCredits <= 0
  ) {
    return null
  }

  const safeBalance = Math.floor(balance)
  const safeRequired = Math.ceil(requiredCredits)
  const shortfall = safeRequired - safeBalance

  // Para quem assina, o crédito disponível na troca vem da prévia do
  // servidor, nunca da concessão integral de uma primeira mensalidade.
  // SubscriberUpgradeNudge já lê a recarga do titular e o próximo degrau.
  const planCandidates: LimitPurchasePlanTier[] = isSubscriber ? [] : SELF_SERVE_TIERS
  const fittingPlanIds = planCandidates.filter(
    (tier) => safeBalance + firstPurchaseCredits(tier, input.regra) >= Math.max(safeRequired, Math.ceil(input.requiredNaCompra ?? 0)),
  )

  // A recarga so entra na conta de quem o cobrador aceitaria cobrar.
  const fittingTopupIds = topupPurchasable
    ? TOPUP_IDS.filter(
        (id) => safeBalance + TOPUP_CREDITS[id] >= safeRequired,
      ).sort((a, b) => TOPUP_CREDITS[a] - TOPUP_CREDITS[b])
    : []

  const recommended: LimitPurchaseChoice | null = fittingPlanIds[0]
    ? { type: 'plan', id: fittingPlanIds[0] }
    : fittingTopupIds[0]
      ? { type: 'topup', id: fittingTopupIds[0] }
      : null

  return {
    version: LIMIT_PURCHASE_FIT_VERSION,
    accountState: isSubscriber ? 'subscriber' : 'non_subscriber',
    balance: safeBalance,
    requiredCredits: safeRequired,
    shortfall,
    fittingPlanIds,
    fittingTopupIds,
    recommended,
    topupPurchasable,
    ...(input.regra === 'segundo' ? { naCompra: { regra: input.regra, requiredCredits: Math.ceil(input.requiredNaCompra ?? requiredCredits) } } : {}),
    balanceBucket: creditAmountBucket(safeBalance),
    requiredBucket: creditAmountBucket(safeRequired),
    shortfallBucket: creditAmountBucket(shortfall),
  }
}

export function limitPurchaseFitTelemetry(fit: LimitPurchaseFit) {
  return {
    version: fit.version,
    account_state: fit.accountState,
    balance_bucket: fit.balanceBucket,
    required_bucket: fit.requiredBucket,
    shortfall_bucket: fit.shortfallBucket,
    fitting_plan_count: fit.fittingPlanIds.length,
    fitting_topup_count: fit.fittingTopupIds.length,
    recommendation_type: fit.recommended?.type ?? 'none',
    recommendation_id: fit.recommended?.id ?? 'none',
    topup_purchasable: fit.topupPurchasable,
  }
}

export function limitPurchaseChoiceFits(
  fit: LimitPurchaseFit,
  choice: LimitPurchaseChoice,
): boolean {
  return choice.type === 'plan'
    ? fit.fittingPlanIds.includes(choice.id)
    : fit.fittingTopupIds.includes(choice.id)
}
