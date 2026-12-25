'use client'

// KINEO-FICOU-NA-PAGINA-2512 — quem não está logado só deixava rastro ao abrir a página e se clicasse. Em 25/12, 20 visitas do anúncio do
// Instagram pareciam durar 1 segundo, e não dava para dizer se eram pessoas saindo, pessoas lendo ou o celular carregando a página antes
// do toque. Aqui a visita conta os segundos em que a página foi DESENHADA na tela, e se a pessoa rolou ou tocou. No máximo 4 registros por
// aba, só na página de chegada, sem dado pessoal. Não muda nada na tela.

import { useEffect } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { shouldRecordLandingSession } from '@/lib/growth/landingSessionEligibility'

export const VISIT_STAY_EVENT = 'visit_stay'
export const VISIT_STAY_SECONDS = [1, 5, 20, 60] as const
const MARKER = 'kineo_visit_stay'

/** Até onde a pessoa desceu, em dezenas (10 a 100), pelo tamanho que a página tem AGORA: enquanto ela se monta é curta, e tudo pareceria visto. */
function depth(bottom: number): number {
  const height = document.scrollingElement?.scrollHeight ?? 0
  return height > 0 ? Math.min(100, Math.round((bottom / height) * 10) * 10) : 0
}

export default function VisitStaySignal() {
  useEffect(() => {
    const path = window.location.pathname
    try {
      if (!shouldRecordLandingSession(path) || sessionStorage.getItem(MARKER)) return
    } catch {
      return // sem armazenamento não há como garantir uma vez por aba
    }
    let seconds = 0, step = 0, waiting = false, scrolled = false, clicked = false, deepest = 0
    const onScroll = () => { scrolled = true }
    const onClick = () => { clicked = true }
    // Gesto da pessoa, não a página: vitrine que anda sozinha também dispara `scroll`.
    window.addEventListener('touchmove', onScroll, { passive: true })
    window.addEventListener('wheel', onScroll, { passive: true })
    window.addEventListener('click', onClick, { passive: true })
    const stop = () => {
      window.clearInterval(clock)
      window.removeEventListener('touchmove', onScroll)
      window.removeEventListener('wheel', onScroll)
      window.removeEventListener('click', onClick)
    }
    // Um quadro por segundo: página carregada escondida não é desenhada, então o segundo dela não conta.
    const clock = window.setInterval(() => {
      if (waiting || document.visibilityState !== 'visible') return
      waiting = true
      window.requestAnimationFrame(() => {
        waiting = false
        if (step >= VISIT_STAY_SECONDS.length) return
        seconds += 1
        deepest = Math.max(deepest, (document.scrollingElement?.scrollTop ?? 0) + window.innerHeight)
        if (seconds < VISIT_STAY_SECONDS[step]) return
        try { sessionStorage.setItem(MARKER, '1') } catch { /* o registro segue */ }
        void trackClosedEvent(VISIT_STAY_EVENT, { seconds: VISIT_STAY_SECONDS[step], scrolled, clicked, depth: depth(deepest) }, path)
        step += 1
        if (step >= VISIT_STAY_SECONDS.length) stop()
      })
    }, 1000)
    return stop
  }, [])
  return null
}
