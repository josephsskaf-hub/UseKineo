'use client'

import { useEffect, useState, type RefObject } from 'react'

// One short-lived decoder per film, shared by every set on the page. No frame leaves this tab.
type Reader = (frames: string[]) => void
type Job = { frames: string[]; readers: Set<Reader>; done: boolean; stop: () => void }
const jobs = new Map<string, Job>()
const KEEP = 4

function decode(source: string): Job {
  const player = document.createElement('video')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const marks = [.14,.48,.81]
  let timer: number | undefined
  const job: Job = { frames: [], readers: new Set(), done: false, stop }
  function stop() {
    if (job.done) return
    job.done = true
    window.clearTimeout(timer)
    player.onloadedmetadata = player.onseeked = player.onerror = null
    player.removeAttribute('src')
    player.load()
  }
  player.muted = true
  player.playsInline = true
  player.crossOrigin = 'anonymous'
  player.preload = 'metadata'
  player.onerror = stop
  player.onloadedmetadata = () => {
    if (!ctx || !Number.isFinite(player.duration) || player.duration <= 1 || !player.videoWidth) return stop()
    canvas.width = Math.min(player.videoWidth,720)
    canvas.height = Math.min(Math.round(canvas.width * player.videoHeight / player.videoWidth),1280)
    player.currentTime = player.duration * marks[0]
  }
  player.onseeked = () => {
    if (job.done || !ctx) return
    try {
      ctx.drawImage(player,0,0,canvas.width,canvas.height)
      job.frames.push(canvas.toDataURL('image/jpeg',.85))
      const frames = job.frames.slice()
      job.readers.forEach(read => read(frames))
      if (frames.length === marks.length) stop()
      else player.currentTime = player.duration * marks[frames.length]
    } catch { stop() }
  }
  timer = window.setTimeout(stop, 12000)
  player.src = source.split('#')[0]
  for (const [film, old] of jobs) { if (jobs.size < KEEP) break; if (!old.readers.size) jobs.delete(film) }
  jobs.set(source, job)
  return job
}

export function useStoryStills(ref: RefObject<HTMLDivElement | null>, source?: string) {
  const [stills, setStills] = useState<{source:string; frames:string[]}>()
  useEffect(() => {
    const root = ref.current
    if (!root || !source || !window.IntersectionObserver ||
      (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData) return
    const read: Reader = frames => setStills({source, frames})
    let joined: Job | undefined
    const join = () => {
      const known = jobs.get(source)
      // A film that stopped before its first frame gets another chance.
      joined = known && (known.frames.length || !known.done) ? known : decode(source)
      joined.readers.add(read)
      if (joined.frames.length) read(joined.frames.slice())
    }
    const observer = new IntersectionObserver(entries => {
      if (joined || !entries.some(e => e.isIntersecting)) return
      observer.disconnect()
      join()
    })
    if (jobs.get(source)?.frames.length) join()
    else observer.observe(root)
    return () => {
      observer.disconnect()
      if (!joined) return
      joined.readers.delete(read)
      if (joined.readers.size || joined.frames.length === 3) return
      joined.stop()
      if (jobs.get(source) === joined) jobs.delete(source)
    }
  }, [source,ref])
  return stills?.source === source ? stills?.frames ?? [] : []
}
