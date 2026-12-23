'use client'

import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'

// A moldura das duas janelas de entrar: a da home (HomeAuthModal) e a geral (AuthModal). O estilo vai na própria janela
// porque ela abre antes de a tela de dentro chegar.
export const ESTILO_JANELA: CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 10100, overflowY: 'auto', overscrollBehavior: 'contain', background: '#040506',
}
export const ESTILO_X: CSSProperties = {
  position: 'fixed', top: 'calc(34px + env(safe-area-inset-top, 0px))', insetInlineEnd: 16, zIndex: 30, width: 44, height: 44, borderRadius: 22,
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, background: 'rgba(4,5,6,.55)', border: '1px solid rgba(255,255,255,.28)',
  color: '#fff', fontSize: 16, lineHeight: 1, textDecoration: 'none', cursor: 'pointer',
}

const FOCUSABLE =
  'a[href], summary, button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Os campos de e-mail recolhidos existem na página, mas o foco não passa por eles. */
function alcancavel(el: HTMLElement) {
  const fechado = el.closest('details:not([open])')
  return el.getClientRects().length > 0 && (!fechado || el.closest('summary')?.parentElement === fechado)
}

/** Esc fecha; Tab fica preso dentro da janela; o fundo não rola. `aberta` pode ser o nome da tela: ao trocar, o foco volta ao começo. */
export function useJanela(janela: RefObject<HTMLElement>, aberta: string | boolean | null, fechar: () => void) {
  const fecha = useRef(fechar)
  fecha.current = fechar
  useEffect(() => {
    if (!aberta) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        fecha.current()
        return
      }
      if (e.key !== 'Tab') return
      const dialog = janela.current
      if (!dialog) return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(alcancavel)
      if (items.length === 0) {
        e.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (!active || !dialog.contains(active)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    janela.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [aberta, janela])
}
