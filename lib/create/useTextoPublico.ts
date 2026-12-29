'use client'

import { useEffect, useRef, useState, type FormEvent, type SetStateAction } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { campoDaAba, guardarCampoDaAba, guardarIdeiaDaAba, ideiaDaAba, reativarCampoDaAba } from './ideiaDaAba2512'

/**
 * The server and first client render use the original sample. Only a real edit
 * creates a field. A cleared field is distinct from a never-edited one.
 * Multi-part forms choose which text, if any, is suitable for the Create menu.
 */
export function useCampoDaAba<T>(name: string, initial: T, film?: (value: T) => string) {
  const owner = useAccountActor()
  const [edit, setEdit] = useState<{ name: string; owner: typeof owner; value: T }>()
  const pending = useRef<typeof edit>()
  const current = edit?.name === name && edit.owner === owner ? edit : undefined
  const value = current ? current.value : initial
  const last = useRef(value)
  last.current = value

  function change(update: SetStateAction<T>) {
    const next = typeof update === 'function' ? (update as (v: T) => T)(last.current) : update
    const record = { name, owner, value: next }
    last.current = next
    setEdit(record)
    if (owner === undefined) pending.current = record
    else if (name) guardarCampoDaAba(owner, name, next, film?.(next))
  }

  useEffect(() => {
    if (owner === undefined || !name) return
    function restore() {
      if (owner === undefined) return
      const early = pending.current
      pending.current = undefined
      if (early?.name === name) {
        guardarCampoDaAba(owner, name, early.value, film?.(early.value))
        setEdit({ ...early, owner })
        return
      }
      const saved = campoDaAba(owner, name, initial)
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

  return [value, change, !!current, owner] as const
}

export function useTextoPublico(name: string, initial = '') {
  return useCampoDaAba(name, initial, text => text)
}

type Owner = string | null | undefined
const setting = /^(intent_campaign|utm_[a-z_]+|language|duration|aspect|script_mode|look|engine)$/

function prepare(owner: Owner, text: string) {
  if (owner === undefined || !text.trim()) return false
  guardarIdeiaDaAba(owner, { tela: 'publica', texto: text })
  return ideiaDaAba(owner)?.texto === text
}

/** Native HTML remains usable before hydration. Never serialize prompt or its
 * nested signup redirect when the tab can hand the text to Film directly. */
export function enviarTexto(event: FormEvent<HTMLFormElement>, owner: Owner, text: string, extra?: Record<string, string>) {
  event.preventDefault()
  const form = event.currentTarget
  const query = new URLSearchParams(extra)
  for (const [key, value] of new FormData(form)) {
    if (typeof value === 'string' && setting.test(key)) query.set(key, value)
  }
  if (!prepare(owner, text)) {
    const input = form.querySelector('textarea')
    if (input) {
      input.setCustomValidity('Your idea is still here. Enable browser storage or copy the text before opening Film.')
      input.reportValidity()
      input.setCustomValidity('')
    }
    return
  }
  window.location.assign('/create/film?' + query)
}

/** Remove private text before the link is rendered, including for prefetch.
 * Generated scripts become the active idea only when the person chooses them. */
export function linkDoTexto(href: string, owner: Owner) {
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
    onClickCapture: (event: { preventDefault(): void }) => {
      const ready = prepare(owner, text)
      if (!ready) event.preventDefault()
      return ready
    },
  }
}