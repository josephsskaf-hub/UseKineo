'use client'

// "Refer and earn": o convite, os afiliados e a caixa de presentes num lugar só. Eram três linhas soltas do menu.
// A caixa só pergunta ao servidor quando a pessoa abre esta seção, com as mesmas linhas, destinos e medição de sempre.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import ReferralCard from '@/components/ReferralCard'
import { GiftIcon, RelogioDoAnual } from '@/components/CaixaDePresente0511'
import { useContaCopy } from '@/components/conta/useContaCopy'
import { trackClosedEvent } from '@/lib/analytics'
import { AFFILIATE_COMMISSION_PCT } from '@/lib/affiliateCommission'
import { ACCOUNT_PAGE_LINKS } from '@/lib/ui/accountMenu'
import { CAIXA_CLIQUE_EVENTO, CAIXA_SEM_LEITURA, lerCaixa, linhasAindaValidas, linhasDaCaixa, type CaixaLinha } from '@/lib/ui/caixaPresente0511'

export default function GanheNaConta() {
  const c = useContaCopy()
  const [linhas, setLinhas] = useState<CaixaLinha[]>(() => linhasDaCaixa(CAIXA_SEM_LEITURA, 0))
  const tirarVencidas = useCallback(() => setLinhas(atuais => linhasAindaValidas(atuais, Date.now())), [])
  useEffect(() => {
    const pedido = new AbortController()
    void lerCaixa(fetch, pedido.signal).then(leituras => {
      if (!pedido.signal.aborted) setLinhas(linhasDaCaixa(leituras, Date.now()))
    })
    return () => pedido.abort()
  }, [])
  const clicou = (entry: CaixaLinha['id']) => void trackClosedEvent(CAIXA_CLIQUE_EVENTO, { entry, visitor: false })

  return <>
    <section className="account-bloco">
      <h2>{c('Invite a friend')}</h2>
      <ReferralCard />
    </section>
    <section className="account-bloco">
      <h2>{c(ACCOUNT_PAGE_LINKS.affiliate.label)}</h2>
      <p className="account-grande" data-frase="true">{c('Earn {pct} of eligible payments', { pct: AFFILIATE_COMMISSION_PCT })}</p>
      <p className="account-texto">{c('For as long as the people you bring stay subscribed.')}</p>
      <div className="account-acoes">
        <Link href={ACCOUNT_PAGE_LINKS.affiliate.href} className="account-botao" onClick={() => clicou('afiliado')}>{c('Open the affiliate program')}</Link>
      </div>
    </section>
    <section className="account-bloco">
      <h2>{c('Gifts and offers')}</h2>
      <ul className="account-presentes">
        {linhas.filter(linha => linha.id !== 'afiliado').map(linha => <li key={linha.id}>
          <Link href={linha.href} data-kineo={`caixa-presente-${linha.id}`} onClick={() => clicou(linha.id)}>
            <GiftIcon id={linha.id} />
            <span>
              <b>{c(linha.titulo)}</b>
              {linha.detalhe && <small>{c(linha.detalhe)}</small>}
              {linha.venceEmMs !== undefined && <small><RelogioDoAnual venceEmMs={linha.venceEmMs} aoVencer={tirarVencidas} /></small>}
            </span>
          </Link>
        </li>)}
      </ul>
    </section>
  </>
}
