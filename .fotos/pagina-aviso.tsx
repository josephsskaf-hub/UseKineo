'use client'
// Só para as fotos: o aviso de sem crédito dentro de uma janela que também fecha com clique fora e com Escape, num tema claro.
import { useEffect, useState } from 'react'
import SubscriberUpgradeNudge from '@/components/billing/SubscriberUpgradeNudge'
export default function Pagina() {
  const [aberta, setAberta] = useState(true)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberta(false) }, saldo = () => { document.body.dataset.saldo = String(Number(document.body.dataset.saldo ?? 0) + 1) }
    window.addEventListener('keydown', tecla); window.addEventListener('creditsChanged', saldo)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('creditsChanged', saldo) }
  }, [])
  return <main style={{ minHeight: '100vh', padding: 40, background: '#fff', color: '#111' }}><h1>Page below</h1>
    {aberta && <div data-janela-de-baixo="" onClick={() => setAberta(false)} style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.45)', backdropFilter: 'blur(4px)', textAlign: 'center', letterSpacing: '.3em', fontSize: 30 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: 380, maxWidth: '90vw', padding: 18, borderRadius: 14, background: '#fff', letterSpacing: 0, fontSize: 14 }}><SubscriberUpgradeNudge surface="teste" topup /></div></div>}
  </main>
}
