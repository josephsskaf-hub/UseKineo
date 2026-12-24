'use client'

import type { ReactNode } from 'react'
import { Topo, type PassoDoFluxo } from './Palco'
import { useLuzDoFilme } from './luz'
import './filmeReal.css'
import '@/components/growth/continuacao.css'
export { LugarDoAviso } from './Palco'

/** A mesma régua do fluxo, nas telas reais do filme (revisão, espera, falha e pronto). O estado continua na tela de sempre. */
export function TopoDoFilme({ passo, quadro }: { passo: PassoDoFluxo; quadro?: string | null }) {
  const luz = useLuzDoFilme(quadro)
  return <div className="fa fa-so-topo">
    <style dangerouslySetInnerHTML={{ __html: `[data-dashboard-moldura]:has(main[data-fluxo-a-filme]),main[data-fluxo-a-filme]{--luz:${luz}}` }} />
    <Topo produto="film" passo={passo} semConta />
  </div>
}

/** A espera do filme em tela cheia. O que ela mostra vem pronto de quem acompanha o pedido. */
export function SalaDoFilme({ capa, children }: { capa?: string | null; children: ReactNode }) {
  return <div className="fa fa-palco" data-fa-tela="filming">
    <div className="fa-fundo" data-apagado="" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {capa && <img src={capa} alt="" />}
    </div>
    {children}
  </div>
}
