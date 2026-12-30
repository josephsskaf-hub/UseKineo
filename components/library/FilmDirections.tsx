'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useUiCopy } from '@/components/InterfaceLanguage'
import type { EpisodeSettings } from '@/lib/growth/episodeGuide'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import type { Episodio } from '@/components/growth/ProximosEpisodios2512'
import { filmDirections, directedIdea, type FilmDirection } from '@/lib/growth/filmDirections'
import { NEXT_STEP_CLICKED, NEXT_STEP_SHOWN, type NextStepSurface } from '@/lib/growth/filmNextSteps'
import { abrirProximoEpisodio, proximoEpisodioOcupado, useProximoEpisodioEmVoo } from '@/lib/proximoEpisodioCliente'
import { duracaoDoStudio, ideiaDeReserva, linkDoProximoEpisodio, motorDoStudio } from '@/lib/proximoEpisodioLink'
import './filmDirections.css'
import InviteSlot from '@/components/originals/InviteSlot'
import { EpisodeArt } from '@/components/originals/EpisodeArt'
import { artwork, filmStory, ORIGINALS_PREVIEW } from '@/lib/originals/story'

import { useStoryStills } from './useStoryStills'
import { chaveTitulo } from '@/lib/temporada'

function Artwork({ index }: { index: number }) {
  const id = useId()
  const [sky, glow, land] = [
    ['#8b4143','#ffca7f','#321e2c'],['#194855','#99e4d2','#102530'],['#3f395f','#efbbc7','#211f3b']
  ][index]
  return <svg aria-hidden="true" viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={sky}/><stop offset="1" stopColor={glow}/>
    </linearGradient></defs>
    <path fill={'url(#'+id+')'} d="M0 0h200v84H0z"/>
    <circle cx={index === 2 ? 68 : 124} cy="36" r="21" fill={glow}/>
    <path fill={land} opacity=".42" d="M0 47L32 27L62 51L78 40L120 58L158 30L200 44V85H0Z"/>
    <path fill={land} d="M0 43Q58 68 99 60T200 46V85H0Z"/>
    {index === 0 && <><path fill={glow} d="M118 58Q81 68 132 73L106 85H73Q124 77 99 72T118 58"/><path fill={land} d="M87 64l2-15h5l2 15z"/><circle cx="91.5" cy="46" r="3" fill={land}/></>}
    {index === 1 && <><path fill={land} d="M74 67V9h50v58H74ZM80 66h38V15H80Z" fillRule="evenodd"/><path fill={glow} d="M80 60h38l33 24H51Z"/><path fill={land} d="M80 15l23 8v51l-23-13Z"/><circle fill={glow} cx="99" cy="45" r="1.8"/></>}
    {index === 2 && <><path d="M0 0L43 0Q75 55 20 84H0ZM200 0H147Q124 57 174 84H200Z" fill={land}/><path stroke={glow} strokeWidth="2" d="M48 64h38m-32 6h27m-21 6h9"/></>}
  </svg>
}

/** `onPick`: shown inside another panel, which measures its own clicks. The page keeps the single "shown" measure. */
type Props = { onPick?: (choice: number | 'custom') => void; settings?: EpisodeSettings; source?: string; poster?: string | null; videoId: string; title: string; surface: NextStepSurface; engine?: string | null; duration?: number | null; language?: string }

type Continuacao = { aguardando: boolean; rascunho?: string; abrir: () => void; falhou: boolean }

export default function FilmDirections({ onPick, source, poster, videoId, title, surface, engine, duration, language, settings, episodios, continuacao }: Props & { episodios?: readonly Episodio[]; continuacao?: Continuacao }) {
  const t = useUiCopy()
  const root = useRef<HTMLDivElement>(null)
  const options = filmDirections(title)
  const art = ORIGINALS_PREVIEW && !continuacao ? artwork(filmStory(title)) : null
  const stills = useStoryStills(root, art ? undefined : source)
  const busy = useProximoEpisodioEmVoo()
  const [pick, setPick] = useState<FilmDirection>()
  const motor = settings?.engine ?? motorDoStudio(engine)
  const seconds = settings?.seconds ?? duration
  const spoken = episodios?.[0]?.language ?? settings?.language ?? language
  const heading = useId()
  const inside = Boolean(onPick)
  const escrevendo = continuacao && (episodios === undefined || (episodios.length > 0 && continuacao.aguardando))
  const rascunho = continuacao?.rascunho
  let prontos = episodios && episodios.length >= 3 && !escrevendo ? episodios.slice(0, 3) : null
  if (prontos && rascunho) {
    // O rascunho substitui o episódio 2. Se o título já veio como 3 ou 4, usar as duas opções restantes.
    const outras = prontos.filter(e => chaveTitulo(e.title) !== chaveTitulo(rascunho)).slice(-2)
    prontos = outras.length < 2 ? null : prontos.map((slot, i) => i === 0 ? { ...slot, title: rascunho }
      : { ...outras[i - 1], n: slot.n, rotulo: slot.rotulo })
  }
  const temSerie = Boolean(prontos)
  const valid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(videoId)
  useEffect(() => {
    const node = root.current
    if (!node || inside || escrevendo || typeof IntersectionObserver === 'undefined') return
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!active || document.visibilityState !== 'visible' || !entries.some(e => e.isIntersecting && e.intersectionRatio >= .5)) return
      active = false
      observer.disconnect()
      void trackClosedEvent(NEXT_STEP_SHOWN, {video_id: videoId, surface, suggestion:'continue', format:'film', variant:'directions'})
    }, {threshold:.5})
    const observe = () => { observer.disconnect(); if (active && document.visibilityState === 'visible') observer.observe(node) }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => { active = false; observer.disconnect(); document.removeEventListener('visibilitychange', observe) }
  }, [videoId,surface,inside,escrevendo])
  useEffect(() => {
    const node = root.current
    if (!node || !temSerie || typeof IntersectionObserver === 'undefined') return
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      olho.disconnect()
      void trackEvent('season_shown', { episodes: 3, placement: inside ? 'ready_window' : 'ready_page' })
    }, { threshold: .35 })
    olho.observe(node)
    return () => olho.disconnect()
  }, [temSerie, inside, videoId])
  if (!valid || !title.trim() || (continuacao && !escrevendo && !prontos)) return null
  // Preserve the verified setup even for a new tab, a custom story or a fallback link.
  const setup = { parentVideoId: videoId, engine: motor, duration: duracaoDoStudio(motor, seconds),
    language: spoken, look: settings?.look, aspect: settings?.aspect, voiceMode: settings?.voiceMode }
  const custom = linkDoProximoEpisodio({ ...setup, prompt: ideiaDeReserva(title) })
  const choiceHref = (idea: string) => linkDoProximoEpisodio({ ...setup,
    prompt: directedIdea(ideiaDeReserva(title), idea) })!
  function openChoice(i:number, ev?: React.MouseEvent<HTMLAnchorElement>) {
    const { id, idea } = options[i]
    if (proximoEpisodioOcupado()) { ev?.preventDefault(); return }
    setPick(id)
    onPick?.(i+1)
    void trackClosedEvent(NEXT_STEP_CLICKED, {video_id: videoId, surface, suggestion:'continue', format:'film', variant:'directions', choice:i+1})
    void abrirProximoEpisodio({surface:surface === 'library' ? 'library_card' : 'done_screen_top', videoId,
      fallbackHref:choiceHref(idea), engine:settings?.engine ?? engine, durationSeconds:seconds,
      durationIsTarget:surface === 'delivery' || !!settings?.seconds, language:spoken,
      direction:id, directionIdea:idea},ev)
  }
  return <section aria-labelledby={heading} className="k-direction kc-story">
    {surface === 'delivery' && !inside && <p className="kd-reel" dir="auto">{title.trim().slice(0,100)}</p>}
    <div className="kd-heading"><h3 id={heading}>{t('What happens next?')}</h3></div>
    {surface === 'delivery' && !inside && <p className="kd-intro">{t('Pick a direction, then edit your next episode in Studio.')}</p>}
    {surface === 'library' && settings && <p className="kd-intro" data-episode-settings="">
      {[t('Next episode'), settings.seconds && settings.seconds + ' s', settings.aspect, settings.language?.toUpperCase(),
        settings.look === 'anime' ? t('Anime') : settings.look === 'animated3d' ? t('Cartoon') : settings.look === 'photoreal' ? t('Realistic') : null].filter(Boolean).join(' · ')}
    </p>}
    <div className="kd-options" ref={root} aria-busy={escrevendo}>
      {options.map(({id,label,idea},i) => {
        const ep = prontos?.[i], hrefEp = ep && linkDoProximoEpisodio({ ...setup, prompt: ep.seed })
        const quadro = stills[i] || poster || stills[0]
        const foto = art ? <EpisodeArt art={art} index={i}/> : quadro ? <img alt="" src={quadro} /> : continuacao ? <div className="kd-frame"/> : <Artwork index={i}/>
        if (escrevendo) return <a key={id} className="kd-writing" aria-disabled="true">
          {foto}<span><strong>{t('Writing what happens next')}</strong></span>
        </a>
        if (i === 0 && rascunho && ep && continuacao) return <button key="draft" type="button" data-episodio-pronto={ep.n}
          disabled={!!busy} onClick={() => {
            onPick?.(1)
            void trackEvent('season_episode_clicked', { episode: ep.n, placement: inside ? 'ready_window' : 'ready_page' })
            continuacao.abrir()
          }}>
          {foto}<span><strong dir="auto">{rascunho}</strong><small>{continuacao.falhou ? t('Try again') : ep.rotulo}</small></span>
        </button>
        if (ep && hrefEp) return <a key={'ep' + ep.n} href={hrefEp} data-episodio-pronto={ep.n} onClick={() => {
          onPick?.(i + 1)
          void trackEvent('season_episode_clicked', { episode: ep.n, placement: inside ? 'ready_window' : 'ready_page' })
        }}>
          {foto}
          <span><strong dir="auto">{ep.title}</strong><small>{ep.rotulo}</small></span>
        </a>
        return <a key={id} href={choiceHref(idea)} aria-disabled={!!busy} onClick={ev => openChoice(i,ev)}>
          {foto}
          <span><strong>{t(busy === videoId && id === pick ? 'Opening…' : label)}</strong><small>{t(idea)}</small></span>
        </a>
      })}
    </div>
    {custom && <a className="kc-custom" href={custom} aria-disabled={!!busy}
      onClick={ev => {
        if (proximoEpisodioOcupado()) { ev.preventDefault(); return }
        onPick?.('custom')
        void trackClosedEvent(NEXT_STEP_CLICKED, {video_id: videoId, surface, suggestion:'continue', format:'film', variant:'custom'})
      }}>✎　{t("Write my own")}</a>}
    {ORIGINALS_PREVIEW && source && <InviteSlot key={videoId} film={videoId} name={title} story={filmStory(title)} src={source} poster={poster ?? undefined} edit={openChoice}/>}
  </section>
}
