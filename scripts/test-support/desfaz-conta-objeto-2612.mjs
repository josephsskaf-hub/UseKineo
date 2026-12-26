// KINEO-CONTA-O-OBJETO-2612 — recibo exato desta entrega em lib/cinematic/criticoStill.ts: os hashes de antes e de depois e os trechos trocados. Só para guardiões históricos, que tiram esta camada antes de
// conferir a deles. Edição desconhecida, parcial ou a mais fica como está e continua reprovando lá. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semLeituras2612 } from './desfaz-leituras-2612.mjs' // LEITURAS-DE-JANEIRO-2612 — a camada mais nova sai primeiro, com recibo exato
export const CONTA_OBJETO_2612 = JSON.parse(readFileSync(new URL('./desfaz-conta-objeto-2612-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n'), sha = (t) => createHash('sha256').update(t).digest('hex')
/** O texto sem esta entrega, ou o mesmo texto se ele não é exatamente o "depois" dela. */
export function semContaObjeto2612(original, file) {
  const source = semLeituras2612(original, file)
  if (typeof source !== 'string' || String(file ?? '').replace(/\\/g, '/') !== CONTA_OBJETO_2612.file || sha(lf(source)) !== CONTA_OBJETO_2612.afterSha256) return original
  let r = lf(source); for (const h of CONTA_OBJETO_2612.hunks) r = r.replace(h.after, () => h.before)
  if (sha(r) !== CONTA_OBJETO_2612.beforeSha256) throw Error('desfaz-conta-objeto-2612: resultado divergente')
  return source.includes('\r\n') ? r.replace(/\n/g, '\r\n') : r
}
