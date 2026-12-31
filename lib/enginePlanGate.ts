// KINEO-PLANOS-9-19-29-2026-09-08 — motores caros só do Studio para cima.
//
// Decisão do fundador (08/09 03:20 BRT, planos $9/$19/$29): Starter e Creator
// incluem Kineo 1 + Seedance — os dois motores que fazem 99% dos filmes da
// casa (435 + 278 em 30 dias; Kling 2.5: 2; H3: 3; Veo/Kling 3/Omni/Avatar: 0).
// Kling 2.5, Veo 3.1, Kling 3, MiniMax H3, Omni Flash, Seedance 2.5 e Avatar
// passam a ser do Studio ($29). É isso que fecha a margem de Starter/Creator no
// piso da casa (24% no pior caso): sem o gate, 150 créditos de Creator podiam
// virar $17,40 de H3 contra $18,15 líquidos.
//
// GRANDFATHER: quem criou a conta ANTES de ENGINE_GATE_SINCE não perde nada —
// os 12 pagantes e os 146 trials ativos continuam com todo motor. O gate só
// existe para conta nova. Puro (sem env, sem banco) para o guardião executar.

// KINEO-RESTAURACAO-2026-09-09 — GATE DESLIGADO (fundador 09/09 18h: voltar ao
// momento de 17/08, "todo motor liberado"). Data no futuro = toda conta é
// grandfathered; a função e os guardiões continuam valendo para o dia em que o
// fundador quiser religar (basta trazer a data de volta).
import { STANDARD_FILM_NAME } from './seo/citacoesRotina1711'
import { retiredVideoModel } from './cinematic/newFilmPolicy'
import { formatCheckoutMoney, TIER_PRICES } from '@/lib/checkoutPricing' // KINEO-STUDIO39-OMNI16-0812 — o preço do Studio na mensagem do motor sai da fonte única
export const ENGINE_GATE_SINCE = '2099-01-01T00:00:00.000Z'

/** Qualities que exigem Studio (pro) em conta nova. */
export const STUDIO_ONLY_QUALITIES: ReadonlySet<string> = new Set([
  'cinematic_kling',
  'cinematic_veo',
  'cinematic_sora',
  'cinematic_hollywood',
  'cinematic_h3',
  'cinematic_h3max', // KINEO-H3MAX-2026-10-13
  'cinematic_omni',
  'cinematic_s25',
  'avatar',
  'presenter',
])

/** `body.engine` da rota cinemática que cai no gate (o resto é Seedance). */
export const STUDIO_ONLY_ENGINE_KEYS: ReadonlySet<string> = new Set([
  'kling', 'veo', 'hollywood', 'h3', 'h3max', 'omni', 's25', // KINEO-H3MAX-2026-10-13
])

// KINEO-BUSINESS-84-2026-10-09 — Business abre todo motor que o Studio abre (decisão do fundador 09/10).
const STUDIO_PLANS: ReadonlySet<string> = new Set(['pro', 'pro_trial', 'studio', 'studio_trial', 'autopilot', 'business'])

export type EngineGateInput = {
  /** quality (compose) ou engine key (rota cinemática). */
  engine: string
  plan: string | null | undefined
  /** profiles.created_at (ISO). Ausente = trata como conta nova (falha fechada). */
  profileCreatedAt: string | null | undefined
}

export type EngineGateDecision =
  | { allowed: true; reason: 'not_premium' | 'studio_plan' | 'grandfathered' }
  | { allowed: false; reason: 'studio_required'; requiredTier: 'pro' }

export function isStudioOnlyEngine(engine: string): boolean {
  return STUDIO_ONLY_QUALITIES.has(engine) || STUDIO_ONLY_ENGINE_KEYS.has(engine)
}

// The cinematic route checks payment or trial access before the account-date gate.
export const PAID_PLANS: ReadonlySet<string> = new Set([
  'starter', 'starter_trial', 'basic', 'basic_trial',
  'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
])

export function premiumAllowed(paid: boolean, trialActive: boolean) {
  const TRIAL_UNLOCKS_PREMIUM = true
  return paid || (TRIAL_UNLOCKS_PREMIUM && trialActive)
}

export function decideEngineGate(input: EngineGateInput): EngineGateDecision {
  if (!isStudioOnlyEngine(input.engine)) return { allowed: true, reason: 'not_premium' }
  const plan = String(input.plan ?? 'free').toLowerCase()
  if (STUDIO_PLANS.has(plan)) return { allowed: true, reason: 'studio_plan' }
  const created = typeof input.profileCreatedAt === 'string' ? Date.parse(input.profileCreatedAt) : NaN
  if (Number.isFinite(created) && created < Date.parse(ENGINE_GATE_SINCE)) {
    return { allowed: true, reason: 'grandfathered' }
  }
  return { allowed: false, reason: 'studio_required', requiredTier: 'pro' }
}

/** Nome que a pessoa lê na recusa. */
export function engineDisplayName(engine: string): string {
  switch (engine) {
    case 'kling':
    case 'cinematic_kling':
      return 'Kling 2.5'
    case 'veo':
    case 'cinematic_veo':
      return 'Veo 3.1'
    case 'hollywood':
    case 'cinematic_hollywood':
      return 'Kling 4.0' // KINEO-MOTORES-SAEM-0511
    case 'h3':
    case 'cinematic_h3':
      return 'MiniMax H3'
    case 'h3max': // KINEO-H3MAX-2026-10-13
    case 'cinematic_h3max': // KINEO-H3MAX-2026-10-13
      return 'MiniMax H3 Max' // KINEO-H3MAX-2026-10-13
    case 'omni':
    case 'cinematic_omni':
      return 'Omni Flash'
    case 's25':
    case 'cinematic_s25':
      return 'Seedance 2.5'
    case 'avatar':
    case 'presenter':
      return 'Avatar'
    default:
      return engine
  }
}

export function engineGateMessage(engine: string): string {
  if (retiredVideoModel(engine)) return `This model is no longer available for new films. Choose Standard (${STANDARD_FILM_NAME}) for a narrated film.`
  // KINEO-PRECO-V8-A-2026-09-28 — o preço era um literal espelhado de TIER_PRICES.pro ("$59", módulo sem import).
  // KINEO-STUDIO39-OMNI16-0812 — o Studio passou a US$ 39 (dono 08/12, "A e A") e o preço deixa de ser digitado: sai de lib/checkoutPricing.ts
  // (a fonte única de preço), formatado por formatCheckoutMoney como em toda tela. scripts/test-studio39-omni16-0812.mjs executa e confere.
  return `${engineDisplayName(engine)} is a Studio engine (${formatCheckoutMoney('usd', TIER_PRICES.pro.usd)}/mo, every engine). For a narrated film on Starter or Creator, choose Standard (${STANDARD_FILM_NAME}).`
}

// KINEO-VEO-CARD-HONESTO-2026-09-29 — o selo "Studio" nas superfícies (card do
// /studio, chip do mega-menu) só existe enquanto o gate estiver LIGADO na fonte.
// Com ENGINE_GATE_SINCE no futuro (restauração 09/09) toda conta roda todo motor:
// um selo "Studio" no card do Veo era promessa de restrição que a rota não cumpre
// (e o Veo a 35 s cabe no Starter). Puro: derivado da constante, sem env.
export const ENGINE_GATE_ACTIVE: boolean = Date.parse(ENGINE_GATE_SINCE) <= Date.now()

/** Selo de plano que a superfície mostra para o motor; null = nenhum selo. */
export function enginePlanBadge(engine: string): 'Studio' | null {
  return ENGINE_GATE_ACTIVE && isStudioOnlyEngine(engine) ? 'Studio' : null
}
