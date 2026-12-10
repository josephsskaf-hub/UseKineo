'use client'

import { useEffect, useRef, type RefObject } from 'react'

const detailPoints = [[.36, .42], [.57, .38], [.67, .48]]
const zoom = 2.2
const panelRatio = 4 / 3

export default function OpeningDetail({ video }: { video: RefObject<HTMLVideoElement> }) {
  const overlay = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const player = video.current
    const layer = overlay.current
    const rectangle = marker.current
    const panel = canvas.current
    const context = panel?.getContext('2d', { alpha: false })
    const opening = layer?.parentElement
    const foreground = opening?.querySelector('.edition-foreground')
    if (!player || !layer || !rectangle || !panel || !context || !opening || !foreground) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia('(min-width: 760px) and (pointer: fine)')
    let point: [number, number] | null = null
    let scheduled = 0
    const hasVideoFrames = typeof player.requestVideoFrameCallback === 'function'

    const stop = () => {
      if (!scheduled) return
      if (hasVideoFrames) player.cancelVideoFrameCallback(scheduled)
      else cancelAnimationFrame(scheduled)
      scheduled = 0
    }

    const paint = () => {
      if (player.readyState < 2) return
      const frame = player.getBoundingClientRect()
      if (!frame.width || !frame.height) return
      const width = player.videoWidth
      const height = player.videoHeight
      const scale = Math.max(frame.width / width, frame.height / height)
      // Translate the visible CSS crop (object-fit: cover) to native video pixels.
      const [horizontal, vertical] = getComputedStyle(player!).objectPosition.split(' ').map(parseFloat)
      const offsetX = (frame.width - width * scale) * horizontal / 100
      const offsetY = (frame.height - height * scale) * vertical / 100
      const [x, y] = reduced.matches ? detailPoints[0]
        : point ?? detailPoints[Math.floor(player.currentTime / 5) % detailPoints.length]
      const cropWidth = Math.min(panel.clientWidth / zoom, frame.width, frame.height * panelRatio) / scale
      const cropHeight = cropWidth / panelRatio
      const left = Math.max(0, Math.min(frame.width - cropWidth * scale, x * frame.width - cropWidth * scale / 2))
      const top = Math.max(0, Math.min(frame.height - cropHeight * scale, y * frame.height - cropHeight * scale / 2))
      const bounds = layer.getBoundingClientRect()

      context.drawImage(player!, (left - offsetX) / scale, (top - offsetY) / scale,
        cropWidth, cropHeight, 0, 0, panel.width, panel.height)
      rectangle.style.width = `${cropWidth * scale}px`
      rectangle.style.height = `${cropHeight * scale}px`
      rectangle.style.transform = `translate(${frame.left - bounds.left + left}px,${frame.top - bounds.top + top}px)`
      layer.dataset.ready = ''
    }

    const schedule = () => {
      stop()
      paint()
      if (player.paused || document.hidden) return
      scheduled = hasVideoFrames
        ? player.requestVideoFrameCallback(schedule)
        : requestAnimationFrame(schedule)
    }

    const followPointer = (event: PointerEvent) => {
      if (reduced.matches || !desktop.matches || event.pointerType !== 'mouse') return
      if (event.target instanceof Element && event.target.closest('a,button,textarea')) return
      const frame = player.getBoundingClientRect()
      point = [(event.clientX - frame.left) / frame.width, (event.clientY - frame.top) / frame.height]
      paint()
    }
    const reset = () => { point = null; paint() }
    const place = () => {
      const gap = layer.getBoundingClientRect().bottom - foreground.getBoundingClientRect().top + 12
      layer.style.setProperty('--edition-detail-mobile-bottom', `${gap}px`)
      paint()
    }
    const resize = new ResizeObserver(place)
    resize.observe(player)
    resize.observe(panel)
    resize.observe(foreground)
    opening.addEventListener('pointermove', followPointer)
    opening.addEventListener('pointerleave', reset)
    player.addEventListener('loadeddata', schedule)
    player.addEventListener('play', schedule)
    player.addEventListener('pause', stop)
    reduced.addEventListener('change', reset)
    desktop.addEventListener('change', reset)
    place()
    schedule()
    return () => {
      stop()
      resize.disconnect()
      opening.removeEventListener('pointermove', followPointer)
      opening.removeEventListener('pointerleave', reset)
      player.removeEventListener('loadeddata', schedule)
      player.removeEventListener('play', schedule)
      player.removeEventListener('pause', stop)
      reduced.removeEventListener('change', reset)
      desktop.removeEventListener('change', reset)
    }
  }, [video])

  return <div ref={overlay} className="edition-detail-layer" aria-hidden="true">
    <span ref={marker} className="edition-detail-marker" />
    <canvas ref={canvas} className="edition-detail-panel" width={512} height={384} />
  </div>
}
