// ═══════════════════════════════════════════════════════════════════════════
// KINEO-INDIA-B-0912 — o teste de preço da Índia (dono 09/12 ~02h: "libera criadores, B")
// ═══════════════════════════════════════════════════════════════════════════
// Estudo e régua: docs/semana-3/INDIA-PRECO-MINIMO-0912.md. Preço e créditos: lib/checkoutPricing.ts (bloco KINEO-INDIA-B-0912).
//
// QUEM VÊ E QUEM PAGA O PREÇO INDIANO — tudo decidido aqui, no servidor, nunca pela tela:
//   1. o interruptor INDIA_PRICE_TEST_LIVE=on (env; ausente = desligado) e a hora antes de INDIA_PRICE_TEST_ENDS_AT;
//   2. a Dodo ligada (chave do modo corrente) e os TRÊS produtos indianos com id na env. Falta um, não há oferta nenhuma:
//      vale o preço de hoje, igual a antes deste arquivo existir;
//   3. o IP da Índia (x-vercel-ip-country = IN);
//   4. o país do cadastro (profiles.signup_country) = IN quando ele existir. Cadastro de outro país → recusa.
// /api/geo pergunta isto para pintar o preço em ₹; /api/dodo/checkout?price=india pergunta de novo antes de abrir a Dodo.
// O pagamento é só pela Dodo, em ₹, só UPI, com o país da cobrança travado em IN. O webhook dá os créditos indianos pelo
// PRODUTO (sku no metadata que nós mesmos assinamos), na compra e em toda renovação.
import {
  INDIA_CREDITS,
  INDIA_PRICES_INR_MINOR,
  INDIA_PRICE_TEST_CAMPAIGN,
  INDIA_PRICE_TEST_ENDS_AT,
  INDIA_PRICE_TEST_ENV,
  INDIA_PRICE_TAX_INCLUSIVE,
  formatInrMinor,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import {
  dodoApiKey,
  dodoApiKeyEnvName,
  dodoMode,
  isDodoEnabled,
  postDodoCheckoutSession,
  DodoCheckoutError,
  type DodoCheckoutSession,
  type DodoMode,
} from '@/lib/dodo'

type EnvLike = Record<string, string | undefined>

export type DodoIndiaSku = 'starter_in' | 'creator_in' | 'studio_in'
export const DODO_INDIA_SKUS: readonly DodoIndiaSku[] = ['starter_in', 'creator_in', 'studio_in']

export const DODO_INDIA_SKU_TO_TIER: Readonly<Record<DodoIndiaSku, CheckoutTier>> = {
  starter_in: 'starter',
  creator_in: 'basic',
  studio_in: 'pro',
}

/** Envs dos 3 produtos indianos (modo ao vivo). No modo de teste, o mesmo nome com `_TEST`. Só nomes, nunca valores. */
export const DODO_INDIA_PRODUCT_ENV: Readonly<Record<DodoIndiaSku, string>> = {
  starter_in: 'DODO_PRODUCT_IN_STARTER',
  creator_in: 'DODO_PRODUCT_IN_CREATOR',
  studio_in: 'DODO_PRODUCT_IN_STUDIO',
}

/** Só UPI: exige conta em banco indiano. Sem cartão de propósito (cartão de fora não paga o preço indiano). */
export const INDIA_PAYMENT_METHODS = ['upi_collect', 'upi_intent'] as const

export function isDodoIndiaSku(raw: string | null | undefined): raw is DodoIndiaSku {
  return raw === 'starter_in' || raw === 'creator_in' || raw === 'studio_in'
}

/** `?tier=` aceita os nomes da casa (starter/basic/pro) e os da Dodo (starter/creator/studio). */
export function resolveIndiaSku(tierRaw: string | null | undefined): DodoIndiaSku | null {
  if (tierRaw === 'starter') return 'starter_in'
  if (tierRaw === 'basic' || tierRaw === 'creator') return 'creator_in'
  if (tierRaw === 'pro' || tierRaw === 'studio') return 'studio_in'
  return null
}

export function dodoIndiaProductEnvName(sku: DodoIndiaSku, mode: DodoMode): string {
  return mode === 'live' ? DODO_INDIA_PRODUCT_ENV[sku] : `${DODO_INDIA_PRODUCT_ENV[sku]}_TEST`
}

export function dodoIndiaProductId(sku: DodoIndiaSku, env: EnvLike = process.env): string | null {
  const raw = env[dodoIndiaProductEnvName(sku, dodoMode(env))]
  const id = typeof raw === 'string' ? raw.trim() : ''
  return id.length > 0 ? id : null
}

/** [revisor 09/12] Qual plano indiano é este PRODUTO da Dodo (id na env, modo ao vivo ou de teste). null = não é indiano ou env ausente. */
export function indiaSkuForProductId(productId: string | null | undefined, env: EnvLike = process.env): DodoIndiaSku | null {
  const id = typeof productId === 'string' ? productId.trim() : ''
  if (!id) return null
  for (const sku of DODO_INDIA_SKUS) {
    for (const mode of ['live', 'test'] as const) {
      const raw = env[dodoIndiaProductEnvName(sku, mode)]
      if (typeof raw === 'string' && raw.trim() === id) return sku
    }
  }
  return null
}

/** Créditos que o plano indiano dá por mês: INDIA_CREDITS, nunca TIER_CREDITS. */
export function indiaSkuCredits(sku: DodoIndiaSku): number {
  return INDIA_CREDITS[DODO_INDIA_SKU_TO_TIER[sku]]
}

export function indiaSkuPriceInrMinor(sku: DodoIndiaSku): number {
  return INDIA_PRICES_INR_MINOR[DODO_INDIA_SKU_TO_TIER[sku]]
}

export type IndiaRefusal =
  | 'switch_off'
  | 'ended'
  | 'dodo_off'
  | 'products_missing'
  | 'ip_not_in'
  | 'signup_not_in'

/** O interruptor: env 'on' E antes da data de fim. Qualquer outro valor (inclusive ausente) = desligado. */
export function indiaPriceTestSwitch(env: EnvLike = process.env, nowMs: number = Date.now()): 'on' | 'switch_off' | 'ended' {
  if ((env[INDIA_PRICE_TEST_ENV] ?? '').trim().toLowerCase() !== 'on') return 'switch_off'
  const ends = Date.parse(INDIA_PRICE_TEST_ENDS_AT)
  if (!Number.isFinite(ends) || nowMs >= ends) return 'ended'
  return 'on'
}

/** Portões que não dependem da pessoa: interruptor, data, Dodo e os 3 produtos. */
export function indiaOfferReady(env: EnvLike = process.env, nowMs: number = Date.now()): { ok: true } | { ok: false; reason: IndiaRefusal; missingEnv: string[] } {
  const sw = indiaPriceTestSwitch(env, nowMs)
  if (sw !== 'on') return { ok: false, reason: sw, missingEnv: [] }
  if (!isDodoEnabled(env)) return { ok: false, reason: 'dodo_off', missingEnv: [dodoApiKeyEnvName(dodoMode(env))] }
  const missing = DODO_INDIA_SKUS.filter((sku) => !dodoIndiaProductId(sku, env)).map((sku) => dodoIndiaProductEnvName(sku, dodoMode(env)))
  if (missing.length > 0) return { ok: false, reason: 'products_missing', missingEnv: missing }
  return { ok: true }
}

function pais(raw: string | null | undefined): string | null {
  const v = typeof raw === 'string' ? raw.trim().toUpperCase() : ''
  return /^[A-Z]{2}$/.test(v) ? v : null
}

/**
 * A pergunta inteira: esta pessoa vê e pode pagar o preço indiano? `signupCountry` null/vazio = cadastro sem país
 * (ou visitante sem conta): vale só o IP. Cadastro com país diferente de IN recusa, mesmo com IP da Índia.
 */
export function indiaPriceEligibility(input: {
  ipCountry: string | null | undefined
  signupCountry: string | null | undefined
  env?: EnvLike
  nowMs?: number
}): { ok: true } | { ok: false; reason: IndiaRefusal } {
  const ready = indiaOfferReady(input.env ?? process.env, input.nowMs ?? Date.now())
  if (!ready.ok) return { ok: false, reason: ready.reason }
  if (pais(input.ipCountry) !== 'IN') return { ok: false, reason: 'ip_not_in' }
  const signup = pais(input.signupCountry)
  if (signup !== null && signup !== 'IN') return { ok: false, reason: 'signup_not_in' }
  return { ok: true }
}

export type IndiaOfferPlan = { tier: CheckoutTier; sku: DodoIndiaSku; priceLabel: string; taxLabel: string; credits: number }
export type IndiaOffer0912 = { campaign: string; endsAt: string; plans: IndiaOfferPlan[] }

/** O que /api/geo devolve para a tela (só exibição; o checkout pergunta de novo). Rótulos montados das constantes. */
export function indiaOfferForDisplay(): IndiaOffer0912 {
  return {
    campaign: INDIA_PRICE_TEST_CAMPAIGN,
    endsAt: INDIA_PRICE_TEST_ENDS_AT,
    plans: DODO_INDIA_SKUS.map((sku) => ({
      tier: DODO_INDIA_SKU_TO_TIER[sku],
      sku,
      priceLabel: formatInrMinor(indiaSkuPriceInrMinor(sku)),
      taxLabel: INDIA_PRICE_TAX_INCLUSIVE ? 'incl. GST' : '+ GST', // o GST de 18% vem por fora (Dodo recolhe), ver checkoutPricing
      credits: indiaSkuCredits(sku),
    })),
  }
}

/** Corpo do POST /checkouts do produto indiano: ₹, só UPI, país da cobrança travado em IN, sem cupom e sem troca de moeda. */
export function buildIndiaCheckoutBody(input: {
  productId: string
  customer: { email: string; name?: string | null }
  returnUrl: string
  cancelUrl: string
  metadata: Record<string, string>
}): Record<string, unknown> {
  return {
    product_cart: [{ product_id: input.productId, quantity: 1 }],
    customer: {
      email: input.customer.email,
      ...(input.customer.name ? { name: input.customer.name } : {}),
    },
    billing_address: { country: 'IN' },
    billing_currency: 'INR',
    allowed_payment_method_types: [...INDIA_PAYMENT_METHODS],
    feature_flags: {
      allow_currency_selection: false,
      allow_customer_editing_country: false,
      allow_discount_code: false,
    },
    return_url: input.returnUrl,
    cancel_url: input.cancelUrl,
    metadata: input.metadata,
  }
}

export async function createDodoIndiaCheckout(
  input: {
    sku: DodoIndiaSku
    customer: { email: string; name?: string | null }
    returnUrl: string
    cancelUrl: string
    metadata: Record<string, string>
  },
  env: EnvLike = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<DodoCheckoutSession> {
  const apiKey = dodoApiKey(env)
  if (!apiKey) throw new DodoCheckoutError('disabled', 503, `missing env ${dodoApiKeyEnvName(dodoMode(env))}`)
  const productId = dodoIndiaProductId(input.sku, env)
  if (!productId) throw new DodoCheckoutError('product_missing', 503, `missing env ${dodoIndiaProductEnvName(input.sku, dodoMode(env))}`)
  return postDodoCheckoutSession(apiKey, buildIndiaCheckoutBody({ ...input, productId }), env, fetchImpl)
}

/** País da cobrança que a Dodo devolve no webhook (data.billing.country), ou null. */
export function dodoBillingCountry(data: Record<string, unknown>): string | null {
  const billing = data.billing
  if (!billing || typeof billing !== 'object') return null
  return pais((billing as Record<string, unknown>).country as string | undefined)
}
