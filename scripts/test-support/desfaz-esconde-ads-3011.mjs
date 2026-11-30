// KINEO-ESCONDE-ADS-3011 — [dono 30/11 15:30: "ads ta aqui ainda, ta errado"] recibo EXATO desta entrega nos arquivos que guardiões
// históricos comparam byte a byte (hoje: app/claude-connector/page.tsx, lido pela camada KINEO-PAGINAS-IA-CLARAS-2110).
// Para cada arquivo: o hash de antes (origin/main), o de depois e os trechos trocados. Só desfaz se o texto for EXATAMENTE o "depois";
// edição desconhecida, parcial ou a mais segue o caminho de sempre e continua reprovando. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const ESCONDE_ADS_3011 = JSON.parse(readFileSync(new URL('./desfaz-esconde-ads-3011-trechos.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semEscondeAds3011(source, file) {
  const entry = ESCONDE_ADS_3011.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source)
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-esconde-ads-3011: trecho ausente/ambíguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-esconde-ads-3011: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
