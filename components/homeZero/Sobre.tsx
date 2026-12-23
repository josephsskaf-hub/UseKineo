'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useTextoZero } from '@/lib/home/homeZeroTexto'

/** O fim da página: comparação, formatos e perguntas num bloco só, fechado. O texto continua inteiro no HTML; um link para dentro dele abre o bloco. */
export default function Sobre({ children }: { children: ReactNode }) {
  const t = useTextoZero()
  const bloco = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const abre = () => {
      const alvo = window.location.hash.length > 1 ? document.getElementById(window.location.hash.slice(1)) : null
      if (!alvo || !bloco.current?.contains(alvo) || bloco.current.open) return
      bloco.current.open = true
      alvo.scrollIntoView()
    }
    abre()
    window.addEventListener('hashchange', abre)
    return () => window.removeEventListener('hashchange', abre)
  }, [])
  return <details ref={bloco} className="hz-sobre" data-home-sobre="">
    <summary><span>{t('About Kineo')}</span><small>{t('Comparisons, formats and questions')}</small></summary>
    <div>{children}</div>
  </details>
}
