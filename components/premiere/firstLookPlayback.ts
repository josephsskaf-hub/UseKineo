import { gainAt, holdForLoop, type Film } from '@/lib/firstLook2912'

export type Playback = ReturnType<typeof playback>

// Keep the camera muted even after a tap. The separate master and score need
// independent gains (HTMLMediaElement.volume cannot do this on iPhone).
export function playback(video: HTMLVideoElement, film: Film, ui: {
  tick: (time: number) => void
  playing: (active: boolean) => void
  sound: (active: boolean) => void
  failed: () => void
  ready: () => void
}) {
  const abort = new AbortController()
  let context: AudioContext | undefined
  let buffers: AudioBuffer[] | undefined
  let nodes: { source: AudioBufferSourceNode; gain: GainNode }[] = []
  let enabled = false, running = false, disposed = false, paused = false
  let index = 0, frame = 0, gesture = 0, request = 0, lastTime = 0, watched = 0
  let release: (() => void) | undefined
  let started: number | null = null, heard = false
  const downloads = Promise.all(film.audio.map(async track => {
    const res = await fetch(track.source, { signal: abort.signal })
    if (!res.ok) throw Error('Audio unavailable')
    return res.arrayBuffer()
  })).catch(() => null)

  function stopAudio() {
    for (const node of nodes) { node.source.stop(); node.source.disconnect(); node.gain.disconnect() }
    nodes = []
  }
  let syncAt = 0
  function sync(time: number) {
    if (!enabled || !running || !context || !buffers || document.hidden) return
    const ctx = context
    if (!nodes.length || Math.abs(ctx.currentTime - syncAt - time) > .09) {
      stopAudio()
      syncAt = ctx.currentTime - time
      nodes = film.audio.map((track, i) => {
        const source = ctx.createBufferSource(), gain = ctx.createGain()
        source.buffer = buffers![i]
        source.loop = track.loop
        const offset = track.trim + Math.max(0, time - track.time)
        const wait = Math.max(0, track.time - time)
        gain.gain.value = gainAt(track, time)
        source.connect(gain).connect(ctx.destination)
        if (time < track.time + track.duration) {
          source.start(ctx.currentTime + wait, track.loop ? offset % source.buffer.duration : offset,
            track.duration - Math.max(0, time - track.time))
        } else source.start(0, 0, 0)
        return { source, gain }
      })
    }
    nodes.forEach((n, i) => { n.gain.gain.value = gainAt(film.audio[i], time) })
    heard ||= ctx.state === 'running' && film.audio.some(s => gainAt(s, time) > 0)
  }

  function stop() {
    running = false
    cancelAnimationFrame(frame)
    stopAudio()
    ui.playing(false)
  }
  function finish() {
    const resolve = release
    release = undefined
    stop()
    video.pause()
    resolve?.()
  }
  function play() {
    if (disposed || document.hidden || paused) return
    const current = ++request
    video.muted = true
    video.playbackRate = film.cuts[index].rate
    void video.play().catch(() => {
      if (current === request && !disposed) finish() // Low Power Mode: leave a real play button.
    })
  }
  function seek(next: number) {
    stop()
    index = next
    const cut = film.cuts[index]
    lastTime = cut.time
    ui.tick(lastTime)
    video.currentTime = cut.trim
    play()
  }
  function advance() {
    if (disposed || document.hidden || paused) return
    if (index + 1 < film.cuts.length) seek(index + 1)
    else if (release) finish()
    else seek(0)
  }
  function tick() {
    if (!running || document.hidden || disposed) return
    const cut = film.cuts[index]
    const time = cut.time + Math.max(0, video.currentTime - cut.trim) / cut.rate
    watched += Math.max(0, time - lastTime)
    lastTime = time
    if (time >= cut.time + cut.duration || time >= film.duration) { advance(); return }
    ui.tick(time)
    sync(time)
    frame = requestAnimationFrame(tick)
  }
  function onPlaying() {
    if (document.hidden || paused || disposed) { video.pause(); return }
    if (video.seeking || video.paused || video.ended || running || video.readyState < 2) return
    started ??= Date.now()
    running = true
    ui.playing(true)
    tick()
  }
  function onPause() {
    if (!video.paused || video.ended) return
    stop()
    if (release) finish()
  }
  function silence() {
    request++
    gesture++
    enabled = false
    ui.sound(false)
    finish()
  }
  function visibility() {
    if (document.hidden) silence()
    else play()
  }
  function fail() { finish(); ui.failed() }
  async function tap() {
    if (release) { finish(); return }
    if (document.hidden || disposed) return
    if (enabled && running) { enabled = false; stopAudio(); ui.sound(false); return }
    const token = ++gesture
    paused = false
    try {
      // Both calls must be in the gesture, before the first await on Safari.
      const ctx = context ??= new AudioContext()
      const resumed = ctx.resume()
      play()
      await resumed
      const bytes = await downloads
      if (!bytes) throw Error('Audio unavailable')
      buffers ??= await Promise.all(bytes.map(b => ctx.decodeAudioData(b.slice(0))))
      if (disposed || token !== gesture || document.hidden) return
      if (ctx.state !== 'running') return
      enabled = true
      ui.sound(true)
      sync(lastTime)
    } catch { if (!disposed && token === gesture) fail() }
  }
  function toggle() {
    if (release) { finish(); return }
    if (!running) { paused = false; play() }
    else { paused = true; finish() }
  }
  const listeners = { playing: onPlaying, waiting: stop, seeking: stop, seeked: onPlaying,
    ended: advance, pause: onPause, error: fail }
  for (const [name, handler] of Object.entries(listeners)) video.addEventListener(name, handler)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', silence)
  window.addEventListener('popstate', silence)
  if (film.cuts[0].trim) video.currentTime = film.cuts[0].trim
  play()
  return {
    tap, toggle,
    stats: () => ({ started, played_5s: watched >= 5, sound_on: heard }),
    waitForEnd() {
      if (!holdForLoop(running, document.hidden)) return
      ui.ready()
      return new Promise<void>(resolve => { release = resolve })
    },
    dispose() {
      disposed = true
      request++
      for (const [name, handler] of Object.entries(listeners)) video.removeEventListener(name, handler)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', silence)
      window.removeEventListener('popstate', silence)
      abort.abort()
      finish()
      // Drop the clip from memory. A withdrawn film must not stay buffered.
      video.removeAttribute('src')
      video.load()
      void context?.close().catch(() => {})
    },
  }
}
