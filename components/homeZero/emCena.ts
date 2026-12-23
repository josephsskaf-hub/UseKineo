'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

/** Verdadeiro enquanto o elemento está na tela (com folga opcional) e a aba está aberta. */
export function useEmCena(alvo: RefObject<Element>, folga = '0px') {
  const [dentro, setDentro] = useState(false)
  useEffect(() => {
    const el = alvo.current
    if (!el || typeof IntersectionObserver !== 'function') return
    let visto = false
    const confere = () => setDentro(visto && !document.hidden)
    const olho = new IntersectionObserver(([e]) => { visto = e.isIntersecting; confere() }, { rootMargin: folga })
    olho.observe(el)
    document.addEventListener('visibilitychange', confere)
    return () => { olho.disconnect(); document.removeEventListener('visibilitychange', confere) }
  }, [alvo, folga])
  return dentro
}

/** Movimento liberado: nem movimento reduzido, nem economia de dados. No servidor é sempre falso. */
export function useMovimento() {
  const [livre, setLivre] = useState(false)
  useEffect(() => {
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const poupa = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    const confere = () => setLivre(calmo?.matches === false && !poupa)
    confere()
    calmo?.addEventListener?.('change', confere)
    return () => calmo?.removeEventListener?.('change', confere)
  }, [])
  return livre
}

export const celular = () => window.innerWidth < 861
export const limita = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Vai de 0 a 1 entre a e b, com entrada e saída suaves. */
export const vao = (x: number, a: number, b: number) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Quanto da seção presa já rolou, de 0 a 1. */
export const andou = (el: Element) => { const r = el.getBoundingClientRect(); return limita(-r.top / Math.max(1, r.height - window.innerHeight)) }

/** Chama `desenha` a cada quadro só enquanto `ativo`. `desenha` devolve false quando não há mais nada a mover: o relógio
 *  para e volta na próxima rolagem ou quando alguém chama o `acorda` devolvido. Abaixo de 768 px quem rola é o body, por
 *  isso a escuta é na captura. */
export function useQuadros(ativo: boolean, desenha: (dt: number) => boolean) {
  const atual = useRef(desenha)
  atual.current = desenha
  const chama = useRef(() => {})
  useEffect(() => {
    if (!ativo) return
    let pedido = 0, antes = 0
    const passo = (agora: number) => {
      const segue = atual.current(antes ? Math.min(60, agora - antes) : 16)
      antes = agora
      pedido = segue ? requestAnimationFrame(passo) : 0
      if (!segue) antes = 0
    }
    const acorda = () => { if (!pedido) pedido = requestAnimationFrame(passo) }
    chama.current = acorda
    acorda()
    window.addEventListener('scroll', acorda, { passive: true, capture: true })
    window.addEventListener('resize', acorda)
    return () => {
      chama.current = () => {}
      cancelAnimationFrame(pedido)
      window.removeEventListener('scroll', acorda, true)
      window.removeEventListener('resize', acorda)
    }
  }, [ativo])
  return chama
}
