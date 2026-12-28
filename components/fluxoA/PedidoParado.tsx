'use client'

// SAIDA-DA-PAREDE-2712 — a pessoa fechou os planos sem pagar e está de volta à caixa: o texto está salvo, e falta isto.
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'

export default function PedidoParado({ c, parado: { faltam } }: { c: Pick<CaixaNaMoldura, 'contaPaga' | 'texto'>; parado: NonNullable<CaixaNaMoldura['parado']> }) {
  const t = useFluxoCopy(), linha = useRef<HTMLDivElement>(null)
  useEffect(() => { linha.current?.scrollIntoView?.({ block: 'nearest' }) }, []) // na tela baixa do celular ela nasce abaixo da dobra
  const planos = <Link href="/pricing" prefetch={false} data-parede-planos="">{t('View plans')}</Link>
  return <div ref={linha} className="fa-parado" role="status" data-parede="">
    <p>{comNumeros(t, 'Your text is saved.' + (faltam === null ? '' : ` This film needs ${faltam} more ${faltam === 1 ? 'credit' : 'credits'}.`))}</p>
    {c.contaPaga ? <BuyCreditsLink surface="create_film_back" idea={c.texto.length <= 1200 ? c.texto.trim() || null : null} fallback={planos} /> : planos}
  </div>
}
