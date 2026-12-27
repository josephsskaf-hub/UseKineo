// KINEO-FOTOS-QUE-COMBINAM-2612 — recibo exato desta entrega em lib/cinematic/criticoStill.ts: os hashes de antes e de depois e os trechos trocados. Só para guardiões históricos, que tiram esta camada antes de
// conferir a deles. Edição desconhecida, parcial ou a mais fica como está e continua reprovando lá. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semFotoComFicha2612 } from './desfaz-foto-com-ficha-2612.mjs' // a camada seguinte sai primeiro
export const FOTOS_QUE_COMBINAM_2612 = JSON.parse(readFileSync(new URL('./desfaz-fotos-que-combinam-2612-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n'), sha = (t) => createHash('sha256').update(t).digest('hex')
/** O texto sem esta entrega, ou o mesmo texto se ele não é exatamente o "depois" dela. */
export function semFotosQueCombinam2612(recebido, file) {
  const source = semFotoComFicha2612(recebido, file)
  if (typeof source !== 'string' || String(file ?? '').replace(/\\/g, '/') !== FOTOS_QUE_COMBINAM_2612.file || sha(lf(source)) !== FOTOS_QUE_COMBINAM_2612.afterSha256) return source
  let r = lf(source); for (const h of FOTOS_QUE_COMBINAM_2612.hunks) r = r.replace(h.after, () => h.before)
  if (sha(r) !== FOTOS_QUE_COMBINAM_2612.beforeSha256) throw Error('desfaz-fotos-que-combinam-2612: resultado divergente')
  return source.includes('\r\n') ? r.replace(/\n/g, '\r\n') : r
}
