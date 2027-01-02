'use client'
import { useEffect, useState } from 'react'
import type { AnswerRow } from '@/lib/growth/pergunta0201'
import './perguntasIA0201.css'

export default function PerguntasIA() {
  const [open, toggle] = useState(false)
  return <details className="ask-report" data-clarity-mask="true" data-sentry-block=""
    onToggle={event => toggle(event.currentTarget.open)}>
    <summary>O que perguntaram ao ChatGPT</summary>
    {open && <Answers />}
  </details>
}

function Answers() {
  const [rows, set] = useState<AnswerRow[] | null>()
  useEffect(() => {
    const request = new AbortController()
    void fetch('/api/admin/perguntas-ia', { cache:'no-store', signal:request.signal })
      .then(async r => r.ok ? (await r.json()).rows : null)
      .then(data => { if (!request.signal.aborted) set(data) })
      .catch(() => { if (!request.signal.aborted) set(null) })
    return () => request.abort()
  }, [])
  if (!rows?.length) return <p role="status">{rows === undefined ? 'Lendo…' : rows === null ?
    'Não foi possível ler. Feche e abra para tentar de novo.' : 'Ainda não há respostas.'}</p>
  return <>
    <p>Últimas 30 respostas de contas externas sobre ChatGPT ou outra IA. Sinais da conta desde a resposta de origem.</p>
    <ol>{rows.map((row, i) => <li key={i}>
      <bdi translate="no">{row.text}</bdi>
      <small>{row.page || 'Página desconhecida'} · {row.country || 'País desconhecido'}</small>
      <span>Viu o filme <b>{row.seen ? 'Sim' : 'Não'}</b></span>
      <span>Abriu pagamento <b>{row.checkout ? 'Sim' : 'Não'}</b></span>
    </li>)}</ol>
  </>
}
