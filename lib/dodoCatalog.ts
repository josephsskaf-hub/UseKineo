// KINEO-DODO-2026-09-07 — o que cada sku da Dodo significa NA CASA.
//
// Separado de lib/dodo.ts de propósito: lib/dodo.ts é puro (o guardião o
// importa fora do Next) e lib/checkoutPricing.ts puxa `@/lib/credits/...`.
// Este arquivo é a ponte: nome do produto na Dodo → tier/créditos/preço que a
// Stripe já cobra. NENHUM número é digitado aqui — tudo vem de checkoutPricing,
// senão o trilho novo mentiria no dia em que o preço mudasse (defeito que
// este repositório já pegou duas vezes: o `20` do Seedance e o `25` do Starter).
//
// Nomes: a Dodo chama de Starter/Creator/Studio o que a casa chama de
// starter/basic/pro (CheckoutTier). "first_pack" é o MESMO pacote único de
// $4,90 do `?pack=starter` da Stripe — 30 créditos, cobrança única, sem
// mandato. É o que o cartão indiano consegue pagar.
import {
  LEGACY_STUDIO_59_0812_USD_MINOR,
  PACK_CREDITS,
  PACK_PRICE_MINOR,
  TIER_PRICES,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import { ABA_ANTIGA_VALE_MS, VIRADA_DO_CREDITO_2701_MS, creditosDoPlano, lerRegraDoCredito, regraDeQuemChega, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612 — era TIER_CREDITS direto
import type { DodoSku } from '@/lib/dodo'

export type DodoSubscriptionSku = Exclude<DodoSku, 'first_pack'>

export const DODO_SKU_TO_TIER: Record<DodoSubscriptionSku, CheckoutTier> = {
  starter: 'starter',
  creator: 'basic',
  studio: 'pro',
}

export function isDodoSubscriptionSku(sku: DodoSku): sku is DodoSubscriptionSku {
  return sku !== 'first_pack'
}

/** Créditos que o sku entrega — a mesma linha que a Stripe concede. KINEO-CREDITO-POR-SEGUNDO-2612: `regra` = a da compra; ausente = a de hoje. */
export function dodoSkuCredits(sku: DodoSku, regra: RegraDoCredito = 'filme'): number {
  if (sku === 'first_pack') return PACK_CREDITS.starter
  return creditosDoPlano(DODO_SKU_TO_TIER[sku], regra)
}

// ═══ KINEO-CREDITO-POR-SEGUNDO-2612 — a compra nova e a renovação pela Dodo ═══
const DIA_MS = 24 * 60 * 60 * 1000
/**
 * A regra de uma assinatura da Dodo cujo carimbo não tem selo (lib/payments/dodoRegra2612.ts): caixa aberto por uma versão de antes, ou metadata escrito pelo comprador. O carimbo só decide
 * enquanto pode haver página da Dodo aberta pela conta de antes: uma aba antiga abre o caixa por 48 h, e a página vive 24 h. Fora disso vale a data da assinatura, que vem da própria Dodo.
 * Data que não se lê = agora.
 */
export function regraDoCaixaDodo(carimbo: string | null | undefined, criadaEm: string | null | undefined, agoraMs: number = Date.now()): RegraDoCredito {
  const lida = Date.parse(criadaEm ?? '')
  const criada = Number.isFinite(lida) ? lida : agoraMs
  if (criada < VIRADA_DO_CREDITO_2701_MS) return 'filme'
  if (lerRegraDoCredito(carimbo) === 'segundo') return 'segundo'
  return criada < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS + DIA_MS ? 'filme' : regraDeQuemChega(criada)
}
/**
 * Este aviso é de um mês novo? A Dodo manda `subscription.renewed` também na 1ª cobrança, minutos depois do `subscription.active` (docs.dodopayments.com, guia de
 * assinaturas). Os planos daqui são mensais: antes de 20 dias é a mesma compra, e quem já recebeu a cota não recebe outra nem perde o saldo que tinha.
 */
export function dodoRenovou(eventType: string, criadaEm: string | null | undefined, agoraMs: number = Date.now()): boolean {
  return eventType === 'subscription.renewed' && !(agoraMs - Date.parse(criadaEm ?? '') < 20 * DIA_MS)
}

/** Preço em centavos de USD — o mesmo que a Stripe cobra. A Dodo cobra igual. */
export function dodoSkuPriceMinorUsd(sku: DodoSku): number {
  if (sku === 'first_pack') return PACK_PRICE_MINOR.usd
  return TIER_PRICES[DODO_SKU_TO_TIER[sku]].usd
}

// ═══ KINEO-STUDIO39-OMNI16-0812 — O PREÇO DO STUDIO NA DODO ═══
// A Dodo cobra o preço CADASTRADO no produto dela (lib/dodo.ts manda só o product_id, nunca o valor). O produto Studio de lá era de
// US$ 59; o site passou a mostrar US$ 39 (dono 08/12, "A e A"). Com DODO_STUDIO_REPRECADO = false, o caminho Dodo do Studio fica
// ESCONDIDO na tela e RECUSADO na rota (/api/dodo/checkout manda para /pricing, onde o botão da Stripe do Studio continua de pé).
// Starter e Creator seguem iguais em qualquer caso.
// Dono 09/12 (~01h40 pelo recado; o relógio do PC marcava 01:17 quando chegou): "troquei o Studio na Dodo para 39" → true.
// DODO_STUDIO_REPRECADO_EM é a hora (ISO) da troca, no máximo: assinaturas Studio criadas antes dela são do produto de US$ 59 e seguem
// com 470 quando a Dodo não manda o valor em USD. Se a Dodo voltar a cobrar outro valor que não o da tela, pôr false de novo.
export const DODO_STUDIO_REPRECADO = true
export const DODO_STUDIO_REPRECADO_EM: string | null = '2026-12-09T04:17:00Z'

/** A Dodo pode vender este plano? Aceita o nome da casa (pro) e o da Dodo (studio). Starter e Creator: sempre. */
export function dodoVendeOPlano0812(tier: string | null | undefined): boolean {
  if (tier === 'pro' || tier === 'studio') return DODO_STUDIO_REPRECADO && DODO_STUDIO_REPRECADO_EM !== null
  return true
}

/** O valor em centavos de USD que vai para o grant da assinatura Dodo (lib/payments/grant.ts → creditosDoTrilhoAlternativo0812).
 *  · Moeda USD com valor: o valor que a Dodo mandou.
 *  · Studio sem valor em USD (moeda local ou campo ausente): enquanto o produto Studio da Dodo não foi repreçado, toda assinatura
 *    dele é a de US$ 59 → 5900 (470). Depois da troca, a assinatura criada antes de DODO_STUDIO_REPRECADO_EM (ou sem data legível)
 *    segue com o que recebia (5900 → 470); a criada depois recebe o grant de hoje (null → 320).
 *  · Starter e Creator sem valor: null (o grant de hoje, como antes). */
export function valorUsdDaAssinaturaDodo0812(
  tier: CheckoutTier,
  moeda: string | null | undefined,
  valorRecorrenteMinor: number | null | undefined,
  assinaturaCriadaEm: string | null | undefined,
): number | null {
  const emDolar = (moeda ?? 'USD').trim().toUpperCase() === 'USD'
  if (emDolar && typeof valorRecorrenteMinor === 'number' && Number.isFinite(valorRecorrenteMinor)) return valorRecorrenteMinor
  if (tier !== 'pro') return null
  const legado = LEGACY_STUDIO_59_0812_USD_MINOR[0]
  if (!DODO_STUDIO_REPRECADO || DODO_STUDIO_REPRECADO_EM === null) return legado
  const criada = Date.parse(assinaturaCriadaEm ?? '')
  if (!Number.isFinite(criada) || criada < Date.parse(DODO_STUDIO_REPRECADO_EM)) return legado
  return null
}

/** `checkout_mode` no evento payment_success, no vocabulário que a Stripe já usa. */
export function dodoSkuCheckoutMode(sku: DodoSku): 'payment' | 'subscription' {
  return sku === 'first_pack' ? 'payment' : 'subscription'
}
