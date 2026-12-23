'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useMovimento } from '@/components/homeZero/emCena'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'

/**
 * Qual carta da grade está tocando: no máximo uma. No computador é a que está sob o ponteiro ou com o foco do teclado;
 * no celular, a que está no meio da tela quando a rolagem para. Com movimento reduzido ou economia de dados, nenhuma.
 */
export function useCartaViva(grade: RefObject<HTMLElement>, cartas: string, livre: boolean) {
  const move = useMovimento() && livre
  const [viva, setViva] = useState<string | null>(null)
  useEffect(() => {
    const el = grade.current
    if (!move) { setViva(null); return }
    if (!el || typeof IntersectionObserver !== 'function' || window.matchMedia('(hover: hover)').matches) return
    const noMeio = new Set<string>()
    let espera: ReturnType<typeof setTimeout> | undefined
    const itens = Array.from(el.querySelectorAll<HTMLElement>('[data-carta]'))
    const olho = new IntersectionObserver(vistas => {
      for (const v of vistas) {
        const id = (v.target as HTMLElement).dataset.carta!
        if (v.isIntersecting) noMeio.add(id)
        else noMeio.delete(id)
      }
      clearTimeout(espera)
      espera = setTimeout(() => setViva(itens.find(i => noMeio.has(i.dataset.carta!))?.dataset.carta ?? null), 260)
    }, { rootMargin: '-46% 0px -46% 0px' })
    itens.forEach(i => olho.observe(i))
    return () => { clearTimeout(espera); olho.disconnect() }
  }, [grade, cartas, move])
  const acende = useCallback((id: string) => setViva(id), [])
  const apaga = useCallback((id: string) => setViva(v => v === id ? null : v), [])
  return { viva: move ? viva : null, acende, apaga }
}

/** A imagem da carta. O vídeo só nasce quando ela toca. Filme sem capa mostra o primeiro quadro, e só quando chega perto da tela. */
export function CartaMidia({ src, capa, viva, aoAcabar }: { src: string | null; capa: string | null; viva: boolean; aoAcabar?: () => void }) {
  const caixa = useRef<HTMLSpanElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [perto, setPerto] = useState(false)
  useEffect(() => {
    const el = caixa.current
    if (capa || perto || !el) return
    if (typeof IntersectionObserver !== 'function') { setPerto(true); return }
    const olho = new IntersectionObserver(([e]) => { if (e.isIntersecting) setPerto(true) }, { rootMargin: '300px 0px' })
    olho.observe(el)
    return () => olho.disconnect()
  }, [capa, perto])
  const monta = Boolean(src) && (viva || (!capa && perto))
  useEffect(() => {
    const v = video.current
    if (!monta || !v) return
    if (viva) void v.play().catch(() => { /* fica a imagem */ })
    else v.pause()
  }, [monta, viva])
  return <span ref={caixa} className="la-midia">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {capa && <img src={capa} alt="" loading="lazy" decoding="async" />}
    {monta && <video ref={video} src={comPrimeiroQuadro(src!)} poster={capa ?? undefined} muted loop={!aoAcabar} onEnded={aoAcabar} playsInline preload={capa ? 'auto' : 'metadata'} aria-hidden="true" tabIndex={-1} />}
  </span>
}

/** O formato do filme sai da capa, que já está na tela; sem capa, vale o que o próprio vídeo disser ao abrir. */
export type Formato = 'pe' | 'deitado' | 'quadrado'
export const formatoDe = (w: number, h: number): Formato => !w || !h ? 'pe' : w > h * 1.15 ? 'deitado' : w > h * .87 ? 'quadrado' : 'pe'
export function useFormato(id: string | undefined, capa: string | null | undefined) {
  const [lido, setLido] = useState<{ id: string; formato: Formato }>()
  useEffect(() => {
    if (!id || !capa) return
    let vale = true
    const img = new Image()
    img.onload = () => { if (vale) setLido({ id, formato: formatoDe(img.naturalWidth, img.naturalHeight) }) }
    img.src = capa
    return () => { vale = false }
  }, [id, capa])
  const medir = (v: HTMLVideoElement) => { if (id && v.videoWidth) setLido({ id, formato: formatoDe(v.videoWidth, v.videoHeight) }) }
  return { formato: lido && lido.id === id ? lido.formato : 'pe' as Formato, medir }
}
