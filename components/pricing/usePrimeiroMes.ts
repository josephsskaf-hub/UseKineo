'use client'
// O 1º mês com desconto (lib/billing/monthlyFirstMonthOffer) fora da página de planos: a mesma resposta do servidor que a home e os planos leem.
import { useEffect, useState } from 'react'
import { useWelcomeOffers, type MonthlyOfferState } from '@/components/pricing/AnnualOfferCountdown'
import { JANUARY_2027_LIVE } from '@/lib/billing/monthlyFirstMonthOffer'
import type { OfertasDaVolta2512 } from '@/lib/growth/voltaDosPlanos2512'

const descontoDe = ({ deadlineMs, percentOff }: MonthlyOfferState): number => (deadlineMs !== null ? percentOff : 0)
/** Quanto sai do 1º mês, em %, só com o sim do servidor para esta pessoa. 0 = sem resposta ou sem oferta: vale o preço de lista. A conta é monthlyFirstMonthMinor(preço, isto). */
export function usePrimeiroMes(): number {
  return descontoDe(useWelcomeOffers().monthly)
}

/** JANEIRO 2027 — a metade do 1º mês para as telas que abrem um plano mensal direto e só diziam o preço cheio. Também só com o sim do servidor para esta pessoa.
 *  Fora de janeiro é 0, e essas telas ficam como sempre foram. Quem diz se é janeiro é o servidor, nunca a hora deste aparelho; com a página aberta, vira sozinha no começo e no fim do mês. */
export function useMetadeDeJaneiro(ativo = true): number {
  const { monthly } = useWelcomeOffers(ativo && JANUARY_2027_LIVE)
  return monthly.january ? descontoDe(monthly) : 0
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
