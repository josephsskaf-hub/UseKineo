'use client'

// KINEO-HOME-LUZ-2212 — a ordem da abertura: a frase do filme é digitada na caixa, a luz sai do botão e o filme da casa aparece tocando.
// A frase é só o texto de exemplo do campo (placeholder): some assim que a pessoa toca na caixa e nunca é enviada.
import { useEffect, useRef, useState, type RefObject } from 'react'
import type { ShowcaseExample } from '@/lib/home/twoDoorsShowcase'
import type { FilmLight, LightSource } from './filmLight'

const TYPE_MS = 900
const LIGHT_MS = 950

function calm() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches !== false || connection?.saveData === true
}

export function useFilmLight({ item, line, film, canvas, enabled }: {
  item: ShowcaseExample
  line: string
  film: RefObject<HTMLVideoElement>
  canvas: RefObject<HTMLCanvasElement>
  enabled: boolean
}) {
  const [typed, setTyped] = useState('')
  const [lit, setLit] = useState(false)
  const light = useRef<FilmLight | null>(null)
  const previous = useRef<LightSource | null>(null)
  const words = useRef(line)
  words.current = line

  useEffect(() => {
    const player = film.current, surface = canvas.current
    if (!enabled || !player || !surface || calm()) return
    const opening = surface.parentElement
    const composer = opening?.querySelector('.edition-composer')
    const poster = new Image()
    poster.src = item.poster
    let alive = true
    let timer = 0
    const pause = (ms: number) => new Promise<void>(done => { timer = window.setTimeout(done, ms) })
    const focus = () => {
      const [x, y] = getComputedStyle(player).objectPosition.split(' ').map(part => parseFloat(part) / 100)
      return [Number.isFinite(x) ? x : .5, Number.isFinite(y) ? y : .5] as const
    }
    const writing = () => {
      const field = composer?.querySelector('textarea')
      return !field || field.value !== '' || document.activeElement === field
    }
    const onScreen = () => !document.hidden && surface.getBoundingClientRect().bottom > window.innerHeight * .4

    async function reveal() {
      if (!light.current) {
        // First visit: the page finishes loading before anything here downloads or draws.
        if (document.readyState !== 'complete') await new Promise<void>(done => window.addEventListener('load', () => done(), { once: true }))
        await pause(350)
        if (!alive) return
        const { createFilmLight } = await import('./filmLight')
        if (!alive) return
        light.current = createFilmLight(surface!)
      }
      await poster.decode().catch(() => undefined)
      if (!alive || !light.current || !onScreen()) return
      if (!writing()) {
        const text = words.current
        const start = performance.now()
        setLit(true)
        for (let n = 1; n <= text.length && alive && !writing(); n = Math.ceil(text.length * (performance.now() - start) / TYPE_MS)) {
          setTyped(text.slice(0, Math.max(1, n)))
          await pause(32)
        }
        if (!alive) return
      }
      const box = surface!.getBoundingClientRect()
      const button = composer?.querySelector('.edition-open-editor')?.getBoundingClientRect()
      const origin = button ? [(button.left + button.width / 2 - box.left) / box.width, (button.top + button.height / 2 - box.top) / box.height] as const : [.5, .7] as const
      light.current.play({ from: previous.current ?? poster, to: poster, origin, focus: focus() }, LIGHT_MS, () => player!)
      await pause(LIGHT_MS + 500)
      if (!alive) return
      setTyped('')
      setLit(false)
    }
    void reveal().catch(() => { if (alive) { setTyped(''); setLit(false) } })

    // Mouse only: the film turns into points of light under the pointer, away from the controls.
    let glow = 0, moved = 0, frame = 0, x = 0, y = 0
    const follow = () => {
      frame = 0
      glow += ((performance.now() - moved < 650 ? 1 : 0) - glow) * .1
      if (glow < .02 || !light.current?.lens(player, focus(), x, y, glow)) { glow = 0; light.current?.rest(); return }
      frame = requestAnimationFrame(follow)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !light.current || (event.target as Element).closest('a,button,form,.ks-footer,.ks-header')) return
      const box = surface.getBoundingClientRect()
      x = event.clientX - box.left; y = event.clientY - box.top; moved = performance.now()
      if (!frame) frame = requestAnimationFrame(follow)
    }
    opening?.addEventListener('pointermove', move, { passive: true })
    return () => {
      alive = false
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      opening?.removeEventListener('pointermove', move)
      light.current?.stop()
      previous.current = player.readyState > 1 ? player : poster
      setTyped('')
      setLit(false)
    }
  }, [item.id, item.poster, enabled, film, canvas])

  return { typed, lit }
}
