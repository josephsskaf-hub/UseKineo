'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FILEIRAS_ZERO, PAREDE_ZERO, capaDaParede, trechoDaParede } from '@/lib/home/homeZeroParede'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import type { ShowcaseExample } from '@/lib/home/twoDoorsShowcase'
import { andou, celular, useEmCena, useMovimento, useQuadros } from './emCena'

const PASSO = 9.6 // graus entre dois filmes
const VOLTA = PASSO * 10

/** O trecho curto de um filme. `grande` é a versão larga, para o plano que mostra um filme só; `capa` e `filme` servem a quem tem arquivo próprio. */
export function Trecho({ id, toca, parado = false, grande = false, capa = capaDaParede(id, grande), filme = trechoDaParede(id, grande) }: { id: string; toca: boolean; parado?: boolean; grande?: boolean; capa?: string; filme?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    if (toca && !parado) void video.current?.play().catch(() => {})
    else video.current?.pause()
    if (!toca) setVisto(false)
  }, [toca, parado])
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura leve e local */}
    <img src={capa} alt="" loading="lazy" decoding="async" draggable={false} />
    {toca && <video ref={video} className={visto ? 'visto' : ''} src={filme} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" onPlaying={() => setVisto(true)} />}
  </>
}

// Um cilindro visto por dentro, só com CSS: cada fileira gira inteira, com um transform por quadro.
export default function Parede({ play, action }: {
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  action: (item: ShowcaseExample) => ReactNode
}) {
  const t = useTextoZero()
  const secao = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const chegando = useEmCena(secao, '70% 0px')
  const naTela = useEmCena(secao)
  const movimento = useMovimento()
  const [montada, setMontada] = useState(false)
  const [centro, setCentro] = useState(FILEIRAS_ZERO[1][4])
  const [tocando, setTocando] = useState<readonly string[]>([])
  const g = useRef({ giro: 0, vel: 0, rola: 0, dedo: null as number | null, andou: 0, conta: 0 })
  useEffect(() => { if (chegando) setMontada(true) }, [chegando])

  const angulo = (fileira: number) => (g.current.giro + g.current.rola * 34) * (fileira === 1 ? -1 : .72)

  function escolhe() {
    const vistos = FILEIRAS_ZERO.flatMap((ids, f) => ids.map((id, i) => {
      const a = i * PASSO + angulo(f)
      return { id, f, d: Math.abs(a - Math.round(a / VOLTA) * VOLTA) }
    })).sort((a, b) => a.d - b.d)
    setCentro(vistos.find(v => v.f === 1)!.id)
    const maximo = !movimento ? 0 : celular() ? 2 : 6
    const lado = celular() ? 9 : 26
    const novos = [...vistos.filter(v => v.f === 1), ...vistos.filter(v => v.f !== 1)].filter(v => v.d < lado).slice(0, maximo).map(v => v.id)
    // Quem já toca e continua à vista segue tocando: trocar de vídeo a cada passo custaria mais do que mostra.
    const seguem = tocando.filter(id => vistos.some(v => v.id === id && v.d < lado * 1.25))
    const lista = [...seguem, ...novos.filter(id => !seguem.includes(id))].slice(0, maximo)
    if (lista.length !== tocando.length || lista.some(id => !tocando.includes(id))) setTocando(lista)
  }

  const acorda = useQuadros(montada && naTela, dt => {
    const s = secao.current, p = palco.current, e = g.current
    if (!s || !p) return false
    // Metade do que a câmera vê, mais um filme de folga.
    const aberto = celular() ? 24 : 46
    const alvo = andou(s)
    e.rola += (alvo - e.rola) * (1 - Math.exp(-dt / 90))
    if (e.dedo === null) { e.vel += ((movimento ? .0011 : 0) - e.vel) * .04; e.giro += e.vel * dt }
    ;[...p.children].forEach((fila, f) => {
      const a = angulo(f)
      ;(fila as HTMLElement).style.transform = `rotateY(${-a}deg)`
      ;[...fila.children].forEach((filme, i) => {
        const volta = Math.round((i * PASSO + a) / VOLTA), el = filme as HTMLElement
        const longe = Math.abs(i * PASSO + a - volta * VOLTA) > aberto
        if (el.hasAttribute('data-longe') !== longe) el.toggleAttribute('data-longe', longe)
        if (el.dataset.volta !== String(volta)) { el.dataset.volta = String(volta); el.style.setProperty('--a', `${-(i * PASSO - volta * VOLTA)}deg`) }
      })
    })
    const segue = movimento || Math.abs(alvo - e.rola) > .0005 || e.dedo !== null || Math.abs(e.vel) > .0001
    // Antes de dormir a parede confere quem ficou no centro: o nome e o botão são sempre os do filme que está ali.
    if (!segue || (e.conta += dt) > 420) { e.conta = 0; escolhe() }
    return segue
  })
  useEffect(() => { acorda.current() }, [acorda, movimento])
  useEffect(() => { if (!naTela) setTocando([]) }, [naTela])

  const item = PAREDE_ZERO[centro]
  return <section ref={secao} id="samples" className="hz-parede" aria-labelledby="hz-parede-titulo">
    <div className="hz-preso" onPointerDown={e => { g.current.dedo = e.clientX; g.current.andou = 0; g.current.vel = 0; acorda.current() }}
      onPointerMove={e => {
        const s = g.current
        if (s.dedo === null) return
        const d = e.clientX - s.dedo
        s.dedo = e.clientX; s.andou += Math.abs(d); s.vel = d / window.innerWidth * 3.4; s.giro += d / window.innerWidth * (celular() ? 30 : 62)
      }}
      onPointerUp={() => { g.current.dedo = null }} onPointerCancel={() => { g.current.dedo = null }} onPointerLeave={() => { g.current.dedo = null }}>
      <div className="hz-cilindro"><div ref={palco} className="hz-palco">
        {montada && FILEIRAS_ZERO.map((ids, f) => <div className="hz-fila" key={f}>
          {ids.map((id, i) => <button type="button" key={id} className="hz-filme" data-id={id} style={{ '--a': `${-(i * PASSO - Math.round(i / 10) * VOLTA)}deg` } as CSSProperties}
            aria-label={t('Watch') + ' · ' + PAREDE_ZERO[id].title}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) { const a = i * PASSO + angulo(f); g.current.giro -= (a - Math.round(a / VOLTA) * VOLTA) / (f === 1 ? -1 : .72); acorda.current() } }}
            onClick={e => { if (g.current.andou < 8) play(PAREDE_ZERO[id], 20 + f * 10 + i, e.currentTarget) }}>
            <Trecho id={id} toca={naTela && tocando.includes(id)} />
          </button>)}
        </div>)}
      </div></div>
      <div className="hz-nomes">
        <h2 id="hz-parede-titulo">{t('Made with Kineo')}</h2>
        <p>{item.title}</p>
        {action(item)}
      </div>
    </div>
  </section>
}
