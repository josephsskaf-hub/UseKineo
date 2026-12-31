'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { momento3112, primeiraFrase3112, referencia3112, tempo3112, tick3112, type Clock, type Line, type Moment } from '@/lib/espera3112'
import type { FotoDaEspera, Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import { useFluxoCopy } from './useFluxoCopy'
import { storyboard3112 } from '@/lib/storyboard3112'
import copy from '@/lib/ui/espera3112.json'
import './espera3112.css'

export type Wait = {
  id: string; start?: number | null; duration: number; motor: string
  script: string; sent: boolean; pending: boolean; normal: number | null
  retry: boolean; voice?: Historia2912 | null; checkedClip?: string
}
type Memory = { start: number; clock: Clock; seen: Moment[]; beforeSend?: number; heard?: boolean }

function restore(id: string, start?: number | null): Memory {
  try {
    const saved = JSON.parse(sessionStorage.getItem('kineo:wait:' + id) || 'null')
    if (saved?.start > 0 && saved.clock && Array.isArray(saved.seen)) return saved
  } catch { /* optional */ }
  return { start: start ?? Date.now(), clock: { elapsed: 0, target: null }, seen: [] }
}

// Load the measurement during review. The storyboard itself uses no network.
export function useNormal3112(enabled: boolean, motor: string, duration: number) {
  const [estimate, setEstimate] = useState<{ key: string; seconds: number | null }>()
  const key = motor + '/' + duration
  useEffect(() => {
    if (!enabled) return
    const abort = new AbortController()
    const save = (seconds: number | null) => {
      if (!abort.signal.aborted) setEstimate({ key, seconds })
    }
    void fetch('/api/film-preview/wait?motor=' + encodeURIComponent(motor) + '&duration=' + duration, { signal: abort.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => save(Number.isFinite(data?.seconds) && data.seconds > 0 ? data.seconds : null))
      .catch(() => save(null))
    return () => abort.abort()
  }, [enabled, duration, key, motor])
  return estimate?.key === key ? estimate.seconds ?? referencia3112(motor, duration) : null
}

export function useReadyTitle3112(ready: boolean) {
  const t = useFluxoCopy(copy)
  const title = '▶ ' + t('Your film is ready')
  useEffect(() => {
    if (!ready) return
    const before = document.title
    document.title = title
    return () => { if (document.title === title) document.title = before }
  }, [ready, title])
}

// The audio device enforces the cut, including while the main thread is suspended.
export function playLine(voice: Historia2912, line: Line, ended: () => void, failed: () => void) {
  const context = new AudioContext()
  const abort = new AbortController()
  let source: AudioBufferSourceNode | undefined
  const stop = () => {
    abort.abort()
    if (source) { source.onended = null; source.stop(); source.disconnect() }
    void context.close().catch(() => {})
  }
  const play = async () => {
    await context.resume()
    const res = await fetch(voice.url, { signal: abort.signal })
    if (!res.ok) throw Error()
    const buffer = await context.decodeAudioData(await res.arrayBuffer())
    if (abort.signal.aborted) return
    if (buffer.duration < line.end) throw Error()
    source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    source.onended = () => { stop(); ended() }
    source.start(0, line.start, line.end - line.start)
  }
  void play().catch(() => { if (!abort.signal.aborted) { stop(); failed() } })
  return stop
}

function Voice({ voice, line, touched, finish }: {
  voice: Historia2912; line: Line; touched: () => void; finish: () => void
}) {
  const t = useFluxoCopy(copy)
  const [playing, set] = useState(false)
  const cancel = useRef<() => void>()
  useLayoutEffect(() => () => cancel.current?.(), [])
  function listen() {
    if (cancel.current || document.hidden) return
    touched()
    set(true)
    const timeout = setTimeout(() => { cancel.current?.(); finish() }, 10000)
    const done = () => { clearTimeout(timeout); cancel.current = undefined; finish() }
    const fail = () => { clearTimeout(timeout); cancel.current = undefined; set(false) }
    try {
      const stop = playLine(voice, line, done, fail)
      cancel.current = () => { clearTimeout(timeout); stop() }
    } catch { fail() }
  }
  if (!playing) return <button type="button" onClick={listen}><span aria-hidden="true">▶ </span>{t('Hear the first line')}</button>
  return <p dir="auto" className="ew-sub">{line.words.map((w, i) =>
    <span key={i}>{i && i % 6 === 0 ? <br /> : null}{w.word} </span>)}</p>
}

export function Espera3112({ wait, surface, photos, clip, notify }: {
  wait: Wait; surface: 'film' | 'cartoon'; photos: readonly FotoDaEspera[]; clip?: string | null; notify?: ReactNode
}) {
  const t = useFluxoCopy(copy)
  const { id, retry } = wait
  const cards = useMemo(() => storyboard3112(wait.script), [wait.script])
  const [memory] = useState(() => restore(id, wait.start ?? wait.voice?.inicio))
  const [now, update] = useState(Date.now)
  const [hidden, hide] = useState(() => typeof document === 'undefined' || document.hidden)
  const [broken, markBroken] = useState('')
  const [loadedPhoto, setLoadedPhoto] = useState<string>()
  const [playingClip, setPlayingClip] = useState<string>()
  const [heard, finish] = useState(memory.heard)
  const [paused, pause] = useState(false)
  const manualPause = useRef(false)
  const video = useRef<HTMLVideoElement>(null)
  const elapsed = Math.max(0, Math.floor((now - memory.start) / 1000))
  // The measured interval starts at the POST. The storyboard starts at the click.
  const beforeSend = wait.sent ? memory.beforeSend ?? 0 : elapsed
  const clock = tick3112(memory.clock, elapsed - beforeSend, wait.normal, retry && !hidden)
  const eta = clock.target == null ? t('# s elapsed').replace('#', String(elapsed))
    : t(tempo3112(clock)).replace('#', String(Math.max(1, Math.round((clock.target - clock.elapsed) / 60))))
  const again = clock.retryAt !== undefined && clock.elapsed - clock.retryAt < 12
  const title = again ? t('Filming again') + ' · ' + eta : eta
  const portrait = photos.find(f => f.cena === 0) ?? photos.find(f => f.cena === 1)
  const second = photos.find(f => f.cena === 2 && f.url !== portrait?.url)
  const voice = wait.voice?.geracao === id ? wait.voice : null
  const line = voice && primeiraFrase3112(voice)
  const url = wait.checkedClip || clip
  const motion = url && url !== broken ? url : undefined
  const moment = momento3112(elapsed, !!portrait, !!line, !!second, !!motion, false)
  const photo = (moment === 'scene2' || (motion && elapsed >= 75)) && second ? second : portrait
  const displayed = photo && photo.url === loadedPhoto
  const index = Math.min(Math.floor(elapsed / 9), Math.max(0, cards.length - 1))
  const scene = t('Scene #').replace('#', String(index + 1))
  const caption = photo && photo.cena < 2 ? cards[0] : undefined
  const rolling = !wait.pending || !!motion
  const stage = rolling ? 'Camera rolling' : photos.length ? 'Checking every picture'
    : wait.sent ? 'Setting the light for scene 1' : 'Casting your lead'
  const stay = !rolling && !photos.length && !voice
  const blurred = surface === 'film' && !wait.checkedClip

  const save = useCallback(() => {
    try { sessionStorage.setItem('kineo:wait:' + id, JSON.stringify(memory)) } catch { /* optional */ }
  }, [memory, id])
  useEffect(() => {
    const previous = document.title
    const refresh = () => { update(Date.now()); hide(document.hidden) }
    const timer = setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
      document.title = previous
    }
  }, [])
  useEffect(() => { document.title = title }, [title])
  useEffect(() => {
    memory.clock = clock
    memory.beforeSend = beforeSend
    memory.heard = heard
    save()
  }, [elapsed, clock.target, clock.retryAt, beforeSend, heard, memory, save]) // eslint-disable-line react-hooks/exhaustive-deps

  function record(kind: 'espera_momento_visto' | 'espera_momento_tocado', name: Moment) {
    if (document.hidden) return
    if (kind === 'espera_momento_visto') {
      if (memory.seen.includes(name)) return
      memory.seen.push(name)
      save()
    }
    void trackClosedEvent(kind, { moment: name, seconds: Math.max(elapsed, Math.floor((Date.now() - memory.start) / 1000)), surface },
      '/create/' + surface).catch(() => {})
  }
  useEffect(() => {
    if (hidden || !moment || moment === 'ready') return
    if ((moment === 'portrait' || moment === 'scene2') && !displayed) return
    if (moment === 'motion' && (playingClip !== motion || blurred)) return
    record('espera_momento_visto', moment)
  }, [hidden, moment, displayed, playingClip, motion, blurred]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const v = video.current
    if (!v || !motion) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (hidden || reduce.matches || manualPause.current) { v.pause(); pause(true) }
      else void v.play().catch(() => pause(true))
    }
    sync()
    reduce.addEventListener?.('change', sync)
    return () => { reduce.removeEventListener?.('change', sync); v.pause() }
  }, [motion, hidden])

  const heading = motion ? 'First look' : moment === 'scene2' ? 'Scene 2, coming up' : stage
  const progress = clock.target ? Math.min(97, Math.round(100 * clock.elapsed / clock.target)) : null
  return <section className="ew-room" data-motion={motion ? true : undefined} data-premiere-layout="fluxo" aria-label={t('Your film is being made')}>
    <div className="ew-copy">
      <div className="ew-time" role="status">
        <span key={title}>{title}</span>
        <div className="ew-track" aria-hidden="true"><i style={{ width: progress == null ? '0%' : progress + '%' }} /></div>
      </div>
      <h1 data-stage={!motion && moment !== 'scene2' || undefined} aria-live="polite" aria-atomic="true"><span key={heading}>{t(heading)}</span></h1>
      <div className="ew-action" aria-live="polite" aria-atomic="true">
        {motion ? <p>{t('Voice and captions are coming.')}</p>
          : moment === 'line' && voice && line ? heard ? <p>{t('The rest is being filmed.')}</p>
            : !hidden && <Voice voice={voice} line={line} touched={() => record('espera_momento_tocado', 'line')} finish={() => finish(true)} />
          : null}
      </div>
      <div className="ew-note" role="status">{again ? <p>{t('The first take failed.')}<br />{t("We're filming it again:")}<br />{t('about 1 more minute.')}</p> : stay ? <p>{t('Stay a few more seconds')}</p> : notify}</div>
    </div>
    <div className="ew-frame">
      {!displayed && (!motion || playingClip !== motion) && <div className="ew-story" key={index} aria-live="polite">
        <span>{scene}</span>
        <p dir="auto">{cards[index] || t(stage)}</p>
        <i aria-hidden="true">{cards.map((_, i) => <b key={i} data-lit={i <= index || undefined} />)}</i>
      </div>}
      {photo && <div className="ew-photo" hidden={!displayed}>
        <img key={photo.url} src={photo.url} onLoad={() => setLoadedPhoto(photo.url)} alt={t(photo.cena === 2 ? 'Scene 2, coming up' : 'Your character')} />
        {caption && !motion && moment !== 'line' && <p dir="auto" className="ew-caption" aria-live="polite">{caption}</p>}
      </div>}
      {motion && <button className="ew-play" data-loading={playingClip !== motion && !paused || undefined} data-playing={playingClip === motion && !blurred || undefined} type="button" aria-label={t(paused ? 'Play' : 'Pause')} onClick={() => {
        const v = video.current
        if (!v) return
        record('espera_momento_tocado', 'motion')
        manualPause.current = !v.paused
        if (v.paused) void v.play().catch(() => pause(true))
        else v.pause()
      }}>
        <video key={motion} ref={video} muted playsInline loop src={motion} data-protected={blurred || undefined}
          disablePictureInPicture disableRemotePlayback onContextMenu={e => e.preventDefault()}
          onPlaying={() => { setPlayingClip(motion); pause(false) }}
          onPause={() => pause(true)} onError={() => markBroken(motion)} />
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>}
    </div>
  </section>
}
