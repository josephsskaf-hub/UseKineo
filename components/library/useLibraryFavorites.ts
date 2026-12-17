'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'

const LEGACY = 'kineo:library:favorites:v1'
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
type Snapshot = { owner: string; stars: Set<string>; failed: boolean }
type Listener = (state: Snapshot) => void
const empty = new Set<string>()

function read(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch { return [] }
}
function save(key: string, ids: string[]) {
  try { localStorage.setItem(key, JSON.stringify(ids)) } catch { /* The account still works without browser storage. */ }
}

// The classic Library embeds History. Both share one reader, write queue and
// refresh timer. Drop the store when its last view leaves the account.
const sessions = new Map<string,ReturnType<typeof createSync>>()
function createSync(owner: string) {
  const cache = 'kineo:library:favorites:v2:' + owner
  const unsent = cache + ':changes'
  const listeners = new Map<Listener,Set<string>>()
  const queue = new Map<string,boolean>()
  const resolved = new Set<string>()
  let remote = new Set(read(cache).filter(id => UUID.test(id)))
  let running = false
  let refresh = false
  let failed = false
  try {
    const saved = JSON.parse(localStorage.getItem(unsent) ?? '{}')
    for (const [id,value] of Object.entries(saved)) {
      if (UUID.test(id) && typeof value === 'boolean') queue.set(id,value)
    }
  } catch { /* malformed, private mode */ }

  function remember(id: string, sent?: boolean) {
    try {
      // A second tab may also have unsent changes. Acknowledge only this item.
      const stored = JSON.parse(localStorage.getItem(unsent) ?? '{}')
      const pending = Object.fromEntries(Object.entries(stored ?? {}).filter(([k,v]) => UUID.test(k) && typeof v === 'boolean'))
      if (sent === undefined) pending[id] = queue.get(id)
      else if (pending[id] === sent) delete pending[id]
      if (Object.keys(pending).length) localStorage.setItem(unsent,JSON.stringify(pending))
      else localStorage.removeItem(unsent)
    } catch { /* retry in memory */ }
  }
  function snapshot() {
    const stars = new Set(remote)
    for (const id of legacy()) stars.add(id)
    for (const [id,on] of queue) on ? stars.add(id) : stars.delete(id)
    return {owner,stars,failed}
  }
  function notify() {
    const state = snapshot()
    listeners.forEach((_,fn) => fn(state))
  }
  function legacy() {
    const visible = [...listeners.values()]
    return read(LEGACY).filter(id => UUID.test(id) && !resolved.has(id) && visible.some(group => group.has(id)))
  }
  function forgetLegacy(ids: string[]) {
    ids.forEach(id => resolved.add(id))
    const previous = read(LEGACY)
    const left = previous.filter(id => !ids.includes(id))
    if (left.length !== previous.length) save(LEGACY,left)
  }

  async function request(body?: object) {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(),12000)
    try {
      const res = await fetch('/api/library/favorites',{
        method:body ? 'PUT' : 'GET', credentials:'same-origin',cache:'no-store',
        headers:{'x-library-owner':owner,'content-type':'application/json'},
        body:body ? JSON.stringify(body) : undefined, keepalive:!!body, signal:controller.signal,
      })
      if (res.status === 404 && body && (await res.json()).missing === true) return []
      if (!res.ok) throw Error()
      const result = await res.json()
      const ids = body ? result.accepted : result.favorites
      if (result.owner !== owner || !Array.isArray(ids) || !ids.every((v:unknown) => typeof v === 'string' && UUID.test(v))) throw Error()
      return ids as string[]
    } finally { window.clearTimeout(timer) }
  }

  async function run() {
    if (running || !listeners.size) return
    running = true
    try {
      while (listeners.size && (queue.size || refresh)) {
        if (queue.size) {
          const [id,starred] = queue.entries().next().value!
          const accepted = await request({id,starred})
          if (!listeners.size) return
          if (queue.get(id) === starred) queue.delete(id)
          remember(id,starred)
          if (accepted.includes(id)) {
            if (starred) remote.add(id)
            else remote.delete(id)
            forgetLegacy([id])
          } else remote.delete(id)
        } else {
          refresh = false
          const old = legacy()
          const imported: string[] = []
          for (let i=0; i<old.length; i+=50) {
            const batch = old.slice(i,i+50)
            const accepted = await request({legacy:batch})
            if (!listeners.size) return
            imported.push(...accepted.filter(id => batch.includes(id)))
          }
          const ids = await request()
          if (!listeners.size) return
          remote = new Set(ids)
          if (imported.length) forgetLegacy(imported)
        }
        failed = false
        save(cache,[...remote].sort())
        notify()
      }
    } catch {
      failed = true
      notify()
    } finally { running = false }
  }
  function reload() {
    if (document.visibilityState === 'hidden') return
    refresh = true
    void run()
  }
  function storage(event: StorageEvent) {
    if (event.key === cache || event.key === LEGACY) reload()
  }
  let timer: number
  return {
    subscribe(fn: Listener, visible: Set<string>) {
      listeners.set(fn,visible)
      if (listeners.size === 1) {
        window.addEventListener('focus',reload)
        window.addEventListener('pageshow',reload)
        window.addEventListener('online',reload)
        window.addEventListener('storage',storage)
        document.addEventListener('visibilitychange',reload)
        timer = window.setInterval(reload,30000)
      }
      notify()
      reload()
      return () => {
        listeners.delete(fn)
        if (listeners.size) return
        window.clearInterval(timer)
        window.removeEventListener('focus',reload)
        window.removeEventListener('pageshow',reload)
        window.removeEventListener('online',reload)
        window.removeEventListener('storage',storage)
        document.removeEventListener('visibilitychange',reload)
        sessions.delete(owner)
      }
    },
    toggle(id: string) {
      if (!UUID.test(id)) return
      queue.set(id,!snapshot().stars.has(id))
      remember(id)
      notify()
      void run()
    },
    reload,
  }
}

export function useLibraryFavorites(items: ReadonlyArray<{ id: string }>, expected?: string) {
  const actor = useAccountActor()
  const owner = !expected || actor === expected ? actor : null
  const ids = items.map(i=>i.id).join(',')
  const [view,set] = useState<Snapshot>()
  const sync = useRef<ReturnType<typeof createSync> | null>(null)
  useEffect(() => {
    if (!owner) return
    const current = sessions.get(owner) ?? createSync(owner)
    sessions.set(owner,current)
    sync.current = current
    const off = current.subscribe(set, new Set(ids.split(',')))
    return () => { sync.current = null; off() }
  }, [owner,ids])
  const active = !!owner && view?.owner === owner
  return {
    favorites: active ? view.stars : empty,
    enabled: active,
    failed: active && view.failed,
    retry: () => { if (active) sync.current?.reload() },
    toggle: (id: string) => { if (active) sync.current?.toggle(id) },
  }
}
