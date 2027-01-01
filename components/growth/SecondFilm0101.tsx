'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701'
import { deviceCopy, editorRequestKey, type DeviceFilm, type SecondOrder } from '@/lib/growth/segundoFilme0101'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { useSameFilmQuote } from './useSameFilmQuote'
import PortaDoFilme from './PortaDoFilme2912'
import './portaDoFilme2912.css'

type Props = { actor: string; video?: string; suggestion: string; language?: string; children?: (link: ReactNode) => ReactNode
  immediate?: boolean; device?: DeviceFilm; onExit?: (text: string) => void }

function Wall({ actor, order, dismiss }: { actor: string; order: SecondOrder; dismiss: () => void }) {
  const quote = useSameFilmQuote(actor)
  const regra = useRegraDaCompra()
  return <PortaDoFilme videoId={order.id} seconds={null} quote={quote} regra={regra} afterCheckout={false}
    title={order.title} button="Film it" texto={{ state: 'ready', scenes: order.scenes }} second={order} dismiss={dismiss} />
}

export default function SecondFilm(props: Props) {
  if (!props.actor || nativeFilmApp()) return <>{props.children?.(null)}</>
  return <Composer key={props.actor + ':' + props.video} {...props} />
}

type Pending = { idea: string; time: number; retryAt?: number }

function Writing({ request, done, clear }: { request: Pending; done: boolean; clear: () => void }) {
  const [elapsed] = useState(() => Math.max(0, Date.now() - request.time))
  const [late, setLate] = useState(elapsed >= 25_000)
  useEffect(() => {
    if (late || done) return
    const timer = setTimeout(() => setLate(true), 25_000 - elapsed)
    return () => clearTimeout(timer)
  }, [elapsed, late, done])
  return <div className="sf-writing" data-done={done || undefined}>
    {!done && <>
      <div className="sf-subject" dir="auto" title={request.idea}>{request.idea}</div>
      <p role="status" aria-live="polite">{late ? 'Still writing. Almost there.' : 'Writing your 3 scenes… usually about 15 seconds.'}</p>
      <ol className="pf-scenes" aria-hidden="true">
        {['01', '02', '03'].map(n => <li key={n}><bdi>{n}</bdi><span /></li>)}
      </ol>
    </>}
    <div className="sf-progress" aria-hidden="true"><span style={{ animationDelay: -elapsed + 'ms' }} /></div>
    {!done && <button type="button" onClick={clear}>Edit idea</button>}
  </div>
}

function Composer({ actor, suggestion, video, children, language, immediate, device, onExit }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [edited, edit] = useState<string | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const followingLink = useRef(false)
  const [request, send] = useState<Pending | null>(null)
  const [order, show] = useState<SecondOrder | null>(null)
  const [error, fail] = useState('')
  const text = edited ?? suggestion
  const key = video ? 'kineo:second:0101:' + actor + ':' + video : editorRequestKey(actor)
  const placement = device ? 'device' : video ? 'delivery' : 'editor'
  const seen = useRef(false)
  const busy = useRef(false)
  function remember(pending: Pending) {
    try { sessionStorage.setItem(key, JSON.stringify({ ...pending, device, path: location.pathname })) } catch { /* Storage optional. */ }
  }
  function submit(pending: Pending, resumed = false) {
    const { idea } = pending
    if (busy.current || !idea.trim() || idea.length > 2000) return
    busy.current = true
    if (!resumed) void trackEvent('second_film_box_submitted', { placement, suggested: !!video && idea === suggestion })
    remember(pending)
    fail('')
    send(pending)
  }
  function clear() {
    busy.current = false
    send(null)
    show(null)
    try { sessionStorage.removeItem(key) } catch { /* storage optional */ }
  }
  useEffect(() => {
    const node = root.current
    if (!node) return
    let pending: Pending | undefined
    try {
      const raw = sessionStorage.getItem(key)
      const saved = raw && JSON.parse(raw)
      if (saved?.path === location.pathname && Number.isFinite(saved.time) && Date.now() - saved.time < 30 * 60_000 && typeof saved.idea === 'string') {
        pending = { idea: saved.idea, time: saved.time, retryAt: Number.isFinite(saved.retryAt) ? saved.retryAt : undefined }
      }
    } catch { /* storage optional */ }
    if (pending && (video || pending.idea === suggestion)) { edit(pending.idea); submit(pending, true) }
    else if (immediate) submit({ idea: suggestion, time: Date.now() })
    const view = () => {
      if (seen.current || immediate) return
      seen.current = true
      void trackEvent('second_film_box_viewed', { placement })
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) view()
    })
    if (observer) observer.observe(node)
    else view()
    return () => observer?.disconnect()
  }, [key])

  function fitEditor() {
    const node = root.current
    if (!node || !followingLink.current || document.activeElement !== input.current) return
    const viewport = window.visualViewport
    const height = viewport?.height ?? window.innerHeight
    const top = viewport?.offsetTop ?? 0
    // Some mobile browsers shrink only the visual viewport when the keyboard opens.
    node.style.setProperty('--sf-keyboard', Math.max(0, window.innerHeight - height) + 'px')
    const rect = node.getBoundingClientRect()
    if (rect.top < top + 8 || rect.bottom > top + height - 8) {
      node.scrollIntoView({ block: 'center', behavior: 'instant' })
      const bounds = node.getBoundingClientRect()
      if (bounds.bottom > top + height || bounds.top < top) {
        window.scrollBy({ top: bounds.top - top - (height - bounds.height) / 2, behavior: 'instant' })
      }
    }
  }

  function differentFilm() {
    if (!input.current || input.current.disabled) return
    void trackEvent('second_film_link_clicked', { placement, video_id: video })
    followingLink.current = true
    input.current.focus({ preventScroll: true })
    requestAnimationFrame(fitEditor)
  }

  useEffect(() => {
    const node = root.current
    const delivery = node?.parentElement
    if (!video || !node || !delivery) return
    const off = new AbortController()
    const listen = { capture: true, signal: off.signal }
    window.visualViewport?.addEventListener('resize', fitEditor, listen)
    window.addEventListener('resize', fitEditor, listen)
    let pending: number | undefined
    const cancel = () => window.clearTimeout(pending)
    for (const event of ['pointerdown', 'touchmove', 'wheel', 'keydown', 'focusin']) {
      document.addEventListener(event, cancel, listen)
    }
    delivery.addEventListener('click', e => {
      if (!(e.target instanceof Element) || !e.target.closest('[download],[data-testid="done-download-top"],[data-film-download]')) return
      cancel()
      pending = window.setTimeout(() => {
        if (document.hidden || document.querySelector('dialog[open], [aria-modal="true"]') ||
            document.activeElement?.matches('textarea,input,[contenteditable="true"]')) return
        node.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      }, 200)
    }, listen)
    return () => { cancel(); off.abort() }
  }, [video])

  useEffect(() => {
    if (!request) return
    root.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [request?.time])

  useEffect(() => {
    if (!request) return
    const pending = request
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout>
    const post = (payload: object) => fetch('/api/film-complete/second', { method: 'POST', signal, cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor, ...payload }) })
    function retry() {
      if (pending.retryAt !== undefined) return false
      const next = { ...pending, retryAt: Date.now() + 1000 }
      remember(next)
      send(next)
      return true
    }
    async function read() {
      let received = false
      try {
        const result = await post({ idea: pending.idea, language })
        received = true
        if (signal.aborted) return
        if (!result.ok) {
          const reason = (await result.json().catch(() => null))?.reason
          if (signal.aborted) return
          if ((result.status === 422 || result.status === 503) && reason !== 'unsafe' && retry()) return
          const daily = result.status === 429 && reason === 'daily_previews'
          if (signal.aborted) return
          clear()
          fail(daily ? 'All scene previews for today are taken. Please try again tomorrow.' :
            result.status === 429 ? 'Your daily preview limit has been reached.' :
            result.status === 409 ? 'Your balance changed. Open Studio to make this film.' :
            'We couldn’t prepare the scenes. Edit your idea or try again.')
          return
        }
        const data = await result.json()
        if (signal.aborted) return
        if (data.writing) { timer = setTimeout(read, 3000); return }
        if (data.paid) { window.location.replace('/film-complete?intent=' + encodeURIComponent(data.paid)); return }
        if (!data.order?.id) throw new Error()
        show(data.order)
        void trackEvent('second_film_plans_opened', { placement, origin: 'second_film', film_complete_id: data.order.id })
        if (data.photo) {
          void post({ photo: data.order.id }).then(r => r.json()).then(({ url }) => {
            if (!signal.aborted && url) {
              show({ ...data.order, photo: url })
              void trackEvent('second_film_photo_ready', { film_complete_id: data.order.id })
            }
          }).catch(() => {})
        }
      } catch (error) {
        if (signal.aborted) return
        if ((!received || error instanceof TypeError) && retry()) return
        clear()
        fail('Couldn’t load the scenes. Try again.')
      }
    }
    const delay = (pending.retryAt ?? 0) - Date.now()
    if (delay > 0) timer = setTimeout(read, delay)
    else void read()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [request, actor, language])

  return <>
    {children && <div className="done-ready-offer sf-offer">{children(
      <button type="button" className="sf-different" disabled={!!request} onClick={differentFilm}>or make a different film</button>
    )}</div>}
    <div className="sf-box" ref={root} data-delivery={video ? '' : undefined}>
      {device && !error && <p>{deviceCopy(device)}</p>}
      <form onSubmit={e => { e.preventDefault(); submit({ idea: text, time: Date.now() }) }}>
        {request && <Writing request={request} done={!!order} clear={clear} />}
        {(!request || order) && <label>What&apos;s your next film?
          <textarea ref={input} dir="auto" rows={3} value={text} maxLength={2000} disabled={!!request}
            onBlur={() => { followingLink.current = false; root.current?.style.removeProperty('--sf-keyboard') }}
            onChange={e => edit(e.target.value)} />
        </label>}
        {error && <p role="alert">{error}</p>}
        {order && <div role="status">{order.title} <button type="button" onClick={clear}>Edit idea</button></div>}
        {!request && <button type="submit" disabled={!text.trim() || text.length > 2000}>Make it</button>}
      </form>
      {onExit && <button type="button" onClick={() => { clear(); onExit(text) }}>Back to Studio</button>}
      {order && <Wall actor={actor} order={order} dismiss={clear} />}
    </div>
  </>
}
