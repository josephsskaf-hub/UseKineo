'use client'

import { useEffect, useRef, type RefObject } from 'react'

const detailPoints = [[.36, .42], [.57, .38], [.67, .48]]
const zoom = 2.2
const panelRatio = 4 / 3
const hasArea = (...sizes: number[]) => sizes.every(size => Number.isFinite(size) && size > 0)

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

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia?.('(min-width: 760px) and (pointer: fine)')
    let point: [number, number] | null = null
    let scheduled = 0
    const hasVideoFrames = typeof player.requestVideoFrameCallback === 'function'
      && typeof player.cancelVideoFrameCallback === 'function'

    const stop = () => {
      if (!scheduled) return
      if (hasVideoFrames) player.cancelVideoFrameCallback(scheduled)
      else cancelAnimationFrame(scheduled)
      scheduled = 0
    }

    const paint = () => {
      if (player.readyState < 2) {
        delete layer.dataset.ready
        return
      }
      const frame = player.getBoundingClientRect()
      const width = player.videoWidth
      const height = player.videoHeight
      const panelWidth = panel.clientWidth
      if (!hasArea(width, height, frame.width, frame.height, panelWidth, panel.width, panel.height)) {
        delete layer.dataset.ready
        return
      }
      const scale = Math.max(frame.width / width, frame.height / height)
      // Translate the visible CSS crop (object-fit: cover) to native video pixels.
      const [cssX, cssY] = getComputedStyle(player).objectPosition.trim().split(/\s+/).map(parseFloat)
      const horizontal = Number.isFinite(cssX) ? cssX : 50
      const vertical = Number.isFinite(cssY) ? cssY : 50
      const offsetX = (frame.width - width * scale) * horizontal / 100
      const offsetY = (frame.height - height * scale) * vertical / 100
      const [x, y] = reduced?.matches !== false ? detailPoints[0]
        : point ?? detailPoints[Math.floor(player.currentTime / 5) % detailPoints.length]
      const cropWidth = Math.min(panelWidth / zoom, frame.width, frame.height * panelRatio) / scale
      const cropHeight = cropWidth / panelRatio
      const left = Math.max(0, Math.min(frame.width - cropWidth * scale, x * frame.width - cropWidth * scale / 2))
      const top = Math.max(0, Math.min(frame.height - cropHeight * scale, y * frame.height - cropHeight * scale / 2))
      const bounds = layer.getBoundingClientRect()

      try {
        context.drawImage(player, (left - offsetX) / scale, (top - offsetY) / scale,
          cropWidth, cropHeight, 0, 0, panel.width, panel.height)
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== 'InvalidStateError') throw error
        delete layer.dataset.ready
        return
      }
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
      if (reduced?.matches !== false || !desktop?.matches || event.pointerType !== 'mouse') return
      if (event.target instanceof Element && event.target.closest('a,button,textarea')) return
      const frame = player.getBoundingClientRect()
      if (!hasArea(frame.width, frame.height)) return
      point = [(event.clientX - frame.left) / frame.width, (event.clientY - frame.top) / frame.height]
      paint()
    }
    const reset = () => { point = null; paint() }
    const place = () => {
      const gap = layer.getBoundingClientRect().bottom - foreground.getBoundingClientRect().top + 12
      layer.style.setProperty('--edition-detail-mobile-bottom', `${gap}px`)
      paint()
    }
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null
    if (resize) {
      resize.observe(player)
      resize.observe(panel)
      resize.observe(foreground)
    } else {
      window.addEventListener('resize', place)
    }
    opening.addEventListener('pointermove', followPointer)
    opening.addEventListener('pointerleave', reset)
    player.addEventListener('loadeddata', schedule)
    player.addEventListener('emptied', paint)
    player.addEventListener('play', schedule)
    player.addEventListener('pause', stop)
    reduced?.addEventListener?.('change', reset)
    desktop?.addEventListener?.('change', reset)
    place()
    schedule()
    return () => {
      stop()
      resize?.disconnect()
      window.removeEventListener('resize', place)
      opening.removeEventListener('pointermove', followPointer)
      opening.removeEventListener('pointerleave', reset)
      player.removeEventListener('loadeddata', schedule)
      player.removeEventListener('emptied', paint)
      player.removeEventListener('play', schedule)
      player.removeEventListener('pause', stop)
      reduced?.removeEventListener?.('change', reset)
      desktop?.removeEventListener?.('change', reset)
    }
  }, [video])

  return <div ref={overlay} className="edition-detail-layer" aria-hidden="true">
    <span ref={marker} className="edition-detail-marker" />
    <canvas ref={canvas} className="edition-detail-panel" width={512} height={384} />
  </div>
}
