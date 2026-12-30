'use client'

import Link from 'next/link'
import type { FilmReference } from '@/lib/create/filmReference'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import { KineoBrandIcon } from '@/components/KineoBolt'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import CreateNavConta from '@/components/create/CreateNavConta'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import { useMovimento } from '@/components/homeZero/emCena'
import type { ChipDaCaixa } from '@/components/create/CaixaDeCriar'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import '@/app/recreate/recreate.css'
import '@/components/create/create.css'
import '@/components/create/caixa-nova.css'
import '@/components/create/estudio-cinema.css'
import './fluxoA.css'
import './planos.css'

export const LUZ_PADRAO = '#8fd4dc'
export const PASSOS_DO_FLUXO = ['Idea', 'Script', 'Filming', 'Ready'] as const
export type PassoDoFluxo = typeof PASSOS_DO_FLUXO[number]
const PLANOS = '/pricing'

/** O aviso de cookies mora aqui, dentro da coluna: ele nunca cobre o texto nem o botão. */
// O portal só pode escrever depois da hidratação do editor. Antes disso o
// React ainda espera encontrar a div vazia que veio do servidor.
export const LugarDoAviso = () => <div ref={avisarLugar} />
function avisarLugar(lugar: HTMLElement | null) {
  if (!lugar) return
  lugar.id = 'film-cookie-slot'
  queueMicrotask(() => window.dispatchEvent(new Event('film-cookie-slot-ready')))
}

/** Onde a pessoa está, em uma linha. Só aparece depois da ideia; a única volta é para a ideia. */
export function Regua({ passo, voltar }: { passo: PassoDoFluxo; voltar?: Partial<Record<PassoDoFluxo, () => void>> }) {
  const t = useFluxoCopy()
  const agora = PASSOS_DO_FLUXO.indexOf(passo), volta = voltar?.Idea
  return <div className="fa-passo" data-fa-regua={passo}>
    {volta && <button type="button" onClick={volta}><span aria-hidden="true">‹</span> {t('Edit idea')}</button>}
    <i aria-hidden="true">{PASSOS_DO_FLUXO.map((nome, i) => <b key={nome} data-foi={i <= agora || undefined} />)}</i>
    <span key={passo}>{comNumeros(t, `Step ${agora + 1} of ${PASSOS_DO_FLUXO.length}`)} · {t(passo)}</span>
  </div>
}

export type Produto = 'film' | 'cartoon'
/** Onde a pessoa está no menu: uma das criações ou a Library. */
export type LugarNoMenu = Produto | 'library'

/** O menu de sempre: o mesmo em todas as telas do fluxo. A Library só existe para quem entrou na conta. */
export function Menu({ produto, visitante = false }: { produto?: LugarNoMenu; visitante?: boolean }) {
  const t = useFluxoCopy()
  const destinos: readonly (readonly [Produto, string, string])[] = [['film', '/create/film', 'Films'], ['cartoon', '/create/cartoon', 'Cartoons']]
  return <nav className="fa-menu" aria-label={t('Create')}>
    {destinos.map(([id, href, nome]) => <Link key={id} href={href} data-create-tab={id} aria-current={id === produto ? 'page' : undefined}>{t(nome)}</Link>)}
    {!visitante && <Link href="/library" data-create-nav="videos" aria-current={produto === 'library' ? 'page' : undefined}>{t('Library')}</Link>}
  </nav>
}

/** `semConta`: a casca do painel já traz o saldo e a conta; aqui fica só o lugar deles.
    `compra`: a ideia volta com a pessoa depois do pagamento. O botão só entra na etapa da ideia, e o servidor decide quem vê. */
export function Topo({ produto, passo, voltar, visitante = false, semConta = false, compra, aoEntrar }: { aoEntrar?: React.MouseEventHandler<HTMLAnchorElement>; produto?: LugarNoMenu; passo?: PassoDoFluxo; voltar?: Partial<Record<PassoDoFluxo, () => void>>; visitante?: boolean; semConta?: boolean; compra?: { ideia: string; antes?: () => void } }) {
  const t = useFluxoCopy()
  return <>
    <header className="fa-topo" data-conta={visitante ? undefined : ''}>
      <Link href="/" className="fa-marca" aria-label="Kineo"><KineoBrandIcon size={28} /><span>Kineo</span></Link>
      <Menu produto={produto} visitante={visitante} />
      <div className="fa-direita">
        {visitante ? <><Link href={PLANOS} className="fa-planos" data-fa-planos="">{t('Plans')}</Link><Link href={`/login?redirect=/create/${produto === 'cartoon' ? 'cartoon' : 'film'}`} className="fa-planos" data-fa-login="" onClick={aoEntrar}>{t('Log in')}</Link><SiteSettingsMenu signedIn={false} /></> : semConta ? null : <>{compra && passo === 'Idea' && (produto === 'film' || compra.ideia.length <= 1200) && <BuyCreditsLink surface={`create_${produto}_top`} variant="header" idea={compra.ideia.length <= 1200 ? compra.ideia.trim() || null : null} onOpen={compra.antes} />}<CreateNavConta /></>}
      </div>
    </header>
    {passo && passo !== 'Idea' && <Regua passo={passo} voltar={voltar} />}
  </>
}

export type Atributos = Record<`data-${string}`, string | undefined>

/** O palco inteiro. Só desenha: quem o usa traz o estado e os pedidos de sempre. */
export function Palco({ tela, luz = LUZ_PADRAO, fundo, children, dados }: { tela: string; luz?: string; fundo?: ReactNode; children: ReactNode; dados?: Atributos }) {
  const novo = useSiteNovoActive()
  return <main className={'fa recreate create-shell' + (novo ? ' edition-palette site-film-edition' : '')} data-fluxo-a="" data-fa-tela={tela} style={{ '--luz': luz } as CSSProperties} {...dados}>
    {novo && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE }} />}
    {fundo}
    {children}
  </main>
}

export type Filme = { id: string; capa: string; capaCelular?: string; video?: string; foco?: string }

/** O filme atrás de tudo. Sem movimento liberado fica só a capa. */
export function Fundo({ filme, apagado = false }: { filme: Filme; apagado?: boolean }) {
  const move = useMovimento()
  return <div className="fa-fundo" aria-hidden="true" data-apagado={apagado || undefined}>
    {/* O navegador já escolhe a versão em pé antes da hidratação. O fundo desfocado dá prioridade à carta da frente. */}
    {!apagado && filme.capaCelular && <>
      <link rel="preload" as="image" href={filme.capaCelular} media="(max-width: 860px)" fetchPriority="high" />
      <link rel="preload" as="image" href={filme.capa} media="(min-width: 860.02px)" fetchPriority="high" />
    </>}
    <picture>
      {filme.capaCelular && <source media="(max-width: 860px)" srcSet={filme.capaCelular} width={720} height={1160} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={'c' + filme.id} src={filme.capa} alt="" width={1920} height={1080} loading={apagado ? 'lazy' : 'eager'} fetchPriority={apagado ? undefined : 'high'} decoding="async" style={{ objectPosition: filme.foco }} />
    </picture>
    {move && filme.video && !apagado && <video key={filme.id} src={filme.video} poster={filme.capa} width={1920} height={1080} style={{ objectPosition: filme.foco }} muted loop playsInline autoPlay preload="metadata" />}
  </div>
}

export type Carta = { id: string; aoFalhar?: () => void; texto?: string; imagem?: string; video?: string; selo?: string; /** O que o leitor de tela diz da carta, quando não é "Scene" e o lugar dela no baralho. */ nome?: string; borrada?: boolean; /** Quem fala, acima da frase. */ quem?: string; /** O que dizer embaixo com esta carta à frente, no lugar da legenda do baralho. */ legenda?: string }

/** Só o gesto instala o filme com áudio. A imagem permanece atrás do vídeo. */
export function CartaDoExemplo({ filme, formato, aoOuvir }: { filme: FilmReference; formato: string; aoOuvir: () => void }) {
  const t = useFluxoCopy()
  const video = useRef<HTMLVideoElement>(null)
  const manual = useRef(false)
  const tentativa = useRef(0)
  const [visivel, mostrar] = useState(false)
  const [som, comSom] = useState(false)

  function pausar(el: HTMLVideoElement) {
    tentativa.current++
    el.pause()
    comSom(false)
  }

  function tocar(el: HTMLVideoElement, src: string, mudo: boolean) {
    const vez = ++tentativa.current
    mostrar(false)
    comSom(!mudo)
    el.muted = mudo
    el.loop = mudo
    el.src = src
    const falhou = () => {
      if (vez !== tentativa.current) return
      pausar(el)
      mostrar(false)
    }
    try { void el.play().catch(falhou) } catch { falhou() }
  }

  useEffect(() => {
    const el = video.current
    if (!el) return
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const rede = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection
    function atualizar() {
      if (!el) return
      if (document.hidden) { pausar(el); return }
      if (manual.current) return
      if (calmo?.matches || rede?.saveData) {
        pausar(el)
        mostrar(false)
        el.removeAttribute('src')
      } else tocar(el, filme.src, true)
    }
    atualizar()
    document.addEventListener('visibilitychange', atualizar)
    calmo?.addEventListener?.('change', atualizar)
    rede?.addEventListener?.('change', atualizar)
    return () => {
      document.removeEventListener('visibilitychange', atualizar)
      calmo?.removeEventListener?.('change', atualizar)
      rede?.removeEventListener?.('change', atualizar)
      tentativa.current++
      el.pause()
    }
  }, [filme.src])

  function ouvir() {
    const el = video.current
    if (!el || !filme.full || document.hidden) return
    manual.current = true
    if (som) pausar(el)
    else tocar(el, filme.full, false)
  }

  return <figure className="fa-baralho" data-exemplo-filme={filme.id} data-formato={formato}>
    <div className="fa-cartas">
      <div className="fa-carta" data-frente="">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={filme.poster} alt="" width={540} height={960} loading="eager" fetchPriority="high" />
        <video ref={video} poster={filme.poster} preload="none" muted={!manual.current} loop={!manual.current} playsInline
          aria-label={filme.title} style={{ opacity: visivel ? 1 : 0 }}
          onPlaying={e => {
            const el = e.currentTarget
            if (document.hidden || el.paused) { pausar(el); return }
            mostrar(true)
            if (!el.muted) aoOuvir()
          }}
          onEnded={() => comSom(false)}
          onError={e => { pausar(e.currentTarget); mostrar(false) }} />
      </div>
      {filme.full && <button type="button" className="fa-som" onClick={ouvir}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {som ? <path d="M5 4h5v16H5zm9 0h5v16h-5z" /> : <>
            <path d="M2 8h4l6-5v18l-6-5H2z" />
            <path d="M15 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </>}
        </svg>
        {t(som ? 'Pause' : 'Tap for sound')}
      </button>}
    </div>
    <figcaption>{filme.originalPrompt ? t('This film started as one line.') : t('Make one like this.')}</figcaption>
  </figure>
}

/** O baralho em profundidade. Tocar numa carta a traz para a frente. */
export function Cartas({ cartas, legenda, filmando = false, rotulo, formato, aoTocar }: { /** O que o toque faz além de trazer a carta para a frente. */ aoTocar?: (i: number) => void; cartas: readonly Carta[]; legenda?: ReactNode; filmando?: boolean; rotulo: string; /** O formato do filme: a carta toma a mesma proporção. */ formato?: string }) {
  const [frente, setFrente] = useState(0)
  const move = useMovimento()
  const total = cartas.length
  useEffect(() => { setFrente(f => f < total ? f : 0) }, [total])
  if (!total) return null
  const embaixo = cartas[frente]?.legenda ?? legenda
  return <figure className="fa-baralho" data-filmando={filmando || undefined} data-formato={formato}>
    <div className="fa-cartas" role="group" aria-label={rotulo} style={{ '--n': total } as CSSProperties}>
      {cartas.map((c, i) => {
        const lugar = (i - frente + total) % total
        return <button key={c.id} type="button" className="fa-carta" data-texto={c.texto ? '' : undefined} data-frente={lugar === 0 || undefined} aria-label={c.texto || c.nome || `${rotulo} ${i + 1}`}
          style={{ '--i': lugar, '--k': i, zIndex: total - lugar } as CSSProperties} onClick={() => { setFrente(i); aoTocar?.(i) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.imagem && <img src={c.imagem} onError={c.aoFalhar} alt="" width={formato === '16:9' ? 1920 : 720} height={formato === '16:9' ? 1080 : 1160} loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} decoding="async" data-borrada={c.borrada || undefined} />}
          {c.video && (lugar === 0 ? move : !c.imagem) && <video key={c.video + (lugar === 0)} src={c.video} poster={c.imagem} muted loop playsInline autoPlay={lugar === 0} preload="metadata" aria-hidden="true" data-borrada={c.borrada || undefined} />}
          {c.texto && <span key={(c.quem ?? '') + c.texto} dir="auto">{c.quem && <em>{c.quem}</em>}{c.texto}</span>}
          {c.selo && <small>{c.selo}</small>}
        </button>
      })}
    </div>
    {embaixo && <figcaption>{embaixo}</figcaption>}
  </figure>
}

/** Frases da pessoa viram as cartas. Nada é inventado nem reescrito. */
export function frasesDoTexto(texto: string, maximo = 6): string[] {
  const partes = texto.replace(/\r/g, '').split(/\n+|(?<=[.!?…。！？])\s+/u).map(p => p.trim()).filter(p => p.length > 1)
  if (partes.length <= maximo) return partes
  const passo = Math.ceil(partes.length / maximo)
  const juntas: string[] = []
  for (let i = 0; i < partes.length; i += passo) juntas.push(partes.slice(i, i + passo).join(' '))
  return juntas
}

const antesDaTela = typeof window === 'undefined' ? useEffect : useLayoutEffect

export const tamanhoDoTexto = (texto: string) => texto.length <= 70 ? 'g' : texto.length <= 170 ? 'm' : texto.length <= 420 ? 'p' : 'pp'

/** O campo cresce com o texto; passou do limite do CSS, rola por dentro. */
export function useAlturaDoCampo(campo: RefObject<HTMLTextAreaElement>, ...quando: unknown[]) {
  antesDaTela(() => {
    const el = campo.current
    if (!el || el.hidden) return
    // O navegador recalcula com o texto, a largura e a fonte, sem forçar layout.
    if (typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')) {
      el.style.setProperty('field-sizing', 'content')
      return () => { el.style.removeProperty('field-sizing') }
    }
    if (!el.value || typeof ResizeObserver !== 'function') return
    // Navegadores sem field-sizing: o espelho usa a mesma classe e o mesmo
    // limite de altura. A largura e a altura vêm prontas do observador.
    const copia = document.createElement('div')
    copia.className = el.className
    copia.dir = el.dir
    if (el.dataset.tam) copia.dataset.tam = el.dataset.tam
    copia.setAttribute('aria-hidden', 'true')
    Object.assign(copia.style, {
      position: 'absolute', visibility: 'hidden', pointerEvents: 'none',
      whiteSpace: 'pre-wrap', overflowWrap: 'break-word', top: '0', left: '0',
    })
    copia.textContent = el.value + '\u200b'
    const olhar = new ResizeObserver(entradas => {
      for (const e of entradas) {
        const caixa = e.borderBoxSize?.[0]
        if (e.target === el) {
          const largura = (caixa?.inlineSize ?? e.contentRect.width) + 'px'
          if (copia.style.width !== largura) copia.style.width = largura
        } else {
          el.style.height = Math.ceil(caixa?.blockSize ?? e.contentRect.height) + 'px'
        }
      }
    })
    el.after(copia)
    olhar.observe(el)
    olhar.observe(copia)
    return () => { olhar.disconnect(); copia.remove(); el.style.removeProperty('height') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campo, ...quando])
}

export type Ajuste = Pick<ChipDaCaixa, 'id' | 'nome' | 'valor' | 'menu' | 'aoAbrir'> & { /** Fica na linha; os outros moram em More. */ naLinha?: boolean; disabled?: boolean; /** Um rosto pequeno antes do valor. */ rosto?: string }

/** Os ajustes em uma linha de palavras. O que não cabe na linha abre em More. */
export function Ajustes({ ajustes, extra, aoAbrirMais, rotuloMais = 'More', antes }: { ajustes: readonly Ajuste[]; /** Conteúdo próprio de More, depois da lista. Recebe o fechar quando uma escolha ali encerra o assunto. */ extra?: ReactNode | ((fechar: () => void) => ReactNode); aoAbrirMais?: () => void; rotuloMais?: string; antes?: ReactNode }) {
  const t = useFluxoCopy()
  const [aberto, setAberto] = useState<string | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement | null>(null)
  const [alto, setAlto] = useState(480)
  const linha = ajustes.filter(a => a.naLinha), resto = ajustes.filter(a => !a.naLinha)
  const atual = ajustes.find(a => a.id === aberto)
  const fechar = useCallback(() => { setAberto(null); botao.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!aberto) return
    painel.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); fechar() } }
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(null) }
    window.addEventListener('keydown', tecla)
    window.addEventListener('pointerdown', fora)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('pointerdown', fora) }
  }, [aberto, fechar])
  function abrir(id: string, quem?: HTMLButtonElement) {
    if (quem) { if (aberto === id) { setAberto(null); return } botao.current = quem }
    setAlto(Math.max(220, Math.round((caixa.current?.getBoundingClientRect?.().top ?? 500) - 20)))
    setAberto(id)
    if (id === 'mais') aoAbrirMais?.()
    else ajustes.find(a => a.id === id)?.aoAbrir?.()
  }
  const temMais = resto.length > 0 || Boolean(extra)
  return <div className="fa-ajustes" ref={caixa}>
    <div className="fa-linha" role="toolbar" aria-label={t('Settings')}>
      {antes}
      {linha.map(a => <button key={a.id} type="button" disabled={a.disabled} data-cx-chip={a.id} aria-haspopup="dialog" aria-expanded={aberto === a.id} aria-label={`${t(a.nome)}: ${t(a.valor)}`} onClick={e => abrir(a.id, e.currentTarget)}>{
        /* eslint-disable-next-line @next/next/no-img-element */
        a.rosto ? <><img src={a.rosto} alt="" width={68} height={68} loading="lazy" decoding="async" />{t(a.valor)}</> : t(a.valor)}</button>)}
      {temMais && <button type="button" data-cx-chip="mais" aria-haspopup="dialog" aria-expanded={aberto === 'mais'} onClick={e => abrir('mais', e.currentTarget)}>{t(rotuloMais)}</button>}
    </div>
    {aberto && <>
      <div className="fa-sombra" aria-hidden="true" onPointerDown={() => setAberto(null)} />
      <div className="fa-painel" ref={painel} role="dialog" tabIndex={-1} style={{ '--alto': alto + 'px' } as CSSProperties} aria-label={t(atual?.nome ?? 'Settings')} data-cx-menu={aberto}>
        <header>
          {atual && !atual.naLinha && <button type="button" aria-label={t('Back')} onClick={() => setAberto('mais')}>‹</button>}
          <h2>{t(atual?.nome ?? 'Settings')}</h2>
          <button type="button" aria-label={t('Close')} onClick={fechar}>×</button>
        </header>
        {atual ? atual.menu(atual.naLinha ? fechar : () => setAberto('mais')) : <>
          {resto.length > 0 && <div className="fa-lista">{resto.map(a => <button key={a.id} type="button" disabled={a.disabled} data-cx-chip={a.id} onClick={() => abrir(a.id)}><span>{t(a.nome)}</span><b>{t(a.valor)}</b></button>)}</div>}
          {typeof extra === 'function' ? extra(fechar) : extra}
        </>}
      </div>
    </>}
  </div>
}

/** A caixa onde a ideia é escrita. Tocar em qualquer parte dela põe o cursor no texto; pedir sem texto acende a caixa e diz o que falta. */
export function CaixaDaIdeia({ campo, falta, children, pe }: { campo: RefObject<HTMLTextAreaElement>; falta: boolean; children: ReactNode; pe: ReactNode }) {
  const t = useFluxoCopy()
  // Com mouse e teclado o cursor já espera na caixa. No celular o teclado só sobe quando a pessoa toca.
  useEffect(() => { if (window.matchMedia?.('(pointer: fine)').matches && !campo.current?.value) campo.current?.focus({ preventScroll: true }) }, [campo])
  return <div className="fa-caixa" data-falta={falta || undefined} onClick={e => { if (!(e.target as HTMLElement).closest('button,a,textarea,.fa-ajustes')) campo.current?.focus() }}>
    {children}
    {falta && <p className="fa-falta" role="alert">{t('Write your idea first, or pick an example.')}</p>}
    <div className="fa-pe">{pe}</div>
  </div>
}

/** O botão principal da tela. O custo vem pronto de quem cobra. */
export function Vai({ children, custo = null, ...resto }: { children: ReactNode; custo?: number | null } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & Atributos) {
  const t = useFluxoCopy()
  return <button {...resto} type="button" className="fa-vai"><span>{children}</span>{custo !== null && <span key={custo} className="fa-custo">{custo} {t('credits')}</span>}</button>
}
