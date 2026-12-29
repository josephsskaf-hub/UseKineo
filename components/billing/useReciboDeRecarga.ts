'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import type { CheckoutReceipt } from '@/lib/growth/checkoutReceipt2912'
import { CHECKOUT_SESSION_PATTERN } from '@/lib/growth/verifiedCheckoutPurchase'

export type CompraEstado =
  | { fase: 'esperando' | 'demorou'; saldo: number | null }
  | { fase: 'pronto'; entrou: number; saldo: number }

export function compraTexto(e: CompraEstado, c: { confirmed: string; confirming: string; balance: string }, idioma: string) {
  const titulo = e.fase === 'pronto' ? c.confirmed + ' · +' + e.entrou.toLocaleString(idioma) : c.confirming
  return e.saldo === null ? titulo : titulo + ' · ' + c.balance + ' ' + e.saldo.toLocaleString(idioma)
}

function sessaoDaVolta(p: URLSearchParams) {
  const ids = p.getAll('session_id')
  return p.getAll('recarga').length === 1 && p.get('recarga') === 'paid' &&
    ids.length === 1 && CHECKOUT_SESSION_PATTERN.test(ids[0]) ? ids[0] : null
}

/** Limpa apenas os dois parâmetros da recarga e conserva a tela de origem. */
export function voltarDaRecarga(href: string) {
  const u = new URL(href)
  const id = sessaoDaVolta(u.searchParams)
  if (!id) return null
  u.searchParams.delete('recarga')
  u.searchParams.delete('session_id')
  return { id, caminho: u.pathname + u.search + u.hash }
}

/** Uma leitura por vez, no máximo 30 s inclusive se travar a resposta. O saldo não prova o depósito. */
export function acompanharRecarga(id: string, mostrar: (e: CompraEstado) => void) {
  const controle = new AbortController()
  const signal = controle.signal
  let saldo: number | null = null
  let leituras = 0
  let proxima: ReturnType<typeof setTimeout>
  const limite = setTimeout(demorou, 30_000)
  function parar() {
    controle.abort()
    clearTimeout(proxima)
    clearTimeout(limite)
  }
  function demorou() {
    parar()
    mostrar({ fase: 'demorou', saldo })
  }
  async function ler() {
    leituras++
    let receipt: CheckoutReceipt | null = null
    try {
      const resposta = await fetch('/api/stripe/checkout/verify?receipt=1&session_id=' + encodeURIComponent(id),
        { cache: 'no-store', credentials: 'same-origin', signal })
      if (signal.aborted) return
      if ([400, 401, 403, 404].includes(resposta.status)) { saldo = null; demorou(); return }
      if (resposta.ok) receipt = (await resposta.json())?.receipt
    } catch { /* tenta novamente dentro do prazo */ }
    if (signal.aborted) return
    if (receipt?.sessionId === id && receipt.mode === 'payment' && Number.isFinite(receipt.credits)) {
      const { deposit, credits } = receipt
      if (typeof deposit === 'number' && Number.isSafeInteger(deposit) && deposit > 0) {
        parar()
        mostrar({ fase: 'pronto', entrou: deposit, saldo: credits })
        window.dispatchEvent(new Event('creditsChanged'))
        return
      }
      if (saldo !== credits) {
        saldo = credits
        mostrar({ fase: 'esperando', saldo })
      }
    }
    if (leituras >= 12) { demorou(); return }
    proxima = setTimeout(ler, 2500)
  }
  proxima = setTimeout(ler, 0)
  return parar
}

const esperando: CompraEstado = { fase: 'esperando', saldo: null }

export function useReciboDeRecarga(lugar: 'topo' | 'aviso', habilitado = true, aoCreditar?: (saldo: number) => void) {
  const actor = useAccountActor()
  const [id, setId] = useState<string | null>(null)
  const [lido, setLido] = useState<{ actor: typeof actor; estado: CompraEstado } | null>(null)
  const callback = useRef(aoCreditar)
  useEffect(() => { callback.current = aoCreditar }, [aoCreditar])
  useEffect(() => {
    if (!habilitado || typeof window === 'undefined' || !window.location?.search?.includes('recarga=')) return
    if (lugar === 'aviso' && document.querySelector?.('[data-create-nav-account]')) return
    const volta = voltarDaRecarga(window.location.href)
    if (!volta) return
    // O primeiro aviso retira a chave de imediato. Os demais não abrem uma segunda sondagem.
    window.history.replaceState(window.history.state, '', volta.caminho)
    try { window.sessionStorage.removeItem('kineo:saldo-antes-da-compra') } catch { /* opcional */ }
    setId(volta.id)
  }, [lugar, habilitado])
  useEffect(() => {
    if (!id || actor === undefined) return
    return acompanharRecarga(id, estado => {
      setLido({ actor, estado })
      if (estado.fase === 'pronto') {
        try { callback.current?.(estado.saldo) } catch { /* o cabeçalho ainda deve receber creditsChanged */ }
      }
    })
  }, [id, actor])
  return id ? (lido && lido.actor === actor ? lido.estado : esperando) : null
}
