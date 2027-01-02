'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { meioAtivo3112, cortarFrase3112, minutes3112, momento3112, primeiraFrase3112, referencia3112, retryNotice3112, tempo3112, tick3112, type Clock, type Line, type Moment } from '@/lib/espera3112'
import { forget3112, medirEspera3112, carregarVoz3112, type FotoDaEspera, type Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import { useFluxoCopy } from './useFluxoCopy'
import { storyboard3112, middleCards3112, middleStep3112 } from '@/lib/storyboard3112'
import copy from '@/lib/ui/espera3112.json'
import './espera3112.css'

import { PERGUNTA_DA_IA_0201 } from '@/lib/growth/pergunta0201'

const useNoticeEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type Wait = {
  id: string; start?: number | null; duration: number; motor: string
  script: string; sent: boolean; pending: boolean; normal: number | null
  internal?: boolean
  retry: boolean | number; voice?: Historia2912 | null; checkedClip?: string; draft?: string; filming?: boolean
  watermark?: boolean; markWidth?: number; markY?: string
}
type Memory = { start: number; clock: Clock; seen: Moment[]; beforeSend?: number; heard?: boolean; heardNext?: boolean; shown?: number[]; away?: number; hiddenAt?: number; touched?: Moment[] }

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

const decoded = new WeakMap<Historia2912, AudioBuffer>()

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
    const buffer = decoded.get(voice) ?? await context.decodeAudioData(await carregarVoz3112(voice, abort.signal))
    if (voice.segunda) decoded.set(voice, buffer)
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

function Voice({ voice, line, touched, finish, release, next }: {
  next?: boolean; release: () => void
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
    const fail = () => { clearTimeout(timeout); cancel.current = undefined; release(); set(false) }
    try {
      const stop = playLine(voice, line, done, fail)
      cancel.current = () => { clearTimeout(timeout); stop() }
    } catch { fail() }
  }
  if (!playing) return <button type="button" onClick={listen}><span aria-hidden="true">▶ </span>{t(next ? 'Hear the next line' : 'Hear the first line')}</button>
  return <p dir="auto" className="ew-sub">{line.words.map((w, i) =>
    <span key={i}>{i && i % 6 === 0 ? <br /> : null}{w.word} </span>)}</p>
}

export function Espera3112({ wait, surface, photos, notify, earlyNotify }: {
  earlyNotify?: (id: string, start: number, photoSeen: boolean) => ReactNode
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
  // The remaining time after a first look was measured in 15 s films only.
  const take = (wait.duration > 15 ? undefined : wait.draft) ?? wait.checkedClip
  const clock = tick3112(prior, elapsed - beforeSend, estimate, retry, wait.motor, wait.normal == null,
    meioAtivo3112(wait.internal) && !!take && take !== broken)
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
  const url = wait.draft ?? wait.checkedClip
  const narracao = useRef<HTMLAudioElement>(null)
  const [pedirSom, mostrarSom] = useState(false)
  const bloqueado = useRef(false)
  const visto = useRef(false)
  const motion = url && url !== broken ? url : undefined
  const enabled = meioAtivo3112(wait.internal)
  const board = useMemo(() => enabled ? middleCards3112(wait.script) : null, [enabled, wait.script])
  const [heardNext, finishNext] = useState(memory.heardNext)
  const [held, hold] = useState<number>()
  const pausedFor = (memory.away ?? 0) + (memory.hiddenAt === undefined ? 0 : Math.max(0, elapsed - memory.hiddenAt))
  const seconds = enabled && elapsed >= 75 ? held ?? Math.max(75, elapsed - pausedFor) : elapsed
  const next = board && board.cards.length >= 2 && voice?.segunda ? cortarFrase3112(voice, voice.segunda) : null
  const [expired, expire] = useState<string>()
  const step = board && middleStep3112(seconds, board, memory.shown ?? [], !!next, !!motion,
    !!portrait && portrait.url !== expired, !!second && second.url !== expired)
  const moment = wait.draft && motion ? 'motion' : step?.moment ?? momento3112(seconds, !!portrait, !!line, !!second, !!motion, false)
  const candidate = step ? (step.photo === 1 ? portrait : step.photo === 2 ? second : undefined)
    : (moment === 'scene2' || (motion && elapsed >= 75)) && second ? second : portrait
  const photo = candidate?.url === expired ? undefined : candidate
  const loaded = useRef(new Set<string>())
  const displayed = photo && (photo.url === loadedPhoto || (enabled && loaded.current.has(photo.url)))
  const [photoSeen, markPhoto] = useState(false)
  useEffect(() => {
    if (displayed && !hidden) markPhoto(true)
  }, [displayed, hidden])
  const stills = enabled && seconds >= 75 && !motion && (step || (portrait && second))
    ? [portrait, second].filter((f): f is FotoDaEspera => !!f && f.url !== expired) : photo ? [photo] : []
  const index = Math.min(Math.floor(elapsed / 9), Math.max(0, cards.length - 1))
  const scene = t('Scene #').replace('#', String(step?.scene ?? index + 1))
  const caption = step && photo ? board?.cards[photo.cena === 2 ? 1 : 0] : photo && photo.cena < 2 ? cards[0] : undefined
  const rolling = !wait.pending || !!motion
  const stage = rolling ? 'Camera rolling' : photos.length ? 'Checking every picture'
    : wait.sent ? 'Setting the light for scene 1' : 'Casting your lead'
  const stay = !rolling && !photos.length && !voice

  const save = useCallback(() => {
    try { sessionStorage.setItem('kineo:wait:' + id, JSON.stringify(memory)) } catch { /* optional */ }
  }, [memory, id])
  useEffect(() => {
    const previous = document.title
    const refresh = () => {
      const time = Date.now()
      if (enabled) {
        const sec = Math.floor((time - memory.start) / 1000)
        if (document.hidden && memory.hiddenAt === undefined) {
          memory.hiddenAt = Math.max(75, sec)
          hold(undefined)
          save()
        } else if (!document.hidden && memory.hiddenAt !== undefined) {
          memory.away = (memory.away ?? 0) + Math.max(0, sec - memory.hiddenAt)
          delete memory.hiddenAt
          save()
        }
      }
      update(time)
      hide(document.hidden)
    }
    if (enabled && (document.hidden || memory.hiddenAt !== undefined)) refresh()
    const timer = setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
      document.title = previous
    }
  }, [enabled, memory, save])
  useEffect(() => { document.title = title }, [title])
  useEffect(() => {
    memory.clock = clock
    memory.beforeSend = beforeSend
    memory.heard = heard
    if (enabled) {
      memory.heardNext = heardNext
      if (!hidden && !photo && !motion && elapsed < 75 && index >= 2 && !memory.shown?.includes(index)) (memory.shown ??= []).push(index)
    }
    save()
  }, [elapsed, clock.target, clock.motor, clock.noticeAt, clock.attempts, clock.fallback, beforeSend, heard, heardNext, memory, save, enabled, hidden, photo, motion, index]) // eslint-disable-line react-hooks/exhaustive-deps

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
    if ((moment === 'portrait' || moment === 'scene2') && !displayed && step?.photo !== 0) return
    if (moment === 'motion' && (playingClip !== motion)) return
    record('espera_momento_visto', moment)
  }, [hidden, moment, displayed, playingClip, motion, step?.photo]) // eslint-disable-line react-hooks/exhaustive-deps
  function ouvir(v: HTMLVideoElement, a: HTMLAudioElement) {
    a.currentTime = v.currentTime
    void a.play().then(() => {
      if (a !== narracao.current) return
      bloqueado.current = false
      mostrarSom(false)
    }).catch(erro => {
      if (a !== narracao.current || erro?.name === 'AbortError') return
      bloqueado.current = true
      mostrarSom(true)
    })
  }
  function tocar(v: HTMLVideoElement) {
    void v.play().catch(() => pause(true))
  }
  useEffect(() => {
    const v = video.current
    if (!v || !motion) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (hidden || reduce.matches || manualPause.current) { v.pause(); pause(true) }
      else tocar(v)
    }
    sync()
    reduce.addEventListener?.('change', sync)
    return () => { reduce.removeEventListener?.('change', sync); v.pause() }
  }, [motion, hidden, wait.draft && voice?.url])

  useEffect(() => { if (motion) hold(undefined) }, [motion])
  const speech = moment === 'line2' ? next : moment === 'line' ? line : null
  const mensagemPrevia = wait.filming
    ? t('We spotted a mistake in this take. Filming it again.')
    : t('The final film is sharper, with captions.')
  const heading = wait.draft && motion ? 'First look' : step ? step.moment === 'ending' ? t('How it ends') : step.moment === 'line2' ? t(stage) : scene
    : motion ? 'First look' : moment === 'scene2' ? 'Scene 2, coming up' : stage
  const note = late ? <p>{t('Your film is still being made.')}</p>
    : explain && clock.notice === 'switch' ? <p>{t('We switched cameras to keep your film moving')}</p>
    : explain && clock.notice === 'estimate' ? <p>{t('Updated for your camera.')}</p>
    : explain ? <p>{clock.attempts === 1 && <>{t('The first take failed.')}{earlyNotify ? ' ' : <br />}</>}{t("We're filming it again:")}{earlyNotify ? ' ' : <br />}{eta}</p>
    : stay ? <p>{t('Stay a few more seconds')}</p> : null
  return <section className="ew-room" data-survey={earlyNotify && surface === 'film' && PERGUNTA_DA_IA_0201 !== 'off' || undefined} data-early={earlyNotify ? true : undefined} data-middle={step ? true : undefined} data-motion={motion ? true : undefined} data-premiere-layout="fluxo" aria-label={t('Your film is being made')}>
    <div className="ew-copy">
      <div className="ew-time" role="status">
        <span key={title}>{title}</span>
        <div className="ew-track" aria-hidden="true"><i style={{ width: clock.progress + '%' }} /></div>
      </div>
      <h1 data-stage={!motion && (moment !== 'scene2' || !!step) || undefined} aria-live="polite" aria-atomic="true"><span key={heading}>{step ? heading : t(heading)}</span></h1>
      <div className="ew-action" aria-live="polite" aria-atomic="true">
        {motion ? <p>{wait.draft ? mensagemPrevia : t('Voice and captions are coming.')}</p>
          : speech && voice ? (moment === 'line2' ? heardNext : heard) ? <p>{t('The rest is being filmed.')}</p>
            : !hidden && <Voice voice={voice} line={speech} next={moment === 'line2'} release={() => hold(undefined)}
              touched={() => { if (enabled) hold(seconds); record('espera_momento_tocado', moment === 'line2' ? 'line2' : 'line') }}
              finish={() => { hold(undefined); if (moment === 'line2') finishNext(true); else finish(true) }} />
          : null}
      </div>
      <div className="ew-note" role="status">
        {earlyNotify ? <><div className="ew-context">{note}</div>{earlyNotify(id, memory.start, photoSeen)}</> : note ?? notify}
      </div>
    </div>
    <div className="ew-frame">
      {!displayed && (!motion || playingClip !== motion) && <div className="ew-story" key={step?.scene ?? index} aria-live="polite">
        <span>{step ? heading : scene}</span>
        <p dir="auto">{step ? step.text || t(stage) : cards[index] || t(stage)}</p>
        <i aria-hidden="true">{Array.from({ length: step && board ? board.cards.length + 1 : cards.length }, (_, i) =>
          <b key={i} data-lit={i <= (step ? step.scene - 1 : index) || undefined} />)}</i>
      </div>}
      {stills.map(still => <div key={still.url} className="ew-photo" hidden={!displayed || still !== photo}>
        <img key={still.url} src={still.url} onLoad={() => { loaded.current.add(still.url); setLoadedPhoto(still.url) }} onError={() => expire(still.url)} alt={t(still.cena === 2 ? 'Scene 2, coming up' : 'Your character')} />
        {still === photo && caption && !motion && moment !== 'line' && moment !== 'line2' && <p dir="auto" className="ew-caption" aria-live="polite">{caption}</p>}
      </div>)}
      {motion && <button className="ew-play" data-loading={playingClip !== motion && !paused || undefined} data-playing={playingClip === motion || undefined} type="button" aria-label={t(paused ? 'Play' : 'Pause')} onClick={() => {
        const v = video.current
        if (!v) return
        record('espera_momento_tocado', 'motion')
        manualPause.current = !v.paused
        if (v.paused) tocar(v)
        else v.pause()
      }}>
        {wait.draft && voice && <audio ref={narracao} src={voice.url} preload="auto" />}
        <video key={motion} ref={video} muted playsInline loop src={motion}
          onWaiting={() => narracao.current?.pause()}
          onTimeUpdate={ev => {
            if (!wait.draft || hidden) return
            const v = ev.currentTarget, a = narracao.current
            if (a && !bloqueado.current && !v.paused && (!a.ended || v.currentTime < 1) && Math.abs(v.currentTime - a.currentTime) > 0.35) {
              if (a.paused) ouvir(v, a)
              else a.currentTime = v.currentTime
            }
            if (visto.current || v.currentTime < 5) return
            visto.current = true
            try {
              const key = 'kineo:rascunho:' + id
              if (sessionStorage.getItem(key)) return
              sessionStorage.setItem(key, '1')
            } catch { /* storage indisponível */ }
            void trackClosedEvent('rascunho_visto_0101', { generation: id, segundos: 5 })
          }}
          disablePictureInPicture disableRemotePlayback onContextMenu={e => e.preventDefault()}
          onPlaying={ev => {
            setPlayingClip(motion)
            pause(false)
            const a = narracao.current
            if (a && !bloqueado.current && !a.ended) ouvir(ev.currentTarget, a)
          }}
          onPause={() => { narracao.current?.pause(); pause(true) }} onError={() => markBroken(motion)} />
        {wait.watermark !== false && <strong aria-hidden="true" style={{ position: 'absolute', left: '50%', top: wait.markY || '5%',
          transform: 'translate(-50%, -50%)', width: '80%', textAlign: 'center', color: 'rgba(255,255,255,0.92)',
          fontFamily: 'Montserrat, var(--font-manrope, Manrope), sans-serif', fontWeight: 700, fontSize: (4000 / (wait.markWidth || 1080)) + 'cqw', lineHeight: 'normal' }}>
          <b style={{ background: 'rgba(13,13,20,0.55)', padding: '.12em .28em', borderRadius: '.18em', fontWeight: 700 }}>usekineo.com/free</b>
        </strong>}
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>}
      {motion && wait.draft && voice && pedirSom && <button type="button" className="ew-sound" onClick={() => {
        const v = video.current, a = narracao.current
        if (!v || !a) return
        manualPause.current = false
        if (v.paused) tocar(v)
        ouvir(v, a)
      }}>{t('Tap for sound')}</button>}
    </div>
  </section>
}
