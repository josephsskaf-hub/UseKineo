'use client'

import { useRef } from 'react'

// played measures playback, not the cursor: seeking past 3s is not a watch.
export default function EmailPlayer({ src }: { src: string }) {
  const counted = useRef(false)
  return <video src={src} autoPlay muted loop playsInline preload="metadata" onTimeUpdate={event => {
    const video = event.currentTarget
    if (counted.current || video.seeking || document.visibilityState !== 'visible') return
    const ranges = video.played
    let seconds = 0
    for (let i = 0; i < ranges.length; i++) seconds += ranges.end(i) - ranges.start(i)
    if (seconds < 3) return
    counted.current = true
    void fetch(src, { method: 'POST', keepalive: true, headers: { 'X-Kineo-Watched': '3' } }).catch(() => {})
  }} />
}
