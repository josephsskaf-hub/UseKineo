// KINEO-FIGURA-VESTIDA-3011 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
// Recibo EXATO desta entrega em lib/hollywood/anchors.ts (a frase da figura vestida: a constante, o still de cena e o retrato hollywood),
// no padrão de desfaz-revisor-10-0111: o hash de antes (base), o de depois e os trechos trocados. Um guardião histórico só lê o arquivo
// "como era" se desfazer estes trechos devolver EXATAMENTE a base — edição desconhecida, parcial ou a mais reprova. Nunca usar em lib/app.
// Gerado por scripts/test-support/gerar-recibo-figura-vestida-3011.mjs (rodar de novo se o código mudar).
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semAnchors0612 } from './desfaz-anchors-0612.mjs' // KINEO-ANCHORS-QUADRO-EM-PE-0612 — a camada mais nova em lib/hollywood/anchors.ts sai primeiro, pelo recibo exato

export const FIGURA_VESTIDA_3011 = JSON.parse(readFileSync(new URL('./desfaz-figura-vestida-3011-fontes.json', import.meta.url), 'utf8'))
const MARCA = 'KINEO-FIGURA-VESTIDA-3011'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')
export const ARQUIVOS_FIGURA_VESTIDA_3011 = Object.keys(FIGURA_VESTIDA_3011.scope)

/** O texto de hoje sem esta entrega (exato). Fonte que já não traz a marca (base, ou já projetada por um guardião histórico) volta igual. */
export function semFiguraVestida3011(source, file) {
  source = semAnchors0612(source, file) // KINEO-ANCHORS-QUADRO-EM-PE-0612
  const entry = FIGURA_VESTIDA_3011.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  const text = lf(source), hash = sha(text)
  if (hash === entry.beforeSha256 || !text.includes(MARCA)) return source
  if (hash !== entry.afterSha256) throw Error('desfaz-figura-vestida-3011: fonte divergente ' + rel(file))
  let result = text
  for (const h of entry.hunks) {
    if (!h.after || result.split(h.after).length !== 2) throw Error('desfaz-figura-vestida-3011: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-figura-vestida-3011: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}

/** O arquivo de hoje é exatamente "base + esta entrega"? (arquivo novo: hash exato e ausente na base) */
export function deltaFiguraVestida3011Exato(source, upstream, file) {
  if (typeof source !== 'string') return false
  const path = rel(file), text = lf(source), entry = FIGURA_VESTIDA_3011.scope[path]
  try {
    if (entry) return typeof upstream === 'string' && sha(text) === entry.afterSha256 && sha(lf(upstream)) === entry.beforeSha256 && lf(semFiguraVestida3011(text, path)) === lf(upstream)
  } catch { return false }
  const added = FIGURA_VESTIDA_3011.addedSources[path]
  return !!added && upstream === null && sha(text) === added
}
