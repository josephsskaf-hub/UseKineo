'use client'

import Link from 'next/link'
import { HomePluginOpening } from '@/components/home/HomePluginEntry'
import HomeZero from '@/components/homeZero/HomeZero'
import Sobre from '@/components/homeZero/Sobre'
import { CARTOON_WORLDS } from '@/lib/create/cartoonWorld'
import { kidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import './home-tools.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { HOME_CARD_EVENT, HOME_CARD_TELEMETRY_VERSION } from '@/lib/ui/homeThreeCards'
import { marsCardCopy, pumpkinCardCopy } from '@/lib/ui/homeFocusedShowcase2511'
import { SHOWCASE_CARTOONS, SHOWCASE_FEATURED, SHOWCASE_FILMS, SHOWCASE_FREE_FILM_LINE, SHOWCASE_ROTATION, showcaseEditorHref, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import './home-two-format-showcase.css'
import AutoLoopVideo from '@/components/media/AutoLoopVideo' // KINEO-HOME-MEXENDO-0112 — os cartões da grade mexem e trocam de cena
import { HOME_LOOPS_0112 } from '@/lib/home/homeLoops0112'
import { MENU_CONNECTOR_HREF } from '@/lib/ui/homeRemodela2010'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import HomeIdeaBox from '@/components/home/HomeIdeaBox' // KINEO-HOME-CAIXA-0112 — a caixa de pedido no topo

// Keep this short enough for the two example cards at phone widths.
const seriesCopy = {
  en: ['A series with Lumi', 'Lumi follows the fireflies home. What will she discover when she opens her lantern?', 'Plan episode 2'],
  es: ['Una serie con Lumi', 'Lumi sigue a las luciérnagas hasta casa. ¿Qué descubrirá al abrir su farol?', 'Planear el episodio 2'],
  de: ['Eine Serie mit Lumi', 'Lumi folgt den Glühwürmchen nach Hause. Was entdeckt sie, als sie ihre Laterne öffnet?', 'Folge 2 planen'],
  fr: ['Une série avec Lumi', 'Lumi suit les lucioles jusque chez elle. Que découvrira-t-elle en ouvrant sa lanterne ?', 'Préparer l’épisode 2'],
  it: ['Una serie con Lumi', 'Lumi segue le lucciole fino a casa. Cosa scoprirà quando aprirà la lanterna?', 'Pianifica l’episodio 2'],
  pt: ['Uma série com Lumi', 'Lumi segue os vaga-lumes até em casa. O que ela vai descobrir ao abrir a lanterna?', 'Planejar o episódio 2'],
} as const

const CREATE_LABEL = { film: 'Make a film', cartoon: 'Make a cartoon' } as const
const CARD = { film: 'films', cartoon: 'kids_cartoon' } as const
type Selected = { item: ShowcaseExample; position: number }

function heroName(item: ShowcaseExample) {
  if (item.kind !== 'cartoon') return ''
  return kidsCharacter(item.character ?? CARTOON_WORLDS.find(w => w.example === (item.example ?? item.id))?.id)?.name ?? ''
}

function continueLabel(item: ShowcaseExample, language: string, copy: (en: string) => string) {
  return language === 'pt' ? 'Continuar com ' + heroName(item) : copy('Continue with {name}').replace('{name}', heroName(item))
}

// KINEO-HOME-GIRA-3011 — cada cartão grande gira os seus 4 vídeos (SHOWCASE_ROTATION). Troca a cada ~4 s ou no fim do vídeo,
// o que vier antes, e só quando o próximo já pode tocar. No máximo 2 <video> por cartão em qualquer instante: o da vez e o
// próximo (pré-carregado, invisível); na troca, o próximo aparece por cima do atual e só depois entra o seguinte.
// Sem vídeo nenhum no HTML do servidor (a capa do 1º é a imagem de sempre), com movimento reduzido ou economia de dados:
// aí ficam as capas e os pontos para escolher. Escolher um ponto para o giro daquele cartão (o controle de pausa).
const ROTATE_MS = 4000
const FADE_MS = 450

export function RotatingDoor({ kind, items, children }: {
  kind: ShowcaseKind
  items: readonly ShowcaseExample[]
  children: (item: ShowcaseExample) => ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [outgoing, setOutgoing] = useState<number | null>(null)
  const [motion, setMotion] = useState(false)
  const [seen, setSeen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [held, setHeld] = useState(false)
  const [due, setDue] = useState(false)
  const [ready, setReady] = useState<Record<string, true>>({})
  const root = useRef<HTMLElement>(null)
  const videos = useRef(new Map<string, HTMLVideoElement>())
  const item = items[index]
  const next = (index + 1) % items.length

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    const update = () => setMotion(!query.matches && !saveData)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const element = root.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    let inView = false
    const sync = () => setVisible(inView && document.visibilityState === 'visible')
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) setSeen(true)
      sync()
    }, { threshold: 0.25 })
    observer.observe(element)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])

  const playing = motion && seen && visible
  // O da vez e o próximo; durante a troca, o que sai e o que entra. Nunca 3.
  // Em ordem crescente: o <video> que continua montado nunca muda de lugar no DOM (mover pode pausá-lo); quem fica por cima é o z-index.
  const mounted: number[] = (!motion || !seen ? [] : outgoing !== null ? [outgoing, index] : held ? [index] : [index, next]).sort((a, b) => a - b)

  useEffect(() => {
    if (outgoing === null) return
    const timer = window.setTimeout(() => setOutgoing(null), FADE_MS)
    return () => window.clearTimeout(timer)
  }, [outgoing])

  useEffect(() => {
    for (const [id, video] of videos.current) {
      if (id === items[index].id && playing) {
        video.muted = true
        void video.play().catch(() => setReady(r => ({ ...r, [id]: true })))
      } else if (outgoing === null || id !== items[outgoing].id) {
        video.pause()
      }
    }
    if (!playing || held) return
    const timer = window.setTimeout(() => setDue(true), ROTATE_MS)
    return () => window.clearTimeout(timer)
  }, [index, playing, held, outgoing, items])

  useEffect(() => {
    if (!due || held || !playing || outgoing !== null || !ready[items[next].id]) return
    setDue(false)
    const video = videos.current.get(items[next].id)
    if (video) video.currentTime = 0
    setOutgoing(index)
    setIndex(next)
  }, [due, held, playing, outgoing, ready, items, next, index])

  function choose(i: number) {
    setHeld(true)
    setDue(false)
    setOutgoing(null)
    setIndex(i)
  }

  // KINEO-DUELO-CARDS-0912 (proposta Fable) — data-door-playing liga a barra de tempo da miniatura da vez (só enquanto gira).
  return <article ref={root} className="hfc-door" data-showcase-door={kind} data-door-current={item.id} data-door-playing={playing && !held ? '' : undefined}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={item.poster} alt="" style={item.focus ? { objectPosition: item.focus } : undefined} />
    {mounted.map(i => {
      const clip = items[i]
      const on = (i === index && ready[clip.id] === true) || i === outgoing
      return <video key={clip.id} className={on ? 'hfc-door-video is-on' : 'hfc-door-video'} data-door-video={clip.id}
        src={clip.src} poster={clip.poster} muted playsInline loop={held} preload="auto" aria-hidden="true" tabIndex={-1}
        style={{ ...(clip.focus ? { objectPosition: clip.focus } : {}), zIndex: i === index ? 1 : 0 }}
        ref={element => { if (element) { element.muted = true; videos.current.set(clip.id, element) } else videos.current.delete(clip.id) }}
        onCanPlay={() => setReady(r => r[clip.id] ? r : { ...r, [clip.id]: true })}
        onError={() => setReady(r => ({ ...r, [clip.id]: true }))}
        onEnded={() => { if (i === index) setDue(true) }} />
    })}
    <div className="hfc-dots" role="group" aria-label={kind === 'film' ? 'Film examples' : 'Cartoon examples'}>
      {items.map((clip, i) => <button key={clip.id} type="button" className="hfc-dot" aria-pressed={i === index}
        aria-label={(i + 1) + ' / ' + items.length + ' · ' + clip.title} onClick={() => choose(i)}
        style={{ backgroundImage: 'url(' + clip.poster + ')' }} />)}{/* KINEO-DUELO-CARDS-0912 — os pontos viram miniaturas dos 4 vídeos */}
    </div>
    {children(item)}
  </article>
}

export default function HomeTwoFormatShowcase({ signedIn, openingOwner, planos, sobre }: { signedIn: boolean; openingOwner?: string | null; /** Os planos, logo depois do que se cria. */ planos?: ReactNode; /** Os textos de referência, dentro do bloco do fim. */ sobre?: ReactNode }) {
  const [selected, setSelected] = useState<Selected | null>(null)
  const [failed, setFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const language = useInterfaceLanguage()
  const copy = useUiCopy()
  const zero = useTextoZero()
  const [seriesTitle, seriesIdea, planEpisode] = (language === 'en' ? undefined : seriesCopy[language as keyof typeof seriesCopy]) ?? seriesCopy.en.map(texto => copy(texto))

  function title(item: ShowcaseExample) {
    if (item.id === 'mars') return marsCardCopy(language).title
    if (item.id === 'pumpkin') return pumpkinCardCopy(language).title
    return item.title
  }

  useEffect(() => {
    const video = player.current
    if (!selected || !video) return
    void video.play().catch(() => {
      if (video.error && player.current === video) setFailed(true)
    })
    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [selected])

  function play(item: ShowcaseExample, position: number, button: HTMLButtonElement) {
    if (!dialog.current) return
    trigger.current = button
    setFailed(false)
    setSelected({ item, position })
    dialog.current.showModal()
    void trackEvent('home_preview_opened', { clip_id: item.id, card: CARD[item.kind], home_variant: 'film_cartoon' }, '/')
  }

  function playButton(item: ShowcaseExample, position: number) {
    const watch = language === 'pt' ? 'Assistir' : copy('Watch')
    return <button type="button" className="hfc-play" data-showcase-play={item.id}
      aria-label={watch + ' · ' + title(item)} onClick={event => play(item, position, event.currentTarget)}>
      <span aria-hidden="true">▶</span>
    </button>
  }

  function exampleAction(item: ShowcaseExample) {
    if (siteNovoActive && heroName(item)) return continueLabel(item, language, copy)
    return item.idea || item.example ? 'Use this idea' : CREATE_LABEL[item.kind]
  }

  function editorLink(kind: ShowcaseKind, className: string, label: string, position: number, item?: ShowcaseExample) {
    const href = showcaseEditorHref(kind, signedIn, item)
    return <Link href={href} prefetch={false} className={className} data-home-card={CARD[kind]} data-showcase-editor={kind}
      onClick={() => { void trackEvent(HOME_CARD_EVENT, {
        card: CARD[kind], clip_id: item?.id ?? null, position, href, signed_in: signedIn,
        surface: 'home', card_v: HOME_CARD_TELEMETRY_VERSION, home_variant: 'film_cartoon',
      }, '/') }}>
      {label === 'Use this idea' && language === 'pt' ? 'Usar esta ideia'
        : label === 'Use this idea' && language === 'es' ? 'Usar esta idea'
        : <UiLabel>{label}</UiLabel>}
    </Link>
  }

  function shelf(kind: ShowcaseKind, items: readonly ShowcaseExample[], position: number) {
    return <section className="hfc-shelf" aria-labelledby={'hfc-' + kind}>
      <div className="hfc-shelf-heading">
        <h2 id={'hfc-' + kind}><UiLabel>{kind === 'film' ? 'Films' : 'Cartoons'}</UiLabel></h2>
        {editorLink(kind, 'hfc-action hfc-open-shelf', CREATE_LABEL[kind], position)}{/* KINEO-HOME-GIRA-3011 — dono 30/11 17:04: "esse open editor a letra esta horrivel" */}
      </div>
      <div className="hfc-cards">
        {items.map((item, index) => <article className="hfc-card" key={item.id} data-showcase-piece={kind}>
          <div className="hfc-poster">
            {/* local public poster, with fixed aspect ratio from CSS */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {HOME_LOOPS_0112[item.id]
              ? <AutoLoopVideo className="hfc-loop" poster={item.poster} mp4={HOME_LOOPS_0112[item.id][0].mp4} webm={HOME_LOOPS_0112[item.id][0].webm} cenas={HOME_LOOPS_0112[item.id]} indice={position + index} estilo={{ position: 'absolute', inset: 0 }} />
              : <img src={item.poster} alt="" loading="lazy" decoding="async" />}
            {playButton(item, position + index)}
          </div>
          <div className="hfc-card-copy">
            <h3>{title(item)}</h3>
            {editorLink(kind, 'hfc-text-link', exampleAction(item), position + index, item)}
          </div>
        </article>)}
      </div>
    </section>
  }

  const siteNovoActive = useSiteNovoActive()
  const IntroHeading = siteNovoActive ? 'h2' : 'h1'
  const paired = <div className="hfc-paired" id={siteNovoActive ? undefined : 'samples'}>
    {shelf('film', SHOWCASE_FILMS, 3)}
    {shelf('cartoon', SHOWCASE_CARTOONS, 7)}
  </div>
  const ferramentas = <div className="ks-tools"><div className="ks-plugin"><HomePluginOpening /><a href="/install" className="ks-install" target="_blank" rel="noopener">{zero('Install Kineo')}</a></div><details className="ks-directory">
    <summary>{language === 'pt' ? 'Ver exemplos lado a lado' : copy('Compare examples side by side')}</summary>
    {paired}
  </details></div>
  const demos = <section className="hfc-demos" aria-label={language === 'pt' ? 'Do exemplo ao editor' : copy('From example to editor')}>
    <article data-showcase-demo="film">
      <img className="hfc-demo-art" src={SHOWCASE_FEATURED[0].poster} alt="" loading="lazy" decoding="async" />
      <div>
        <h2>{language === 'pt' ? 'Da ideia ao filme' : <UiLabel>From idea to film</UiLabel>}</h2>
        <blockquote lang="en">“{SHOWCASE_FEATURED[0].idea}”</blockquote>
        {editorLink('film', 'hfc-text-link', 'Use this idea', 11, SHOWCASE_FEATURED[0])}
      </div>
    </article>
    <article data-showcase-demo="cartoon">
      <img className="hfc-demo-art" src={SHOWCASE_FEATURED[1].poster} alt="" loading="lazy" decoding="async" />
      <div>
        <h2><a className="kn-context-link" href="/ai-shorts-series">{seriesTitle}</a></h2>
        <p>{seriesIdea}</p>
        <div className="hfc-demo-actions">
          {editorLink('cartoon', 'hfc-text-link', exampleAction(SHOWCASE_FEATURED[1]), 12, SHOWCASE_FEATURED[1])}
          <a href="/free-ai-shorts/cartoon#lumi-series" onClick={() => void trackEvent('organic_cta_clicked', {
            source: 'home', placement: 'lumi_episode_2', destination: '/free-ai-shorts/cartoon',
          }, '/')}>{planEpisode}</a>
        </div>
      </div>
    </article>
  </section>
  const pagina = <div className="hfc" data-home-two-formats data-story-stage={siteNovoActive || undefined}>
    {siteNovoActive ? <HomeZero signedIn={signedIn} openingOwner={openingOwner} play={play} editorLink={editorLink}
      chat={<Link href={MENU_CONNECTOR_HREF} prefetch={false}>Claude &amp; ChatGPT</Link>}
      free={!signedIn && SHOWCASE_FREE_FILM_LINE ? <p className="hfc-ideia-gratis" data-home-idea-free="">{copy(SHOWCASE_FREE_FILM_LINE)} · <UiLabel>Free MP4 includes the Kineo watermark</UiLabel></p> : null} /> : <section className="hfc-hero" aria-labelledby="hfc-title">
      <div className="hfc-intro">
        <IntroHeading id="hfc-title">{language === 'pt' ? 'O que você vai criar?' : <UiLabel>What will you make?</UiLabel>}</IntroHeading>
        <p>{language === 'pt' ? 'Escolha um formato, assista a um exemplo e abra o editor.' : <UiLabel>Choose a format. Watch an example. Open the editor.</UiLabel>}</p>
        <HomeIdeaBox signedIn={signedIn} />
      </div>
      <div className="hfc-lanes">
        {(['film', 'cartoon'] as const).map((kind, index) => <RotatingDoor key={kind} kind={kind} items={SHOWCASE_ROTATION[kind]}>
          {item => <div className="hfc-door-copy">
            <h2><UiLabel>{kind === 'film' ? 'Film' : 'Cartoon'}</UiLabel></h2>
            {/* KINEO-DUELO-CARDS-0912 — cartaz de streaming: formato em letreiro, título grande e a ideia que o botão leva ao editor */}
            <p className="hfc-door-title">{title(item)}</p>
            {item.idea ? <blockquote className="hfc-door-idea" lang="en">{item.idea}</blockquote> : null}
            <div className="hfc-actions">
              {playButton(item, index + 1)}
              {editorLink(kind, 'hfc-action', exampleAction(item), index + 1, item)}
            </div>
            {/* KINEO-HOME-GIRA-3011 — a mesma linha para todo visitante (nada de país, referrer ou navegador); só no Film:
                o desenho pede plano comprado (lib/kidsVenda/planoDoDesenho.ts). Logado, quem fala do saldo é a conta. */}
            {kind === 'film' && !signedIn && SHOWCASE_FREE_FILM_LINE ? <p className="hfc-free" data-showcase-free-line>{copy(SHOWCASE_FREE_FILM_LINE)}</p> : null}
          </div>}
        </RotatingDoor>)}
      </div>
    </section>}

    {!siteNovoActive && paired}
    {!siteNovoActive && demos}

    <dialog ref={dialog} className="hfc-dialog" aria-labelledby="hfc-preview-title" onClose={() => {
      setSelected(null)
      trigger.current?.focus()
    }}>
      <div className="hfc-dialog-head">
        <h2 id="hfc-preview-title">{selected ? title(selected.item) : ''}</h2>
        <button type="button" className="hfc-play" aria-label={language === 'pt' ? 'Fechar prévia' : copy('Close preview')}
          onClick={() => dialog.current?.close()}>×</button>
      </div>
      {selected && <>
        {failed ? <p role="status">
          {language === 'pt' ? 'Prévia indisponível. Você ainda pode abrir o editor.' : <UiLabel>Preview unavailable. You can still open the editor.</UiLabel>}
        </p> : <video ref={player} src={selected.item.src} poster={selected.item.poster} controls playsInline preload="none"
          aria-label={title(selected.item)} onError={() => setFailed(true)} />}
        {editorLink(selected.item.kind, 'hfc-action', exampleAction(selected.item), selected.position, selected.item)}
      </>}
    </dialog>
  </div>
  return siteNovoActive ? <>
    {pagina}
    {planos}
    <Sobre>
      <div className="hfc" data-story-stage>{ferramentas}{demos}</div>
      {sobre}
    </Sobre>
  </> : pagina
}
