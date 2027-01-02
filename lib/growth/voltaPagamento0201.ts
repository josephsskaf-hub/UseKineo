import { SEGUNDO_NA_VOLTA_0201 } from '../segundoNaVolta0201'

// A marca pertence à entrada do histórico que fez o POST. Não sobrevive a
// reload nem depende de visibilitychange ou de armazenamento entre abas.
export function marcarSaida0201(url: URL) {
  if (SEGUNDO_NA_VOLTA_0201 !== 'public' || url.searchParams.has('pack')) return
  try {
    const token = crypto.randomUUID()
    const href = location.href
    const sair = () => {
      if (location.href === href) {
        try { history.replaceState({ ...history.state, saida0201: { token, href } }, '') } catch {}
      }
    }
    window.addEventListener('pagehide', sair, { once: true })
    window.setTimeout(() => window.removeEventListener('pagehide', sair), 30000)
    url.searchParams.set('saida0201', token)
  } catch { /* a compra não depende da oferta */ }
}

let registro: Promise<void> | undefined
export function aguardarVolta0201() { return registro }

export function observarVolta0201() {
  if (SEGUNDO_NA_VOLTA_0201 !== 'public') return
  function conferir(persisted: boolean) {
    try {
      const tipo = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type
      const url = new URL(location.href)
      const cancel = url.searchParams.get('volta0201')
      const saida = history.state?.saida0201
      if (!cancel && !saida) return
      const { saida0201: _, ...resto } = history.state ?? {}
      if (saida) history.replaceState(resto, '')
      const token = cancel && !persisted && tipo === 'navigate' ? cancel :
        (persisted || tipo === 'back_forward') && saida?.href === location.href ? saida.token : null
      if (!token || registro) return
      registro = fetch('/api/second-free', {
        method: 'POST', headers: { 'x-kineo-volta': token }, cache: 'no-store', keepalive: true,
      }).then(async res => {
        if (cancel && location.href === url.href) {
          url.searchParams.delete('volta0201')
          history.replaceState(history.state, '', url.href)
        }
        if (!res.ok) return
        const { waitMs } = await res.json()
        if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, Math.min(waitMs, 20000)))
      }).catch(() => {}).finally(() => { registro = undefined })
    } catch { /* sem prova, continua o fluxo normal */ }
  }
  const mostrar = (event: PageTransitionEvent) => { if (event.persisted) conferir(true) }
  conferir(false)
  window.addEventListener('pageshow', mostrar, true)
  return () => window.removeEventListener('pageshow', mostrar, true)
}
