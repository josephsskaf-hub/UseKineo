'use client'

import { useEffect, useRef, useState } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { aguardarVolta0201 } from '@/lib/growth/voltaPagamento0201'
import { segundoAberto, SEGUNDO_NA_VOLTA_0201 } from '@/lib/segundoNaVolta0201'

type Props = { surface: 'checkout' | 'cancelled' | 'ready' | 'pricing' }
const dismissed = new Set<string>()
const key = (id: string) => 'second-free-0201:closed:' + id

export default function SegundoNaVolta0201(props: Props) {
  return segundoAberto() ? <Lugar {...props} /> : null
}

// No resultado de /generate a compra guardada também pode estar montada.
// Só o lugar escolhido consulta, registra e mostra a oferta.
const lugares = new Map<(value: boolean) => void, Props['surface']>()
function escolherLugar() {
  const todos = Array.from(lugares)
  const escolhido = todos.find(([, surface]) => surface === 'ready') ?? todos[0]
  for (const [set] of todos) set(set === escolhido?.[0])
}

function Lugar({ surface }: Props) {
  const [ativo, setAtivo] = useState(false)
  useEffect(() => {
    if (surface === 'pricing' && !new URLSearchParams(location.search).has('cancelled')) return
    lugares.set(setAtivo, surface)
    escolherLugar()
    return () => { lugares.delete(setAtivo); escolherLugar() }
  }, [surface])
  return ativo ? <Oferta surface={surface} /> : null
}

function Oferta({ surface }: Props) {
  const [actor, setActor] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const slot = useRef<HTMLDivElement>(null)
  const sending = useRef(false)
  const shown = useRef('')

  useEffect(() => {
    let request: AbortController | undefined
    let tick: ReturnType<typeof setTimeout> | undefined
    const check = async () => {
      if (sending.current || document.hidden) return
      request?.abort()
      clearTimeout(tick)
      request = new AbortController()
      const { signal } = request
      try {
        if (SEGUNDO_NA_VOLTA_0201 === 'public') {
          await aguardarVolta0201()
          if (signal.aborted) return
        }
        const r = await fetch('/api/second-free', { cache: 'no-store', signal })
        const id = r.ok && (await r.json()).actor
        if (signal.aborted) return
        let closed = false
        try { closed = !!localStorage.getItem(key(id)) } catch {}
        const visible = typeof id === 'string' && id && !closed && !dismissed.has(id)
        setActor(visible ? id : '')
        if (visible) tick = setTimeout(check, 60000)
      } catch { if (!signal.aborted) setActor('') }
    }
    void check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      request?.abort()
      clearTimeout(tick)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [surface])

  useEffect(() => {
    if (!actor || !slot.current) return
    const storage = (e: StorageEvent) => { if (e.key === key(actor) && e.newValue) setActor('') }
    window.addEventListener('storage', storage)
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && shown.current !== actor && !document.hidden) {
        shown.current = actor
        void trackClosedEvent('second_free_shown', { surface })
      }
    })
    observer.observe(slot.current)
    return () => { observer.disconnect(); window.removeEventListener('storage', storage) }
  }, [actor, surface])

  if (!actor) return null
  const close = () => {
    dismissed.add(actor)
    try { localStorage.setItem(key(actor), '1') } catch {}
    setActor('')
  }
  const start = async (form: HTMLFormElement) => {
    const prompt = String(new FormData(form).get('idea') || '').trim()
    if (!prompt || sending.current) return
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/generate-video-cinematic', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actor, generationId: 'second0201-' + crypto.randomUUID(), prompt, duration: 15, engine: 'seedance' }),
      })
      const data = await r.json()
      if (r.ok || data.pending) {
        // O finalizador da casa continua a geração mesmo depois de sair desta tela.
        location.assign('/library')
        return
      }
      if (r.status === 403 || ['second_unavailable', 'free_films_full_today'].includes(data.reason)) setActor('')
      else setError(data.error || 'Please try again.')
    } catch { setError('Please try again.') }
    sending.current = false
    setBusy(false)
  }
  return <div ref={slot} data-second-free={surface} className="sf0201">
    <style>{`
      .sf0201 { box-sizing:border-box; display:flex; flex-wrap:wrap; align-items:center; justify-content:center;
        flex:1 0 100%; gap:8px 16px; width:100%; max-width:100%; margin:10px auto; padding:10px 0;
        border-block:1px solid #ff915533; color:var(--text,#fff); font:500 15px/1.4 var(--font-inter,system-ui),sans-serif; }
      .sf0201 strong { font-weight:600; text-align:start; flex:0 1 auto }
      .sf0201 button { font:inherit; font-weight:650; cursor:pointer; color:#18120e; border:0; border-radius:10px;
        background:#ff9455; min-height:44px; padding:0 18px; }
      .sf0201 button.sf-close { color:inherit; background:transparent; font:24px/1 system-ui; width:44px; padding:0; }
      .sf0201 button:focus-visible { outline:2px solid #ff9155; outline-offset:2px }
      .sf0201 form { width:min(100%,550px); text-align:center }
      .sf0201 textarea { box-sizing:border-box; display:block; width:100%; background:#16171b; color:#fff;
        border:1px solid #555; font:16px/1.4 system-ui; padding:10px; border-radius:10px; margin:0 0 10px }
      .sf0201[data-second-free=checkout] { margin:0; border-bottom:0; padding:6px 0 0; font-size:14px }
      aside:has(> .sf0201) { flex-wrap:wrap; }
      @media(max-width:640px) {
        .sf0201 { gap:8px; justify-content:flex-start }
        .sf0201 strong { flex:1 0 calc(100% - 52px) }
        .sf0201 .sf-close { order:-1 }
        .sf0201 strong { order:-2 }
        .sf0201 button:not(.sf-close) { width:100% }
      }
    `}</style>
    <strong>Not sure yet? Make one more film, free.</strong>
    {!editing && <button type="button" onClick={() => setEditing(true)}>Make another film</button>}
    <button type="button" className="sf-close" aria-label="Close" onClick={close}>×</button>
    {editing && <form onSubmit={e => { e.preventDefault(); void start(e.currentTarget) }}>
      <textarea autoFocus required maxLength={900} rows={3} name="idea" aria-label="Film idea" placeholder="Describe your film" />
      <button disabled={busy} type="submit">{busy ? 'Creating…' : 'Generate · 15s'}</button>
      {error && <p role="alert">{error}</p>}
    </form>}
  </div>
}
