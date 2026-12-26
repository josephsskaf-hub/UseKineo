'use client'

// TEMPORADA-2612 — o que se mede só conta quando a pessoa pode ver: esta parte do elemento na tela, com a aba aberta.
import { useEffect, useState } from 'react'

/** O preço, inteiro; o piloto, ao menos metade do quadro. */
export const PRECO_INTEIRO = 1, MEIO_VIDEO = 0.5
export function useNaTela(el: Element | null, parte: number): boolean {
  const [ve, setVe] = useState(false)
  useEffect(() => {
    if (!el || typeof IntersectionObserver !== 'function') { setVe(false); return }
    let dentro = false
    const confere = () => setVe(dentro && !document.hidden)
    // Arredondamento de tela: 0,99 do botão é o botão inteiro.
    const olho = new IntersectionObserver(l => { const e = l[l.length - 1]; dentro = e.isIntersecting && e.intersectionRatio >= Math.min(parte, 0.99); confere() }, { threshold: [0, Math.min(parte, 0.99)] })
    olho.observe(el)
    document.addEventListener('visibilitychange', confere)
    return () => { olho.disconnect(); document.removeEventListener('visibilitychange', confere) }
  }, [el, parte])
  return ve
}
