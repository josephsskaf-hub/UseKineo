'use client'

import { useEffect, useRef, useState } from 'react'
import { ANDARES_DO_NAVIO, NAVIO, NAVIO_VIVO } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { andou, celular, limita, useEmCena, useMovimento, useQuadros, vao } from './emCena'

const PASSOS = [
  ['Type a topic', 'One line, or paste your own script.'],
  ['Kineo builds it', 'Script, voiceover, footage and captions.'],
  ['Download & post', 'Ready for YouTube, TikTok and Reels.'],
] as const
const ONDAS = Array.from({ length: 34 }, (_, i) => Math.round(14 + 86 * Math.abs(Math.sin(i * .7) * Math.sin(i * .23 + 1) + .25 * Math.sin(i * 1.9))))
const IDEIA = 'Inside a ship as big as a city.'

// O filme pronto se abre em andares e volta a ser um filme. Um transform por peça, sem 3D em JavaScript.
export default function Passos() {
  const t = useTextoZero()
  const secao = useRef<HTMLElement>(null)
  const mesa = useRef<HTMLDivElement>(null)
  const lista = useRef<HTMLOListElement>(null)
  const perto = useEmCena(secao, '20% 0px')
  const movimento = useMovimento()
  const p = useRef({ entra: 0, anda: 0 })
  // 0: parado · 1: o filme pronto começa a chegar · 2: a carta está de pé e o filme toca.
  const [filme, setFilme] = useState<0 | 1 | 2>(0)
  const video = useRef<HTMLVideoElement>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (filme === 2 && perto) void v.play().catch(() => {})
    else { v.pause(); setVisto(false) }
  }, [filme, perto])
  const ideia = t(IDEIA)
  const legenda = ideia.replace(/[.!?]/g, '').toUpperCase().split(' ')
  const meio = Math.ceil(legenda.length / 2)

  const altura = useRef(0)
  useEffect(() => {
    if (!perto || !movimento || !mesa.current || typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(([entry]) => {
      altura.current = Math.round(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height)
      acorda.current()
    })
    observer.observe(mesa.current)
    return () => observer.disconnect()
  }, [perto, movimento])

  const acorda = useQuadros(secao, perto && movimento, (dt, posicao) => {
    const s = secao.current, m = mesa.current, l = lista.current
    if (!s || !m || !l) return false
    const k = 1 - Math.exp(-dt / 90), alvoE = limita(1 - posicao.top / posicao.tela), alvoA = andou(posicao)
    p.current.entra += (alvoE - p.current.entra) * k
    p.current.anda += (alvoA - p.current.anda) * k
    const { entra, anda } = p.current, h = altura.current
    setFilme(antes => anda > .87 ? 2 : anda > .42 || antes ? 1 : 0)
    const abre = vao(anda, .2, .46) * (1 - vao(anda, .66, .86)), inclina = vao(entra, .3, 1) * (1 - vao(anda, .68, .9))
    m.style.transform = `translateY(${(1 - vao(entra, .1, 1)) * 34 + abre * (celular() ? 9 : 5)}%) rotateX(${inclina * 38}deg) rotateZ(${inclina * -24}deg) scale(${1 - inclina * .1 - abre * .05})`
    for (const peca of m.querySelectorAll<HTMLElement>('[data-sobe]')) peca.style.transform = `translateZ(${Number(peca.dataset.sobe) * h * abre + (peca.dataset.peca ? 5 : 1)}px)`
    const peca = (nome: string) => m.querySelector<HTMLElement>(`[data-peca="${nome}"]`)!
    peca('luz').style.opacity = String(abre * .68)
    peca('voz').style.opacity = String(limita(abre * 3 - 1.4))
    peca('legenda').style.opacity = String(Math.max(limita(abre * 3 - 1.4), vao(anda, .78, .92)))
    const some = vao(anda, .16, .3)
    peca('ideia').style.opacity = String(1 - some)
    peca('ideia').style.transform = `translateZ(${2 + some * h * .3 + (1 - vao(entra, .4, 1)) * h * .4}px)`
    const textos = [vao(entra, .5, .82) * (1 - vao(anda, .22, .27)), vao(anda, .25, .31) * (1 - vao(anda, .68, .73)), vao(anda, .71, .78)]
    ;[...l.children].forEach((li, i) => {
      const e = li as HTMLElement
      e.style.opacity = String(textos[i])
      e.style.transform = `translateY(${(1 - textos[i]) * 40 * (anda > [.14, .5, 1][i] ? -1 : 1)}px)`
    })
    return Math.abs(alvoE - entra) + Math.abs(alvoA - anda) > .0005
  })

  // Quem liga a redução de movimento no meio do caminho vê os três passos: nada do que a cena escreveu fica para trás.
  useEffect(() => {
    const m = mesa.current, l = lista.current
    if (movimento || !m || !l) return
    p.current = { entra: 0, anda: 0 }
    setFilme(0)
    for (const el of [m, ...m.querySelectorAll<HTMLElement>('[data-peca],[data-sobe]'), ...l.children] as HTMLElement[]) {
      el.style.removeProperty('opacity')
      el.style.removeProperty('transform')
    }
  }, [movimento])

  return <section id="how" ref={secao} className="hz-passos" data-vivo={movimento ? '' : undefined}>
    <div id="how-it-works" className="hz-preso">
      <h2 className="hz-leitor">{t('From idea to posted Short in 3 steps.')}</h2>
      <div className="hz-mesa" aria-hidden="true">
        <div ref={mesa} className="hz-navio">
          {/* eslint-disable-next-line @next/next/no-img-element -- a mesma imagem forma o filme e os seis andares */}
          <img src={NAVIO} width={720} height={1280} alt="" loading="lazy" decoding="async" />
          <b data-peca="luz" />
          {filme > 0 && <video ref={video} className={visto ? 'visto' : ''} src={NAVIO_VIVO} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setVisto(true)} />}
          {perto && movimento && ANDARES_DO_NAVIO.map(([sobe, corte]) => <div key={sobe} className="hz-andar" data-sobe={sobe}><i style={{ clipPath: corte }} /></div>)}
          <div className="hz-voz" data-peca="voz" data-sobe=".42">{ONDAS.map((alto, i) => <i key={i} style={{ height: alto + '%' }} />)}</div>
          <p className="hz-legenda" data-peca="legenda" data-sobe=".1">{legenda.slice(0, meio).join(' ')} <em>{legenda.slice(meio).join(' ')}</em></p>
          <div className="hz-papel" data-peca="ideia"><small>{t('Your idea')}</small>{ideia}</div>
        </div>
      </div>
      <ol ref={lista} role="list">
        {PASSOS.map(([titulo, texto]) => <li key={titulo}><h3>{t(titulo)}</h3><p>{t(texto)}</p></li>)}
      </ol>
    </div>
  </section>
}
