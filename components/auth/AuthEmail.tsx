'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import LastUsed from './LastUsed'
import { trouxeEmail } from './trocaPorEmail'
import { useAccountCopy } from './useGuestReturn'

/** "Use email" abre os campos no mesmo lugar. Recolhidos eles continuam na página, para o gerenciador de senhas.
 *  Um <details> abre até antes de o JavaScript chegar. `mantem` abre e segura aberto: erro na tela ou navegador de aplicativo. */
export default function AuthEmail({ mantem = false, children }: { mantem?: boolean; children: ReactNode }) {
  const { words } = useAccountCopy()
  const caixa = useRef<HTMLDetailsElement>(null)
  const clicou = useRef(false)
  const [aberto, setAberto] = useState(false)
  useEffect(() => { if (mantem || caixa.current?.open) setAberto(true) }, [mantem])
  useEffect(() => {
    if (trouxeEmail() === null) return
    setAberto(true)
    // O campo só aceita foco depois de abrir.
    const vaga = setTimeout(() => Array.from(caixa.current?.querySelectorAll('input') ?? []).find(campo => !campo.value)?.focus(), 80)
    return () => clearTimeout(vaga)
  }, [])
  return (
    <details ref={caixa} className="ap-email" open={aberto} onToggle={(e) => {
      const abriu = e.currentTarget.open
      setAberto(abriu)
      if (abriu && clicou.current) e.currentTarget.querySelector('input')?.focus()
      clicou.current = false
    }}>
      <summary onClick={(e) => {
        if (mantem && aberto) e.preventDefault()
        else clicou.current = !aberto
      }}>
        <span className="ap-email-abre">{words('withEmail')}<LastUsed method="email" /></span>
        <span className="ap-email-ou">{words('or')}</span>
      </summary>
      {children}
    </details>
  )
}
