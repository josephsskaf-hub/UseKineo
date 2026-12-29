import { readEditorJson } from './scenePlanning'

// Uma revisão, uma leitura, sem cache entre pedidos ou contas. A confirmação
// toma posse da promessa e continua passando pelo tratamento de recusas do editor.
export function analiseNaRevisao2912(conta: string, corpo: string) {
  const inicio = Date.now()
  let cancelar = () => {}
  let entregue = false
  let duracaoMs = 0
  const leitura = readEditorJson(signal => {
    const controle = new AbortController()
    cancelar = () => controle.abort()
    signal.addEventListener('abort', cancelar, { once: true })
    return fetch('/api/analyze-idea', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, signal: controle.signal,
    })
  }, 50_000).then(r => r.res.status >= 500 || (r.res.ok && (!r.data || typeof r.data !== 'object' || Array.isArray(r.data))) ? null : r).catch(() => null).finally(() => { duracaoMs = Date.now() - inicio })
  return {
    get duracaoMs() { return duracaoMs },
    cancelar() { if (!entregue) cancelar() },
    tomar(dono: string | null, pedido: string) {
      if (entregue || !dono || dono !== conta || pedido !== corpo || Date.now() - inicio >= 120_000) return null
      entregue = true
      return leitura
    },
  }
}
