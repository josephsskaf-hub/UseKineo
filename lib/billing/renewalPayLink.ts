// ═══ KINEO-RENOVACAO-RECUSADA-0812 — o botão "Update card" passa por uma rota NOSSA antes da fatura da Stripe ═══
//
// O NÚMERO (08/12, banco, 30 dias): `billing_update_card_opened` = 0. Desde 15/10 o botão da carta vai DIRETO para a
// fatura hospedada da Stripe (invoice.stripe.com) e o banner logado também: nenhum clique passa por nós, então "ninguém
// clicou" e "clicaram e não pagaram" eram indistinguíveis.
//
// O LINK: /api/billing/renewal-pay?i=<id da fatura>&s=<assinatura>&src=email|banner&stage=first|reminder|final
//   · `s` = HMAC-SHA256 de "renewal-pay:v1:<id da fatura>" (22 caracteres base64url — o mesmo desenho do token de
//     descadastro, lib/emailSuppression.ts, com outro prefixo: um token nunca vale pelo outro).
//   · A rota NÃO confia em nada da query além do id assinado: relê a fatura na Stripe com a chave do servidor, valida o
//     destino com renewalPayUrl (só https://invoice.stripe.com/…; o resto cai na rota do portal) e acha o dono pelo
//     cliente DA FATURA (profiles.stripe_customer_id). user_id de query string não existe.
//   · Sem segredo configurado → sem link assinado (null): a carta volta ao link direto de sempre. Nunca assina com
//     literal (o fallback literal do descadastro existe para manter o opt-out vivo; aqui não há o que manter).
// SERVIDOR APENAS (node:crypto). A decisão do destino é pura e mora em lib/billing/renewalFailedEmail.ts.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { RENEWAL_FAILED_SITE, RENEWAL_PAY_LINK_PATH } from './renewalFailedEmail'

export type RenewalPayLinkSource = 'email' | 'banner'
export type RenewalPayLinkStage = 'first' | 'reminder' | 'final'

const INVOICE_ID = /^in_[A-Za-z0-9]{6,80}$/

function linkSecret(): string | null {
  const s = process.env.RENEWAL_LINK_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return s.trim() ? s : null
}

export function isRenewalInvoiceId(value: string | null | undefined): value is string {
  return typeof value === 'string' && INVOICE_ID.test(value)
}

/** Assinatura do id da fatura; null sem segredo ou com id fora do formato. */
export function renewalPayLinkSignature(invoiceId: string): string | null {
  const secret = linkSecret()
  if (!secret || !isRenewalInvoiceId(invoiceId)) return null
  return createHmac('sha256', secret).update(`renewal-pay:v1:${invoiceId}`).digest('base64url').slice(0, 22)
}

/** Comparação em tempo constante. Sem segredo, id inválido ou assinatura de outro tamanho = false. */
export function verifyRenewalPayLink(invoiceId: string | null | undefined, signature: string | null | undefined): boolean {
  if (!isRenewalInvoiceId(invoiceId)) return false
  const expected = renewalPayLinkSignature(invoiceId)
  const provided = typeof signature === 'string' ? signature.trim() : ''
  if (!expected || !provided) return false
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(provided, 'utf8')
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}

/**
 * O link do botão. E-mail: absoluto em www.usekineo.com (com utm). Banner: caminho relativo (mesma origem). null = não
 * deu para assinar (sem segredo / sem fatura): quem chama usa o link direto de sempre.
 */
export function renewalPayLinkUrl(input: {
  invoiceId: string | null | undefined
  source: RenewalPayLinkSource
  stage?: RenewalPayLinkStage | null
}): string | null {
  const invoiceId = input.invoiceId
  if (!isRenewalInvoiceId(invoiceId)) return null
  const sig = renewalPayLinkSignature(invoiceId)
  if (!sig) return null
  const q = new URLSearchParams({ i: invoiceId, s: sig, src: input.source })
  if (input.stage) q.set('stage', input.stage)
  if (input.source === 'email') {
    q.set('utm_source', 'lifecycle')
    q.set('utm_medium', 'email')
    q.set('utm_campaign', 'renewal_failed')
    return `${RENEWAL_FAILED_SITE}${RENEWAL_PAY_LINK_PATH}?${q.toString()}`
  }
  return `${RENEWAL_PAY_LINK_PATH}?${q.toString()}`
}
