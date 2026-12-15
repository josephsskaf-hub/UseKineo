'use client'
import { useAccountCopy, useGuestReturn } from '@/components/auth/useGuestReturn'


// KINEO-LOGIN-QUADRO-0411 · KINEO-LOGIN-4-VIDEOS-0411 — a vitrine do quadro de entrada: 4 vídeos passando, com a barra de tempo e sem nome de motor.
import { useEffect, useRef, useState } from 'react'
import { VITRINE_ENTRADA as SLIDES, estadoDaBarra, proximoSlide } from '@/lib/authVitrine'

export default function AuthVitrine() {
  const { words } = useAccountCopy()
  const back = useGuestReturn()
  const [paused, pause] = useState(false)
  const [atual, setAtual] = useState(0)
  const [largo, setLargo] = useState(false)
  const [parado, setParado] = useState(false)
  const videos = useRef<Array<HTMLVideoElement | null>>([])

  // Só carrega vídeo em tela larga: no celular a vitrine não aparece e não deve gastar dados.
  useEffect(() => {
    const largura = window.matchMedia('(min-width: 768px)')
    const movimento = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ler = () => { setLargo(largura.matches); setParado(movimento.matches) }
    ler()
    largura.addEventListener('change', ler)
    movimento.addEventListener('change', ler)
    return () => { largura.removeEventListener('change', ler); movimento.removeEventListener('change', ler) }
  }, [])

  useEffect(() => {
    if (!largo || parado || paused) return
    const t = setTimeout(() => setAtual((i) => proximoSlide(i, SLIDES.length)), SLIDES[atual].ms)
    return () => clearTimeout(t)
  }, [atual, largo, parado, paused])

  // Só o vídeo da vez toca, sempre do início; os outros ficam parados.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return
      if (i === atual && !parado && !paused) {
        if (v.ended) v.currentTime = 0
        void v.play().catch(() => {})
      } else {
        v.pause()
        if (i !== atual && v.currentTime) v.currentTime = 0
      }
    })
  }, [atual, parado, largo, paused])

  useEffect(() => { if (back?.cartoon) setAtual(SLIDES.length - 1) }, [back?.cartoon])
  if (!largo) return null
  const seguinte = proximoSlide(atual, SLIDES.length)

  return (
    <div className="relative overflow-hidden" style={{ minHeight: 600, height: '100%', borderRadius: 16, background: '#0a0a0c' }}>
      <style>{'@keyframes kineoAuthBarra{from{transform:scaleX(0)}to{transform:scaleX(1)}}'}</style>
      {SLIDES.map((s, i) => (
        <video
          key={s.src}
          ref={(el) => { videos.current[i] = el }}
          src={s.src}
          poster={s.poster}
          muted
          playsInline
          preload={!parado && !paused && (i === atual || i === seguinte) ? 'auto' : 'none'}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: i === atual ? 1 : 0, transition: parado ? undefined : 'opacity .45s ease' }}
        />
      ))}
      <div className="auth-movie">
        <small>{words("made")}</small>
        <a href={back?.href ?? "/originals"}>{back ? words("back") : words("browse")} <span aria-hidden="true">→</span></a>
        <div className="auth-actions">
        {!parado && <button type="button" className="auth-motion" aria-label={paused ? words("play") : words("pause")} onClick={() => pause(p => !p)}>{paused ? "▶" : "Ⅱ"}</button>}
        <div role="tablist" aria-label={words("made")} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${SLIDES.length}, minmax(0, 1fr))` }}>
          {SLIDES.map((s, i) => {
            const barra = estadoDaBarra(i, atual)
            return (
              <button key={s.src} type="button" role="tab" aria-label={words('made') + ' · ' + (i + 1)} aria-selected={i === atual} onClick={() => setAtual(i)} className="text-left" style={{ background: 'transparent', border: 'none', padding: '8px 0', cursor: 'pointer', minWidth: 0 }}>
                <span className="block overflow-hidden" style={{ height: 3, borderRadius: 2, background: 'rgba(255,255,255,.24)' }}>
                  <span
                    key={barra === 'enchendo' ? `${i}-${atual}` : i}
                    className="block h-full"
                    style={{
                      background: '#fff',
                      transformOrigin: 'left',
                      transform: barra === 'vazia' ? 'scaleX(0)' : 'scaleX(1)',
                      animation: barra === 'enchendo' && !parado && !paused ? `kineoAuthBarra ${s.ms}ms linear forwards` : undefined,
                    }}
                  />
                </span>
              </button>
            )
          })}
        </div>
        </div>
      </div>
    </div>
  )
}
