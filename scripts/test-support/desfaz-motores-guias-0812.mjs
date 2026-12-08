// KINEO-MOTORES-GUIAS-0812 [CEO 08/12] — recibo EXATO desta entrega em lib/kling4Trial.ts: 3 trechos e nada mais: (1) o import de
// aplicarGuiasKling4NoPlano0812 / ModosGuias0812; (2) Kling4TrialTiming ganha casaExata0812 e modosGuias0812 (opcionais); (3) no fim do
// buildKling4TrialInput, só com timing.casaExata0812 === true (conta da casa), os guias K1, K2, K3, K4, K7 no texto de cada plano. Sem
// casaExata0812 o envio é o de sempre, byte a byte; o comportamento novo é provado em scripts/test-motores-guias-0812.mjs. Um guardião
// histórico só aceita o arquivo se desfazer estes trechos devolver EXATAMENTE a base (origin/main) — edição desconhecida, parcial ou a mais
// continua reprovando. Depois de publicada, a base passa a ser o próprio arquivo e o recibo deixa de ser preciso. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const MOTORES_GUIAS_0812 = JSON.parse(readFileSync(new URL('./desfaz-motores-guias-0812-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semMotoresGuias0812(source, file) {
  const entry = MOTORES_GUIAS_0812.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source)
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-motores-guias-0812: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-motores-guias-0812: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}

/** O arquivo de hoje é exatamente "origin/main + esta entrega"? */
export function deltaMotoresGuias0812Exato(source, upstream, file) {
  if (typeof source !== 'string' || typeof upstream !== 'string') return false
  const path = rel(file), text = lf(source), entry = MOTORES_GUIAS_0812.scope[path]
  return !!entry && sha(text) === entry.afterSha256 && sha(lf(upstream)) === entry.beforeSha256 && lf(semMotoresGuias0812(text, path)) === lf(upstream)
}
