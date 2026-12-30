// JANEIRO-50-3012 — o pagamento guardado. Quem abriu a página da Stripe antes de 1º de janeiro ainda pode ter o link dela (a página aberta, ou a recuperação de 30 dias), com a primeira cobrança
// daquele dia. Em janeiro esta mesma pessoa paga a metade: o link que cobra mais do que o checkout cobraria agora não volta para a mão dela; ela vai aos planos, com a escolha guardada.
// Quem decide é a mesma função do checkout (monthlyFirstMonthDecision), na hora do servidor. Fora de janeiro a resposta é sempre não.
import { getTierPrice, type CheckoutTier } from '@/lib/checkoutPricing'
import { planSettlementAmountMinor } from '@/lib/settlementCurrency'
import { MONTHLY_FIRST_MONTH_3H_LIVE, monthlyFirstMonthDecision, monthlyFirstMonthMinor } from './monthlyFirstMonthOffer'

export function savedPaymentChargesMore(saved: { tier: string; billing: 'monthly' | 'annual'; currency: string; firstChargeAmount: number },
  person: { accountCreatedAt: unknown; hasPaid: boolean | null | undefined; nowMs: number }): boolean {
  const today = monthlyFirstMonthDecision({ live: MONTHLY_FIRST_MONTH_3H_LIVE, tier: saved.tier, isAnnual: saved.billing === 'annual', signedIn: true, ...person })
  if (!today.apply || today.campaign !== 'january' || (saved.currency !== 'usd' && saved.currency !== 'brl')) return false
  const full = planSettlementAmountMinor(saved.tier as CheckoutTier, 'monthly', saved.currency, getTierPrice(saved.tier as CheckoutTier, 'usd'))
  return saved.firstChargeAmount > monthlyFirstMonthMinor(full, today.percentOff)
}
