'use client'

import { useEffect, useRef, useState } from 'react'

type Cover = { id: string; title: string | null; poster: string | null; src: string | null; seconds: number | null }
type Photos = (string | null)[]
const empty: Photos = [null, null, null]

/** Mounted under a key per account and film. Visibility and saved words can arrive in either order. */
export function usePortaFotos(videoId: string, ready: boolean) {
  const card = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  const [cover, setCover] = useState<Cover | null>(null)
  const [photos, setPhotos] = useState(empty)
  const [loaded, setLoaded] = useState<Photos>(empty)
  useEffect(() => {
    const node = card.current
    if (seen || !node) return
    let visible = false
    const check = () => {
      if (document.visibilityState === 'hidden') return
      if (observer ? visible : node.getBoundingClientRect().top < innerHeight && node.getBoundingClientRect().bottom > 0) setSeen(true)
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting)
      check()
    })
    if (observer) observer.observe(node)
    else { check(); window.addEventListener('scroll', check, true) }
    document.addEventListener('visibilitychange', check)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('scroll', check, true)
    }
  }, [seen])

  useEffect(() => {
    if (!seen) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    void fetch('/api/film-complete/cover?v=' + encodeURIComponent(videoId),
      { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!controller.signal.aborted && data?.id === videoId) setCover(data) })
      .catch(() => {}).finally(() => clearTimeout(timeout))
    return () => { clearTimeout(timeout); controller.abort() }
  }, [seen, videoId])

  useEffect(() => {
    if (!seen || !ready) return
    let alive = true, timer: ReturnType<typeof setTimeout> | undefined
    const start = performance.now()
    async function read(readOnly: boolean) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), readOnly ? 8000 : 65_000)
      try {
        const response = await fetch('/api/film-complete/photos', {
          method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin',
          signal: controller.signal, cache: 'no-store', body: JSON.stringify({ videoId, readOnly }),
        })
        const result = response.ok ? await response.json() : null
        if (!alive || !Array.isArray(result?.photos)) return
        setPhotos(previous => previous.map((url, i) => {
          const next = result.photos[i]
          return url ?? (typeof next === 'string' && /^https:\/\//i.test(next) ? next : null)
        }))
        if (!result.pending) return
      } catch { /* The first POST may have succeeded. Only check for existing images from here on. */ }
      finally { clearTimeout(timeout) }
      if (alive && performance.now() - start < 70_000) timer = setTimeout(() => void read(true), readOnly ? 3500 : 2000)
    }
    void read(false)
    return () => { alive = false; clearTimeout(timer) }
  }, [seen, ready, videoId])

  return {
    card, markSeen: () => setSeen(true), cover, photos, loaded,
    count: loaded.filter(Boolean).length,
    onLoad: (i: number, url: string) => setLoaded(prev => prev.map((v, j) => i === j ? url : v)),
    onError: (i: number) => {
      setPhotos(prev => prev.map((v, j) => i === j ? null : v))
      setLoaded(prev => prev.map((v, j) => i === j ? null : v))
    },
  }
}
