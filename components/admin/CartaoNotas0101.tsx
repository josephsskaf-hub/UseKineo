'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { decimal, type Resumo } from '@/lib/admin/notas0101'

export default function CartaoNotas() {
  const [r, atualizar] = useState<Resumo>()
  useEffect(() => {
    const controller = new AbortController()
    const ler = () => {
      fetch('/api/admin/notas?resumo=1', { cache: 'no-store', signal: controller.signal })
        .then(res => res.ok ? res.json() : undefined).then(atualizar).catch(() => {})
    }
    ler()
    window.addEventListener('focus', ler)
    return () => { controller.abort(); window.removeEventListener('focus', ler) }
  }, [])
  return <Link href="/admin/notas" prefetch={false} style={{ order: 0, display: 'flex', alignItems: 'center', gap: 14,
    background: 'var(--folha)', padding: '15px 18px', borderRadius: 18, margin: '8px 0 16px', textDecoration: 'none',
    border: '1px solid var(--fio)' }}>
    <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="m12 2 3 6.4 7 1-5 5 .9 7-5.9-3.3L6 21.4l1-7-5-5 7-1Z" />
    </svg>
    <span style={{ flex: 1 }}>{!r ? 'Notas de hoje' : !r.total ? <strong>Dar 10 notas</strong> : <>
      <strong>Notas de hoje: {r.total} de {r.meta}</strong> · sua média {decimal(r.sua)} · conferente {decimal(r.conferente)}
    </>}</span>
    <span aria-hidden="true" style={{ color: 'var(--luz)', fontSize: 22 }}>→</span>
  </Link>
}
