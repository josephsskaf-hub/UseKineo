(() => {
  const opening = document.querySelector('.edition-opening')
  const player = opening.querySelector('video')
  const card = document.querySelector('[data-detail]')
  const marker = document.querySelector('[data-marker]')
  const canvas = card.querySelector('canvas')
  const detail = canvas.getContext('2d', { alpha: false })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const points = [[.36, .50], [.57, .44], [.67, .61]]
  const zoom = 2.25
  let mode = 'A'
  let visible = true
  let pointer = null
  let scheduled = 0
  let wasPlaying = !reduced.matches

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

  function paint() {
    if (!detail || player.readyState < 2 || mode === 'C') return
    const width = player.videoWidth
    const height = player.videoHeight
    const frame = player.getBoundingClientRect()
    const host = opening.getBoundingClientRect()
    const scale = Math.max(frame.width / width, frame.height / height)
    const objectPosition = getComputedStyle(player).objectPosition.split(' ')
    const horizontal = parseFloat(objectPosition[0]) / 100
    const vertical = parseFloat(objectPosition[1]) / 100
    const deltaX = (frame.width - width * scale) * (Number.isFinite(horizontal) ? horizontal : .5)
    const deltaY = (frame.height - height * scale) * (Number.isFinite(vertical) ? vertical : .5)
    const index = reduced.matches ? 0 : Math.floor(player.currentTime / 5) % points.length
    const [x, y] = pointer || points[index]
    const cropW = Math.min(width / zoom, frame.width / scale)
    const cropH = Math.min(cropW * 9 / 16, height, frame.height / scale)
    // Restrict the marker to the portion of the frame actually visible under object-fit.
    const minX = Math.max(0, -deltaX / scale)
    const minY = Math.max(0, -deltaY / scale)
    const maxX = Math.min(width, (frame.width - deltaX) / scale) - cropW
    const maxY = Math.min(height, (frame.height - deltaY) / scale) - cropH
    const left = clamp((x * frame.width - deltaX) / scale - cropW / 2, minX, Math.max(minX, maxX))
    const top = clamp((y * frame.height - deltaY) / scale - cropH / 2, minY, Math.max(minY, maxY))
    const rect = {
      left: frame.left - host.left + deltaX + left * scale,
      top: frame.top - host.top + deltaY + top * scale,
      width: cropW * scale,
      height: cropH * scale,
    }
    detail.drawImage(player, left, top, cropW, cropH, 0, 0, canvas.width, canvas.height)
    Object.assign(marker.style, Object.fromEntries(Object.entries(rect).map(([key, value]) => [key, value + 'px'])))
    marker.dataset.detailPoint = String(index)
    if (mode === 'B' && matchMedia('(min-width:760px)').matches) {
      card.style.left = clamp(rect.left + rect.width / 2 - card.offsetWidth / 2, 16, host.width - card.offsetWidth - 16) + 'px'
      card.style.top = clamp(rect.top - card.offsetHeight - 16, 64, host.height * .5) + 'px'
    }
  }

  function stop() {
    if (!scheduled) return
    if (player.cancelVideoFrameCallback) player.cancelVideoFrameCallback(scheduled)
    else cancelAnimationFrame(scheduled)
    scheduled = 0
  }

  function schedule() {
    stop()
    if (!visible || document.hidden || reduced.matches || player.paused || mode === 'C') return
    const tick = () => { scheduled = 0; paint(); schedule() }
    scheduled = player.requestVideoFrameCallback
      ? player.requestVideoFrameCallback(tick)
      : requestAnimationFrame(tick)
  }

  function setMode(next) {
    mode = next
    pointer = null
    opening.dataset.mode = mode
    card.style.removeProperty('left')
    card.style.removeProperty('top')
    card.hidden = marker.hidden = mode === 'C'
    for (const button of document.querySelectorAll('[data-variant]')) {
      button.setAttribute('aria-pressed', String(button.dataset.variant === mode))
    }
    paint()
    schedule()
  }
  document.querySelectorAll('[data-variant]').forEach(button => {
    button.addEventListener('click', () => setMode(button.dataset.variant))
  })
  opening.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse' || !matchMedia('(min-width:760px)').matches) return
    if (event.target.closest('button,textarea,a')) return
    const frame = player.getBoundingClientRect()
    pointer = [clamp((event.clientX - frame.left) / frame.width, 0, 1), clamp((event.clientY - frame.top) / frame.height, 0, 1)]
    paint()
  })
  opening.addEventListener('pointerleave', () => { pointer = null; paint() })

  function changeVisibility(allowed) {
    if (!allowed || document.hidden) {
      if (!player.paused) { wasPlaying = true; player.pause() }
      stop()
    } else if (wasPlaying && !reduced.matches) {
      player.play().catch(() => {})
    } else {
      paint()
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    changeVisibility(visible)
  }, { threshold: .02 }).observe(opening)
  document.addEventListener('visibilitychange', () => changeVisibility(visible))
  reduced.addEventListener('change', () => {
    pointer = null
    if (reduced.matches) player.pause()
    else changeVisibility(visible)
    paint()
  })
  player.addEventListener('loadeddata', () => { paint(); schedule() })
  player.addEventListener('seeked', paint)
  player.addEventListener('play', schedule)
  player.addEventListener('pause', stop)
  window.addEventListener('resize', paint)
  const playback = opening.querySelector('.edition-play-row button')
  playback?.addEventListener('click', () => {
    wasPlaying = player.paused
    if (wasPlaying) player.play().catch(() => {})
    else player.pause()
  })
  const labelPlayback = () => {
    const label = player.paused ? 'Play preview' : 'Pause preview'
    playback?.setAttribute('aria-label', label)
    playback?.setAttribute('title', label)
  }
  player.addEventListener('play', labelPlayback)
  player.addEventListener('pause', labelPlayback)
  opening.querySelector('form').addEventListener('submit', event => event.preventDefault())
  setMode((new URLSearchParams(location.search).get('mode') || '').match(/^[ABC]$/)?.[0] ?? 'A')
  if (wasPlaying) player.play().catch(() => {})
})()
