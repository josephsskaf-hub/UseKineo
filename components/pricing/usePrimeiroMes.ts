'use client'
// O 1º mês com desconto (lib/billing/monthlyFirstMonthOffer) fora da página de planos: a mesma resposta do servidor que a home e os planos leem.
import { useEffect, useState } from 'react'
import { useWelcomeOffers } from '@/components/pricing/AnnualOfferCountdown'
import type { OfertasDaVolta2512 } from '@/lib/growth/voltaDosPlanos2512'

/** true só com o sim do servidor para esta pessoa. Sem resposta, vale o preço de lista. A conta é monthlyFirstMonthMinor. */
export function usePrimeiroMes(): boolean {
  return useWelcomeOffers().monthly.deadlineMs !== null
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
  return { primeiroMes: lidas.monthly.deadlineMs !== null, anual: lidas.annual?.kind ?? null, parceiro: parceiro === true, estado: lidas.checked === true && parceiro !== null ? 'lido' : venceu ? 'sem_resposta' : 'lendo' }
}
