'use client'

import { useEffect, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useSameFilmQuote } from '@/components/growth/useSameFilmQuote'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'
import { portaCopy } from '@/lib/growth/portaCopy2912'
import { portaOferta } from '@/lib/growth/portaOferta2912'
import { esperaVoltaCopy } from '@/lib/ui/esperaVolta0201'

type Draft = { actor: string; id: string; line: string }
const key = (draft: Draft) => 'kineo:written:0201:' + draft.actor + ':' + draft.id
const dismissed = new Set<string>()
function hidden(draft: Draft) {
  try { return dismissed.has(key(draft)) || localStorage.getItem(key(draft)) === '1' }
  catch { return dismissed.has(key(draft)) }
}

export default function WrittenFilm({ actor }: { actor: string }) {
  const [draft, set] = useState<Draft | null>(null)
  useEffect(() => {
    if (nativeFilmApp()) return
    let request: AbortController | undefined
    const read = async () => {
      if (document.hidden) return
      request?.abort()
      const controller = request = new AbortController()
      try {
        const res = await fetch('/api/library/written-film', { cache: 'no-store', signal: controller.signal })
        const data = res.ok && (await res.json())?.draft
        if (!controller.signal.aborted) set(data?.actor === actor && FILM_COMPLETE_UUID.test(data.id) &&
          typeof data.line === 'string' && data.line.trim() && !hidden(data) ? data : null)
      } catch { if (!controller.signal.aborted) set(null) }
    }
    const storage = (event: StorageEvent) => {
      set(current => current && event.key === key(current) && event.newValue === '1' ? null : current)
    }
    void read()
    // Someone may already be here while the writer is finishing.
    const pending = [8000, 24000, 55000].map(delay => setTimeout(read, delay))
    document.addEventListener('visibilitychange', read)
    window.addEventListener('pageshow', read)
    window.addEventListener('storage', storage)
    return () => {
      request?.abort()
      pending.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', read)
      window.removeEventListener('pageshow', read)
      window.removeEventListener('storage', storage)
    }
  }, [actor])
  if (!draft || draft.actor !== actor) return null
  return <Card draft={draft} dismiss={() => {
    dismissed.add(key(draft))
    try { localStorage.setItem(key(draft), '1') } catch { /* still hidden in this tab */ }
    set(null)
  }} />
}

function Card({ draft, dismiss }: { draft: Draft; dismiss: () => void }) {
  const language = useInterfaceLanguage('avisos')
  const copy = esperaVoltaCopy[language]
  const terms = portaCopy(language)
  const quote = useSameFilmQuote(draft.actor)
  const rule = useRegraDaCompra()
  const price = quote.confirmed && quote.currency
    ? portaOferta(quote.currency, quote.region, quote.remaining() > 0 ? quote.percentOff : 0, rule) : null
  return <section className="la-written" aria-labelledby="written-heading">
    <div>
      <h2 id="written-heading">{copy.written}</h2>
      <p dir="auto" translate="no">{draft.line}</p>
      {price && <small>Starter · {terms.today.replace('{price}', price.today)} · {terms.then.replace('{price}', price.renewal)}</small>}
    </div>
    <a className="la-claro" href={'/film-complete?intent=' + encodeURIComponent(draft.id)}>{copy.review}</a>
    <button type="button" aria-label={copy.dismiss} title={copy.dismiss} onClick={dismiss}>
      <svg width="18" height="18" aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m4 4 10 10M14 4 4 14"/></svg>
    </button>
  </section>
}
