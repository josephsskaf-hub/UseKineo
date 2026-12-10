// ═══ KINEO-SEM-LINK-CHECKOUT-0912 — o Link da Stripe não intercepta mais o caixa ════════════════════════════════════════
// O QUE ACONTECIA (CEO 09/12 22:00, Starter ao vivo de uma conta da casa): antes dos campos do cartão o Checkout abria
// a tela do Link "Confirme sua identidade" (código por SMS), com um "Pagar sem o Link" pequeno embaixo. O lead quente
// c7a7e64c (Alemanha, filme nota 9) abriu o caixa 8 vezes no dia e cancelou cada uma em ~1 min.
//
// POR QUE AQUI E NÃO NO PAINEL: desde o Push #414 as sessões NÃO mandam `payment_method_types` (os meios saem do painel,
// por moeda: Pix/Boleto em BRL, UPI etc.). `excluded_payment_method_types` não aceita `link` e `payment_method_types`
// explícito mataria os outros meios. A API oficial tem `wallet_options.link.display = 'never'` ("The Checkout Session
// will not display Link as a payment option", changelog 2025-04-30.basil): esconde SÓ o Link e não toca em cartão, Pix,
// Boleto, Apple/Google Pay nem em nenhum outro meio. https://docs.stripe.com/api/checkout/sessions/create#create_checkout_session-wallet_options
//
// DUAS TRAVAS DE SEGURANÇA (o caixa nunca fica pior do que hoje):
//   1. a chave de idempotência ganha um sufixo — uma chave antiga (≤ 24 h) com os parâmetros de antes não colide com o
//      pedido novo ("Keys for idempotent requests can only be used with the same parameters");
//   2. se a Stripe recusar `wallet_options` (a conta está fixada em 2024-06-20), a sessão sai na hora sem ele, com a
//      chave e os parâmetros de antes — exatamente o comportamento de hoje.
// Quem chamar já passando `wallet_options` decide sozinho (não sobrescrevemos).
import type Stripe from 'stripe'

export const LINK_DISPLAY_NO_CHECKOUT = 'never' as const
export const SUFIXO_IDEMPOTENCIA_SEM_LINK = ':sem-link-0912'
const LIMITE_CHAVE_STRIPE = 255

type WalletOptions = { link?: { display?: 'auto' | 'never' } }
export type ParamsComWallet = Stripe.Checkout.SessionCreateParams & { wallet_options?: WalletOptions }

export function comLinkEscondido<T extends object | undefined>(params: T): T {
  if (!params || typeof params !== 'object') return params
  if ((params as { wallet_options?: unknown }).wallet_options !== undefined) return params
  return { ...params, wallet_options: { link: { display: LINK_DISPLAY_NO_CHECKOUT } } }
}

export function chaveSemLink<O extends Stripe.RequestOptions | undefined>(options: O, hash: (s: string) => string): O {
  if (!options || typeof options.idempotencyKey !== 'string' || options.idempotencyKey === '') return options
  let key = options.idempotencyKey + SUFIXO_IDEMPOTENCIA_SEM_LINK
  if (key.length > LIMITE_CHAVE_STRIPE) key = `kineo-sl:${hash(key)}`
  return { ...options, idempotencyKey: key }
}

export function stripeRecusouWalletOptions(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { type?: unknown; rawType?: unknown; param?: unknown; message?: unknown }
  const invalido = e.type === 'StripeInvalidRequestError' || e.rawType === 'invalid_request_error'
  if (!invalido) return false
  if (typeof e.param === 'string' && e.param.startsWith('wallet_options')) return true
  return typeof e.message === 'string' && e.message.includes('wallet_options')
}

// Sem node:crypto: lib/stripe.ts também entra no bundle do navegador (PricingClient → studio50 → mrr), e o webpack
// recusa "node:" (build f6766631e falhou na Vercel). Hash FNV-1a de 2 x 32 bits, só para encurtar chave > 255.
export function hashCurtoSemNode(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + s.length.toString(16)
}

type SessionsLike = { create: (...args: any[]) => Promise<any> }

// Instala UMA vez no recurso `stripe.checkout.sessions` do cliente único (lib/stripe.ts): todo `checkout.sessions.create`
// do repo (rota de checkout, kit BF, kids, recarga, avulso, região 1,99) passa por aqui, inclusive os que vierem depois.
export function instalarCheckoutSemLink(
  sessions: SessionsLike,
  hash: (s: string) => string,
  avisar: (msg: string) => void = (msg) => console.warn(msg),
): void {
  const marcado = sessions as SessionsLike & { __kineoSemLink0912?: true }
  if (marcado.__kineoSemLink0912) return
  const original = sessions.create.bind(sessions)
  const create = async (params?: unknown, options?: unknown) => {
    // sem params (forma `create(options)`, não usada no repo) — segue intacta
    if (!params || typeof params !== 'object') return original(params, options)
    try {
      return await original(comLinkEscondido(params as object), chaveSemLink(options as Stripe.RequestOptions | undefined, hash))
    } catch (err) {
      if (!stripeRecusouWalletOptions(err)) throw err
      avisar('[stripe/checkout] Stripe recusou wallet_options — sessão criada sem esconder o Link (comportamento anterior)')
      return original(params, options)
    }
  }
  Object.defineProperty(sessions, 'create', { value: create, writable: true, configurable: true, enumerable: false })
  Object.defineProperty(sessions, '__kineoSemLink0912', { value: true, enumerable: false })
}
