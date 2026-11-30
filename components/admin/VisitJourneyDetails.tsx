'use client'
import { useEffect, useState } from 'react'
import VisitHistoryDetails from './VisitHistoryDetails'
import type { VisitJourney } from '@/lib/admin/visitJourney'

const formatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' })
const time = (at: string) => formatter.format(new Date(at))

export default function VisitJourneyDetails({ account, journey }: { account: string; journey?: VisitJourney | null }) {
  const [open, setOpen] = useState(false)
  const [reading, setReading] = useState<{ journey: VisitJourney | null; asOf: string } | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    let running = false
    const read = async () => {
      if (document.visibilityState !== 'visible' || running) return
      running = true
      try {
        const response = await fetch('/api/admin/live/visit?account=' + encodeURIComponent(account), { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (!controller.signal.aborted) { setReading(result); setError(false) }
      } catch { if (!controller.signal.aborted) setError(true) }
      finally { running = false }
    }
    void read()
    const timer = window.setInterval(read, 10_000)
    document.addEventListener('visibilitychange', read)
    return () => { controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', read) }
  }, [account, open])
  const visit = open && reading ? reading.journey : journey
  return <details onToggle={e => { if (e.target !== e.currentTarget) return; const expanded = e.currentTarget.open; setOpen(expanded); if (!expanded) { setReading(null); setError(false) } }}
    style={{ marginTop: 6, maxWidth: '100%', whiteSpace: 'normal', fontSize: 12 }}>
    <summary style={{ cursor: 'pointer', color: '#8db4ff', padding: '7px 0', overflowWrap: 'anywhere' }}>Percurso · {visit?.page ?? 'página desconhecida'}</summary>
    <div style={{ padding: '6px 8px', borderLeft: '2px solid var(--border)' }}>
      {error && <div role="status">Atualização indisponível. Exibindo a última leitura.</div>}
      {visit ? <>
        <strong>Último sinal · {time(visit.last)}</strong>
        {visit.hidden && <div style={{ color: 'var(--muted2)' }}>Último estado da aba: oculta</div>}
        <ol aria-label="Percurso da visita" style={{ listStyle: 'none', padding: 0, margin: '8px 0', maxHeight: 270, overflowY: 'auto' }}>
          {visit.steps.map((step, i) => <li key={i} style={{ padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
            <time dateTime={step.at} style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--muted2)' }}>{time(step.at)}</time> · {step.action === 'Página observada' ? step.page : step.action}
          </li>)}
        </ol>
      </> : <p>Sem página identificada nesta janela.</p>}
      <small>Última aba observada · até 30 min · Brasília. Recarregar inicia outro trecho. Consulta a cada 10 s enquanto aberto.{reading && ' Leitura às ' + time(reading.asOf) + '.'}</small>
      {open && <VisitHistoryDetails key={account} account={account} />}
    </div>
  </details>
}
