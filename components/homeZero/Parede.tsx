'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FILEIRAS_ZERO, PAREDE_ZERO, capaDaParede, trechoDaParede } from '@/lib/home/homeZeroParede'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import type { ShowcaseExample } from '@/lib/home/twoDoorsShowcase'
import { andou, celular, useEmCena, useMovimento, useQuadros } from './emCena'

const PASSO = 9.6 // graus entre dois filmes
const VOLTA = PASSO * 10

/** O trecho curto de um filme. `grande` é a versão larga, para o plano que mostra um filme só; `capa` e `filme` servem a quem tem arquivo próprio. */
export function Trecho({ id, toca, parado = false, grande = false, capa = capaDaParede(id, grande), filme = trechoDaParede(id, grande), capas, tamanhos, logo = false }: { id: string; toca: boolean; parado?: boolean; grande?: boolean; capa?: string; filme?: string; /** A mesma capa em outras larguras e o espaço que ela ocupa. */ capas?: string; tamanhos?: string; /** Está na primeira tela: a capa não espera a rolagem. */ logo?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    if (toca && !parado) void video.current?.play().catch(() => {})
    else video.current?.pause()
    if (!toca) setVisto(false)
  }, [toca, parado])
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura leve e local */}
    <img src={capa} srcSet={capas} sizes={capas && tamanhos} width={grande ? 1280 : 720} height={grande ? 720 : 1280} alt="" loading={logo ? 'eager' : 'lazy'} fetchPriority={logo ? 'high' : undefined} decoding="async" draggable={false} />
    {toca && <video ref={video} className={visto ? 'visto' : ''} src={filme} width={grande ? 1280 : 720} height={grande ? 720 : 1280} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" onPlaying={() => setVisto(true)} />}
  </>
}

export type Midia = { capa: string; filme: string; capas?: string; tamanhos?: string }
const daHome = (id: string): Midia => ({ capa: capaDaParede(id), filme: trechoDaParede(id) })

/** Um cilindro visto por dentro, só com CSS: cada fileira gira inteira, com um transform por quadro.
 *  Sem `filmes`, `fileiras` e `midia`, mostra os filmes da home. `abertura` é a parede no alto da página: já vem montada
 *  do servidor, leva o título principal e entra girando. */
export default function Parede({ play, action, filmes = PAREDE_ZERO, fileiras = FILEIRAS_ZERO, midia = daHome, abertura = false, texto, pausa = false }: {
  filmes?: Readonly<Record<string, ShowcaseExample>>
  fileiras?: readonly (readonly string[])[]
  midia?: (id: string) => Midia
  abertura?: boolean
  /** Os textos da página que a usa, quando ela tem filmes que a home não tem. */
  texto?: (en: string) => string
  /** Um filme aberto por cima: a parede espera. */
  pausa?: boolean
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  action: (item: ShowcaseExample) => ReactNode
}) {
  const daCasa = useTextoZero(), t = texto ?? daCasa
  const secao = useRef<HTMLElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const chegando = useEmCena(secao, '70% 0px')
  const naTela = useEmCena(secao, abertura ? '-2px 0px' : '0px') && !pausa
  const movimento = useMovimento()
  const [montada, setMontada] = useState(abertura)
  const [centro, setCentro] = useState(fileiras[1][abertura ? 0 : 4])
  const [tocando, setTocando] = useState<readonly string[]>([])
  const g = useRef({ giro: 0, vel: abertura ? .03 : 0, rola: 0, dedo: null as number | null, andou: 0, conta: 0 })
  useEffect(() => { if (chegando) setMontada(true) }, [chegando])

  const angulo = (fileira: number) => (g.current.giro + g.current.rola * 34) * (fileira === 1 ? -1 : .72)

  function escolhe() {
    const vistos = fileiras.flatMap((ids, f) => ids.map((id, i) => {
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

  const acorda = useQuadros(secao, montada && naTela, (dt, posicao) => {
    const s = secao.current, p = palco.current, e = g.current
    if (!s || !p) return false
    // Metade do que a câmera vê, mais um filme de folga.
    const aberto = celular() ? 24 : 46
    const alvo = andou(posicao)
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

  const item = filmes[centro]
  const Titulo = abertura ? 'h1' : 'h2'
  const inicio = (i: number) => i * PASSO - Math.round(i / 10) * VOLTA
  return <section ref={secao} id="samples" className="hz-parede" data-abertura={abertura ? '' : undefined} aria-labelledby="hz-parede-titulo">
    <div className="hz-preso" onPointerDown={e => { g.current.dedo = e.clientX; g.current.andou = 0; g.current.vel = 0; acorda.current() }}
      onPointerMove={e => {
        const s = g.current
        if (s.dedo === null) return
        const d = e.clientX - s.dedo
        s.dedo = e.clientX; s.andou += Math.abs(d); s.vel = d / window.innerWidth * 3.4; s.giro += d / window.innerWidth * (celular() ? 30 : 62)
      }}
      onPointerUp={() => { g.current.dedo = null }} onPointerCancel={() => { g.current.dedo = null }} onPointerLeave={() => { g.current.dedo = null }}>
      <div className="hz-cilindro"><div ref={palco} className="hz-palco">
        {montada && fileiras.map((ids, f) => <div className="hz-fila" key={f}>
          {ids.map((id, i) => <button type="button" key={id} className="hz-filme" data-id={id} style={{ '--a': `${-inicio(i)}deg` } as CSSProperties} data-longe={abertura && Math.abs(inicio(i)) > 46 ? '' : undefined}
            aria-label={t('Watch') + ' · ' + (texto?.(filmes[id].title) ?? filmes[id].title)}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) { const a = i * PASSO + angulo(f); g.current.giro -= (a - Math.round(a / VOLTA) * VOLTA) / (f === 1 ? -1 : .72); acorda.current() } }}
            onClick={e => { if (g.current.andou < 8) play(filmes[id], 20 + f * 10 + i, e.currentTarget) }}>
            <Trecho id={id} toca={naTela && tocando.includes(id)} {...midia(id)} logo={abertura && f === 1 && i === 0} />
          </button>)}
        </div>)}
      </div></div>
      <div className="hz-nomes">
        <Titulo id="hz-parede-titulo">{t('Made with Kineo')}</Titulo>
        <p>{texto?.(item.title) ?? item.title}</p>
        {action(item)}
      </div>
    </div>
  </section>
}
