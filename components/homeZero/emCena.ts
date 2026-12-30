'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { primeiraPosicao } from '@/lib/ui/primeiraPosicao'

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

export const celular = () => window.matchMedia('(max-width: 860px)').matches
export const limita = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Vai de 0 a 1 entre a e b, com entrada e saída suaves. */
export const vao = (x: number, a: number, b: number) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Quanto da seção presa já rolou, de 0 a 1. */
type Posicao = { top: number; height: number; tela: number }
export const andou = (r: Posicao) => limita(-r.top / Math.max(1, r.height - r.tela))

/** Chama `desenha` a cada quadro só enquanto `ativo`. `desenha` devolve false quando não há mais nada a mover: o relógio
 *  para e volta na próxima rolagem ou quando alguém chama o `acorda` devolvido. Abaixo de 768 px quem rola é o body, por
 *  isso a escuta é na captura. */
export function useQuadros(secao: RefObject<Element>, ativo: boolean, desenha: (dt: number, posicao: Posicao) => boolean) {
  const atual = useRef(desenha)
  atual.current = desenha
  const chama = useRef(() => {})
  useEffect(() => {
    const el = secao.current
    if (!ativo || !el) return
    let posicao: Posicao | undefined, mudou = false
    let pedido = 0, antes = 0
    const passo = (agora: number) => {
      // A inércia e a rotação não mudam a posição da seção.
      if (mudou) {
        mudou = false
        const { top, height } = el.getBoundingClientRect()
        posicao = { top, height, tela: window.innerHeight }
      }
      if (!posicao) { pedido = 0; return }
      const segue = atual.current(antes ? Math.min(60, agora - antes) : 16, posicao)
      antes = agora
      pedido = segue ? requestAnimationFrame(passo) : 0
      if (!segue) antes = 0
    }
    const acorda = () => { if (!pedido) pedido = requestAnimationFrame(passo) }
    chama.current = acorda
    const parar = primeiraPosicao(el, (r, tela) => {
      posicao = { top: r.top, height: r.height, tela: tela.height }
      acorda()
    })
    const atualizar = () => { parar(); mudou = true; acorda() }
    window.addEventListener('scroll', atualizar, { passive: true, capture: true })
    window.addEventListener('resize', atualizar)
    return () => {
      parar()
      chama.current = () => {}
      cancelAnimationFrame(pedido)
      window.removeEventListener('scroll', atualizar, true)
      window.removeEventListener('resize', atualizar)
    }
  }, [ativo, secao])
  return chama
}
