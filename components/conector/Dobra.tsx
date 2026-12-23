'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/** Um bloco fechado no fim da página. O texto está sempre no HTML; quem chega por uma âncora de dentro encontra o bloco aberto. */
export default function Dobra({ titulo, linha, children }: { titulo: string; linha: string; children: ReactNode }) {
  const bloco = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const abre = () => {
      const d = bloco.current, id = decodeURIComponent(window.location.hash.slice(1))
      const alvo = id ? document.getElementById(id) : null
      if (!d || !alvo || !d.contains(alvo) || alvo === d) return
      d.open = true
      requestAnimationFrame(() => alvo.scrollIntoView({ block: 'start' }))
    }
    abre()
    // Quem volta com o endereço já copiado encontra o painel aberto, sem perder o lugar na tela.
    if (new URLSearchParams(window.location.search).has('copied') && bloco.current?.querySelector('#connect-mcp')) bloco.current.open = true
    window.addEventListener('hashchange', abre)
    return () => window.removeEventListener('hashchange', abre)
  }, [])
  return <details ref={bloco} className="cnx-dobra" suppressHydrationWarning>{/* o navegador abre sozinho o bloco da âncora antes do script */}
    <summary><h2>{titulo}</h2><small>{linha}</small></summary>
    <div>{children}</div>
  </details>
}
