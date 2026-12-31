'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { CSS_DO_AVISO } from './RoteiroLongo'
import { filmesGratisEsgotados as copy } from '@/lib/ui/filmesGratisEsgotados'

export default function FilmesGratisEsgotados({ planos, guardar }: { planos: () => void; guardar: () => void }) {
  const idioma = useInterfaceLanguage('avisos')
  const [pronto, setPronto] = useState(false)
  const folha = useRef<HTMLDivElement>(null)
  const saiu = useRef(false)
  function escolher(acao: () => void) {
    if (saiu.current) return
    saiu.current = true
    acao()
  }
  useEffect(() => { setPronto(true) }, [])
  useEffect(() => {
    if (!pronto) return
    const anterior = document.activeElement
    folha.current?.querySelector('button')?.focus()
    return () => { if (anterior instanceof HTMLElement) anterior.focus() }
  }, [pronto])
  if (!pronto) return null
  const lang = /^pt(?:[-_]|$)/i.test(navigator.language) ? 'pt' : idioma in copy ? idioma as keyof typeof copy : 'en'
  const [titulo, texto, ver, manter] = copy[lang]
  return createPortal(
    <div className="rl-fundo" lang={lang} dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <style dangerouslySetInnerHTML={{ __html: CSS_DO_AVISO }} />
      <div ref={folha} className="rl-folha" role="dialog" aria-modal="true" aria-labelledby="gratis-titulo" aria-describedby="gratis-texto"
        onKeyDown={e => {
          if (e.key === 'Escape') { e.preventDefault(); escolher(guardar) }
          if (e.key !== 'Tab') return
          const [primeiro, ultimo] = e.currentTarget.querySelectorAll('button')
          if (document.activeElement === (e.shiftKey ? primeiro : ultimo)) {
            e.preventDefault()
            ;(e.shiftKey ? ultimo : primeiro).focus()
          }
        }}>
        <h2 id="gratis-titulo">{titulo}</h2>
        <p id="gratis-texto">{texto}</p>
        <button type="button" className="rl-ir" onClick={() => escolher(planos)}>{ver}</button>
        <button type="button" className="rl-voltar" onClick={() => escolher(guardar)}>{manter}</button>
      </div>
    </div>, document.body)
}
