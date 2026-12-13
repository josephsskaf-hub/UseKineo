'use client'

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import LiveStatsBadge from '@/components/LiveStatsBadge'
import { trackEvent } from '@/lib/analytics'
import { HomePluginOpening } from '@/components/home/HomePluginEntry'

const pilot: { pluginLayout: 'console' | 'tabs' | 'caption' } = { pluginLayout: 'caption' }
// KINEO-SITE-NOVO-NAVIO-0812 [dono 08/12 15:08: "não vende mais Kling 2,5 ... quando eu vi essa tela, eu pensei que ela era um vídeo.
// Eu quero que tenha um vídeo que a gente fez ... dessa tempestade rodando"] — o topo troca o filme de 07/09 (Kling 2.5) pelo filme da
// casa de 08/12 (videos ff52f3d4, conta da casa, 15 s, engine_used 'omni', quality_mode 'cinematic_ai'), tocando sozinho e mudo.
// O vídeo é um recorte horizontal limpo do meio do filme vertical (sem legenda queimada e sem marca d'água); o selo diz o motor REAL.
const id = 'ff52f3d4-0786-40bc-82f9-9eba4ab996f9'
const videoPath = '/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4'
const poster = '/posters/site-novo-0812/navio-tempestade-ff52f3d4.webp'
const title = 'The empty ship in the storm'
// KINEO-TOPO-CINEMA-0812 [dono 08/12 16:05: "deixar mais vídeo, menos texto"; 16:10: "gostei do modelo todo aberto"] — sai o bloco
// "Original prompt" e o "Use this prompt"; as ideias prontas ficam em "Ready ideas". O vídeo ocupa a tela inteira.
// KINEO-SEM-SELO-HOME-0912 [dono 09/12 21:02: "Eu tiraria também o nome do motor também"] — a 1ª tela sai sem o selo do motor.

type Props = {
  idea: string
  changeIdea: (value: string) => void
  submit: () => void
  controls: ReactNode
  freeLine?: ReactNode
  error: string
  box: RefObject<HTMLDivElement>
}

export default function SalviaOpening({ idea: value, changeIdea, submit, controls, freeLine, error, box }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const [chatgptTab, setChatgptTab] = useState(false)
  const manualPlayback = useRef<boolean | null>(null)
  const layout = pilot.pluginLayout

  // A oferta e a retomada opcionais ficam acima da barra. Inclua só o espaço que elas ocupam.
  useEffect(() => {
    const opening = video.current?.closest<HTMLElement>('.edition-opening')
    const home = opening?.parentElement
    if (!opening || !home || typeof ResizeObserver !== 'function') return
    const measure = () => {
      const offset = Math.max(0, Math.floor(opening.getBoundingClientRect().top + window.scrollY))
      opening.style.setProperty('--opening-offset', offset + 'px')
    }
    const resize = new ResizeObserver(measure)
    const watchHeader = () => {
      resize.disconnect()
      for (let el = opening.previousElementSibling; el; el = el.previousElementSibling) {
        if (el.tagName !== 'STYLE') resize.observe(el)
      }
      measure()
    }
    const changes = new MutationObserver(watchHeader)
    changes.observe(home, { childList: true })
    watchHeader()
    return () => {
      resize.disconnect()
      changes.disconnect()
      opening.style.removeProperty('--opening-offset')
    }
  }, [])

  // Reproduz apenas enquanto a abertura está visível. O botão conserva a escolha da pessoa.
  useEffect(() => {
    const player = video.current
    if (!player || typeof IntersectionObserver !== 'function') return
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const preview = player.closest('.edition-home')?.querySelector<HTMLDialogElement>('dialog.hfc-dialog')
    let visible = false
    const syncPlayback = () => {
      if (visible && !preview?.open && !document.hidden && (manualPlayback.current ?? reducedMotion?.matches === false)) {
        void player.play().catch(() => { /* o botão permite iniciar se o navegador bloquear */ })
      } else {
        player.pause()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.35
      syncPlayback()
    }, { threshold: [0, 0.35] })
    observer.observe(player)
    // Cobre também o clique em "Watch" quando parte da abertura ainda está na tela.
    const modal = preview && typeof MutationObserver === 'function' ? new MutationObserver(syncPlayback) : null
    if (preview) modal?.observe(preview, { attributes: true, attributeFilter: ['open'] })
    document.addEventListener('visibilitychange', syncPlayback)
    reducedMotion?.addEventListener?.('change', syncPlayback)
    return () => {
      observer.disconnect()
      modal?.disconnect()
      document.removeEventListener('visibilitychange', syncPlayback)
      reducedMotion?.removeEventListener?.('change', syncPlayback)
    }
  }, [])

  async function togglePreview() {
    const player = video.current
    if (!player) return
    manualPlayback.current = player.paused
    if (!player.paused) { player.pause(); return }
    try {
      await player.play()
      void trackEvent('home_preview_opened', { clip_id: id, card: 'films', home_variant: 'film_cartoon' }, '/')
    } catch { setFailed(true) }
  }

  return <section className="edition-opening" aria-labelledby="edition-film-title" data-plugin-layout={layout}>
    <video ref={video} className="edition-screen" poster={poster} src={videoPath} muted playsInline loop preload="metadata"
      aria-label={title} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
    <div className="edition-screen-shade" aria-hidden="true" />
    <div className="edition-play-row">
      {failed ? <a href={videoPath}><UiLabel>Open preview</UiLabel></a>
        : <button type="button" onClick={togglePreview} aria-pressed={playing} aria-label={playing ? 'Pause preview' : 'Play preview'} title={playing ? 'Pause preview' : 'Play preview'}>
          {playing ? <svg viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="2" width="3" height="10" rx="1" /><rect x="8.5" y="2" width="3" height="10" rx="1" /></svg>
            : <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5z" /></svg>}
        </button>}
    </div>
    <div className="edition-foreground">
      <div className="edition-title-block">
        <h1 id="edition-film-title">
          <UiLabel>Turn an idea into</UiLabel>
          <span><UiLabel>a finished AI film.</UiLabel></span>
        </h1>
        <p className="edition-promise" data-home-opening-promise="">
          <UiLabel>Type an idea or script — get a narrated 9:16 AI film with scenes and captions.</UiLabel>
        </p>
      </div>
      <div className="edition-composer" data-home-idea-box="" ref={box}>
        {layout === 'tabs' && <div className="edition-plugin-choices" role="group" aria-label="Where to write">
          <button type="button" aria-pressed={!chatgptTab} onClick={() => setChatgptTab(false)}><UiLabel>Write here</UiLabel></button>
          <button type="button" aria-pressed={chatgptTab} onClick={() => setChatgptTab(true)}><UiLabel>Start in ChatGPT</UiLabel></button>
        </div>}
        {layout === 'tabs' && chatgptTab ? <HomePluginOpening /> : <form onSubmit={event => { event.preventDefault(); submit() }}>
          <label className="edition-sr" htmlFor="edition-idea"><UiLabel>Your film idea</UiLabel></label>
          <textarea id="edition-idea" rows={1} value={value} onChange={e => changeIdea(e.target.value)} placeholder="Write a film idea or paste a script…" />
          {error && <p role="alert">{error}</p>}
          <button className="edition-open-editor" type="submit"><UiLabel>Make my film</UiLabel><span aria-hidden="true">→</span></button>
        </form>}
      </div>
      {layout !== 'tabs' && <HomePluginOpening />}
      {freeLine ? <div className="edition-free-note">{freeLine}</div> : null}
      <div className="edition-social-proof">
        <LiveStatsBadge hideWeekly style={{ color: 'inherit' }} />
        <span>#2 Product of the Day on Fazier</span>
      </div>
    </div>
    {controls}
  </section>
}
