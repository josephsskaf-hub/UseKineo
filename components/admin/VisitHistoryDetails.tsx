'use client'

import { useEffect, useState } from 'react'
import type { VisitHistoryEntry } from '@/lib/admin/visitJourney'

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' })

export default function VisitHistoryDetails({ account }: { account: string }) {
  const today = dayFormat.format(new Date())
  const [date, setDate] = useState(today)
  const [request, setRequest] = useState<{ day: string } | null>(null)
  const [result, setResult] = useState<{ day: string; entries: VisitHistoryEntry[] } | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    const params = new URLSearchParams({ account, day: request.day })
    void fetch('/api/admin/live/visit?' + params.toString(), { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error()
        const payload = await response.json()
        if (payload.day !== request.day || !Array.isArray(payload.entries)) throw new Error()
        if (!controller.signal.aborted) setResult(payload)
      })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [account, request])

  return <details style={{ marginTop: 12 }} onToggle={event => {
    if (event.target === event.currentTarget && event.currentTarget.open && !request) setRequest({ day: date })
  }}>
    <summary style={{ cursor: 'pointer', color: '#8db4ff' }}>Histórico por dia · Brasília</summary>
    <form onSubmit={event => {
      event.preventDefault()
      setResult(null)
      setError(false)
      setRequest({ day: date })
    }} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 8, margin: '10px 0' }}>
      <label style={{ display: 'grid', gap: 4 }}>Dia em Brasília
        <input type="date" value={date} onChange={event => setDate(event.target.value)} min="2026-01-01" max={today} required style={{ maxWidth: '100%', minHeight: 36 }} />
      </label>
      <button type="submit" style={{ minHeight: 36 }}>Consultar dia</button>
    </form>
    {error ? <p role="status">Histórico indisponível para este dia. Tente consultar novamente.</p>
      : request && !result ? <p role="status">Consultando o histórico…</p>
        : result && <VisitDayEntries day={result.day} entries={result.entries} />}
  </details>
}

export function VisitDayEntries({ day, entries }: { day: string; entries: VisitHistoryEntry[] }) {
  return <section aria-label="Histórico do dia" style={{ overflowWrap: 'anywhere' }}>
    <strong>{day.split('-').reverse().join('/')} · {entries.length} {entries.length === 1 ? 'trecho observado' : 'trechos observados'}</strong>
    {entries.length === 0 && <p>Sem eventos com vínculo de aba nesta data.</p>}
    {entries.map((entry, index) => <details key={index} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
      <summary style={{ cursor: 'pointer', lineHeight: 1.5 }}>
        <time dateTime={entry.first}>{timeFormat.format(new Date(entry.first))}</time> · {entry.label} · {entry.entryPage}
      </summary>
      <ol style={{ listStyle: 'none', padding: 0, margin: '6px 0' }}>
        {entry.steps.map((step, i) => <li key={i} style={{ padding: '4px 0' }}>
          <time dateTime={step.at} style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--muted2)' }}>{timeFormat.format(new Date(step.at))}</time>
          {' · '}{step.action === 'Página observada' ? step.page : step.action + ' · ' + step.page}
        </li>)}
      </ol>
    </details>)}
    <p style={{ color: 'var(--muted2)', margin: '8px 0 0' }}>Horários do primeiro sinal de cada trecho neste dia. Eventos sem vínculo com a aba ficam fora da linha do tempo.</p>
  </section>
}
