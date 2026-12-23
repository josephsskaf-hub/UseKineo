'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useTextoZero } from '@/lib/home/homeZeroTexto'

/** O fim da página: comparação, formatos e perguntas num bloco só, fechado. O texto continua inteiro no HTML; um link para dentro dele abre o bloco. */
export default function Sobre({ children, titulo, resumo }: { children: ReactNode; /** Fora da home, o nome do bloco e a linha ao lado. */ titulo?: ReactNode; resumo?: ReactNode }) {
  const t = useTextoZero()
  const bloco = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const GESTOS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    let solta = () => {}
    const abre = () => {
      const alvo = window.location.hash.length > 1 ? document.getElementById(window.location.hash.slice(1)) : null
      if (!alvo || !bloco.current?.contains(alvo)) return
      solta()
      bloco.current.open = true
      // A página ainda cresce enquanto carrega: segue o alvo por três segundos ou até a pessoa mexer.
      const mira = () => alvo.scrollIntoView({ behavior: 'instant' })
      const olho = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mira)
      const tempo = window.setTimeout(() => solta(), 3000)
      solta = () => { olho?.disconnect(); window.clearTimeout(tempo); GESTOS.forEach(g => window.removeEventListener(g, solta)) }
      GESTOS.forEach(g => window.addEventListener(g, solta, { passive: true }))
      mira()
      olho?.observe(document.body)
    }
    abre()
    window.addEventListener('hashchange', abre)
    return () => { solta(); window.removeEventListener('hashchange', abre) }
  }, [])
  return <details ref={bloco} className="hz-sobre" data-home-sobre="">
    <summary><span>{titulo ?? t('About Kineo')}</span><small>{titulo ? resumo : t('Comparisons, formats and questions')}</small></summary>
    <div>{children}</div>
  </details>
}
