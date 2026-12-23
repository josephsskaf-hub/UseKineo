'use client'

// O presente da barra de cima agora mora no menu da conta. São as mesmas linhas, os mesmos destinos e o mesmo evento da caixa
// (components/CaixaDePresente0511.tsx e lib/ui/caixaPresente0511.ts): montar não lê nada, a rede só sai no toque.
import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { GiftIcon, RelogioDoAnual } from '@/components/CaixaDePresente0511'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { trackClosedEvent } from '@/lib/analytics'
import { CAIXA_CLIQUE_EVENTO, CAIXA_SEM_LEITURA, lerCaixa, linhasAindaValidas, linhasDaCaixa, linhasDoVisitante, type CaixaLinha } from '@/lib/ui/caixaPresente0511'

export default function PresenteNoMenu({ visitante, onNavigate }: { visitante: boolean; onNavigate: () => void }) {
  const t = useUiCopy()
  const id = useId()
  const pedido = useRef<AbortController | null>(null)
  const [aberto, setAberto] = useState(false)
  const [lendo, setLendo] = useState(false)
  const [linhas, setLinhas] = useState<CaixaLinha[]>([])
  const tirarVencidas = useCallback(() => setLinhas(atuais => linhasAindaValidas(atuais, Date.now())), [])
  useEffect(() => () => pedido.current?.abort(), [])

  function alternar() {
    pedido.current?.abort()
    pedido.current = null
    setLendo(false)
    if (aberto) { setAberto(false); return }
    setAberto(true)
    if (visitante) { setLinhas(linhasDoVisitante()); return }
    const este = new AbortController()
    pedido.current = este
    setLendo(true)
    setLinhas(linhasDaCaixa(CAIXA_SEM_LEITURA, Date.now()))
    void lerCaixa(fetch, este.signal).then(leituras => {
      if (pedido.current !== este) return
      setLinhas(linhasDaCaixa(leituras, Date.now()))
      setLendo(false)
    })
  }

  return <>
    <button type="button" className="kmc-row" data-kineo="menu-presente" aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={alternar}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 8.5h17v4h-17zM5 12.5v8h14v-8M12 8.5v12M12 8.5C10.5 5 8.8 3.5 7.3 3.8 5.7 4.1 5.5 6.3 7 7.4c1 .7 2.8 1.1 5 1.1Zm0 0c1.5-3.5 3.2-5 4.7-4.7 1.6.3 1.8 2.5.3 3.6-1 .7-2.8 1.1-5 1.1Z" />
      </svg>
      <span>{t('Gifts and offers')}</span>
      <i className="kmc-seta" aria-hidden="true" />
    </button>
    {aberto && <ul id={id} className="kmc-presentes">
      {linhas.map(linha => <li key={linha.id}>
        <Link href={linha.href} className="kmc-row kmc-presente" data-kineo={`caixa-presente-${linha.id}`} data-auth-modal={linha.modal}
          onClick={() => {
            void trackClosedEvent(CAIXA_CLIQUE_EVENTO, { entry: linha.id, visitor: visitante })
            onNavigate()
          }}>
          <GiftIcon id={linha.id} />
          <span>
            <b>{t(linha.titulo)}</b>
            {linha.detalhe && <small>{t(linha.detalhe)}</small>}
            {linha.venceEmMs !== undefined && <small><RelogioDoAnual venceEmMs={linha.venceEmMs} aoVencer={tirarVencidas} /></small>}
          </span>
        </Link>
      </li>)}
      {lendo && <li className="kmc-status" role="status">{t('Loading…')}</li>}
    </ul>}
  </>
}
