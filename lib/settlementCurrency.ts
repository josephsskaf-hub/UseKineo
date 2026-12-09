// KINEO-MOEDA-LOCAL-2026-09-09 — DÓLAR NA VITRINE, MOEDA DO PAÍS NO CAIXA.
//
// O que aconteceu em 09/09: o fundador testou o funil de afiliados com o próprio
// cartão e o pagamento morreu na Stripe com "Moeda não aceita" (evento
// checkout_payment_failed: card_country BR, reason_category unsupported,
// network_status not_sent_to_network). Causa: a conta Stripe é BRASILEIRA, e
// cartão emitido no Brasil só pode ser cobrado em reais. Desde 19/08 a casa cobra
// USD no mundo todo — logo NENHUM brasileiro conseguia pagar, em nenhum plano.
//
// Decisão do fundador (09/09, noite): preço em dólar em todo card do site;
// ao clicar, o checkout abre na moeda do país; só os meios de pagamento da
// região aparecem (Pix nunca para americano) — e isso a Stripe faz sozinha
// quando a sessão nasce em BRL. Tabela FIXA em reais (aprovada: R$ 49,90 ·
// 99,90 · 199,90; anual 10× até 05/10, 40% off desde KINEO-ANUAL-40OFF-2026-10-05, 30% off desde KINEO-ANUAL-30-2026-10-08),
// não câmbio do dia — e revista uma vez por mês.
// KINEO-PRECO-V8-A-2026-09-28 — a tabela acompanha a escada 13/30/55 pela
// MESMA fórmula da casa (usdToBrlMinor): R$ 64,90 · 149,90 · 274,90; anual 10×.
// A tabela V5 (49,90 · 99,90 · 199,90) fica como piso do grant legado abaixo.
//
// Este módulo NÃO reabre o tipo CheckoutCurrency ('usd'). A moeda de EXIBIÇÃO
// continua uma só; o que nasce aqui é a moeda de LIQUIDAÇÃO, decidida no
// servidor na hora de criar a sessão. As ~15 telas que mostram preço não mudam.
//
// Importa de checkoutPricing; checkoutPricing NÃO importa daqui (sem ciclo, e os
// ~10 guardiões que carregam checkoutPricing com lista fechada de imports não
// mudam). O guardião executa este módulo em sandbox com checkoutPricing stubado.
import {
  AUTOPILOT_PRICES,
  AUTOPILOT_LITE_PRICES,
  BUSINESS_PRICES, // KINEO-BUSINESS-84-2026-10-09
  LEGACY_TIER_CREDITS_V5,
  LEGACY_TIER_CREDITS_V6,
  TIER_CREDITS,
  creditosDoTrilhoAlternativo0812, // KINEO-STUDIO39-OMNI16-0812
  renewalCreditsFor,
  type CheckoutPlanTier,
  type CheckoutTier,
} from './checkoutPricing'

export type SettlementCurrency = 'usd' | 'brl'

export type SettlementReason =
  | 'forced'
  | 'prior_br_card_failure'
  | 'ip_country'
  | 'language'
  | 'default'

export interface SettlementDecision {
  currency: SettlementCurrency
  reason: SettlementReason
}

/** Câmbio da casa, fixo. Revisão mensal (dia 9). Não é o câmbio do dia. */
export const BRL_PER_USD_HOUSE = 5.0
export const BRL_HOUSE_RATE_REVIEWED_AT = '2026-09-09'
export const BRL_HOUSE_RATE_NEXT_REVIEW = '2026-10-09'

/**
 * USD (centavos) → BRL (centavos), terminando em ,90 como toda etiqueta da casa.
 *   990 → 4990 · 1990 → 9990 · 3990 → 19990 · 490 → 2490 · 1990 (top-up) → 9990
 *   V8-A (28/09): 1290 → 6490 · 2990 → 14990 · 5490 → 27490
 *   (o ANUAL de plano NÃO passa por aqui: ele vem da tabela, 12 × mensal × 0,70 até ,90 — KINEO-ANUAL-30-2026-10-08;
 *   era 0,60 desde KINEO-ANUAL-40OFF-2026-10-05)
 * Piso R$ 1,90 para nunca gerar zero nem negativo.
 */
export function usdToBrlMinor(usdMinor: number): number {
  const raw = Math.max(0, Math.round(usdMinor)) * BRL_PER_USD_HOUSE
  return Math.max(190, Math.ceil(raw / 100) * 100 - 10)
}

/** A tabela em reais, escrita por extenso para poder ser lida.
 *  KINEO-PRECO-V8-A-2026-09-28 — usdToBrlMinor(1290/2990/5490) = 6490/14990/27490; anual 10×.
 *  checkSettlementInvariants confere que cada linha é exatamente o que a fórmula dá sobre TIER_PRICES. */
export const BRL_PLAN_PRICES_MINOR: Record<CheckoutTier, { monthly: number; annual: number }> = {
  // KINEO-ANUAL-40OFF-2026-10-05 — anual = 12 × mensal × 0,60 (40% off), arredondado para cima até terminar em ,90
  // (a mesma etiqueta de usdToBrlMinor): 6490×7,2 = 46728 → R$ 467,90 · 14990×7,2 = 107928 → R$ 1.079,90 ·
  // 27490×7,2 = 197928 → R$ 1.979,90. Era 10× o mensal (64900 / 149900 / 274900).
  // KINEO-ANUAL-30-2026-10-08 — decisão do fundador (08/10): 30% off. anual = 12 × mensal × 0,70, mesma regra de
  // arredondamento (para cima até ,90): 6490×8,4 = 54516 → R$ 545,90 · 14990×8,4 = 125916 → R$ 1.259,90 ·
  // 27490×8,4 = 230916 → R$ 2.309,90 (R$ 45,49 / 104,99 / 192,49 por mês). Era 46790 / 107990 / 197990 (40% off).
  // KINEO-PRECO-TESTE-2026-10-08 — Starter e Creator de volta a US$ 9,90 / 19,90 (teste de 7 dias, fundador 08/10):
  // usdToBrlMinor(990/1990) = R$ 49,90 / 99,90 (a etiqueta da V5); anual 4990×8,4 = 41916 → R$ 419,90 ·
  // 9990×8,4 = 83916 → R$ 839,90. O Studio fica onde estava. Era 6490/54590 e 14990/125990.
  // KINEO-PRECO-MERCADO-0411 — usdToBrlMinor(900/1900/5900) = R$ 44,90 / 94,90 / 294,90; anual = 12 × mensal × 0,50 até ,90: R$ 269,90 / 569,90 / 1.769,90.
  // KINEO-OFERTA-3H-0411 — anual normal 30%: 12 × mensal × 0,70 até ,90 = R$ 377,90 / 797,90 / 2.477,90. Os 50% viram BRL_ANNUAL_WELCOME_MINOR.
  // KINEO-STUDIO39-OMNI16-0812 [dono 08/12 "A e A"] — Studio US$ 39: usdToBrlMinor(3900) = R$ 194,90; anual 19490 × 8,4 = 163716 → R$ 1.637,90. Era 29490 / 247790.
  starter: { monthly: 4490, annual: 37790 },
  basic: { monthly: 9490, annual: 79790 },
  pro: { monthly: 19490, annual: 163790 },
}

/** KINEO-OFERTA-3H-0411 — o anual de boas-vindas em reais (12 × mensal × 0,50 até ,90). Mora aqui, e não só em checkoutPricing, porque os guardiões executam este módulo com checkoutPricing stubado. */
// KINEO-STUDIO39-OMNI16-0812 — Studio: 19490 × 6 = 116940 → R$ 1.169,90. Era 176990.
export const BRL_ANNUAL_WELCOME_MINOR: Record<CheckoutTier, number> = { starter: 26990, basic: 56990, pro: 116990 }

/** KINEO-STUDIO39-OMNI16-0812 — o Studio de US$ 59 em reais (mensal R$ 294,90, anual R$ 2.477,90, boas-vindas R$ 1.769,90) comprou 470
 *  créditos e mantém 470 na renovação. Espelho de LEGACY_STUDIO_59_0812_* de lib/checkoutPricing.ts, sem import (os guardiões executam
 *  este módulo com checkoutPricing stubado); o guardião scripts/test-studio39-omni16-0812.mjs confere a igualdade. */
export const LEGACY_STUDIO_59_0812_BRL_MINOR: readonly number[] = [29490, 247790, 176990]
export const LEGACY_STUDIO_59_0812_CREDITS_BRL = 470

/** KINEO-STUDIO39-OMNI16-0812 — os créditos do plano pelo VALOR cobrado (1ª compra na Stripe e a tela de cancelamento): o grant de hoje
 *  (TIER_CREDITS), menos o Studio de US$ 59 — mensal, anual ou boas-vindas, em dólar (5900 / 49600 / 35400) ou em reais
 *  (29490 / 247790 / 176990) —, que segue com 470. Uma sessão de US$ 59 aberta antes do deploy (ou recuperada pelo link de 30 dias)
 *  entrega 470, como a renovação dela. Moeda desconhecida ou valor ausente = o grant de hoje. */
export function creditosPeloValorDoPlano0812(
  tier: CheckoutPlanTier,
  valorMinor: number | null | undefined,
  moeda: string | null | undefined,
): number {
  if (tier !== 'pro' || typeof valorMinor !== 'number') return TIER_CREDITS[tier]
  const cur = typeof moeda === 'string' ? moeda.trim().toLowerCase() : 'usd'
  if (cur === 'brl') return LEGACY_STUDIO_59_0812_BRL_MINOR.includes(valorMinor) ? LEGACY_STUDIO_59_0812_CREDITS_BRL : TIER_CREDITS[tier]
  if (cur === 'usd') return creditosDoTrilhoAlternativo0812(tier, valorMinor)
  return TIER_CREDITS[tier]
}
export const BRL_ANNUAL_WELCOME_PAID_FRACTION = 0.5

/** KINEO-ANUAL-30-2026-10-08 — fração paga no anual (1 − 30%; era 0,6 = 1 − 40% desde KINEO-ANUAL-40OFF-2026-10-05).
 *  Espelho de ANNUAL_DISCOUNT_PERCENT em lib/checkoutPricing.ts, sem import (o guardião executa este módulo com
 *  checkoutPricing stubado). */
export const BRL_ANNUAL_PAID_FRACTION = 0.7 // KINEO-OFERTA-3H-0411

/** Anual em reais a partir do mensal em reais: 12 × mensal × 0,70, para cima até ,90. */
export function brlAnnualFromMonthly(monthlyMinor: number): number {
  const raw = Math.max(0, Math.round(monthlyMinor)) * 12 * BRL_ANNUAL_PAID_FRACTION
  return Math.max(190, Math.ceil(raw / 100) * 100 - 10)
}

/** A tabela V5 em reais (09/09 → 28/09: R$ 49,90 · 99,90 · 199,90) — piso do grant legado de quem assinou nela. */
export const LEGACY_V5_BRL_PLAN_PRICES_MINOR: Record<CheckoutTier, number> = {
  starter: 4990,
  basic: 9990,
  pro: 19990,
}

export function settlementAmountMinor(usdMinor: number, currency: SettlementCurrency): number {
  return currency === 'brl' ? usdToBrlMinor(usdMinor) : usdMinor
}

function normalizeCountry(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim().toUpperCase().slice(0, 2) : ''
}

function acceptsBrazilianPortuguese(acceptLanguage: string | null | undefined): boolean {
  if (typeof acceptLanguage !== 'string') return false
  // O primeiro idioma da lista é o do sistema da pessoa. pt-PT não conta.
  const first = acceptLanguage.split(',')[0]?.trim().toLowerCase() ?? ''
  return first === 'pt-br' || first.startsWith('pt-br;')
}

/**
 * Decide UMA vez, no servidor, em que moeda a sessão nasce. Ordem:
 *   1. `forced` ('usd'|'brl') — só links da própria casa (recuperação, cancelamento).
 *   2. Recusa anterior de cartão brasileiro em sessão USD — reabre em BRL sozinho.
 *   3. País do IP = BR.
 *   4. Navegador em pt-BR (brasileiro em viagem, cartão brasileiro).
 *   5. USD.
 * Índia e o resto do mundo seguem em USD nesta versão (o trilho da Índia é o Dodo).
 */
export function resolveSettlementCurrency(input: {
  ipCountry?: string | null
  acceptLanguage?: string | null
  forced?: string | null
  priorBrazilianCardFailure?: boolean
}): SettlementDecision {
  const forced = typeof input.forced === 'string' ? input.forced.trim().toLowerCase() : ''
  if (forced === 'usd' || forced === 'brl') return { currency: forced, reason: 'forced' }
  if (input.priorBrazilianCardFailure === true) return { currency: 'brl', reason: 'prior_br_card_failure' }
  if (normalizeCountry(input.ipCountry) === 'BR') return { currency: 'brl', reason: 'ip_country' }
  if (acceptsBrazilianPortuguese(input.acceptLanguage)) return { currency: 'brl', reason: 'language' }
  return { currency: 'usd', reason: 'default' }
}

export function formatSettlementMoney(currency: SettlementCurrency, amountMinor: number): string {
  const locale = currency === 'brl' ? 'pt-BR' : 'en-US'
  const code = currency === 'brl' ? 'BRL' : 'USD'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100).replace(/ /g, ' ')
}

/** A linha honesta embaixo do preço em dólar, só para quem vai pagar em reais. */
export function settlementNote(brlMinor: number, currency: SettlementCurrency, per: 'mo' | 'yr' | 'once'): string | null {
  if (currency !== 'brl') return null
  const label = formatSettlementMoney('brl', brlMinor)
  return per === 'once' ? `Charged in BRL: ${label}` : `Charged in BRL: ${label}/${per}`
}

/** Preço de plano na moeda de liquidação: em BRL vem da TABELA (anual = 12 × mensal × 0,70 em reais, não a fórmula sobre o anual em USD). */
export function planSettlementAmountMinor(
  tier: CheckoutTier | 'autopilot_lite' | 'business',
  billing: 'monthly' | 'annual',
  currency: SettlementCurrency,
  usdMinor: number,
  annualTable: 'regular' | 'welcome' = 'regular', // KINEO-OFERTA-3H-0411 — 'welcome' só com a oferta do anual decidida no servidor (o usdMinor já vem no preço dela)
): number {
  if (currency !== 'brl') return usdMinor
  // KINEO-AUTOPILOT-LITE-2026-09-16 — como o Autopilot, o Lite não tem linha na tabela BRL: cobra pela conversão.
  if (tier === 'autopilot_lite') return settlementAmountMinor(usdMinor, currency)
  // KINEO-BUSINESS-84-2026-10-09 — Business também não tem linha BRL: cobra pela conversão da casa, como o Autopilot.
  if (tier === 'business') return settlementAmountMinor(usdMinor, currency)
  if (billing === 'annual' && annualTable === 'welcome') return BRL_ANNUAL_WELCOME_MINOR[tier]
  return BRL_PLAN_PRICES_MINOR[tier][billing]
}

/** Invariantes: mensal em BRL é exatamente o que a fórmula dá; anual é 12 × mensal × 0,70 até ,90 (30% off). */
export function checkSettlementInvariants(usdMonthlyPrices: Record<CheckoutTier, number>): string[] {
  const problems: string[] = []
  for (const tier of Object.keys(BRL_PLAN_PRICES_MINOR) as CheckoutTier[]) {
    const expectMonthly = usdToBrlMinor(usdMonthlyPrices[tier])
    if (BRL_PLAN_PRICES_MINOR[tier].monthly !== expectMonthly) {
      problems.push(tier + ': BRL mensal ' + BRL_PLAN_PRICES_MINOR[tier].monthly + ' != formula ' + expectMonthly)
    }
    if (BRL_PLAN_PRICES_MINOR[tier].annual !== brlAnnualFromMonthly(BRL_PLAN_PRICES_MINOR[tier].monthly)) {
      problems.push(tier + ': BRL anual nao e 12x o mensal com ' + Math.round((1 - BRL_ANNUAL_PAID_FRACTION) * 100) + '% off')
    }
    const expectWelcome = Math.max(190, Math.ceil((BRL_PLAN_PRICES_MINOR[tier].monthly * 12 * BRL_ANNUAL_WELCOME_PAID_FRACTION) / 100) * 100 - 10)
    if (BRL_ANNUAL_WELCOME_MINOR[tier] !== expectWelcome) problems.push(tier + ': BRL anual de boas-vindas ' + BRL_ANNUAL_WELCOME_MINOR[tier] + ' != ' + expectWelcome) // KINEO-OFERTA-3H-0411
  }
  return problems
}

// ═══ A RÉGUA DA RENOVAÇÃO CONHECE A MOEDA DA FATURA ═══════════════════════
// renewalCreditsFor (checkoutPricing) compara o valor pago com o preço vigente
// EM DÓLAR. Uma fatura em reais (4990 = R$ 49,90) contra 990 leria como "pagou
// mais que o vigente" — certo por sorte, errado no dia em que o real mudar de
// escala, e cego para um assinante legado em BRL. Aqui a comparação é na
// mesma moeda: fatura BRL × tabela BRL do plano.
export function renewalCreditsForInvoice(
  tier: CheckoutPlanTier,
  amountPaidMinor: number | null | undefined,
  invoiceCurrency: string | null | undefined,
): number {
  const cur = typeof invoiceCurrency === 'string' ? invoiceCurrency.trim().toLowerCase() : 'usd'
  if (cur !== 'brl') return renewalCreditsFor(tier, amountPaidMinor)
  const currentBrl = tier === 'autopilot' ? usdToBrlMinor(AUTOPILOT_PRICES.usd) : tier === 'autopilot_lite' ? usdToBrlMinor(AUTOPILOT_LITE_PRICES.usd) : tier === 'business' ? usdToBrlMinor(BUSINESS_PRICES.usd) : BRL_PLAN_PRICES_MINOR[tier].monthly
  // KINEO-PRECO-MERCADO-0411 — a mesma regra do dólar: só o preço novo em reais (mensal ou anual) recebe o grant novo.
  const tierDaTabela = tier === 'starter' || tier === 'basic' || tier === 'pro'
  const precoNovoEmReais = tierDaTabela && (amountPaidMinor === BRL_PLAN_PRICES_MINOR[tier].monthly || amountPaidMinor === BRL_PLAN_PRICES_MINOR[tier].annual || amountPaidMinor === BRL_ANNUAL_WELCOME_MINOR[tier]) // KINEO-OFERTA-3H-0411 — o anual de boas-vindas também é preço de hoje
  if (tier === 'pro' && typeof amountPaidMinor === 'number' && LEGACY_STUDIO_59_0812_BRL_MINOR.includes(amountPaidMinor)) return LEGACY_STUDIO_59_0812_CREDITS_BRL // KINEO-STUDIO39-OMNI16-0812
  if (typeof amountPaidMinor === 'number' && amountPaidMinor > 0 && !precoNovoEmReais && (tierDaTabela || amountPaidMinor < currentBrl)) {
    // KINEO-PRECO-V8-A-2026-09-28 — mesma escada da régua em USD (legacyCreditsForUsd), na tabela em reais:
    // quem pagou a tabela V5 (R$ 49,90 · 99,90 · 199,90) comprou 60/150/300 e mantém; abaixo disso, V6.
    if ((tier === 'starter' || tier === 'basic' || tier === 'pro') && amountPaidMinor >= LEGACY_V5_BRL_PLAN_PRICES_MINOR[tier]) {
      return LEGACY_TIER_CREDITS_V5[tier]
    }
    return LEGACY_TIER_CREDITS_V6[tier]
  }
  return TIER_CREDITS[tier]
}
