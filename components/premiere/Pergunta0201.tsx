'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { cleanQuestion, fontes0201, type Landing, type Step } from '@/lib/growth/pergunta0201'
import { questionCopy } from '@/lib/ui/pergunta0201'

const url = '/api/entry-survey'
type State = { step: Step; landing: Landing }
export default function Pergunta({ actor, fallback }: { actor: string; fallback: ReactNode }) {
  const lang = useInterfaceLanguage('avisos')
  const t = questionCopy[lang]
  const [state, set] = useState<State>()
  const [draft, edit] = useState('')
  const [busy, wait] = useState(false)
  const [failed, fail] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [keyboard, focus] = useState(false)
  useEffect(() => {
    const request = new AbortController()
    void fetch(url,{ cache:'no-store', signal:request.signal })
      .then(async res => res.ok ? await res.json() : null)
      .then(data => { if (!request.signal.aborted && data) set(data) }).catch(() => {})
    return () => request.abort()
  }, [actor])

  useEffect(() => {
    const room = input.current?.closest<HTMLElement>('.ew-room')
    if (!room || !keyboard || state?.step !== 'ask') return
    const viewport = window.visualViewport
    const resize = () => {
      room.style.setProperty('--ask-height', (viewport?.height ?? innerHeight) + 'px')
      room.style.setProperty('--ask-top', (viewport?.offsetTop ?? 0) + 'px')
      room.dataset.typing = ''
    }
    resize()
    viewport?.addEventListener('resize', resize)
    viewport?.addEventListener('scroll', resize)
    return () => {
      viewport?.removeEventListener('resize', resize)
      viewport?.removeEventListener('scroll', resize)
      delete room.dataset.typing
      room.style.removeProperty('--ask-height')
      room.style.removeProperty('--ask-top')
    }
  }, [keyboard, state?.step])

  if (!state || state.step === 'done') return <>{fallback}</>
  const { step, landing } = state
  const source = step === 'source'
  async function send(value?: string) {
    if (busy) return
    const answer = source ? value : cleanQuestion(value)
    if (value !== undefined && !answer) return
    wait(true)
    fail(false)
    try {
      const res = await fetch(url,{ method:'POST', keepalive:true, cache:'no-store',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ actor, step, answer, skip:value === undefined }) })
      if (!res.ok) throw Error()
      set(await res.json())
    } catch { fail(true) } finally { wait(false) }
  }
  return <section onPointerDown={event => {
    // Keep the keyboard in place until a tap on Send, Skip or a suggestion completes.
    if (keyboard && (event.target as HTMLElement).closest('button')) event.preventDefault()
  }} className="ask0201" aria-labelledby="ask-title" data-clarity-mask="true" data-sentry-block=""
    dir={['ar','ur','he'].includes(lang) ? 'rtl' : 'ltr'}>
    <div className="ask-head">
      <strong id="ask-title">{source ? t.source : t.ask}</strong>
      <button type="button" disabled={busy} onClick={() => send()}>{t.skip}</button>
    </div>
    {source ? <div className="ask-choices">{t.choices.map((choice,i) =>
      <button type="button" key={i} disabled={busy} onClick={() => send(fontes0201[i])}>{choice}</button>)}</div> :
      <>
        <div className="ask-line">
          <input type="text" aria-labelledby="ask-title" dir="auto" maxLength={160} autoComplete="off"
            spellCheck={false} ref={input} value={draft} onChange={event => edit(event.target.value)}
            onFocus={() => focus(true)} onBlur={() => focus(false)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                void send(draft)
              }
            }} />
          <button type="button" disabled={busy || !draft.trim()} onClick={() => send(draft)}>{t.send}</button>
        </div>
        <div className="ask-examples">{t[landing].map(example =>
          <button key={example} type="button" disabled={busy} onClick={() => send(example)}>{example}</button>)}</div>
      </>}
    {failed && <small role="alert">↻ {t.retry}</small>}
  </section>
}
