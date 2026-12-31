// Só a última aba visível entrega a espera. Identificadores de aba ficam no navegador.
export function acompanharAba3112(id: string, renovar: () => boolean = () => false) {
  const prefixo = 'kineo:espera3112:' + id + ':'
  const minha = prefixo + Math.random().toString(36).slice(2)
  let visivel: boolean | undefined
  let ultimo = 0
  function publicar() {
    try { localStorage.setItem(minha, String(Date.now())) } catch { /* navegação privada */ }
  }
  function sair() {
    try {
      localStorage.removeItem(minha)
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i)
        if (k?.startsWith(prefixo)) {
          if (Date.now() - Number(localStorage.getItem(k)) < 30000) return false
          localStorage.removeItem(k)
        }
      }
    } catch { /* sem storage, a trava de montagem continua valendo */ }
    return true
  }
  function mudar(agora: boolean) {
    if (agora === visivel) return
    visivel = agora
    if (agora) publicar()
    else if (!sair()) return
    enviar(agora)
  }
  function enviar(agora: boolean) {
    if (agora) ultimo = Date.now()
    const url = '/api/fim-sem-aba?aba=' + (agora ? 'visivel' : 'escondida')
    try { if (navigator.sendBeacon(url, id)) return } catch { /* keepalive */ }
    void fetch(url, { method: 'POST', body: id, keepalive: true }).catch(() => {})
  }
  const ver = () => mudar(document.visibilityState === 'visible')
  const fechar = () => mudar(false)
  document.addEventListener('visibilitychange', ver)
  window.addEventListener('pagehide', fechar)
  window.addEventListener('pageshow', ver)
  const timer = window.setInterval(() => {
    if (!visivel || document.visibilityState !== 'visible') return
    publicar()
    if (renovar() && Date.now() - ultimo >= 60000) enviar(true)
  }, 10000)
  ver()
  return () => {
    visivel = false
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', ver)
    window.removeEventListener('pagehide', fechar)
    window.removeEventListener('pageshow', ver)
    sair()
  }
}
