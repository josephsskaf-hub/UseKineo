'use client'

// SAIDA-DA-PAREDE-2712 — a pessoa fechou os planos sem pagar e está de volta à caixa: o texto está salvo, falta isto, e isto o saldo de agora paga. Nada começa sozinho.
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'

export default function PedidoParado({ c, parado: { faltam, cabe, usar } }: { c: Pick<CaixaNaMoldura, 'motor' | 'contaPaga' | 'texto'>; parado: NonNullable<CaixaNaMoldura['parado']> }) {
  const t = useFluxoCopy(), linha = useRef<HTMLDivElement>(null)
  useEffect(() => { linha.current?.scrollIntoView?.({ block: 'nearest' }) }, []) // na tela baixa do celular ela nasce abaixo da dobra
  return <div ref={linha} className="fa-parado" role="status" data-parede="">
    <p>{comNumeros(t, 'Your text is saved.' + (faltam === null ? '' : ` This film needs ${faltam} more ${faltam === 1 ? 'credit' : 'credits'}.`))}</p>
    {cabe && <button type="button" className="fa-vidro" data-parede-cabe={cabe.duracao} onClick={usar}>
      {comNumeros(t, cabe.custo === 0 ? `Make it ${cabe.duracao} s · free` : `${cabe.motor === c.motor ? 'Make it' : 'Use Standard,'} ${cabe.duracao} s · ${cabe.custo} credits`)}
    </button>}
    {c.contaPaga ? <BuyCreditsLink surface="create_film_back" idea={c.texto.length <= 1200 ? c.texto.trim() || null : null} /> : <Link href="/pricing" prefetch={false} data-parede-planos="">{t('View plans')}</Link>}
  </div>
}
