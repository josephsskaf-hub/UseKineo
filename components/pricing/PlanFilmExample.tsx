'use client'

import { useEffect, useRef, useState } from 'react'
import { useCreditosDosPlanos, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { contaDeFilmes } from '@/lib/contaDeFilmes'
import { useNaLingua } from '@/components/NaLingua'
import './planFilmExample.css'

type Tier = 'starter' | 'basic' | 'pro'
const EXAMPLES: Record<Tier, { name: string; asset: string }> = {
  starter: { name: 'The Door on Mars', asset: 'home-card-novo-film_mars_door' },
  basic: { name: 'Diver at a Lost Shipwreck', asset: 'home-card-novo-film_shipwreck' },
  pro: { name: 'Pompeii', asset: 'home-card-novo-film_pompeii' },
}

export function PlanStandardFilmCount({ tier }: { tier: Tier }) {
  const count = contaDeFilmes(useCreditosDosPlanos()[tier], useRegraDaCompra()).padrao60
  const naLingua = useNaLingua()
  return naLingua(<p className="plan-standard-films"><strong>{count}</strong> standard {count === 1 ? 'film' : 'films'} per month · 60 s</p>)
}

export default function PlanFilmExample({ tier }: { tier: Tier }) {
  const { name, asset } = EXAMPLES[tier]
  const poster = `/posters/${asset}.webp`
  const src = `/previews/${asset}.mp4`
  const frame = useRef<HTMLDivElement>(null)
  const clip = useRef<HTMLVideoElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [visible, setVisible] = useState(false)
  const [automatic, setAutomatic] = useState(false)
  const [manual, setManual] = useState<boolean | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection
    let inView = !('IntersectionObserver' in window)
    const sync = () => {
      setVisible(inView && !document.hidden)
      setAutomatic(!motion.matches && !connection?.saveData && 'IntersectionObserver' in window)
    }
    const observer = inView ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.25
      sync()
    }, { threshold: [0, 0.25] })
    if (frame.current) observer?.observe(frame.current)
    const updateMotion = () => {
      if (motion.matches) setManual(null)
      sync()
    }
    motion.addEventListener?.('change', updateMotion)
    connection?.addEventListener?.('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener?.('change', updateMotion)
      connection?.removeEventListener?.('change', sync)
    }
  }, [])

  useEffect(() => {
    if (expanded) dialog.current?.showModal()
  }, [expanded])

  const naLingua = useNaLingua()
  const run = visible && !expanded && (manual ?? automatic)
  useEffect(() => {
    const video = clip.current
    if (!video) { setPlaying(false); return }
    if (!run) { video.pause(); return }
    let active = true
    video.muted = true
    video.play().catch(() => { if (active) setManual(false) })
    return () => { active = false; video.pause() }
  }, [run])

  return naLingua(<div className="plan-film-example" ref={frame} onClick={event => event.stopPropagation()}>
    <figure>
      <button type="button" className="pf-screen" onClick={() => {
        setExpanded(true)
      }} aria-label={`Play example: ${name}`} aria-haspopup="dialog">
        {run || manual !== null
          ? <video ref={clip} muted loop playsInline preload="none" poster={poster} src={src}
              onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-hidden="true" />
          : <img src={poster} alt="" width={320} height={180} loading="lazy" />}
        <span>{name}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6" /></svg>
      </button>
      {(automatic || manual !== null) && <button type="button" className="pf-toggle"
        aria-label={`${playing ? 'Pause' : 'Play'} preview: ${name}`} onClick={() => setManual(!playing)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3v18l15-9z'} /></svg>
      </button>}
    </figure>
    {expanded && <dialog ref={dialog} aria-label={name} onClose={() => setExpanded(false)}>
      <button type="button" aria-label="Close preview" onClick={() => dialog.current?.close()}>×</button>
      <video controls autoPlay muted loop playsInline aria-label={name} poster={poster} src={src} />
    </dialog>}
  </div>)
}
