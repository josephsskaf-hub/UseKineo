'use client'

// Volta da Stripe depois de comprar créditos (?recarga=paid&session_id=…): confirma em qualquer tela do cabeçalho novo.
// Só lê o saldo; quem credita é o webhook. O número mostrado é a diferença lida, nunca um valor fixo.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export type CompraEstado = { fase: 'esperando' } | { fase: 'pronto'; entrou: number; saldo: number } | { fase: 'demorou'; saldo: number | null }

export function compraTexto(e: CompraEstado): string {
  if (e.fase === 'esperando') return 'Payment received. Adding your credits…'
  if (e.fase === 'pronto') return `${e.entrou.toLocaleString('en-US')} credits added. You now have ${e.saldo.toLocaleString('en-US')}.`
  return e.saldo === null ? 'Payment received. Your credits can take a minute to appear.' : `Payment received. Your balance is ${e.saldo.toLocaleString('en-US')} credits. New credits can take a minute to appear.`
}

export function eVoltaPaga(search: string): boolean {
  const p = new URLSearchParams(search)
  return p.get('recarga') === 'paid' && !!p.get('session_id')
}

/** O endereço sem os parâmetros da volta (o resto, como a ideia, fica); null = não é uma volta paga. */
export function semVoltaPaga(href: string): string | null {
  if (!eVoltaPaga(new URL(href).search)) return null
  const u = new URL(href)
  u.searchParams.delete('recarga')
  u.searchParams.delete('session_id')
  return `${u.pathname}${u.search}${u.hash}`
}

/** COMPRA-DE-CREDITOS-2812 — a página de pagamento não abriu (?checkout_error=…): dito uma vez, em qualquer tela do cabeçalho novo.
 *  O texto do endereço nunca é mostrado; ele só escolhe entre as duas frases da casa. */
export function recusaDaCompra(search: string): string | null {
  const bruto = new URLSearchParams(search).get('checkout_error')
  if (!bruto) return null
  return /still(?: |%20)being(?: |%20)confirmed/.test(bruto)
    ? 'Your last payment is still being confirmed. The credits arrive as soon as it clears.'
    : 'The payment page did not open. Nothing was charged. Please try again.'
}

/** O saldo guardado no clique de comprar; lido uma vez e apagado. */
function saldoAntes(): number | null {
  try {
    const v = window.sessionStorage.getItem('kineo:saldo-antes-da-compra')
    window.sessionStorage.removeItem('kineo:saldo-antes-da-compra')
    return v !== null && /^\d+(\.\d+)?$/.test(v) ? Number(v) : null
  } catch { return null }
}

const LEITURAS = 12
const INTERVALO_MS = 2500

export default function CompraConfirmada() {
  const [estado, setEstado] = useState<CompraEstado | null>(null)
  const [voltou, setVoltou] = useState(false)
  const [fechado, setFechado] = useState(false)
  const [recusa, setRecusa] = useState<string | null>(null)

  useEffect(() => {
    const dita = recusaDaCompra(window.location?.search ?? '')
    if (!dita) return
    const u = new URL(window.location.href)
    u.searchParams.delete('checkout_error')
    window.history.replaceState(window.history.state, '', `${u.pathname}${u.search}${u.hash}`)
    setRecusa(dita)
  }, [])

  useEffect(() => {
    if (!eVoltaPaga(window.location?.search ?? '')) return
    const limpo = semVoltaPaga(window.location.href)
    if (limpo === null) return
    // Tira os parâmetros já: recarregar a página não repete o aviso.
    window.history.replaceState(window.history.state, '', limpo)
    setVoltou(true)
  }, [])

  useEffect(() => {
    if (!voltou) return
    let vivo = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let primeiro: number | null = saldoAntes()
    let ultimo: number | null = null
    let n = 0
    setEstado({ fase: 'esperando' })
    async function ler() {
      n++
      try {
        const r = await fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
        const d = r.ok ? ((await r.json()) as { credits?: unknown }) : null
        if (typeof d?.credits === 'number') {
          ultimo = d.credits
          if (primeiro === null) primeiro = d.credits
        }
      } catch { /* tenta de novo */ }
      if (!vivo) return
      if (primeiro !== null && ultimo !== null && ultimo > primeiro) {
        setEstado({ fase: 'pronto', entrou: ultimo - primeiro, saldo: ultimo })
        window.dispatchEvent(new Event('creditsChanged'))
        return
      }
      if (n >= LEITURAS) { setEstado({ fase: 'demorou', saldo: ultimo }); return }
      timer = setTimeout(() => { void ler() }, INTERVALO_MS)
    }
    void ler()
    return () => { vivo = false; if (timer) clearTimeout(timer) }
  }, [voltou])

  if ((!estado && !recusa) || fechado) return null
  return createPortal(
    <div className="ct-compra" role={estado ? 'status' : 'alert'} data-kineo={estado ? 'credits-purchase-confirmed' : 'credits-purchase-refused'} data-fase={estado?.fase ?? 'recusa'}>
      <span>{estado ? compraTexto(estado) : recusa}</span>
      <button type="button" onClick={() => setFechado(true)}>Close</button>
    </div>,
    document.body,
  )
}
