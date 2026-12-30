'use client'

// JANEIRO-50-3012 · "Or start with a plan: first month from $4.50 in January", embaixo da frase do filme grátis, só para quem não tem conta. O botão principal continua sendo o do filme.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useAccountActor } from '@/components/AccountActorContext'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { aoVoltar } from '@/lib/ui/aoVoltar3012'
import { trackEvent } from '@/lib/analytics'
import { JANUARY_2027_LIVE } from '@/lib/billing/monthlyFirstMonthOffer'
import { GUARDA_O_LUGAR, LINHA_DE_JANEIRO_CLIQUE, LINHA_DE_JANEIRO_DESTINO, precoDaLinha, type JaneiroDaPagina, type LugarDaLinha } from '@/lib/growth/linhaDeJaneiro3012'
import './linhaDeJaneiro.css'

const Pagina = createContext<JaneiroDaPagina | undefined>(undefined)
/** A página que o servidor desenha a cada pedido (home, /create/film) traz a resposta com ela: a linha nasce no HTML e nada muda depois de carregar. */
export function JaneiroNaPagina({ valor, children }: { valor: JaneiroDaPagina; children: ReactNode }) {
  return <Pagina.Provider value={valor}>{children}</Pagina.Provider>
}

/** Janeiro também acaba para quem está com a página aberta, inclusive num computador que dormiu. */
function useAteOFim(daPagina: JaneiroDaPagina | undefined): boolean {
  const [acabou, setAcabou] = useState(false)
  useEffect(() => {
    if (!daPagina) return
    const fim = Date.now() + daPagina.msLeft
    let timer: ReturnType<typeof setTimeout> | undefined
    const confere = () => { clearTimeout(timer); const falta = fim - Date.now(); if (falta <= 0) setAcabou(true); else timer = setTimeout(confere, Math.min(falta, 60_000)) }
    confere()
    return aoVoltar(confere, () => clearTimeout(timer))
  }, [daPagina])
  return !acabou
}

/** children = a frase que já está ali (a do filme grátis): fica igual, e a linha entra embaixo dela. Sem linha, só ela, como sempre foi. */
export default function LinhaDeJaneiro({ lugar, children = null }: { lugar: LugarDaLinha; children?: ReactNode }) {
  const daPagina = useContext(Pagina)
  const actor = useAccountActor()
  const comConta = typeof actor === 'string'
  // Página pronta de antemão: pergunta ao servidor depois de carregar, e só mostra a quem ele confirmou que não tem conta.
  const pronta = daPagina === undefined
  const lido = useMetadeDeJaneiro(pronta && !comConta), aberta = useAteOFim(daPagina)
  const percentOff = pronta ? (actor === null ? lido : 0) : daPagina && aberta ? daPagina.percentOff : 0
  const t = useUiCopy()
  if (!JANUARY_2027_LIVE || comConta || (!pronta && !percentOff)) return <>{children}</>
  const linha = <>
    <p className="linha-janeiro" data-linha-janeiro={lugar} hidden={!percentOff} suppressHydrationWarning>
      {percentOff > 0 && <Link href={LINHA_DE_JANEIRO_DESTINO} prefetch={false} onClick={() => { void trackEvent(LINHA_DE_JANEIRO_CLIQUE, { surface: lugar, page: window.location.pathname }) }}>
        <span>{t('Or start with a plan:')}</span> <b>{t(`first month from ${precoDaLinha(percentOff)} in January`)}</b>
      </Link>}
    </p>
    {pronta && <script dangerouslySetInnerHTML={{ __html: GUARDA_O_LUGAR }} />}
  </>
  return children ? <div className="com-linha-janeiro">{children}{linha}</div> : linha
}
