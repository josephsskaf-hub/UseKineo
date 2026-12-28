'use client'

import { useEffect, useRef } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'

// Keep text in this tab, never in the checkout URL. The purchase may leave from a portal.
export function useCreditReturn<T>(save: () => T, restore: (draft: T) => void, enabled = true) {
  const actor = useAccountActor()
  const callbacks = useRef({ save, restore })
  useEffect(() => { callbacks.current = { save, restore } })
  useEffect(() => {
    if (!actor || !enabled) return
    const key = 'kineo:credit-return:' + actor + ':' + window.location.pathname
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        sessionStorage.removeItem(key)
        const saved = JSON.parse(raw)
        if (saved.expires > Date.now() && saved.draft != null) callbacks.current.restore(saved.draft)
      }
    } catch { /* Storage is optional. */ }
    function keep(event: MouseEvent) {
      if (!(event.target as Element | null)?.closest?.('[data-kineo="recarga-assinante-slider-cta"],[data-kineo="recarga-assinante-cta"],[data-credit-plans],a[href^="/pricing"]')) return
      try {
        const draft = callbacks.current.save()
        sessionStorage.setItem(key, JSON.stringify({ draft, expires: Date.now() + 2 * 60 * 60 * 1000 }))
      } catch { /* A failed save must not start or block a purchase. */ }
    }
    window.addEventListener('click', keep, true)
    return () => window.removeEventListener('click', keep, true)
  }, [actor, enabled])
}
