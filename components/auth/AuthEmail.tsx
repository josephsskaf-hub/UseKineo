'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isInAppBrowser } from '@/lib/auth/inAppBrowser'
import LastUsed from './LastUsed'
import { trouxeEmail } from './trocaPorEmail'
import { useAccountCopy } from './useGuestReturn'

/** "Use email" abre os campos no mesmo lugar. Recolhidos eles continuam na página, para o gerenciador de senhas.
 *  Um <details> abre até antes de o JavaScript chegar. `mantem` abre e segura aberto: erro na tela.
 *  Dentro do Instagram, TikTok e outros aplicativos o Google recusa a entrada: os campos já nascem abertos e vêm antes
 *  das outras contas (entry.css, data-primeiro), com a saída para o navegador do aparelho escrita logo abaixo. */
export default function AuthEmail({ mantem: segura = false, children }: { mantem?: boolean; children: ReactNode }) {
  const { words } = useAccountCopy()
  const caixa = useRef<HTMLDetailsElement>(null)
  const clicou = useRef(false)
  const [aberto, setAberto] = useState(false)
  const [noApp, setNoApp] = useState(false)
  useEffect(() => { setNoApp(isInAppBrowser()) }, [])
  const mantem = segura || noApp
  useEffect(() => { if (mantem || caixa.current?.open) setAberto(true) }, [mantem])
  useEffect(() => {
    if (trouxeEmail() === null) return
    setAberto(true)
    // O campo só aceita foco depois de abrir.
    const vaga = setTimeout(() => Array.from(caixa.current?.querySelectorAll('input') ?? []).find(campo => !campo.value)?.focus(), 80)
    return () => clearTimeout(vaga)
  }, [])
  return (
    <details ref={caixa} className="ap-email" data-primeiro={noApp ? '' : undefined} open={aberto} onToggle={(e) => {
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
      {noApp && <p className="ap-no-app">{words('embedded')}</p>}
    </details>
  )
}
