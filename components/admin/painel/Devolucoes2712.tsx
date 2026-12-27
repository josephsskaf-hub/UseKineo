'use client'

import { useEffect, useState } from 'react'

type Summary = { returned: number; waiting: boolean; paused: boolean }

export function Devolucoes2712() {
  const [state, setState] = useState<Summary | null | undefined>(undefined)
  useEffect(() => {
    let active = true, busy = false
    const read = async () => {
      if (busy || document.hidden) return
      busy = true
      try {
        const r = await fetch('/api/admin/quality-refunds', { cache: 'no-store', redirect: 'error' })
        const d = r.ok ? await r.json() : null
        if (active) setState(Number.isInteger(d?.returned) && typeof d?.waiting === 'boolean' ? d : null)
      } catch { if (active) setState(null) } finally { busy = false }
    }
    void read()
    const interval = setInterval(read, 300000)
    document.addEventListener('visibilitychange', read)
    return () => { active = false; clearInterval(interval); document.removeEventListener('visibilitychange', read) }
  }, [])
  if (state === undefined) return null
  if (!state) return <p role="status">Devoluções por qualidade sem leitura agora.</p>
  return <p role="status">Devoluções por qualidade hoje · {state.returned} de 5
    {state.waiting && <strong> · Há filme em espera. Confira as entregas antes da próxima cota.</strong>}
    {state.paused && ' · Pausadas'}</p>
}
