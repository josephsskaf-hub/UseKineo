'use client'

import { useEffect, useRef, type ButtonHTMLAttributes, type MouseEventHandler, type ReactNode, type RefObject } from 'react'

export const panel = { border: '1px solid var(--border)', borderRadius: 14, padding: 16, background: 'var(--card2)' }
export const button = { border: '1px solid var(--border2)', borderRadius: 10, padding: '12px 16px', fontWeight: 750, cursor: 'pointer', color: 'var(--text)', background: 'var(--card)' } as const
export const primaryAction = { ...button, width: '100%', background: 'var(--accent)', color: 'var(--on-accent)' } as const

export function ConversionPayButton({ disabled, style, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} type={type} disabled={disabled} style={{ ...primaryAction, opacity: disabled ? 0.6 : 1, ...style }} />
}

export default function ConversionDialog({ labelledBy, onClose, children, root, version, onClickCapture, edition }: {
  labelledBy: string
  onClose: () => void
  children: ReactNode
  root?: RefObject<HTMLDivElement>
  version?: string
  onClickCapture?: MouseEventHandler<HTMLDivElement>
  edition?: boolean
}) {
  const localRoot = useRef<HTMLDivElement>(null)
  const dialog = root ?? localRoot
  const close = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    close.current?.focus()
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
      if (event.key !== 'Tab' || !dialog.current) return
      const nodes = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],video[controls],summary,[tabindex="0"]'))
        .filter(node => node.getClientRects().length > 0)
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); previous?.focus() }
  }, [dialog])
  return <div role="presentation" onClick={onClose} className={edition ? 'edition-palette edition-wall-backdrop' : undefined} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: edition ? 'color-mix(in srgb, var(--film-base) 76%, transparent)' : 'rgba(0,0,0,.7)', backdropFilter: edition ? 'blur(6px)' : undefined, display: 'grid', placeItems: 'center', padding: 12 }}>
    <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={labelledBy} data-conversion-upgrade={version} data-legacy-block={labelledBy !== 'conversion-upgrade-title' ? undefined : "oferta"}
      className={edition ? 'edition-payment' : undefined}
      onClick={event => event.stopPropagation()} onClickCapture={onClickCapture}
      style={edition ? undefined : { width: '100%', maxWidth: 570, maxHeight: '92dvh', overflowY: 'auto', borderRadius: 20, padding: 22, background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)' }}>
      <button ref={close} type="button" aria-label="Close upgrade" className={edition ? 'sp-close' : undefined} onClick={onClose} style={edition ? { float: 'right', margin: '18px 18px 0 0' } : { ...button, float: 'right', padding: '6px 10px' }}>×</button>
      {children}
    </div>
  </div>
}
