'use client'
// KINEO-APAGAR-CONTA-2312 — botão do /admin/exclusoes: conclui o pedido depois que a conta já foi apagada à mão.
import { useState } from 'react'
import { useRouter } from 'next/navigation'

const btn = { padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', fontWeight: 700, fontSize: 12.5, cursor: 'pointer' } as const

export default function ConcluirExclusao({ receipt }: { receipt: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function concluir() {
    if (busy || !window.confirm('Já mandou o e-mail avisando a pessoa? Ao concluir, o endereço sai desta lista.')) return
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/admin/exclusoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receipt }) })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.ok) router.refresh()
      else setMsg(data.error ?? `erro ${res.status}`)
    } catch {
      setMsg('falhou')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button type="button" style={btn} disabled={busy} onClick={concluir}>Concluir</button>
      {msg && <div role="status" style={{ fontSize: 12, color: 'var(--muted)' }}>{msg}</div>}
    </div>
  )
}
