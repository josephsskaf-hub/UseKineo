'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { celular, useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { useMenuSobreOFilme } from '@/components/homeZero/HomeZero'
import Parede, { Trecho } from '@/components/homeZero/Parede'
import { trackEvent } from '@/lib/analytics'
import { capaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { showcaseEditorHref, type ShowcaseExample } from '@/lib/home/twoDoorsShowcase'
import { capasDaVitrine, DESENHOS, FILEIRAS_DA_VITRINE, FILMES, ORIGINAIS, PAREDE_DA_VITRINE, type FilmeDaVitrine } from '@/lib/home/vitrineKineo'
import { useTextoDaVitrine } from '@/lib/home/useTextoDaVitrine'
import { GALERIA_CLICK_EVENT } from '@/lib/homeGaleria'
import './vitrine.css'

const PAGINA = '/made-with-kineo'
/** Dez filmes fecham as três primeiras fileiras (duas cartas são largas). */
const DE_CARA = 10
const TODOS: readonly FilmeDaVitrine[] = [...FILMES, ...ORIGINAIS, ...DESENHOS]
const PARTES = [['films', 'Films'], ['originals', 'Originals'], ['cartoons', 'Cartoons']] as const
const naParede = (id: string) => { const f = PAREDE_DA_VITRINE[id]; return { capa: f.poster, filme: f.trecho, capas: capasDaVitrine(f), tamanhos: '(max-width: 860px) 56vw, 17vw' } }

/** Quais cartas tocam: as que estão à vista, mais perto do meio da tela, até o limite do aparelho. A que está sob o ponteiro passa na frente. */
function useTocam(raiz: RefObject<HTMLElement>, limite: () => number, aberto: boolean) {
  const [tocam, setTocam] = useState<readonly string[]>([])
  const sobre = useRef<string | null>(null)
  const escolhe = useRef(() => {})
  const movimento = useMovimento()
  useEffect(() => {
    const el = raiz.current
    if (!el || !movimento || aberto || typeof IntersectionObserver !== 'function') { setTocam([]); return }
    const vistas = new Map<string, Element>()
    escolhe.current = () => {
      const meio = window.innerHeight / 2
      const perto = document.hidden ? [] : [...vistas].map(([id, c]) => { const r = c.getBoundingClientRect(); return { id, d: id === sobre.current ? -1 : Math.abs(r.top + r.height / 2 - meio) } }).sort((a, b) => a.d - b.d).map(v => v.id)
      const maximo = limite()
      setTocam(antes => {
        // Quem já toca e continua à vista segue tocando.
        const seguem = antes.filter(id => vistas.has(id))
        const lista = (sobre.current && vistas.has(sobre.current) ? [sobre.current, ...seguem.filter(id => id !== sobre.current)] : seguem).concat(perto.filter(id => !seguem.includes(id) && id !== sobre.current)).slice(0, maximo)
        const novas = document.hidden ? [] : lista
        return novas.length === antes.length && novas.every(id => antes.includes(id)) ? antes : novas
      })
    }
    const olho = new IntersectionObserver(mudou => {
      for (const m of mudou) { const id = (m.target as HTMLElement).dataset.id!; if (m.isIntersecting) vistas.set(id, m.target); else vistas.delete(id) }
      escolhe.current()
    }, { threshold: .55 })
    el.querySelectorAll('[data-id]').forEach(c => olho.observe(c))
    const aba = () => escolhe.current()
    document.addEventListener('visibilitychange', aba)
    return () => { olho.disconnect(); document.removeEventListener('visibilitychange', aba); escolhe.current = () => {} }
  }, [raiz, movimento, limite, aberto])
  return { tocam, aponta: (id: string | null) => { if (sobre.current !== id) { sobre.current = id; escolhe.current() } } }
}
const naGrade = () => (celular() ? 2 : 4)
const nosOriginais = () => (celular() ? 1 : 3)

export default function Vitrine({ signedIn }: { signedIn: boolean }) {
  const t = useTextoDaVitrine()
  const envio = useInterfaceLanguage(), tela = useInterfaceLanguage('avisos')
  const movimento = useMovimento()
  const raiz = useRef<HTMLDivElement>(null)
  const grade = useRef<HTMLDivElement>(null), palco = useRef<HTMLDivElement>(null), turma = useRef<HTMLDivElement>(null)
  const janela = useRef<HTMLDialogElement>(null), projetor = useRef<HTMLVideoElement>(null), botao = useRef<HTMLButtonElement | null>(null)
  const arrasta = useRef<{ x: number; y: number } | null>(null)
  const [tudo, setTudo] = useState(false)
  const [aberto, setAberto] = useState<FilmeDaVitrine | null>(null)
  const [telaPequena, setTelaPequena] = useState(false)
  useEffect(() => { setTelaPequena(celular()) }, [])
  useMenuSobreOFilme(raiz)
  const filmes = useTocam(grade, naGrade, Boolean(aberto)), originais = useTocam(palco, nosOriginais, Boolean(aberto)), desenhos = useTocam(turma, naGrade, Boolean(aberto))
  const originaisPerto = useEmCena(palco, '60% 0px')

  function abre(item: ShowcaseExample, quem: HTMLButtonElement | null) {
    const filme = TODOS.find(f => f.id === item.id)
    if (!filme || !janela.current) return
    if (quem) botao.current = quem
    setAberto(filme)
    if (!janela.current.open) { janela.current.showModal(); janela.current.focus() }
    void trackEvent('home_preview_opened', { clip_id: filme.id, card: filme.kind === 'film' ? 'films' : 'kids_cartoon', surface: 'made_with_kineo' }, PAGINA)
  }
  const vizinho = (passo: number) => { if (aberto) abre(TODOS[(TODOS.indexOf(aberto) + passo + TODOS.length) % TODOS.length], null) }
  useEffect(() => {
    const v = projetor.current
    if (!v || !aberto || (!movimento && !aberto.inteiro)) return
    void v.play().catch(() => { if (projetor.current === v) v.controls = true })
  }, [aberto, movimento])

  function acao(item: ShowcaseExample, classe: string) {
    // A ideia vai no idioma da tela. O hebraico só traduz a tela: ali o pedido segue em inglês, como em "More ideas".
    const ideia = item.idea && envio === tela ? t(item.idea) : item.idea
    return <Link href={showcaseEditorHref(item.kind, signedIn, { ...item, idea: ideia })} prefetch={false} className={classe} data-showcase-editor={item.kind}
      onClick={() => { void trackEvent(GALERIA_CLICK_EVENT, { kind: item.kind, id: item.id, surface: 'page', filter: 'all' }, PAGINA) }}>
      {item.kind === 'film' ? t('Use this idea') : t('Continue with {name}').replace('{name}', item.title)}
    </Link>
  }
  /** O nome da parte e, ao lado, o caminho para as outras duas. */
  function cabeca(parte: string) {
    return <div className="vt-cab">
      <h2 id={parte + '-titulo'}>{t(PARTES.find(p => p[0] === parte)![1])}</h2>
      {PARTES.filter(p => p[0] !== parte).map(([id, nome]) => <a key={id} href={'#' + id}>{t(nome)}</a>)}
    </div>
  }
  function carta(f: FilmeDaVitrine, toca: boolean, escondida = false) {
    return <button type="button" key={f.id} className={f.larga ? 'vt-carta vt-larga' : 'vt-carta'} data-id={f.id} hidden={escondida} aria-label={t('Watch') + ' · ' + t(f.title)} onClick={e => abre(f, e.currentTarget)}>
      <span className="vt-tela-carta" style={f.focus ? { '--foco': f.focus } as CSSProperties : undefined}>
        <Trecho id={f.id} toca={toca} capa={f.poster} filme={f.trecho} capas={capasDaVitrine(f)} tamanhos={f.larga ? '(max-width: 860px) 92vw, 47vw' : '(max-width: 860px) 45vw, 23vw'} />
      </span>
      <b>{t(f.title)}</b>
    </button>
  }
  const mira = (alvo: { aponta: (id: string | null) => void }) => ({
    onPointerOver: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') alvo.aponta((e.target as Element).closest<HTMLElement>('[data-id]')?.dataset.id ?? null) },
    onPointerLeave: () => alvo.aponta(null),
  })

  return <div ref={raiz} className="hz vt">
    <Parede abertura texto={t} pausa={Boolean(aberto)} filmes={PAREDE_DA_VITRINE} fileiras={FILEIRAS_DA_VITRINE} midia={naParede} play={(item, _, quem) => abre(item, quem)} action={item => acao(item, 'hz-vidro')} />

    <section id="films" className="vt-parte" aria-labelledby="films-titulo">
      {cabeca('films')}
      <div ref={grade} className="vt-grade" {...mira(filmes)}>{FILMES.map((f, i) => carta(f, filmes.tocam.includes(f.id), !tudo && i >= DE_CARA))}</div>
      {!tudo && <button type="button" className="hz-vidro vt-mais" onClick={() => {
        setTudo(true)
        requestAnimationFrame(() => grade.current?.querySelectorAll<HTMLElement>('.vt-carta')[DE_CARA]?.focus({ preventScroll: true }))
      }}>{t('All films')}</button>}
    </section>

    <section id="originals" className="vt-parte vt-originais" aria-labelledby="originals-titulo">
      {cabeca('originals')}
      <div ref={palco} className="vt-tres" {...mira(originais)}>{ORIGINAIS.map(f => <button type="button" key={f.id} className="vt-original" data-id={f.id} style={{ '--foco': f.focus } as CSSProperties}
        aria-label={t('Watch') + ' · ' + f.title} onClick={e => abre(f, e.currentTarget)}>
        <Trecho id={f.id} toca={originais.tocam.includes(f.id)} capa={originaisPerto || !telaPequena ? capaZero(f.id, telaPequena) : ''} filme={videoZero(f.id, telaPequena)} />
        <b>{f.title}</b><span>{t(f.idea!)}</span>
      </button>)}</div>
    </section>

    <section id="cartoons" className="vt-parte" aria-labelledby="cartoons-titulo">
      {cabeca('cartoons')}
      <div ref={turma} className="vt-grade" {...mira(desenhos)}>
        {DESENHOS.map(f => carta(f, desenhos.tocam.includes(f.id)))}
        <Link href={showcaseEditorHref('cartoon', signedIn)} prefetch={false} className="vt-convite" data-showcase-editor="cartoon"
          onClick={() => { void trackEvent(GALERIA_CLICK_EVENT, { kind: 'cartoon', id: null, surface: 'page', filter: 'all' }, PAGINA) }}>{t('Make a cartoon')}</Link>
      </div>
    </section>

    <dialog ref={janela} tabIndex={-1} className={aberto?.larga ? 'vt-cinema vt-cheio' : 'vt-cinema'} aria-labelledby="vt-nome" onClose={() => { if (janela.current?.open) return; setAberto(null); botao.current?.focus({ preventScroll: true }) }}
      onKeyDown={e => { if ((e.target as Element).tagName !== 'VIDEO' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); vizinho((e.key === 'ArrowRight') === (document.documentElement.dir !== 'rtl') ? 1 : -1) } }}
      onTouchStart={e => { arrasta.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
      onTouchEnd={e => {
        const de = arrasta.current; arrasta.current = null
        if (!de || (projetor.current?.controls && e.target === projetor.current)) return
        const x = e.changedTouches[0].clientX - de.x, y = e.changedTouches[0].clientY - de.y
        if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.6) vizinho(x < 0 ? 1 : -1)
      }}>
      {aberto && <>
        {/* eslint-disable-next-line @next/next/no-img-element -- a mesma capa, desfocada, enche a tela atrás do filme */}
        {!aberto.larga && <img className="vt-fundo" src={aberto.poster} alt="" aria-hidden="true" />}
        <div className="vt-projecao" style={aberto.focus ? { '--foco': aberto.focus } as CSSProperties : undefined} onClick={e => { if (e.target === e.currentTarget) janela.current?.close() }}>
          <video key={aberto.id} ref={projetor} src={aberto.larga && telaPequena ? videoZero(aberto.id, true) : aberto.src} poster={aberto.larga && telaPequena ? capaZero(aberto.id, true) : aberto.poster}
            muted={!aberto.inteiro} loop={!aberto.inteiro} controls={aberto.inteiro || !movimento} playsInline preload="auto" aria-label={t(aberto.title)} />
        </div>
        <div className="vt-letreiro" key={'l' + aberto.id}>
          <h2 id="vt-nome">{t(aberto.title)}</h2>
          {aberto.idea && <p>{t(aberto.idea)}</p>}
          {acao(aberto, 'hz-vai vt-vai')}
        </div>
      </>}
      <div className="vt-botoes">
        <button type="button" aria-label={t('Previous film')} onClick={() => vizinho(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
        <button type="button" aria-label={t('Next film')} onClick={() => vizinho(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
      </div>
      <button type="button" className="vt-fecha" aria-label={t('Close preview')} onClick={() => janela.current?.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
    </dialog>
  </div>
}
