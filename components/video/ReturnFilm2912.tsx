'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useAccountActor } from '@/components/AccountActorContext'
import { filmesDoAviso, type FilmeDoAviso } from '@/lib/create/avisoUnico0201'
import type WaitingFilm from './WaitingFilm3112'

// As outras telas já têm a sonda do filme em andamento. Aqui só consultamos a entrega.
const pages = new Set(['/studio/create', '/pricing', '/account'])
type Offer = { films: FilmeDoAviso[]; Card: typeof WaitingFilm }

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
    async function read() {
      const response = await fetch('/api/compose/active?nao_visto=1', { cache: 'no-store', signal: controller.signal })
      if (!response.ok) return
      const data = await response.json()
      if (data?.state !== 'completed' || data.owner_id !== actor || data.nao_visto !== true ||
        document.querySelector('[data-entrega-3112],.render-workspace,.done-workspace,[data-fluxo-a-filme="ready"],[data-fluxo-a-filme="filming"]')) return
      const films = filmesDoAviso(data)
      if (!films.length) return
      const { default: Card } = await import('./WaitingFilm3112')
      if (!controller.signal.aborted) setOffer({ films, Card })
    }
    const start = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', start)
      void read().catch(() => {})
    }
    document.addEventListener('visibilitychange', start)
    start()
    return () => {
      controller.abort()
      document.removeEventListener('visibilitychange', start)
    }
  }, [actor])
  return offer ? <offer.Card actor={actor} onde={path} films={offer.films} /> : null
}
