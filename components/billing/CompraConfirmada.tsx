'use client'

// Volta da Stripe depois de comprar créditos (?recarga=paid&session_id=…): confirma em qualquer tela do cabeçalho novo.
// A variação do saldo não prova o depósito. O recibo da sessão vem do servidor.
import { depoisDePagar } from '@/lib/ui/interface/depoisDePagar'
import { UiLabel, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { compraTexto, useReciboDeRecarga } from './useReciboDeRecarga'

/** COMPRA-DE-CREDITOS-2812 — a página de pagamento não abriu (?checkout_error=…): dito uma vez, em qualquer tela do cabeçalho novo.
 *  O texto do endereço nunca é mostrado; ele só escolhe entre as duas frases da casa. */
export function recusaDaCompra(search: string): string | null {
  const bruto = new URLSearchParams(search).get('checkout_error')
  if (!bruto) return null
  return /still(?: |%20)being(?: |%20)confirmed/.test(bruto)
    ? 'Your last payment is still being confirmed. The credits arrive as soon as it clears.'
    : 'The payment page did not open. Nothing was charged. Please try again.'
}

export default function CompraConfirmada() {
  const idioma = useInterfaceLanguage('avisos')
  const c = depoisDePagar(idioma)
  const estado = useReciboDeRecarga('topo')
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

  if ((!estado && !recusa) || fechado) return null
  return createPortal(
    <div className="ct-compra" role={estado ? 'status' : 'alert'} data-kineo={estado ? 'credits-purchase-confirmed' : 'credits-purchase-refused'} data-fase={estado?.fase ?? 'recusa'}>
      <span>{estado ? compraTexto(estado, c, idioma) : recusa}</span>
      <button type="button" onClick={() => setFechado(true)}><UiLabel>Close</UiLabel></button>
    </div>,
    document.body,
  )
}
