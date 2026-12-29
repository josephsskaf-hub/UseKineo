'use client'

import { useEffect, useRef } from 'react'

export default function ArrivalFilmPreview({ src, poster, title }: { src: string; poster: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pauseForReducedMotion = () => {
      if (motion.matches) video.pause()
    }
    if (!motion.matches) {
      // Keep the poster and native Play button if the browser declines autoplay.
      void video.play().catch(() => {})
    }
    motion.addEventListener('change', pauseForReducedMotion)
    return () => motion.removeEventListener('change', pauseForReducedMotion)
  }, [])

  return <>
    <link rel="preload" as="image" href={poster} fetchPriority="high" />
    <video ref={ref} data-arrival-film="" width={720} height={1280} src={src} poster={poster} aria-label={title} muted loop playsInline controls preload="none" />
  </>
}
