import { STANDARD_FILM_NAME } from '../seo/citacoesRotina1711'
import {
  TIER_PRICES,
  type CheckoutCurrency,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import {
  creditCostForDuration,
  type Quality,
} from '@/lib/credits/engineCost'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

/**
 * Plan Fit turns the first delivered film into a monthly, self-serve plan
 * projection. It deliberately does not include Autopilot (a managed service),
 * one-time packs, or top-ups (subscriber-only add-ons).
 */

export const MONTHLY_CADENCES = [1, 4, 8, 12] as const
/**
 * A first-delivery offer must be purchasable before the visitor answers a
 * planning question. One film per month is the smallest honest cadence and
 * therefore the least expensive plan that can repeat the result they saw.
 */
export const DEFAULT_PLAN_FIT_MONTHLY_FILMS = MONTHLY_CADENCES[0]
export const PLAN_FIT_OFFER_VERSION = 'plan_fit_direct_win_v3' as const

export type MonthlyCadencePreset = (typeof MONTHLY_CADENCES)[number]

export type PlanFitAccountCohort =
  | 'free'
  | 'trial'
  | 'pack'
  | 'subscriber'
  | 'unknown'

export interface PlanFitAccountInput {
  entitlementsResolved: boolean
  commercialPlan: string | null
  hasPaid: boolean
  /** Active trial or an ending trial with a proven grant. */
  trialParticipant: boolean
}

/**
 * Commercial state, not engine entitlement. A non-free plan always wins over
 * trial/hasPaid so an active subscriber is never invited to buy a duplicate
 * subscription. Unknown entitlement state fails closed.
 */
export function classifyPlanFitAccount(input: PlanFitAccountInput): PlanFitAccountCohort {
  if (!input.entitlementsResolved || typeof input.commercialPlan !== 'string') return 'unknown'
  const plan = input.commercialPlan.trim().toLowerCase()
  if (!plan) return 'unknown'
  if (plan !== 'free') return 'subscriber'
  if (input.hasPaid) return 'pack'
  if (input.trialParticipant) return 'trial'
  return 'free'
}

export interface CompletedVideoEvidence {
  id: string
  status: string
}

export interface FirstDeliveryEvidence {
  historyReliable: boolean
  evidenceForVideoId: string | null
  completedCount: number | null
  recentVideos: readonly CompletedVideoEvidence[] | null
  currentVideoId: string | null
}

/**
 * Server evidence for the first completed delivery.
 *
 * A videos.id is returned only after persistence, so count=0 after that ID is
 * contradictory, not a race to forgive. Evidence is accepted only when it was
 * fetched for the current ID, reports exactly one completion, and that sole
 * completion is the current video. Everything uncertain fails closed.
 */
export function isConfirmedFirstDelivery(evidence: FirstDeliveryEvidence): boolean {
  if (!evidence.historyReliable || !evidence.currentVideoId) return false
  if (evidence.evidenceForVideoId !== evidence.currentVideoId) return false
  if (!Number.isInteger(evidence.completedCount) || (evidence.completedCount ?? -1) < 0) return false
  if (evidence.completedCount !== 1 || !evidence.recentVideos) return false
  // The list and exact count are separate PostgREST requests. Reject a mixed
  // snapshot (count=1 but list already contains two completed rows) instead of
  // letting a race manufacture a "first" delivery.
  const completed = evidence.recentVideos.filter((video) => video.status === 'completed')
  return completed.length === 1 && completed[0]?.id === evidence.currentVideoId
}

/**
 * Prazo da reserva anti-flash do slot recorrente. Curto de proposito: e o teto
 * de tempo em que a tela de entrega pode ficar SEM nenhuma oferta enquanto o
 * lookup de primeira entrega nao responde. Passado ele, a pergunta comercial
 * volta a valer.
 */
export const PLAN_FIT_LOOKUP_GRACE_MS = 4000

export interface PlanFitRecurringSlotInput {
  candidate: boolean
  eligible: boolean
  historyCheckedForVideoId: string | null
  currentVideoId: string | null
  /**
   * Trial phase measured on the delivered film, from the same source that
   * governs the trial ask. An ENDING trial is the one moment where the free
   * next step Plan Fit is built around no longer exists, so the ask outranks
   * it. Optional, so every existing caller keeps its behaviour.
   */
  trialPhase?: 'active' | 'ending' | null
  /**
   * True once the pending first-delivery lookup has outlived its grace window.
   * The reservation below exists ONLY to stop a legacy card flashing while that
   * lookup is in flight; a lookup that never answers must not hold the slot shut
   * forever. Optional, and false keeps the historical behaviour.
   */
  lookupGraceExpired?: boolean
}

/**
 * Prevents a legacy recurring card from flashing and recording an impression
 * while the exact first-delivery lookup for a new persisted video is pending.
 * A failed/completed lookup records the checked ID; if it is not eligible,
 * legacy behavior resumes immediately.
 */
export function shouldReservePlanFitRecurringSlot(input: PlanFitRecurringSlotInput): boolean {
  // KINEO-ASK-OUTRANKS-PLANFIT-2026-09-07 — MEDIDO, 30 dias, contando PESSOAS:
  //   trial_post_video_offer_viewed  231 pessoas -> 39 checkout (17%) -> 1 pago
  //   trial_balance_bridge_viewed     87 pessoas ->  1 checkout ( 1%) -> 0 pago
  //   plan_fit_impression             30 pessoas ->  0 checkout       -> 0 pago
  // O slot unico pos-entrega e o instante de maior intencao de compra da casa,
  // e a ordem de precedencia punha as superficies de 1% na frente da de 17%.
  // Um trial ENDING nao tem proximo passo gratis a ganhar: o saldo acabou. Nesse
  // estado a pergunta comercial e a unica acao honesta, e Plan Fit — que em 12
  // dias de vida somou 30 impressoes e ZERO cliques — nao a desloca.
  if (input.trialPhase === 'ending') return false
  if (input.eligible) return true
  // A reserva abaixo e anti-flash, nao portao. Sem este corte ela vira permanente
  // para qualquer lookup que nunca devolva resposta definitiva (o ramo AbortError
  // de refreshVideoHistory retorna SEM carimbar o id), e o slot fica reservado
  // por ninguem: Plan Fit nao renderiza porque nao e elegivel, e a pergunta nao
  // renderiza porque o slot esta tomado.
  if (input.lookupGraceExpired === true) return false
  return Boolean(
    input.candidate &&
    input.currentVideoId &&
    input.historyCheckedForVideoId !== input.currentVideoId,
  )
}

export type PlanFitQuality = Exclude<Quality, 'avatar' | 'presenter' | 'cinematic_sora'>

export function supportsPlanFitQuality(quality: Quality): quality is PlanFitQuality {
  return quality !== 'avatar' && quality !== 'presenter' && quality !== 'cinematic_sora'
}

export interface PlanProjection {
  tier: CheckoutTier
  credits: number
  filmsPerMonth: number
  creditsLeft: number
}

export interface EngineAlternative {
  quality: PlanFitQuality
  filmCredits: number
  monthlyCredits: number
  plan: PlanProjection
}

export interface LowerCostPlanAlternative {
  monthlyFilms: number
  monthlyCredits: number
  plan: PlanProjection
}

export interface PlanFitResult {
  quality: PlanFitQuality
  seconds: number
  monthlyFilms: number
  filmCredits: number
  monthlyCredits: number
  plan: PlanProjection | null
  noSelfServePlan: boolean
  maximumPlan: PlanProjection
  maximumSameEngineFilms: number
  lowerCostAlternative: LowerCostPlanAlternative | null
  fastAlternative: EngineAlternative | null
}

export interface PlanFitInput {
  quality: PlanFitQuality
  seconds: number
  monthlyFilms: number
  /** null while the canonical display currency is unresolved. */
  currency: CheckoutCurrency | null
  /**
   * Revisão da E2b (texto, achado 6, M7 do cético): false = a conta NÃO vê o Kineo 1 (entrada nova; lib/engineLaunch
   * kineo1Visible libera só quem já paga e usa, ou comprou pacote/passe). Assinar o plano não entrega o Kineo 1 a quem
   * nunca o usou, então "Keep N/month with Kineo 1" seria promessa falsa: sem alternativa Kineo 1. Ausente = como antes.
   */
  kineo1Allowed?: boolean
  /** A regra que vale na compra. Ausente = a de hoje. */
  regra?: RegraDoCredito
}

const SELF_SERVE_TIERS: readonly CheckoutTier[] = ['starter', 'basic', 'pro']

export function tiersByPrice(currency: CheckoutCurrency | null, regra: RegraDoCredito = 'filme'): CheckoutTier[] {
  // With no display currency there is no honest price comparison yet. The
  // grant ladder still provides a useful capacity answer; once currency
  // resolves, the same calculation re-runs in actual displayed-price order.
  if (!currency) {
    return [...SELF_SERVE_TIERS].sort(
      (left, right) => creditosDoPlano(left, regra) - creditosDoPlano(right, regra),
    )
  }
  return [...SELF_SERVE_TIERS].sort(
    (left, right) => TIER_PRICES[left][currency] - TIER_PRICES[right][currency],
  )
}

function safeMonthlyFilms(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.max(1, Math.min(60, Math.floor(value)))
}

function projectionFor(tier: CheckoutTier, filmCredits: number, monthlyCredits: number, regra: RegraDoCredito): PlanProjection {
  const credits = creditosDoPlano(tier, regra)
  return {
    tier,
    credits,
    filmsPerMonth: Math.floor(credits / filmCredits),
    creditsLeft: credits - monthlyCredits,
  }
}

function recommendationFor(
  quality: PlanFitQuality,
  seconds: number,
  monthlyFilms: number,
  currency: CheckoutCurrency | null,
  regra: RegraDoCredito,
): Omit<PlanFitResult, 'fastAlternative' | 'lowerCostAlternative'> {
  // Always project the paid cost. A free Kineo 1 preview costs zero today, but
  // the question answered here is what the same monthly workflow costs after
  // subscribing. This never claims that the delivered preview was debited.
  const filmCredits = creditCostForDuration(quality, true, seconds, regra)
  const monthlyCredits = filmCredits * monthlyFilms
  const projections = tiersByPrice(currency, regra).map((tier) =>
    projectionFor(tier, filmCredits, monthlyCredits, regra),
  )
  const plan = projections.find((candidate) => candidate.creditsLeft >= 0) ?? null
  const maximumPlan = [...projections].sort((left, right) => right.credits - left.credits)[0]

  return {
    quality,
    seconds,
    monthlyFilms,
    filmCredits,
    monthlyCredits,
    plan,
    noSelfServePlan: plan === null,
    maximumPlan,
    maximumSameEngineFilms: maximumPlan.filmsPerMonth,
  }
}

function lowerCostAlternativeFor(
  result: Omit<PlanFitResult, 'fastAlternative' | 'lowerCostAlternative'>,
  currency: CheckoutCurrency | null,
  regra: RegraDoCredito,
): LowerCostPlanAlternative | null {
  if (!result.plan) return null
  const orderedTiers = tiersByPrice(currency, regra)
  const recommendedIndex = orderedTiers.indexOf(result.plan.tier)
  if (recommendedIndex <= 0) return null

  // Keep the same engine and duration, and offer only the adjacent cheaper
  // tier. This is a frequency tradeoff, not a hidden quality downgrade.
  const cheaperTier = orderedTiers[recommendedIndex - 1]
  const monthlyFilms = Math.floor(creditosDoPlano(cheaperTier, regra) / result.filmCredits)
  if (monthlyFilms < 1 || monthlyFilms >= result.monthlyFilms) return null
  const monthlyCredits = result.filmCredits * monthlyFilms

  return {
    monthlyFilms,
    monthlyCredits,
    plan: projectionFor(cheaperTier, result.filmCredits, monthlyCredits, regra),
  }
}

export function calculatePlanFit(input: PlanFitInput): PlanFitResult {
  const monthlyFilms = safeMonthlyFilms(input.monthlyFilms)
  const regra = input.regra ?? 'filme' // KINEO-CREDITO-POR-SEGUNDO-2612
  const result = recommendationFor(input.quality, input.seconds, monthlyFilms, input.currency, regra)
  const lowerCostAlternative = lowerCostAlternativeFor(result, input.currency, regra)

  if (result.plan || input.quality === 'fast' || input.kineo1Allowed === false) {
    return { ...result, lowerCostAlternative, fastAlternative: null }
  }

  const fast = recommendationFor('fast', input.seconds, monthlyFilms, input.currency, regra)
  return {
    ...result,
    lowerCostAlternative: null,
    fastAlternative: fast.plan
      ? {
          quality: 'fast',
          filmCredits: fast.filmCredits,
          monthlyCredits: fast.monthlyCredits,
          plan: fast.plan,
        }
      : null,
  }
}

export function engineName(quality: PlanFitQuality): string {
  switch (quality) {
    case 'fast': return 'Kineo 1'
    case 'cinematic_ai': return STANDARD_FILM_NAME
    case 'cinematic_kling': return 'Kling 2.5'
    case 'cinematic_hollywood': return 'Kling 4.0' // KINEO-MOTORES-SAEM-0511
    case 'cinematic_veo': return 'Veo 3.1'
    case 'cinematic_h3': return 'MiniMax H3'
    case 'cinematic_h3max': return 'MiniMax H3 Max' // KINEO-H3MAX-2026-10-13
    case 'cinematic_omni': return 'Omni Flash'
    case 'cinematic_s25': return 'Seedance 2.5' // KINEO-S25-2026-09-01
    case 'basic': return 'Basic'
    case 'basic_ai': return 'AI Video'
    case 'pro': return 'Cinematic'
  }
}

export function planName(tier: CheckoutTier): string {
  return tier === 'starter' ? 'Starter' : tier === 'basic' ? 'Creator' : 'Studio'
}
