'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { minutes3112, momento3112, primeiraFrase3112, referencia3112, retryNotice3112, tempo3112, tick3112, type Clock, type Line, type Moment } from '@/lib/espera3112'
import { forget3112, medirEspera3112, carregarVoz3112, type FotoDaEspera, type Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import { useFluxoCopy } from './useFluxoCopy'
import { storyboard3112 } from '@/lib/storyboard3112'
import copy from '@/lib/ui/espera3112.json'
import './espera3112.css'

const useNoticeEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type Wait = {
  id: string; start?: number | null; duration: number; motor: string
  script: string; sent: boolean; pending: boolean; normal: number | null
  retry: boolean | number; voice?: Historia2912 | null; checkedClip?: string
  watermark?: boolean; markWidth?: number; markY?: string
}
type Memory = { start: number; clock: Clock; seen: Moment[]; beforeSend?: number; heard?: boolean; touched?: Moment[] }

function restore(id: string, start?: number | null): Memory {
  try {
    const saved = JSON.parse(sessionStorage.getItem('kineo:wait:' + id) || 'null')
    if (saved?.start > 0 && saved.clock && Array.isArray(saved.seen)) return saved
  } catch { /* optional */ }
  return { start: start ?? Date.now(), clock: { elapsed: 0, target: null }, seen: [] }
}

export function useNormal3112(enabled: boolean, motor: string, duration: number, id?: string | null, finished = false) {
  const last = useRef<string>()
  useEffect(() => {
    if (last.current && (finished || (id && id !== last.current))) forget3112(last.current)
    if (finished && id && last.current !== id) forget3112(id)
    if (finished) last.current = undefined
    else if (enabled && id) last.current = id
  }, [enabled, finished, id])
  const [estimate, setEstimate] = useState<{ key: string; motors: Record<string, number | null> }>()
  const key = id + '/' + duration
  useEffect(() => {
    if (!enabled || !id) return
    let active = true
    void medirEspera3112(id, motor, duration).then(motors => {
      if (active) setEstimate({ key, motors })
    })
    return () => { active = false }
  }, [enabled, id, duration, key, motor])
  const value = estimate?.key === key ? estimate.motors[motor] : null
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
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
    const buffer = await context.decodeAudioData(await carregarVoz3112(voice, abort.signal))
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

export function Espera3112({ wait, surface, photos, notify }: {
  wait: Wait; surface: 'film' | 'cartoon'; photos: readonly FotoDaEspera[]; notify?: ReactNode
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
  const estimate = wait.normal ?? referencia3112(wait.motor, wait.duration)
  const prior = memory.clock
  const clock = tick3112(prior, elapsed - beforeSend, estimate, retry, wait.motor, wait.normal == null)
  const label = tempo3112(clock)
  const late = label === 'Taking a little longer.'
  const eta = t(label).replace('#', String(minutes3112(clock)))
  const key = clock.notice ? [id, clock.notice, clock.switches, clock.attempts].join(':') : ''
  const [notice, showNotice] = useState<{ key: string; at: number }>()
  useNoticeEffect(() => {
    if (!key || hidden) return
    try { if (!retryNotice3112(localStorage, key)) return } catch { /* optional */ }
    showNotice({ key, at: clock.elapsed })
  }, [key, hidden]) // eslint-disable-line react-hooks/exhaustive-deps
  const explain = notice?.key === key && clock.elapsed - notice.at < 12
  const title = explain && clock.notice === 'retry' ? t('Filming again') + ' · ' + eta : eta
  const portrait = photos.find(f => f.cena === 0) ?? photos.find(f => f.cena === 1)
  // A 15 s take starts from the first picture alone: another one could show a different person or place.
  const second = wait.duration > 15 || wait.motor === 'kling4' ? photos.find(f => f.cena === 2 && f.url !== portrait?.url) : undefined
  const voice = wait.voice?.geracao === id ? wait.voice : null
  const line = voice && primeiraFrase3112(voice)
  const url = wait.checkedClip
  const motion = url && url !== broken ? url : undefined
  const moment = momento3112(elapsed, !!portrait, !!line, !!second, !!motion, false)
  const [expired, expire] = useState<string>()
  const candidate = (moment === 'scene2' || (motion && elapsed >= 75)) && second ? second : portrait
  const photo = candidate?.url === expired ? undefined : candidate
  const displayed = photo && photo.url === loadedPhoto
  const index = Math.min(Math.floor(elapsed / 9), Math.max(0, cards.length - 1))
  const scene = t('Scene #').replace('#', String(index + 1))
  const caption = photo && photo.cena < 2 ? cards[0] : undefined
  const rolling = !wait.pending || !!motion
  const stage = rolling ? 'Camera rolling' : photos.length ? 'Checking every picture'
    : wait.sent ? 'Setting the light for scene 1' : 'Casting your lead'
  const stay = !rolling && !photos.length && !voice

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
  }, [elapsed, clock.target, clock.motor, clock.noticeAt, clock.attempts, clock.fallback, beforeSend, heard, memory, save]) // eslint-disable-line react-hooks/exhaustive-deps

  function record(kind: 'espera_momento_visto' | 'espera_momento_tocado', name: Moment) {
    if (document.hidden) return
    if (kind === 'espera_momento_visto') {
      if (memory.seen.includes(name)) return
      memory.seen.push(name)
    } else {
      const touched = memory.touched ??= []
      if (touched.includes(name)) return
      touched.push(name)
    }
    save()
    void trackClosedEvent(kind, { ...(kind === 'espera_momento_tocado' ? { generation: id } : {}), moment: name, seconds: Math.max(elapsed, Math.floor((Date.now() - memory.start) / 1000)), surface },
      '/create/' + surface).catch(() => {})
  }
  useEffect(() => {
    if (hidden || !moment || moment === 'ready') return
    if ((moment === 'portrait' || moment === 'scene2') && !displayed) return
    if (moment === 'motion' && (playingClip !== motion)) return
    record('espera_momento_visto', moment)
  }, [hidden, moment, displayed, playingClip, motion]) // eslint-disable-line react-hooks/exhaustive-deps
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
  return <section className="ew-room" data-motion={motion ? true : undefined} data-premiere-layout="fluxo" aria-label={t('Your film is being made')}>
    <div className="ew-copy">
      <div className="ew-time" role="status">
        <span key={title}>{title}</span>
        <div className="ew-track" aria-hidden="true"><i style={{ width: clock.progress + '%' }} /></div>
      </div>
      <h1 data-stage={!motion && moment !== 'scene2' || undefined} aria-live="polite" aria-atomic="true"><span key={heading}>{t(heading)}</span></h1>
      <div className="ew-action" aria-live="polite" aria-atomic="true">
        {motion ? <p>{t('Voice and captions are coming.')}</p>
          : moment === 'line' && voice && line ? heard ? <p>{t('The rest is being filmed.')}</p>
            : !hidden && <Voice voice={voice} line={line} touched={() => record('espera_momento_tocado', 'line')} finish={() => finish(true)} />
          : null}
      </div>
      <div className="ew-note" role="status">
        {late ? <p>{t('Your film is still being made.')}</p>
          : explain && clock.notice === 'switch' ? <p>{t('We switched cameras to keep your film moving')}</p>
          : explain && clock.notice === 'estimate' ? <p>{t('Updated for your camera.')}</p>
          : explain ? <p>{clock.attempts === 1 && <>{t('The first take failed.')}<br /></>}{t("We're filming it again:")}<br />{eta}</p>
          : stay ? <p>{t('Stay a few more seconds')}</p> : notify}
      </div>
    </div>
    <div className="ew-frame">
      {!displayed && (!motion || playingClip !== motion) && <div className="ew-story" key={index} aria-live="polite">
        <span>{scene}</span>
        <p dir="auto">{cards[index] || t(stage)}</p>
        <i aria-hidden="true">{cards.map((_, i) => <b key={i} data-lit={i <= index || undefined} />)}</i>
      </div>}
      {photo && <div className="ew-photo" hidden={!displayed}>
        <img key={photo.url} src={photo.url} onLoad={() => setLoadedPhoto(photo.url)} onError={() => expire(photo.url)} alt={t(photo.cena === 2 ? 'Scene 2, coming up' : 'Your character')} />
        {caption && !motion && moment !== 'line' && <p dir="auto" className="ew-caption" aria-live="polite">{caption}</p>}
      </div>}
      {motion && <button className="ew-play" data-loading={playingClip !== motion && !paused || undefined} data-playing={playingClip === motion || undefined} type="button" aria-label={t(paused ? 'Play' : 'Pause')} onClick={() => {
        const v = video.current
        if (!v) return
        record('espera_momento_tocado', 'motion')
        manualPause.current = !v.paused
        if (v.paused) void v.play().catch(() => pause(true))
        else v.pause()
      }}>
        <video key={motion} ref={video} muted playsInline loop src={motion}
          disablePictureInPicture disableRemotePlayback onContextMenu={e => e.preventDefault()}
          onPlaying={() => { setPlayingClip(motion); pause(false) }}
          onPause={() => pause(true)} onError={() => markBroken(motion)} />
        {wait.watermark !== false && <strong aria-hidden="true" style={{ position: 'absolute', left: '50%', top: wait.markY || '5%',
          transform: 'translate(-50%, -50%)', width: '80%', textAlign: 'center', color: 'rgba(255,255,255,0.92)',
          fontFamily: 'Montserrat, var(--font-manrope, Manrope), sans-serif', fontWeight: 700, fontSize: (4000 / (wait.markWidth || 1080)) + 'cqw', lineHeight: 'normal' }}>
          <b style={{ background: 'rgba(13,13,20,0.55)', padding: '.12em .28em', borderRadius: '.18em', fontWeight: 700 }}>usekineo.com/free</b>
        </strong>}
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>}
    </div>
  </section>
}
