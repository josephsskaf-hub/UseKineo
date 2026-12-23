'use client'

// Qual assistente a pessoa usa: uma escolha só para a página inteira. Quem chega do ChatGPT já encontra o ChatGPT escolhido.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { CLAUDE_CONNECT_ANCHOR, CLAUDE_CONNECT_EVENTS, CLAUDE_STUDIO_MCP_SERVER_URL, claudeConnectSource } from '@/lib/claudeConnect'
import { assistantTabFrom } from '@/lib/generateInClaude'
import { vemDoChatgpt } from '@/lib/seo/paginasIaClaras2110'
import { ADICIONA, NOME, type Assistente } from './pedidos'

const Contexto = createContext<{ assistente: Assistente; escolhe: (a: Assistente) => void }>({ assistente: 'claude', escolhe: () => {} })
export const useAssistente = () => useContext(Contexto)
export const origem = () => claudeConnectSource(new URLSearchParams(window.location.search).get('src'))

export default function ComAssistente({ children }: { children: ReactNode }) {
  const [assistente, escolhe] = useState<Assistente>('claude')
  useEffect(() => {
    const busca = new URLSearchParams(window.location.search)
    const pedido = assistantTabFrom(busca.get('tab'))
    if (pedido) escolhe(pedido)
    else if (vemDoChatgpt(busca.get('utm_source'), document.referrer)) escolhe('chatgpt')
  }, [])
  return <Contexto.Provider value={{ assistente, escolhe }}>{children}</Contexto.Provider>
}

/** A frase do pedido, sem quebrar "30-second" no meio. */
export function Frase({ texto }: { texto: string }) {
  return <>{texto.split(/(\d+-second)/).map((t, i) => i % 2 ? <span className="cnx-junto" key={i}>{t}</span> : t)}</>
}

/** A troca entre os dois. Muda a parede e os passos juntos. */
export function Troca() {
  const { assistente, escolhe } = useAssistente()
  return <div className="cnx-troca" role="group" aria-label="Your assistant">
    {(['claude', 'chatgpt'] as const).map(a => <button type="button" key={a} aria-pressed={a === assistente} onClick={() => escolhe(a)}>{NOME[a]}</button>)}
  </div>
}

/** O botão que leva a Kineo ao assistente. É um link comum: funciona sem script e em aba nova. */
export function Adiciona({ a, forte, lugar }: { a: Assistente; forte: boolean; lugar: string }) {
  const { escolhe } = useAssistente()
  return <a className={forte ? 'cnx-vai' : 'cnx-vidro'} href={ADICIONA[a]} target="_blank" rel="noopener noreferrer"
    onClick={() => { escolhe(a); void trackEvent(CLAUDE_CONNECT_EVENTS.copyOpen, { source: origem(), assistant: a, placement: lugar, connector: a === 'claude' ? 'studio' : 'kineo_ai', copied: false, opened: true }) }}>
    Add to {NOME[a]}
  </a>
}

/** Reserva para quando a janela do Claude abre vazia. */
export function CopiaEndereco() {
  const [estado, setEstado] = useState<'' | 'ok' | 'falhou'>('')
  async function copia() {
    try {
      await navigator.clipboard.writeText(CLAUDE_STUDIO_MCP_SERVER_URL)
      setEstado('ok')
      void trackEvent(CLAUDE_CONNECT_EVENTS.copiedStateView, { source: origem(), assistant: 'claude', connector: 'studio', via: 'click' })
    } catch { setEstado('falhou') }
  }
  return <>
    <button type="button" className="cnx-linha" onClick={copia}>{estado === 'ok' ? 'Address copied' : 'Copy the address'}</button>
    <span role="status" className={estado === 'falhou' ? 'cnx-endereco' : 'cnx-leitor'}>{estado === 'ok' ? 'Address copied' : estado === 'falhou' ? CLAUDE_STUDIO_MCP_SERVER_URL : ''}</span>
  </>
}

export const PASSOS_ID = CLAUDE_CONNECT_ANCHOR
