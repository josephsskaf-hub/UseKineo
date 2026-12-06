'use client'

import { useState } from 'react'
import { ADMIN_NUMEROS_0612 } from '@/lib/admin/growthDays0612'
import type { CountryFunnelRow } from '@/lib/admin/fluxoPaisComprador'
import type { PurchaseDay } from '@/lib/admin/compraPorDia'
import FluxoPaisCompradorTabela, { type BuyerGoal } from './FluxoPaisCompradorTabela'

export default function FluxoPaisComprador() {
  const [data, setData] = useState<{rows:CountryFunnelRow[]; cutoff:number;goal:BuyerGoal; purchaseDays:PurchaseDay[]} | null>(null)
  const [state,setState] = useState<'idle'|'loading'|'failed'>('idle')
  async function load() {
    if (state === 'loading') return
    setState('loading')
    try {
      const r = await fetch('/api/admin/fluxo-pais',{cache:'no-store'})
      if (!r.ok) throw new Error()
      setData(await r.json())
      setState('idle')
    } catch { setState('failed') }
  }
  return <details id={ADMIN_NUMEROS_0612 ? 'admin-country-flow' : undefined} className="fm-report" onToggle={e => { if (e.currentTarget.open && !data && state === 'idle') void load() }}>
    <summary>Fluxo de país comprador por dia</summary>
    {state === 'loading' && <p role="status" className="p-3 text-sm">Carregando 21 dias…</p>}
    {state === 'failed' && <p role="status" className="p-3 text-sm">Leitura indisponível. <button type="button" className="underline" onClick={load}>Tentar de novo</button></p>}
    {data && <FluxoPaisCompradorTabela {...data} />}
  </details>
}
