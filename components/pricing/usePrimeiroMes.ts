'use client'
// O 1º mês com desconto (lib/billing/monthlyFirstMonthOffer) fora da página de planos: a mesma resposta do servidor que a home e os planos leem.
import { useWelcomeOffers } from '@/components/pricing/AnnualOfferCountdown'

/** true só com o sim do servidor para esta pessoa. Sem resposta, vale o preço de lista. A conta é monthlyFirstMonthMinor. */
export function usePrimeiroMes(): boolean {
  return useWelcomeOffers().monthly.deadlineMs !== null
}
