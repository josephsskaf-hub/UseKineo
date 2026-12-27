// KINEO-FICHA-DO-PEDIDO-0911 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
// (o que o cliente escreveu sobre o personagem no PEDIDO ORIGINAL chega à ficha quando o roteiro automático resumiu o texto: 4 linhas em
// app/api/generate-video-cinematic/route.ts e o leitor novo lib/cinematic/fichaDoPedido.ts).
// Recibo EXATO desta entrega: o hash de antes (a origin/main em que nasceu), o de depois e os trechos trocados. Um guardião histórico só
// ignora o arquivo se desfazer estes trechos devolver EXATAMENTE a base — edição desconhecida, parcial ou a mais continua reprovando.
// Trecho ausente ou repetido lança. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semSemPersonagemInventado1111 } from './desfaz-sem-personagem-inventado-1111.mjs' // KINEO-SEM-PERSONAGEM-INVENTADO-1111 — a camada mais nova do escritor (11/11) sai primeiro

export const FICHA_DO_PEDIDO_0911 = JSON.parse(readFileSync(new URL('./desfaz-ficha-do-pedido-0911-fontes.json', import.meta.url), 'utf8'))
const MARCA = 'KINEO-FICHA-DO-PEDIDO-0911'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

/** O texto de hoje sem esta entrega (os trechos do recibo, um a um) — ou o mesmo texto, se ele não traz esta entrega. */
export function semFichaDoPedido0911(source, file) {
  source = semSemPersonagemInventado1111(source, file) // KINEO-SEM-PERSONAGEM-INVENTADO-1111
  const entry = FICHA_DO_PEDIDO_0911.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  let t = lf(source)
  if (!t.includes(MARCA)) return source
  if (rel(file) === 'app/api/generate-video-cinematic/route.ts' && !entry.hunks.every(h => t.includes(h.after))) {
    // Variante 27/12. A lista de 25/12 se interpõe entre o comentário e a chamada.
    // Verificar as três janelas completas, inclusive os vizinhos. Só saem as quatro linhas de 09/11.
    const lines = t.split('\n')
    const marks = lines.flatMap((line, i) => line.includes(MARCA) ? [i] : [])
    const [imp, note, cast, scene] = marks
    if (marks.length !== 4 || t.split(MARCA).length !== 5 || t.split('elencoComFichaDoPedido').length !== 4 ||
        cast !== note + 2 ||
        sha(lines.slice(imp - 1, imp + 2).join('\n')) !== 'cb4608bb8e54c7ed6c62ceda8866b952a286fd24ccaf57509abd1d70f75dea7c' ||
        sha(lines.slice(note - 1, cast + 2).join('\n')) !== '7f9d9a397a1e56ed7b3ad5e72948c4dfd7576336766813772b155e4da4b60c6c' ||
        sha(lines.slice(scene - 1, scene + 3).join('\n')) !== '973fa019a69ec9e4b185c258cb4cad424834ac0e786063f53cadacd44597edcd') {
      throw new Error('desfaz-ficha-do-pedido-0911: variante 27/12 divergente em ' + file)
    }
    t = lines.filter((_, i) => !marks.includes(i)).join('\n')
  } else for (const h of entry.hunks) {
    if (t.split(h.after).length !== 2) throw new Error('desfaz-ficha-do-pedido-0911: trecho ausente ou repetido em ' + rel(file))
    t = t.replace(h.after, () => h.before)
  }
  if (t.includes(MARCA)) throw new Error('desfaz-ficha-do-pedido-0911: sobrou edição desta entrega em ' + rel(file))
  return source.includes('\r\n') ? t.replace(/\n/g, '\r\n') : t
}

/** O arquivo de hoje é exatamente "base + esta entrega"? (arquivo novo: o hash do recibo; arquivo alterado: desfazer devolve a base) */
export function deltaFichaDoPedido0911Exato(source, upstream, file) {
  if (typeof source !== 'string') return false
  const path = rel(file), text = lf(source), entry = FICHA_DO_PEDIDO_0911.scope[path]
  if (entry) return typeof upstream === 'string' && sha(text) === entry.afterSha256 && sha(lf(upstream)) === entry.beforeSha256 && lf(semFichaDoPedido0911(text, path)) === lf(upstream)
  const added = FICHA_DO_PEDIDO_0911.addedSources[path]
  return !!added && upstream === null && sha(text) === added
}
