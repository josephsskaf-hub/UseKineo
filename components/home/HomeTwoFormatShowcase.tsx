'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { HOME_CARD_EVENT, HOME_CARD_TELEMETRY_VERSION } from '@/lib/ui/homeThreeCards'
import { marsCardCopy, pumpkinCardCopy } from '@/lib/ui/homeFocusedShowcase2511'
import { SHOWCASE_CARTOONS, SHOWCASE_FEATURED, SHOWCASE_FILMS, showcaseEditorHref, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import './home-two-format-showcase.css'

const CREATE_LABEL = { film: 'Make a film', cartoon: 'Make a cartoon' } as const
const CARD = { film: 'films', cartoon: 'kids_cartoon' } as const
type Selected = { item: ShowcaseExample; position: number }

export default function HomeTwoFormatShowcase({ signedIn }: { signedIn: boolean }) {
  const [selected, setSelected] = useState<Selected | null>(null)
  const [failed, setFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const language = useInterfaceLanguage()
  const copy = useUiCopy()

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
        {editorLink(kind, 'hfc-open-shelf', 'Open editor', position)}
      </div>
      <div className="hfc-cards">
        {items.map((item, index) => <article className="hfc-card" key={item.id} data-showcase-piece={kind}>
          <div className="hfc-poster">
            {/* local public poster, with fixed aspect ratio from CSS */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.poster} alt="" loading="lazy" decoding="async" />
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

  return <div className="hfc" data-home-two-formats>
    <section className="hfc-hero" aria-labelledby="hfc-title">
      <div className="hfc-intro">
        <h1 id="hfc-title">{language === 'pt' ? 'O que você vai criar?' : <UiLabel>What will you make?</UiLabel>}</h1>
        <p>{language === 'pt' ? 'Escolha um formato, assista a um exemplo e abra o editor.' : <UiLabel>Choose a format. Watch an example. Open the editor.</UiLabel>}</p>
      </div>
      <div className="hfc-lanes">
        {SHOWCASE_FEATURED.map((item, index) => <article key={item.id} className="hfc-door" data-showcase-door={item.kind}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.poster} alt="" />
          <div className="hfc-door-copy">
            <h2><UiLabel>{item.kind === 'film' ? 'Film' : 'Cartoon'}</UiLabel></h2>
            <p>{title(item)}</p>
            <div className="hfc-actions">
              {playButton(item, index + 1)}
              {editorLink(item.kind, 'hfc-action', exampleAction(item), index + 1, item)}
            </div>
          </div>
        </article>)}
      </div>
    </section>

    <div className="hfc-paired" id="samples">
      {shelf('film', SHOWCASE_FILMS, 3)}
      {shelf('cartoon', SHOWCASE_CARTOONS, 7)}
    </div>

    <section className="hfc-demos" aria-label={language === 'pt' ? 'Do exemplo ao editor' : copy('From example to editor')}>
      <article data-showcase-demo="film">
        <h2>{language === 'pt' ? 'Da ideia ao filme' : <UiLabel>From idea to film</UiLabel>}</h2>
        <blockquote lang="en">“{SHOWCASE_FEATURED[0].idea}”</blockquote>
        {editorLink('film', 'hfc-text-link', 'Use this idea', 11, SHOWCASE_FEATURED[0])}
      </article>
      <article data-showcase-demo="cartoon">
        <h2>{language === 'pt' ? 'Planeje o próximo capítulo' : <UiLabel>Plan the next chapter</UiLabel>}</h2>
        <p>{language === 'pt' ? 'Mantenha a personagem e edite a abertura, a virada e o final dos dois capítulos.' : <UiLabel>Keep the character and edit the opening, turning point and ending of both chapters.</UiLabel>}</p>
        {editorLink('cartoon', 'hfc-text-link', exampleAction(SHOWCASE_FEATURED[1]), 12, SHOWCASE_FEATURED[1])}
      </article>
    </section>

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
}
