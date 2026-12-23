'use client'

import type { CSSProperties, ReactNode } from 'react'
import { LUZ_PADRAO, Topo, type PassoDoFluxo } from './Palco'
import './filmeReal.css'
export { LugarDoAviso } from './Palco'

/** A mesma régua do fluxo, nas telas reais do filme (revisão, espera, falha e pronto). O estado continua na tela de sempre. */
export function TopoDoFilme({ passo }: { passo: PassoDoFluxo }) {
  return <div className="fa fa-so-topo"><Topo passo={passo} semConta /></div>
}

/** A espera do filme em tela cheia. O que ela mostra vem pronto de quem acompanha o pedido. */
export function SalaDoFilme({ capa, children }: { capa?: string | null; children: ReactNode }) {
  return <div className="fa fa-palco" data-fa-tela="filming" style={{ '--luz': LUZ_PADRAO } as CSSProperties}>
    <div className="fa-fundo" data-apagado="" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {capa && <img src={capa} alt="" />}
    </div>
    {children}
  </div>
}
