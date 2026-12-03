// KINEO-FALA-15S-GRATIS-0212 — recibo EXATO desta entrega no escritor (app/api/generate-script/route.ts: um import e um bloco depois da apara).
// O hash de antes, o de depois e os trechos acrescentados. Um guardião histórico só ignora a camada se desfazer estes trechos devolver EXATAMENTE o
// antes — edição desconhecida, parcial ou a mais continua reprovando. É a camada MAIS NOVA do escritor: desfaz-escritor-de-dialogo-2511 a tira
// primeiro. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semGemini15sPublico0212 } from './desfaz-gemini-15s-publico-0212.mjs' // KINEO-GEMINI-15S-PUBLICO-0212 — a camada mais nova do escritor (02/12 23:22) sai primeiro

export const FALA_15S_GRATIS_0212_RECIBO = JSON.parse(readFileSync(new URL('./desfaz-fala-15s-gratis-0212-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/').replace(/^.*?(app\/|lib\/|components\/|scripts\/)/, '$1')

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semFala15sGratis0212(source, file) {
  source = semGemini15sPublico0212(source, file) // KINEO-GEMINI-15S-PUBLICO-0212
  const entry = FALA_15S_GRATIS_0212_RECIBO.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source)
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-fala-15s-gratis-0212: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-fala-15s-gratis-0212: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
