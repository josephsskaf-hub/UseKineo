'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { capaZero, cenaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { celular, limita, useEmCena, useMovimento, useQuadros } from './emCena'

const CENA = cenaZero('estacao')!

/** A última cena da home: o trem espera, a porta está aberta. A carta cresce até encher a tela enquanto a pessoa desce.
 *  Sem JavaScript, ou com menos movimento, é a capa parada em tela cheia. `criar` é o mesmo Create da barra. */
export default function Fim({ criar }: { criar: ReactNode }) {
  const t = useTextoZero()
  const secao = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const chegando = useEmCena(secao, '70% 0px')
  const naTela = useEmCena(secao)
  const movimento = useMovimento()
  const [fonte, setFonte] = useState('')
  const [virando, setVirando] = useState(false)
  useEffect(() => { if (chegando && movimento) setFonte(f => f || videoZero(CENA.nome, celular())) }, [chegando, movimento])
  useEffect(() => {
    if (naTela && movimento) void video.current?.play().catch(() => {})
    else video.current?.pause()
  }, [naTela, movimento, fonte])
  useQuadros(chegando && movimento, () => {
    const el = secao.current
    el?.style.setProperty('--abre', limita(1.08 - el.getBoundingClientRect().top / window.innerHeight).toFixed(4))
    return false
  })
  useEffect(() => { if (!movimento) secao.current?.style.removeProperty('--abre') }, [movimento])
  return <section ref={secao} className="hz-final" aria-labelledby="hz-final-titulo" style={{ '--foco': CENA.foco, '--foco-p': CENA.focoCelular } as CSSProperties}>
    <div className="hz-final-cena" aria-hidden="true">
      <picture>
        <source media="(max-width: 860px)" srcSet={capaZero(CENA.nome, true)} width={720} height={1160} />
        {/* eslint-disable-next-line @next/next/no-img-element -- a mesma capa da abertura, já em cache */}
        <img src={capaZero(CENA.nome)} width={1920} height={1080} alt="" loading="lazy" decoding="async" />
      </picture>
      {/* A capa é o primeiro quadro: o filme some no fim, a capa aparece e ele recomeça sem salto. */}
      {fonte && movimento && <video ref={video} src={fonte} muted playsInline preload="auto" data-vira={virando ? '' : undefined}
        onTimeUpdate={e => { const v = e.currentTarget; if (v.duration - v.currentTime < .9) setVirando(true) }}
        onEnded={e => { e.currentTarget.currentTime = 0; setVirando(false); void e.currentTarget.play().catch(() => {}) }} />}
    </div>
    <div className="hz-final-texto">
      <h2 id="hz-final-titulo">{t('The next film is yours.')}</h2>
      {criar}
    </div>
  </section>
}
