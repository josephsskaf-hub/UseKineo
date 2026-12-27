'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { freeRedoCopy } from '@/lib/freeRedo/copy'
import { copyPrimeiroFilme } from '@/lib/cinematic/refazerGratis2810'

// O clique abre o details nativo E a parte montada sob demanda. O foco só
// muda após a montagem, inclusive quando a pessoa já abriu o menu sozinha.
export function useRedoJump2712(videoId: string | null, setOpen: (open: boolean) => void) {
  const details = useRef<HTMLDetailsElement>(null)
  const [request, setRequest] = useState<{ id: string; click: number } | null>(null)
  useEffect(() => { setRequest(null) }, [videoId])
  return {
    details,
    click: request?.id === videoId ? request?.click ?? 0 : 0,
    open() {
      if (!videoId || !details.current) return
      details.current.open = true
      setOpen(true)
      setRequest(last => ({ id: videoId, click: (last?.click ?? 0) + 1 }))
    },
    toggle(open: boolean) {
      setOpen(open)
      if (!open) setRequest(null)
    },
  }
}

export function RedoDestination2712({ click, children }: { click: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'waiting' | 'ready' | 'unavailable'>('waiting')
  const language = useInterfaceLanguage()
  const p = copyPrimeiroFilme(language)
  useEffect(() => {
    if (!click || !root.current) return
    const element = root.current
    const ready = () => element.querySelector('[data-kineo="scene-redo"] button[aria-pressed], [data-kineo="scene-redo"][role="status"]')
    const scroll = () => element.scrollIntoView({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    const consent = typeof document === 'undefined' ? null : document.querySelector('.kineo-consent')
    const avoidOverlay = () => {
      if (consent) element.style.paddingBottom = Math.max(0, window.innerHeight - consent.getBoundingClientRect().top) + 'px'
    }
    const resize = consent && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      if (!consent.isConnected) element.style.paddingBottom = ''
      else avoidOverlay()
    }) : null
    if (consent) resize?.observe(consent)
    avoidOverlay()
    element.focus({ preventScroll: true })
    setStatus(ready() ? 'ready' : 'waiting')
    scroll()
    const observer = new MutationObserver(() => {
      if (!ready()) return
      observer.disconnect()
      setStatus('ready')
      if (document.activeElement === element) scroll()
    })
    if (!ready()) observer.observe(element, { childList: true, subtree: true })
    const timer = window.setTimeout(() => { if (!ready()) setStatus('unavailable') }, 10000)
    return () => {
      observer.disconnect()
      resize?.disconnect()
      if (consent) element.style.paddingBottom = ''
      window.clearTimeout(timer)
    }
  }, [click])
  return (
    <div ref={root} data-redo-destination="" tabIndex={-1} aria-label={p.panelTitle} role="region"
      style={{ width: '100%', minWidth: 0, scrollMarginBlock: 96 }}>
      {click > 0 && status !== 'ready' && (
        <p role="status" style={{ margin: '8px auto', textAlign: 'center' }}>
          {status === 'waiting' ? p.panelTitle + '…' : freeRedoCopy(language).unavailable}
        </p>
      )}
      {children}
    </div>
  )
}
