'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { saveCreditPhotos, takeCreditPhotos } from '@/lib/create/visitorMediaDraft'

type PlanExit = { slot: string; leave: () => void }
type Media = {
  files?: () => File[]
  slot?: string
  ticket?: string | null
  // A plan checkout can return to a different editor path with an opaque ticket.
  plan?: (event: MouseEvent) => PlanExit | undefined
}
const ttl = 2 * 60 * 60 * 1000
const targets = '[data-kineo="recarga-assinante-slider-cta"],[data-kineo="recarga-assinante-cta"],[data-credit-plans],a[href^="/pricing"]'

// Keep text and bucket paths in this tab. Only local files need IndexedDB.
export function useCreditReturn<T>(save: () => T, restore: (draft: T, photos: File[], owner: string) => void, enabled = true, media?: Media) {
  const actor = useAccountActor()
  const callbacks = useRef({ save, restore, media })
  const active = useRef('')
  const [missingFor, setMissing] = useState<string | null>(null)
  const slot = media?.slot
  const ticket = media?.ticket
  useEffect(() => { callbacks.current = { save, restore, media } })
  useEffect(() => {
    if (!actor || !enabled) return
    const owner = actor
    const prefix = 'kineo:credit-return:' + owner + ':'
    const primary = prefix + (slot ?? window.location.pathname)
    const key = ticket ? primary + ':' + ticket : primary
    active.current = key
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        sessionStorage.removeItem(key)
        const saved = JSON.parse(raw)
        const valid = () => active.current === key && saved.expires > Date.now() && saved.expires <= Date.now() + ttl
        const apply = (photos: File[]) => {
          if (!valid()) return
          if (saved.missing || saved.count > photos.length) setMissing(owner)
          if (saved.draft != null) callbacks.current.restore(saved.draft, photos, owner)
        }
        if (saved.ref) {
          // Some browsers leave an IDB open request pending when storage is disabled.
          let finished = false
          const finish = (photos: File[]) => {
            if (finished) return
            finished = true
            window.clearTimeout(timer)
            apply(photos)
          }
          const timer = window.setTimeout(() => finish([]), 3000)
          void takeCreditPhotos(owner, saved.ref).then(finish, () => finish([]))
        } else apply([])
      }
    } catch { /* Storage is optional. */ }
    let replay = false
    let writing = false
    function keep(event: MouseEvent) {
      if (replay) return
      const target = (event.target as Element | null)?.closest?.<HTMLElement>(targets)
      if (!target || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      if (writing) { event.preventDefault(); event.stopImmediatePropagation(); return }
      const { save, media } = callbacks.current
      const expires = Date.now() + ttl
      let dest = key
      let plan: PlanExit | undefined
      try {
        const draft = save()
        const files = media?.files?.() ?? []
        const ref = files.length ? crypto.randomUUID() : undefined
        plan = media?.plan?.(event)
        if (plan) dest = primary + ':' + plan.slot
        sessionStorage.setItem(dest, JSON.stringify({ draft, expires, ref, count: files.length }))
        if (!ref && !plan) return
        // Never interrupt an ordinary checkout. Wait only when the files are still local.
        const pending = ref ? saveCreditPhotos(owner, ref, files).catch(() => null) : null
        if (typeof target.click !== 'function' && !plan) return
        event.preventDefault()
        if (!pending) { plan?.leave(); return }
        event.stopImmediatePropagation()
        writing = true
        const resume = () => {
          if (!writing || active.current !== key) return
          writing = false
          if (plan) { plan.leave(); return }
          replay = true
          try { target.click() } finally { replay = false }
        }
        const timer = window.setTimeout(resume, 1500)
        void pending.then(() => { window.clearTimeout(timer); resume() })
      } catch {
        if (media) try {
          sessionStorage.removeItem(dest)
          sessionStorage.setItem(dest, JSON.stringify({ expires, missing: true }))
        } catch { /* Even a notice may not fit. Always leave checkout available. */ }
        if (plan && !event.defaultPrevented) { event.preventDefault(); plan.leave() }
      }
    }
    window.addEventListener('click', keep, true)
    return () => { active.current = ''; window.removeEventListener('click', keep, true) }
  }, [actor, enabled, slot, ticket])
  return { missing: !!actor && missingFor === actor, clearMissing: () => setMissing(null) }
}
