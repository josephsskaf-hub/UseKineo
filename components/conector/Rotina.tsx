'use client'

import { useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { CLAUDE_CONNECT_EVENTS } from '@/lib/claudeConnect'
import { capaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { Frase, origem } from './Assistente'
import { ROTINAS, abreRotina } from './pedidos'

/** Quem marca a hora é o Claude; a Kineo faz o filme. `creditos` vem do servidor: o menor custo da semana, pelo código. */
export default function Rotina({ creditos }: { creditos: Readonly<Record<string, number>> }) {
  const secao = useRef<HTMLElement>(null)
  const naTela = useEmCena(secao)
  const movimento = useMovimento()
  return <section ref={secao} id="routines" className="cnx-rotina" aria-labelledby="cnx-rotina-titulo">
    <div className="cnx-fundo" aria-hidden="true"><Trecho id="astronauta" toca={movimento && naTela} capa={capaZero('astronauta')} filme={videoZero('astronauta')} /></div>
    <div className="cnx-dentro">
      <h2 id="cnx-rotina-titulo">Ask once. Get one every day.</h2>
      <p>Claude keeps the schedule and Kineo makes each film.</p>
      <ul role="list">{ROTINAS.map(r => <li key={r.id}>
        <a href={abreRotina(r.frase)} target="_blank" rel="noopener noreferrer"
          onClick={() => { void trackEvent(CLAUDE_CONNECT_EVENTS.openPrompt, { source: origem(), preset: 'routine_' + r.id, assistant: 'claude' }) }}>
          <span><Frase texto={r.frase} /></span>
          <small>From {creditos[r.id]} credits a week</small>
          <span className="cnx-vidro">Try it<span className="cnx-leitor"> in Claude</span></span>
        </a>
      </li>)}</ul>
      <p className="cnx-nota">Allow Kineo Studio in the scheduled task, or Claude waits for your yes before each film. You get a link every time. Posting stays with you.</p>
    </div>
  </section>
}
