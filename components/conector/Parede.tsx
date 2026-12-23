'use client'

import { useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { CLAUDE_CONNECT_EVENTS } from '@/lib/claudeConnect'
import { capaDaIdeia, trechoDaIdeia } from '@/components/fluxoA/ideiasProntas'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { Frase, Troca, origem, useAssistente } from './Assistente'
import { NOME, PAREDE, abreConversa, frase, type PedidoDaParede } from './pedidos'

function Filme({ p }: { p: PedidoDaParede }) {
  const { assistente } = useAssistente()
  const carta = useRef<HTMLAnchorElement>(null)
  const naTela = useEmCena(carta, '-12% 0px')
  const movimento = useMovimento()
  const texto = frase(p, assistente)
  return <li>
    <a ref={carta} className="cnx-carta" href={abreConversa(texto, assistente)} target="_blank" rel="noopener noreferrer"
      onClick={() => { void trackEvent(CLAUDE_CONNECT_EVENTS.openPrompt, { source: origem(), preset: 'film_' + p.id, assistant: assistente }) }}>
      <Trecho id={p.id} toca={movimento && naTela} capa={capaDaIdeia(p.id)} filme={trechoDaIdeia(p.id)} />
      <span className="cnx-frase"><Frase texto={texto} /></span>
      <span className="cnx-vidro">Try it<span className="cnx-leitor"> in {NOME[assistente]}</span></span>
    </a>
  </li>
}

export default function Parede() {
  const { assistente } = useAssistente()
  return <section id="films" className="cnx-parede" aria-labelledby="cnx-parede-titulo">
    <header><h2 id="cnx-parede-titulo">Say it like this.</h2><Troca /></header>
    <ul role="list">{PAREDE.map(p => <Filme key={p.id} p={p} />)}</ul>
    <p>{assistente === 'claude'
      ? 'Opens a new chat with the request typed in. You read it and press send.'
      : 'Opens a new chat with the request typed in. ChatGPT writes the narration and saves it, and you start the film in Kineo.'}</p>
  </section>
}
