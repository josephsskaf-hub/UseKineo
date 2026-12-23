'use client'

// KINEO-HOME-CAMADAS-2212 [dono 22/12 22:31, por voz: "Eu gostei muito desse negócio que você fez quando o filme é montado através de
// cartas"] — o "como funciona" da home vira o próprio filme aberto em camadas: a ideia, as legendas, a voz e as cenas se separam e se
// juntam no filme pronto conforme a pessoa rola. Os três passos são os MESMOS textos de sempre (já traduzidos). Tudo o que aparece é de
// um filme só, da casa (cbd676d0, The mystery of the Mary Celeste): seis quadros dele, a frase que o pediu e as legendas dele.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import './film-layers.css'

const FILM = 'cbd676d0-340a-4728-8a5f-439fd9dd64c5'
const LINE = 'The Mary Celeste: a brigantine found drifting, completely abandoned, in the Atlantic Ocean in 1872.'
const SCENES = ['navio', 'leme', 'mesa', 'alto', 'cozinha', 'janela']
const words: Record<string, readonly [string, string]> = {
  en: ['Captions', 'Scenes'], pt: ['Legendas', 'Cenas'], es: ['Subtítulos', 'Escenas'],
  de: ['Untertitel', 'Szenen'], fr: ['Sous-titres', 'Scènes'], it: ['Sottotitoli', 'Scene'],
}
// Fixed numbers keep the server and the browser drawing the same wave.
const WAVE = Array.from({ length: 60 }, (_, i) => Math.round((6 + Math.abs(Math.sin(i * .7) * Math.sin(i * .13 + 1)) * 88 * (i % 20 > 17 ? .15 : 1)) * 10) / 10)

const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const layer = (n: number) => ({ '--n': n } as CSSProperties)

export default function FilmLayers({ action }: { action: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const copy = useUiCopy()
  const [captions, scenes] = words[useInterfaceLanguage()] ?? words.en

  useEffect(() => {
    const section = root.current, player = film.current
    if (!section || !player) return
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    const pin = section.querySelector<HTMLElement>('.fl-pin')
    const layers = Array.from(section.querySelectorAll<HTMLElement>('[data-layer]'))
    const steps = Array.from(section.querySelectorAll<HTMLElement>('.fl-steps li'))
    let near = false
    let frame = 0
    const measure = () => {
      frame = 0
      const still = motion?.matches === true
      const box = section.getBoundingClientRect()
      const top = pin ? parseFloat(getComputedStyle(pin).top) || 0 : 0
      const p = still ? .55 : Math.min(1, Math.max(0, (top - box.top) / Math.max(1, box.height - window.innerHeight)))
      const open = ease(.08, .4, p) * (1 - ease(.64, .88, p))
      section.style.setProperty('--e', open.toFixed(4))
      const shown: Record<string, number> = {
        idea: 1 - ease(.72, .86, p), captions: ease(.1, .28, p) * (1 - ease(.78, .9, p)), voice: ease(.13, .31, p) * (1 - ease(.74, .88, p)),
        scenes: ease(.16, .34, p) * (1 - ease(.76, .9, p)), film: ease(.18, .38, p),
      }
      layers.forEach((el, i) => {
        const x = (p - .3) / .36 * 5 - (5 - i) + .5
        el.style.setProperty('--o', shown[el.dataset.layer ?? 'film'].toFixed(3))
        el.style.setProperty('--r', still ? '0' : Math.max(0, 1 - Math.abs(x - .5) * 1.5).toFixed(3))
        el.style.setProperty('--y', (x - .26).toFixed(3))
      })
      const step = p < .14 ? 0 : p < .72 ? 1 : 2
      steps.forEach((el, i) => el.classList.toggle('is-on', still || i === step))
      const run = near && p > .68 && !still && !saveData && !document.hidden
      if (run && player.paused) void player.play().catch(() => undefined)
      if (!run && !player.paused) player.pause()
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(measure) }
    const listen = (on: boolean) => {
      if (on === near) return
      near = on
      // Capture: below 768 px the page body scrolls, not the window, and that event does not bubble.
      if (on) window.addEventListener('scroll', ask, { passive: true, capture: true })
      else window.removeEventListener('scroll', ask, true)
      ask()
    }
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => listen(entry.isIntersecting), { rootMargin: '20% 0px' }) : null
    observer?.observe(section)
    if (!observer) listen(true)
    measure()
    window.addEventListener('resize', ask)
    document.addEventListener('visibilitychange', ask)
    motion?.addEventListener?.('change', ask)
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask, true)
      window.removeEventListener('resize', ask)
      document.removeEventListener('visibilitychange', ask)
      motion?.removeEventListener?.('change', ask)
      player.pause()
    }
  }, [])

  return <section ref={root} id="how" className="fl" aria-labelledby="fl-title">
    <div id="how-it-works" className="fl-pin">
      <div className="fl-copy">
        <h2 id="fl-title"><UiLabel>From idea to posted Short in 3 steps.</UiLabel></h2>
        <p className="fl-lead"><UiLabel>No filming, no editing, no timeline. Type once — Kineo does the rest.</UiLabel></p>
        <ol className="fl-steps" role="list">
          <li className="is-on"><h3><UiLabel>Type a topic</UiLabel></h3><p><UiLabel>One line — &ldquo;the island too dangerous to visit&rdquo; — or paste your own script. Pick a niche and go.</UiLabel></p></li>
          <li><h3><UiLabel>Kineo builds it</UiLabel></h3><p><UiLabel>AI writes a retention-structured script, records the voiceover, matches the footage and burns in captions — a finished 9:16 video.</UiLabel></p></li>
          <li><h3><UiLabel>Download &amp; post</UiLabel></h3><p><UiLabel>Paid plans unlock the clean, watermark-free MP4 for YouTube, TikTok or Reels.</UiLabel></p></li>
        </ol>
        <div className="fl-action">{action}</div>
      </div>
      <div className="fl-deck">
        <div className="fl-layer fl-film" style={layer(0)} data-layer="film">
          <video ref={film} poster={`/posters/ex-${FILM}.webp`} src={`/previews/ex-${FILM}.mp4`} muted loop playsInline preload="none" aria-label="The mystery of the Mary Celeste" />
        </div>
        <div className="fl-layer fl-scenes" style={layer(1)} data-layer="scenes"><b>{scenes}</b>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {SCENES.map(name => <img key={name} src={`/home-camadas/${name}.webp`} alt="" width={260} height={280} loading="lazy" decoding="async" />)}
        </div>
        <div className="fl-layer fl-voice" style={layer(2)} data-layer="voice"><b>{copy('Voice')}</b>
          <svg viewBox="0 0 100 300" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            {WAVE.map((w, i) => <rect key={i} x={Math.round((50 - w / 2) * 10) / 10} y={i * 5} width={w} height="2.6" rx="1.3" />)}
          </svg>
        </div>
        <div className="fl-layer fl-captions" style={layer(3)} data-layer="captions"><b>{captions}</b><p lang="en">Was in perfect <mark>condition</mark></p></div>
        <div className="fl-layer fl-idea" style={layer(4)} data-layer="idea"><b>{copy('Your idea')}</b><p lang="en">{LINE}</p></div>
      </div>
    </div>
  </section>
}
