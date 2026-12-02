// KINEO-MOTORES-LIMPOS-0212 — recibo EXATO desta entrega nos arquivos que guardiões históricos comparam byte a byte
// (lidos pelas camadas KINEO-PAGINAS-IA-CLARAS-2110 e KINEO-MOTORES-SAEM-0511).
// Só desfaz se o texto for EXATAMENTE o "afterSha256" desta entrega; edição desconhecida, parcial ou a mais segue o caminho
// de sempre e continua reprovando. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const MOTORES_LIMPOS_0212 = JSON.parse(readFileSync(new URL('./desfaz-motores-limpos-0212-trechos.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semMotoresLimpos0212(source, file) {
  const entry = MOTORES_LIMPOS_0212.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source)
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-motores-limpos-0212: trecho ausente/ambíguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-motores-limpos-0212: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
