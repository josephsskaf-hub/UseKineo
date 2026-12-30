'use client'

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type SetStateAction } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { campoDaAba, guardarCampoDaAba, guardarIdeiaDaAba, ideiaDaAba, reativarCampoDaAba } from './ideiaDaAba2512'

/**
 * The server and first client render use the original sample. Only a real edit
 * creates a field. A cleared field is distinct from a never-edited one.
 * Multi-part forms choose which text, if any, is suitable for the Create menu.
 */
export function useCampoDaAba<T>(name: string, initial: T, film?: (value: T) => string, entryTTL?: number) {
  const owner = useAccountActor()
  const [edit, setEdit] = useState<{ name: string; owner: typeof owner; value: T }>()
  const pending = useRef<typeof edit>()
  // Keep the early input (and links derived from it) mounted during the
  // commit in which the first account arrives, until restore() takes over.
  const current = edit?.name === name && (edit.owner === owner || pending.current === edit) ? edit : undefined
  const value = current ? current.value : initial
  const last = useRef(value)
  last.current = value

  function change(update: SetStateAction<T>) {
    const next = typeof update === 'function' ? (update as (v: T) => T)(last.current) : update
    const record = { name, owner, value: next }
    last.current = next
    setEdit(record)
    if (owner === undefined) pending.current = record
    else if (name) guardarCampoDaAba(owner, name, next, film?.(next), entryTTL)
  }

  // Bind the pending value to its owner before the next keystroke. A passive
  // restore could otherwise replay the preceding value over that keystroke.
  const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
  useBeforePaint(() => {
    if (owner === undefined || !name) return
    function restore() {
      if (owner === undefined) return
      const early = pending.current
      pending.current = undefined
      if (early?.name === name) {
        guardarCampoDaAba(owner, name, early.value, film?.(early.value), entryTTL)
        setEdit({ ...early, owner })
        return
      }
      const saved = campoDaAba(owner, name, initial, entryTTL)
      if (film && saved !== undefined) reativarCampoDaAba(owner, name, film(saved))
      setEdit(saved === undefined ? undefined : { name, owner, value: saved })
    }
    restore()
    function onShow(e: PageTransitionEvent) { if (e.persisted) restore() }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
    // Changing the sample or the script mode must not reapply an older value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, name])

  const account = useContaDoTexto(owner)
  return [value, change, !!current, account] as const
}

export function useTextoPublico(name: string, initial = '', incoming = false) {
  return useCampoDaAba(name, initial, text => text, incoming ? 24 * 3600_000 : undefined)
}

type Actor = string | null
type Waiting = { resolve?: (actor: Actor) => void; cancel?: () => void }
export type ContaDoTexto = Actor | Waiting

// A pending touch belongs to the mounted input, never to the next page or account.
export function useContaDoTexto(actor: Actor | undefined): ContaDoTexto {
  const wait = useRef<Waiting>({}).current
  useEffect(() => () => wait.cancel?.(), [wait])
  useEffect(() => {
    if (actor !== undefined) wait.resolve?.(actor)
  }, [actor, wait])
  return actor === undefined ? wait : actor
}

const setting = /^(intent_campaign|utm_[a-z_]+|language|duration|aspect|script_mode|look|engine)$/
const destination = '/create/film'
const sending = new WeakSet<Element>()

// Use the captured values, even when the submitter was a Link, a sample, or
// a form whose submit button overrides its action. submit() skips onSubmit.
function post(text: string, query: URLSearchParams) {
  const form = document.createElement('form')
  form.method = 'post'
  form.enctype = 'multipart/form-data'
  form.action = destination
  form.hidden = true
  function add(name: string, value: string) {
    const field = document.createElement('input')
    field.type = 'hidden'
    field.name = name
    field.value = value
    form.appendChild(field)
  }
  add('prompt', text)
  for (const [name, value] of query) if (setting.test(name)) add(name, value)
  document.body.appendChild(form)
  try { form.submit() } finally { form.remove() }
}

/** Return true only for an ordinary link click that may navigate immediately. */
export function comContaDoTexto(target: Element | undefined, account: ContaDoTexto, text: string,
  query: URLSearchParams, send: (owner: Actor, delayed: boolean) => boolean | void): boolean {
  if (!text.trim() || (target && sending.has(target))) return false
  const wait = typeof account === 'object' && account !== null ? account : null
  if (wait?.resolve) return false
  const control = target?.querySelector?.<HTMLElement>('button[type="submit"],input[type="submit"]') ?? target
  let timer: ReturnType<typeof setTimeout> | undefined
  let done = false
  // HTMLFormElement.elements includes submitters outside the form.
  const end = Array.from((target as HTMLFormElement | undefined)?.elements ?? [])
    .find(el => el.hasAttribute('data-film-end'))
  const buttons = (end ? [control, end] : [control]).map(el => ({
    el, style: (el as HTMLElement | undefined)?.style,
    previous: (el as HTMLElement | undefined)?.style?.opacity,
    disable: end && !el?.hasAttribute('disabled'),
  }))
  function release() {
    if (target) sending.delete(target)
    for (const { el, style, previous, disable } of buttons) {
      el?.removeAttribute?.('aria-busy')
      if (style) style.opacity = previous ?? ''
      if (wait && disable) el?.removeAttribute('disabled')
    }
    window.removeEventListener?.('pageshow', release)
  }
  function stop() {
    done = true
    clearTimeout(timer)
    if (wait) { delete wait.resolve; delete wait.cancel }
    window.removeEventListener?.('pagehide', cancel)
    window.removeEventListener?.('popstate', cancel)
    target?.removeEventListener?.('input', cancel)
  }
  function cancel() {
    stop()
    release()
  }
  function finish(actor?: Actor) {
    if (done) return false
    stop()
    if (target) {
      window.addEventListener?.('pageshow', release, { once: true })
      // A cancelled navigation must leave a usable button.
      setTimeout(release, 2000)
    }
    if (actor === undefined) post(text, query)
    else return send(actor, !!wait) === true
    return false
  }
  if (target) sending.add(target)
  if (account === null || typeof account === 'string') return finish(account)
  for (const { el, style, disable } of buttons) {
    el?.setAttribute?.('aria-busy', 'true')
    if (disable) el?.setAttribute('disabled', '')
    if (style) style.opacity = '0.6'
  }
  account.resolve = finish
  account.cancel = cancel
  window.addEventListener('pagehide', cancel)
  window.addEventListener('popstate', cancel)
  target?.addEventListener?.('input', cancel)
  timer = setTimeout(finish, 1500)
  return false
}

function prepare(owner: Actor, text: string) {
  guardarIdeiaDaAba(owner, { tela: 'publica', texto: text })
  return ideiaDaAba(owner)?.texto === text
}

export function enviarTexto(event: FormEvent<HTMLFormElement>, owner: ContaDoTexto, text: string, extra?: Record<string, string>) {
  event.preventDefault()
  const form = event.currentTarget
  const query = new URLSearchParams(extra)
  for (const [key, value] of new FormData(form)) {
    if (typeof value === 'string' && setting.test(key)) query.set(key, value)
  }
  comContaDoTexto(form, owner, text, query, actor => {
    if (prepare(actor, text)) window.location.assign(destination + '?' + query)
    else post(text, query)
  })
}

/** Remove private text before the link is rendered, including for prefetch.
 * Generated scripts become the active idea only when the person chooses them. */
export function linkDoTexto(href: string, owner: ContaDoTexto) {
  if (!href.startsWith('/')) return { href }
  const url = new URL(href, 'https://kineo.local')
  const q = url.searchParams
  const nested = new URLSearchParams(q.get('redirect')?.split('?')[1])
  const text = nested.get('prompt') ?? q.get('ideia') ?? q.get('prompt')
  if (!text) return { href }
  const safe = new URLSearchParams()
  for (const [key, value] of [...nested, ...q]) {
    if (setting.test(key)) safe.set(key, value)
  }
  return {
    href: '/create/film?' + safe,
    onClickCapture: (event: { currentTarget?: Element; preventDefault(): void }) => {
      const ready = comContaDoTexto(event.currentTarget, owner, text, safe, (actor, delayed) => {
        if (!prepare(actor, text)) post(text, safe)
        else if (delayed) window.location.assign(destination + '?' + safe)
        else return true
      })
      if (!ready) event.preventDefault()
      return ready
    },
  }
}
