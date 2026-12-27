// LEITURAS-DE-JANEIRO-2612 — recibo exato desta entrega em lib/cinematic/criticoStill.ts: os hashes de antes e de depois e os trechos trocados. Só para guardiões históricos, que tiram esta camada antes de
// conferir a deles. Edição desconhecida, parcial ou a mais fica como está e continua reprovando lá. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semFotosQueCombinam2612 } from './desfaz-fotos-que-combinam-2612.mjs' // KINEO-FOTOS-QUE-COMBINAM-2612 — a camada mais nova sai primeiro, com recibo exato
export const LEITURAS_2612 = JSON.parse(readFileSync(new URL('./desfaz-leituras-2612-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n'), sha = (t) => createHash('sha256').update(t).digest('hex')
/** O texto sem esta entrega, ou o mesmo texto se ele não é exatamente o "depois" dela. */
export function semLeituras2612(original, file) {
  const source = semFotosQueCombinam2612(original, file)
  if (typeof source !== 'string' || String(file ?? '').replace(/\\/g, '/') !== LEITURAS_2612.file || sha(lf(source)) !== LEITURAS_2612.afterSha256) return original
  let r = lf(source); for (const h of LEITURAS_2612.hunks) r = r.replace(h.after, () => h.before)
  if (sha(r) !== LEITURAS_2612.beforeSha256) throw Error('desfaz-leituras-2612: resultado divergente')
  return source.includes('\r\n') ? r.replace(/\n/g, '\r\n') : r
}
