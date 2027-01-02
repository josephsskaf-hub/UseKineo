'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useAccountActor } from '@/components/AccountActorContext'
import { dispensado, filmesDoAviso, type FilmeDoAviso } from '@/lib/create/avisoUnico0201'
import type WaitingFilm from './WaitingFilm3112'

// As outras telas já têm a sonda do filme em andamento. Aqui só consultamos a entrega.
const pages = new Set(['/studio/create', '/pricing', '/account'])
type Offer = { films: FilmeDoAviso[]; Card: typeof WaitingFilm; stop: () => void }

export default function ReturnFilm() {
  const actor = useAccountActor()
  const path = usePathname()
  return actor && pages.has(path) ? <Visit key={actor + path} actor={actor} path={path} /> : null
}

function Visit({ actor, path }: { actor: string; path: string }) {
  const [offer, setOffer] = useState<Offer | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    if (['auth', 'session_id', 'wm_unlock', 'door', 'film_complete'].some(k => q.has(k))) return
    const controller = new AbortController()
    // O cartão não toma o foco. Mesmo assim, não abrir espaço sob uma edição
    // em curso ou no meio de um diálogo de pagamento.
    let lastEdit = 0, timer: ReturnType<typeof setTimeout> | undefined
    let observer: MutationObserver | undefined
    function typed(event: Event) {
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea'))) lastEdit = Date.now()
    }
    function stop() {
      clearTimeout(timer)
      observer?.disconnect()
      document.removeEventListener('input', typed)
      document.removeEventListener('visibilitychange', start)
    }
    document.addEventListener('input', typed)
    async function read() {
      const response = await fetch('/api/compose/active?nao_visto=1', { cache: 'no-store', signal: controller.signal })
      if (!response.ok) return
      const data = await response.json()
      if (data?.state !== 'completed' || data.owner_id !== actor || data.nao_visto !== true ||
        document.querySelector('[data-entrega-3112],.render-workspace,.done-workspace,[data-fluxo-a-filme="ready"],[data-fluxo-a-filme="filming"]')) return
      const films = filmesDoAviso(data)
      if (!films.some(f => !dispensado(actor, f.id))) return
      const { default: Card } = await import('./WaitingFilm3112')
      if (controller.signal.aborted) return
      let visible = false
      const check = () => {
        if (controller.signal.aborted) return
        const occupied = 'dialog[open]:not([data-return-film]),[role="dialog"],[role="alertdialog"],[aria-modal="true"],iframe[src*="stripe" i],.StripeElement,[data-checkout-stage]'
        const blocked = Array.from(document.querySelectorAll(occupied)).some(el =>
          el.getClientRects().length && getComputedStyle(el).visibility === 'visible')
        if (blocked) {
          if (visible) { stop(); setOffer(null) }
          return
        }
        if (visible) return
        clearTimeout(timer)
        const delay = lastEdit + 10_000 - Date.now()
        if (delay > 0) { timer = setTimeout(check, delay); return }
        document.removeEventListener('input', typed)
        visible = true
        setOffer({ films, Card, stop })
      }
      observer = new MutationObserver(check)
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open','aria-modal','hidden'] })
      check()
    }
    const start = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', start)
      void read().catch(() => {}).finally(() => { if (!observer) stop() })
    }
    document.addEventListener('visibilitychange', start)
    start()
    return () => {
      controller.abort()
      stop()
    }
  }, [actor])
  return offer ? <offer.Card actor={actor} onde={path} films={offer.films} onOpen={offer.stop} /> : null
}
