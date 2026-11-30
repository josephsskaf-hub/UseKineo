// KINEO-FIGURA-VESTIDA-3011 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
// Recibo exato: desfaz só os 3 trechos desta entrega em lib/hollywood/anchors.ts (a frase da figura vestida: a constante, o still de cena e o
// retrato hollywood), para os guardiões históricos lerem o arquivo como era. Trecho ausente ou repetido reprova. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
const ESCOPO = JSON.parse(readFileSync(new URL('./desfaz-figura-vestida-3011-fontes.json', import.meta.url), 'utf8'))
const MARCA = 'KINEO-FIGURA-VESTIDA-3011'
const rel = (f) => String(f ?? '').replace(/\\/g, '/')
export const ARQUIVOS_FIGURA_VESTIDA_3011 = Object.keys(ESCOPO)
export function semFiguraVestida3011(source, file) {
  const hunks = ESCOPO[rel(file)]
  if (typeof source !== 'string' || !hunks) return source
  const crlf = source.includes('\r\n')
  let t = source.replace(/\r\n/g, '\n')
  if (!t.includes(MARCA)) return source
  for (const h of [...hunks].reverse()) {
    if (t.split(h.depois).length !== 2) throw new Error('desfaz-figura-vestida-3011: trecho ausente ou repetido em ' + file)
    t = t.replace(h.depois, () => h.antes)
  }
  if (t.includes(MARCA)) throw new Error('desfaz-figura-vestida-3011: sobrou edição desta entrega em ' + file)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}

/** O arquivo é exatamente a base + esta entrega? */
export function deltaFiguraVestida3011Exato(source, upstream, file) {
  if (typeof source !== 'string' || typeof upstream !== 'string' || !ESCOPO[rel(file)]) return false
  const lf = (x) => String(x).replace(/\r\n/g, '\n')
  try { return lf(semFiguraVestida3011(source, file)) === lf(upstream) } catch { return false }
}
