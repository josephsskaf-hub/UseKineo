'use client'

import { useEffect, useState } from 'react'
import { coercePriceRegion, type PriceRegion } from '@/lib/checkoutPricing'
import type { SettlementCurrency } from '@/lib/settlementCurrency'
import { ANNUAL_WELCOME_API } from '@/lib/billing/annualWelcomeOffer'
import { barra3hJanela } from '@/lib/billing/barra3hMensal1111'

type Quote = { currency: SettlementCurrency | null; region: PriceRegion; deadline: number | null; confirmed: boolean }
const regular: Quote = { currency: null, region: 'standard', deadline: null, confirmed: false }

export function useSameFilmQuote(actor: string) {
  const [lastRead, setQuote] = useState<(Quote & { actor: string }) | null>(null)
  const quote = lastRead?.actor === actor ? lastRead : null
  const [, tick] = useState(0)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current: AbortController | undefined
    let disposed = false
    let earliestDeadline = Infinity
    const read = async () => {
      current?.abort()
      const controller = new AbortController()
      current = controller
      // Anchor at request START so a slow response cannot add seconds to the server's window.
      const started = performance.now()
      const timeout = setTimeout(() => controller.abort(), 6000)
      const json = (url: string) => fetch(url, { signal: controller.signal, cache: 'no-store', credentials: 'same-origin' })
        .then(r => r.ok ? r.json() : null).catch(() => null)
      const [tariff, welcome] = await Promise.all([
        json('/api/library/offer-currency'), json(ANNUAL_WELCOME_API + '?surface=same_film_download'),
      ])
      clearTimeout(timeout)
      if (disposed || current !== controller) return
      const currency = tariff?.settlement_currency
      const serverWindow = barra3hJanela('monthly', welcome)
      const confirmed = welcome?.starterQuote?.actor === actor && typeof welcome.starterQuote.eligible === 'boolean'
      let deadline: number | null = null
      if ((currency === 'usd' || currency === 'brl') && confirmed &&
          welcome.starterQuote.eligible === true && serverWindow && Number.isFinite(serverWindow.endsAtMs) && Number.isFinite(serverWindow.nowMs)) {
        earliestDeadline = Math.min(earliestDeadline, started + serverWindow.endsAtMs - serverWindow.nowMs)
        if (earliestDeadline > performance.now()) deadline = earliestDeadline
      }
      setQuote({ actor, region: coercePriceRegion(tariff?.region), currency: currency === 'usd' || currency === 'brl' ? currency : null, deadline, confirmed })
    }
    const onVisible = () => { if (document.visibilityState === 'visible') void read() }
    void read()
    const refresh = setInterval(onVisible, 60_000)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onVisible)
    return () => {
      disposed = true
      current?.abort()
      clearInterval(refresh)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onVisible)
    }
  }, [actor, attempt])

  const deadline = quote?.deadline
  useEffect(() => {
    if (deadline == null) return
    let timer: ReturnType<typeof setTimeout>
    const update = () => {
      const left = deadline - performance.now()
      tick(n => n + 1)
      if (left > 0) timer = setTimeout(update, Math.min(1000, left))
    }
    timer = setTimeout(update, Math.max(0, Math.min(1000, deadline - performance.now())))
    return () => clearTimeout(timer)
  }, [deadline])

  const remaining = () => deadline == null ? 0 : Math.max(0, deadline - performance.now())
  return { ready: quote !== null, ...(quote ?? regular), remaining,
    retry() { setQuote(null); setAttempt(n => n + 1) },
  }
}
