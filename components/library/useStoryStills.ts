'use client'

import { useEffect, useState, type RefObject } from 'react'

// A single, short-lived decoder per visible set. No frame leaves this tab.
export function useStoryStills(ref: RefObject<HTMLDivElement | null>, source?: string) {
  const [stills, setStills] = useState<{source:string; frames:string[]}>()
  useEffect(() => {
    const root = ref.current
    if (!root || !source || !window.IntersectionObserver ||
      (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData) return
    let video: HTMLVideoElement | undefined
    let stopped = false
    let timer: number | undefined
    function stop() {
      stopped = true
      window.clearTimeout(timer)
      if (video) {
        video.onloadedmetadata = video.onseeked = video.onerror = null
        video.removeAttribute('src')
        video.load()
      }
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting) || stopped || video) return
      observer.disconnect()
      const player = document.createElement('video')
      video = player
      player.muted = true
      player.playsInline = true
      player.crossOrigin = 'anonymous'
      player.preload = 'metadata'
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const frames: string[] = []
      const marks = [.14,.48,.81]
      player.onerror = stop
      player.onloadedmetadata = () => {
        if (!ctx || !Number.isFinite(player.duration) || player.duration <= 1 || !player.videoWidth) return stop()
        canvas.width = Math.min(player.videoWidth,720)
        canvas.height = Math.min(Math.round(canvas.width * player.videoHeight / player.videoWidth),1280)
        player.currentTime = player.duration * marks[0]
      }
      player.onseeked = () => {
        if (stopped || !ctx) return
        try {
          ctx.drawImage(player,0,0,canvas.width,canvas.height)
          frames.push(canvas.toDataURL('image/jpeg',.85))
          setStills({source, frames:frames.slice()})
          if (frames.length === marks.length) stop()
          else player.currentTime = player.duration * marks[frames.length]
        } catch { stop() }
      }
      timer = window.setTimeout(stop, 12000)
      player.src = source.split('#')[0]
    })
    observer.observe(root)
    return () => {observer.disconnect();stop()}
  }, [source,ref])
  return stills?.source === source ? stills?.frames ?? [] : []
}
