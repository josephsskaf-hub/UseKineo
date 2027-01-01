'use client'

import { useEffect, useState } from 'react'
import { coercePriceRegion, type PriceRegion } from '@/lib/checkoutPricing'
import type { SettlementCurrency } from '@/lib/settlementCurrency'
import { ANNUAL_WELCOME_API } from '@/lib/billing/annualWelcomeOffer'
import { holiday2026Open, monthlyFirstMonthAnswer, monthlyFirstMonthChangesAt } from '@/lib/billing/monthlyFirstMonthOffer'
import { aoVoltar } from '@/lib/ui/aoVoltar3012'

/** `percentOff`, `january` and `holiday` describe the open window as the server answered it, on the server's clock. `turns`: this window ends because the percentage changes, so its end asks again. */
type Quote = { nowMs?: number; currency: SettlementCurrency | null; region: PriceRegion; deadline: number | null; confirmed: boolean; percentOff: number; january: boolean; holiday: boolean; turns: boolean }
const regular: Quote = { currency: null, region: 'standard', deadline: null, confirmed: false, percentOff: 0, january: false, holiday: false, turns: false }

/** The time that has passed on this page, sleep included: performance.now() stands still while some computers sleep, and the wall clock can be set back. The larger of the two is how long it has been. */
const openedAt = Date.now() - performance.now()
const elapsed = () => Math.max(performance.now(), Date.now() - openedAt)

export function useSameFilmQuote(actor: string) {
  const [lastRead, setQuote] = useState<(Quote & { actor: string }) | null>(null)
  const quote = lastRead?.actor === actor ? lastRead : null
  const [, tick] = useState(0)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current: AbortController | undefined
    let disposed = false
    // The clock never gains time between two reads of the same offer. Another percentage is another offer, with its own end.
    let earliestDeadline = Infinity
    let earliestPercent = 0
    const read = async () => {
      current?.abort()
      const controller = new AbortController()
      current = controller
      // Anchor at request START so a slow response cannot add seconds to the server's window.
      const started = elapsed()
      const timeout = setTimeout(() => controller.abort(), 6000)
      const json = (url: string) => fetch(url, { signal: controller.signal, cache: 'no-store', credentials: 'same-origin' })
        .then(r => r.ok ? r.json() : null).catch(() => null)
      const [tariff, welcome] = await Promise.all([
        json('/api/library/offer-currency'), json(ANNUAL_WELCOME_API + '?surface=same_film_download'),
      ])
      clearTimeout(timeout)
      if (disposed || current !== controller) return
      const currency = tariff?.settlement_currency
      const serverWindow = monthlyFirstMonthAnswer(welcome)
      const confirmed = welcome?.starterQuote?.actor === actor && typeof welcome.starterQuote.eligible === 'boolean'
      let deadline: number | null = null
      if ((currency === 'usd' || currency === 'brl') && confirmed &&
          welcome.starterQuote.eligible === true && serverWindow && Number.isFinite(serverWindow.endsAtMs) && Number.isFinite(serverWindow.nowMs)) {
        if (earliestPercent !== serverWindow.percentOff) earliestDeadline = Infinity
        earliestPercent = serverWindow.percentOff
        earliestDeadline = Math.min(earliestDeadline, started + serverWindow.endsAtMs - serverWindow.nowMs)
        if (earliestDeadline > elapsed()) deadline = earliestDeadline
      }
      setQuote({ actor, nowMs: confirmed && Number.isFinite(welcome?.nowMs) ? welcome.nowMs : undefined, region: coercePriceRegion(tariff?.region), currency: currency === 'usd' || currency === 'brl' ? currency : null, deadline, confirmed,
        percentOff: deadline === null ? 0 : serverWindow?.percentOff ?? 0, january: deadline !== null && serverWindow?.january === true,
        holiday: deadline !== null && serverWindow !== null && !serverWindow.january && holiday2026Open(serverWindow.nowMs),
        turns: deadline !== null && serverWindow !== null && monthlyFirstMonthChangesAt(serverWindow.endsAtMs) })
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
  const turns = quote?.turns === true
  useEffect(() => {
    if (deadline == null) return
    let timer: ReturnType<typeof setTimeout>
    const update = () => {
      const left = deadline - elapsed()
      if (left <= 0 && turns) {
        // The first and the last moment of January: this offer gives way to another one. Show the regular price and ask, never "it has ended".
        setQuote(q => q && { ...q, deadline: null, percentOff: 0, january: false, holiday: false, turns: false })
        setAttempt(n => n + 1)
        return
      }
      tick(n => n + 1)
      if (left > 0) timer = setTimeout(update, Math.min(1000, left))
    }
    timer = setTimeout(update, Math.max(0, Math.min(1000, deadline - elapsed())))
    // Back from sleep: the price that ended goes away now, before a tap can reach its button.
    return aoVoltar(() => { clearTimeout(timer); update() }, () => clearTimeout(timer))
  }, [deadline, turns])

  const remaining = () => deadline == null ? 0 : Math.max(0, deadline - elapsed())
  return { ready: quote !== null, ...(quote ?? regular), remaining,
    retry() { setQuote(null); setAttempt(n => n + 1) },
  }
}
