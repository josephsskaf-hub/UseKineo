'use client'

// KINEO-AUTOLOOP-0112 [Gemini 12E Sprint 3 + doc "11 · Vídeo em todas as telas", dono 01/12: "quero todos os vídeos mexendo"] —
// o componente ÚNICO de vídeo que toca sozinho. Regra leve do Gemini:
// - mudo, em laço, sem controles, playsInline; WebM antes de MP4; preload 'metadata' só quando priority, senão 'none';
// - toca só quando 35% do cartão está na tela; no máximo 4 tocando ao mesmo tempo no computador (>= 768 px) e 2 no celular;
// - prefers-reduced-motion ou saveData: só a imagem do pôster, nenhum vídeo baixado;
// - o pôster fica por baixo e o vídeo entra com fade no onPlaying (sem flash preto), object-fit cover, foco em center 20%.
import { useEffect, useRef, useState } from 'react'

export const AUTOLOOP_MAX_DESKTOP = 4
export const AUTOLOOP_MAX_MOBILE = 2
export const AUTOLOOP_THRESHOLD = 0.35

type Vaga = { el: HTMLVideoElement; visivel: boolean }
const vagas = new Set<Vaga>()

function limite(): number {
  if (typeof window === 'undefined') return AUTOLOOP_MAX_MOBILE
  return window.matchMedia('(min-width: 768px)').matches ? AUTOLOOP_MAX_DESKTOP : AUTOLOOP_MAX_MOBILE
}

function tocando(): number {
  let n = 0
  vagas.forEach((v) => { if (!v.el.paused) n++ })
  return n
}

// Dá a vez aos vídeos visíveis e parados, até o limite do aparelho.
function redistribuir() {
  const max = limite()
  vagas.forEach((v) => {
    if (!v.visivel && !v.el.paused) v.el.pause()
  })
  vagas.forEach((v) => {
    if (v.visivel && v.el.paused && tocando() < max) void v.el.play().catch(() => {})
  })
}

export function semMovimento(): boolean {
  if (typeof window === 'undefined') return true
  const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || conexao?.saveData === true
}

export default function AutoLoopVideo({ poster, webm, mp4, priority = false, alt = '', className }: {
  poster: string
  webm?: string
  mp4: string
  priority?: boolean
  alt?: string
  className?: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [mexe, setMexe] = useState(false)
  const [rodando, setRodando] = useState(false)

  useEffect(() => { setMexe(!semMovimento()) }, [])

  useEffect(() => {
    const el = ref.current
    if (!mexe || !el) return
    const vaga: Vaga = { el, visivel: false }
    vagas.add(vaga)
    const io = new IntersectionObserver(([e]) => {
      vaga.visivel = e.isIntersecting && e.intersectionRatio >= AUTOLOOP_THRESHOLD
      redistribuir()
    }, { threshold: [0, AUTOLOOP_THRESHOLD] })
    io.observe(el)
    return () => { io.disconnect(); el.pause(); vagas.delete(vaga); redistribuir() }
  }, [mexe])

  return (
    <span className={className} data-auto-loop="" style={{ position: 'relative', display: 'block' }}>
      <img src={poster} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" />
      {mexe && (
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload={priority ? 'metadata' : 'none'}
          poster={poster}
          aria-hidden="true"
          onPlaying={() => setRodando(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%', opacity: rodando ? 1 : 0, transition: 'opacity .35s ease', borderRadius: 'inherit' }}
        >
          {webm ? <source src={webm} type="video/webm" /> : null}
          <source src={mp4} type="video/mp4" />
        </video>
      )}
    </span>
  )
}
