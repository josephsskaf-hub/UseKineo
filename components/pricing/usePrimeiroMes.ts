'use client'
// O 1º mês com desconto (lib/billing/monthlyFirstMonthOffer) fora da página de planos: a mesma resposta do servidor que a home e os planos leem.
import { useEffect, useState } from 'react'
import { useWelcomeOffers, type MonthlyOfferState } from '@/components/pricing/AnnualOfferCountdown'
import { affiliateDiscountEligible, AFFILIATE_COUPON_PERCENT } from '@/lib/affiliateDiscount'
import { JANUARY_2027_LIVE } from '@/lib/billing/monthlyFirstMonthOffer'
import type { OfertasDaVolta2512 } from '@/lib/growth/voltaDosPlanos2512'

const descontoDe = ({ deadlineMs, percentOff }: MonthlyOfferState): number => (deadlineMs !== null ? percentOff : 0)
/** Quanto sai do 1º mês, em %, só com o sim do servidor para esta pessoa. 0 = sem resposta ou sem oferta: vale o preço de lista. A conta é monthlyFirstMonthMinor(preço, isto). */
export function usePrimeiroMes(ativo = true): number {
  return descontoDe(useWelcomeOffers(ativo).monthly)
}

// Older purchase components import this name. It now covers all first-month offers.
export const useMetadeDeJaneiro = usePrimeiroMes

export function useLinhaDeJaneiro(ativo: boolean): number {
  const { monthly } = useWelcomeOffers(ativo && JANUARY_2027_LIVE)
  return monthly.january ? descontoDe(monthly) : 0
}

/** Partner attribution is verified server-side and only applies to eligible tiers. */
export function usePlanPercent(regular: number, active = true) {
  const [partner, setPartner] = useState(false)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const read = () => {
      void fetch('/api/affiliate/offer', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (!controller.signal.aborted) setPartner(typeof data?.offer?.code === 'string') })
        .catch(() => { if (!controller.signal.aborted) setPartner(false) })
    }
    read()
    window.addEventListener('pageshow', read)
    return () => { controller.abort(); window.removeEventListener('pageshow', read) }
  }, [active])
  return (tier: string) => affiliateDiscountEligible({ tier, isAnnual: false, affiliatePresent: partner && active, discountApplied: false })
    ? AFFILIATE_COUPON_PERCENT : regular
}

const PRAZO_DAS_OFERTAS_MS = 5_000
/** VOLTA-DOS-PLANOS-2512 — as três respostas que a página de planos espera antes de escrever um preço: o 1º mês, o anual de boas-vindas e a oferta de parceiro.
 *  'lendo' = ainda não dá para dizer o preço; 'sem_resposta' = passou do prazo, e a tela fica sem número em vez de mostrar um que a cobrança pode não usar. */
export function useOfertasDaVolta(): OfertasDaVolta2512 {
  const lidas = useWelcomeOffers()
  const [parceiro, setParceiro] = useState<boolean | null>(null)
  const [venceu, setVenceu] = useState(false)
  useEffect(() => {
    let viva = true
    const c = new AbortController(), prazo = setTimeout(() => { if (viva) setVenceu(true); c.abort() }, PRAZO_DAS_OFERTAS_MS)
    void fetch('/api/affiliate/offer', { credentials: 'same-origin', cache: 'no-store', signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { offer?: { code?: unknown } | null } | null) => { if (viva) setParceiro(typeof j?.offer?.code === 'string') })
      .catch(() => { if (viva && !c.signal.aborted) setParceiro(false) })
    return () => { viva = false; clearTimeout(prazo); c.abort() }
  }, [])
  return { primeiroMes: descontoDe(lidas.monthly), janeiro: lidas.monthly.january, anual: lidas.annual?.kind ?? null, parceiro: parceiro === true, estado: lidas.checked === true && parceiro !== null ? 'lido' : venceu ? 'sem_resposta' : 'lendo' }
}
