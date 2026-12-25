// KINEO-SALDO-GUARDA-FILME-2512 — recibo exato do que esta entrega pôs em lib/kling4Trial.ts: o aviso opcional da recusa. Tira só estes dois trechos, cada um uma vez; qualquer outra mudança no
// arquivo continua reprovando nos testes que comparam com a base.
const TROCAS = [
  ["type NetworkDeps = { apiKey: string; fetchImpl?: typeof fetch; now?: () => number; onPost?: () => void; onRecusa?: (status: number, corpo: string, model: string) => void } // onRecusa: KINEO-SALDO-GUARDA-FILME-2512", "type NetworkDeps = { apiKey: string; fetchImpl?: typeof fetch; now?: () => number; onPost?: () => void }"],
  ["  if (deps.onRecusa && Math.floor(response.status / 100) === 4 && response.status !== 408) deps.onRecusa(response.status, await response.text().catch(() => ''), model)\n", ''],
]
export function semSaldoGuarda2512(t) {
  for (const [de, para] of TROCAS) { if (t.split(de).length !== 2) return t; t = t.replace(de, () => para) }
  return t
}
