// RENOVACAO-PELO-PLANO-2612 — quantos créditos uma renovação dá: a cota do plano renovado, pelo preço cheio dele. O total da fatura não entra na conta: desconto, crédito guardado na Stripe e o
// acerto de uma troca de plano mudam o total e não mudam o plano. O preço é o do item da assinatura, o mesmo da linha dela na fatura. Os dois só diferem se a pessoa trocou de plano na hora entre a
// virada e a cobrança: a diferença é acertada à parte, e vale o plano em que ela está, de onde também sai o `tier`. É a conta que a recarga mensal do plano anual já faz. Puro.
import type { CheckoutPlanTier } from '@/lib/checkoutPricing'
import { cotaDaAssinatura } from '@/lib/credits/regraDoCredito2701'
import { renewalCreditsForInvoice } from '@/lib/settlementCurrency'

export type AssinaturaRenovada = {
  metadata?: Record<string, string> | null
  items?: { data?: Array<{ price?: { unit_amount?: number | null; currency?: string | null } | null }> | null } | null
}

/** `preco` = o preço cheio de onde a cota saiu, em centavos: vai para o registro da fatura, ao lado do que foi pago. */
export function cotaDaRenovacao(tier: CheckoutPlanTier, sub: AssinaturaRenovada): { creditos: number; preco: number | null } {
  const plano = sub.items?.data?.[0]?.price
  const preco = plano?.unit_amount ?? null
  return { creditos: cotaDaAssinatura(tier, sub.metadata, renewalCreditsForInvoice(tier, preco, plano?.currency)), preco }
}
