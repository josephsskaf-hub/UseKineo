'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701'
import { deviceCopy, editorRequestKey, type DeviceFilm, type SecondOrder } from '@/lib/growth/segundoFilme0101'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { useSameFilmQuote } from './useSameFilmQuote'
import PortaDoFilme from './PortaDoFilme2912'
import './portaDoFilme2912.css'

type Props = { actor: string; video?: string; suggestion: string; language?: string; children?: ReactNode
  immediate?: boolean; device?: DeviceFilm; onExit?: (text: string) => void }

function Wall({ actor, order, dismiss }: { actor: string; order: SecondOrder; dismiss: () => void }) {
  const quote = useSameFilmQuote(actor)
  const regra = useRegraDaCompra()
  return <PortaDoFilme videoId={order.id} seconds={null} quote={quote} regra={regra} afterCheckout={false}
    title={order.title} button="Film it" texto={{ state: 'ready', scenes: order.scenes }} second={order} dismiss={dismiss} />
}

export default function SecondFilm(props: Props) {
  if (!props.actor || nativeFilmApp()) return <>{props.children}</>
  return <Composer key={props.actor + ':' + props.video} {...props} />
}

function Composer({ actor, suggestion, video, children, language, immediate, device, onExit }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [edited, edit] = useState<string | null>(null)
  const [active, activate] = useState(!!immediate || !children)
  const [request, send] = useState<string | null>(null)
  const [order, show] = useState<SecondOrder | null>(null)
  const [error, fail] = useState('')
  const text = edited ?? suggestion
  const key = video ? 'kineo:second:0101:' + actor + ':' + video : editorRequestKey(actor)
  const placement = device ? 'device' : video ? 'delivery' : 'editor'
  const seen = useRef(false)
  const busy = useRef(false)
  function submit(idea: string, resumed = false) {
    if (busy.current || !idea.trim() || idea.length > 2000) return
    busy.current = true
    if (!resumed) void trackEvent('second_film_box_submitted', { placement, suggested: !!video && idea === suggestion })
    try { sessionStorage.setItem(key, JSON.stringify({ idea, device, time: Date.now(), path: location.pathname })) } catch { /* Storage optional. */ }
    activate(true)
    fail('')
    send(idea)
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
    let pending = ''
    try {
      const raw = sessionStorage.getItem(key)
      const saved = raw && JSON.parse(raw)
      if (saved?.path === location.pathname && Date.now() - saved.time < 30 * 60_000 && typeof saved.idea === 'string') pending = saved.idea
    } catch { /* storage optional */ }
    if (pending && (video || pending === suggestion)) { edit(pending); submit(pending, true) }
    else if (immediate) submit(suggestion)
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

  useEffect(() => {
    if (!video || active) return
    const main = root.current?.closest('main')
    if (!main) return
    const off = new AbortController()
    let moved = false
    const reveal = () => {
      if (moved || main.querySelector('dialog[open]')) return
      moved = true
      activate(true)
      requestAnimationFrame(() => root.current?.scrollIntoView({ block: 'center' }))
    }
    const listen = { capture: true, signal: off.signal }
    main.addEventListener('close', e => { if ((e.target as Element)?.matches('dialog.pf-door')) reveal() }, listen)
    main.addEventListener('click', e => {
      if ((e.target as Element).closest('[download],[data-testid="done-download-top"],[data-film-download]')) reveal()
    }, listen)
    main.addEventListener('timeupdate', e => {
      const v = e.target
      if (v instanceof HTMLVideoElement && v.controls && !v.seeking && v.duration > 0 && v.currentTime >= v.duration - .3) reveal()
    }, listen)
    main.addEventListener('ended', e => { if (e.target instanceof HTMLVideoElement && e.target.controls) reveal() }, listen)
    return () => off.abort()
  }, [video, active])

  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout>
    const post = (payload: object) => fetch('/api/film-complete/second', { method: 'POST', signal, cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor, ...payload }) })
    async function read() {
      try {
        const result = await post({ idea: request, language })
        if (signal.aborted) return
        if (!result.ok) {
          clear()
          fail(result.status === 429 ? 'Your daily preview limit has been reached.' :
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
      } catch {
        if (!signal.aborted) { clear(); fail('Couldn’t load the scenes. Try again.') }
      }
    }
    void read()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [request, actor, language])

  return <>
    {!active && children && <div className="done-ready-offer">{children}</div>}
    <div className="sf-box" ref={root}>
      {device && <p>{deviceCopy(device)}</p>}
      <form onSubmit={e => { e.preventDefault(); submit(text) }}>
        <label>What&apos;s your next film?
          <textarea dir="auto" rows={3} value={text} maxLength={2000} disabled={!!request}
            onFocus={() => activate(true)} onChange={e => edit(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        {request ? <div role="status">{order ? order.title : 'Writing your scenes…'} <button type="button" onClick={clear}>Edit idea</button></div>
          : <button type="submit" disabled={!text.trim() || text.length > 2000}>Make it</button>}
      </form>
      {onExit && <button type="button" onClick={() => { clear(); onExit(text) }}>Back to Studio</button>}
      {order && <Wall actor={actor} order={order} dismiss={clear} />}
    </div>
  </>
}
