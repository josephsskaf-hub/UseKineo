// KINEO-REPETICAO-FREE15-1011 — [aval permanente do fundador 01/11 (laço do revisor)]
// Recibo exato: desfaz só os trechos desta entrega (eixo de câmera no vetor do filme grátis de 15 s: rota cinematic + cenaKling4),
// para os guardiões históricos lerem o arquivo como era. Trecho ausente ou repetido reprova. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
const ESCOPO = JSON.parse(readFileSync(new URL('./desfaz-repeticao-free15-1011-fontes.json', import.meta.url), 'utf8'))
const MARCA = 'KINEO-REPETICAO-FREE15-1011'
const rel = (f) => String(f ?? '').replace(/\\/g, '/')
// 27/12: novos imports e o filtro de bichos separaram o contexto das duas inserções.
// A edição V6 passou opções à chamada, mantendo a via clássica. Aceitar só essas duas
// formas exatas, com as âncoras externas únicas e na ordem. Nenhuma linha vizinha é removida.
const chamadaV6 = "    if (kling4TrialCandidate) for (let i = 0; i < kling4Prompts.length; i++) kling4Prompts[i] = promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) }) // KINEO-REPETICAO-FREE15-1011 · KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012 — filme grátis: o clipe pede só o plano da imagem-chave; conta da casa recebe V6; cliente externo = byte a byte"
function retirarInsercao(t, h, indice) {
  const [antes, antiga, depois] = h.depois.split('\n')
  if (h.antes !== antes + '\n' + depois) return null
  const opcoes = indice === 3 ? [antiga, chamadaV6] : [antiga]
  const linhas = t.split('\n')
  const exata = (s) => linhas.indexOf(s) !== -1 && linhas.indexOf(s) === linhas.lastIndexOf(s)
  if (!exata(antes) || !exata(depois)) return null
  const presentes = opcoes.filter(s => linhas.includes(s))
  if (presentes.length !== 1 || !exata(presentes[0])) return null
  const i = linhas.indexOf(presentes[0])
  if (!(linhas.indexOf(antes) < i && i < linhas.indexOf(depois))) return null
  linhas.splice(i, 1)
  return linhas.join('\n')
}
export function semRepeticaoFree151011(source, file) {
  const hunks = ESCOPO[rel(file)]
  if (typeof source !== 'string' || !hunks) return source
  const crlf = source.includes('\r\n')
  let t = source.replace(/\r\n/g, '\n')
  if (!t.includes(MARCA)) return source
  for (const [indice, h] of hunks.entries()) {
    if (rel(file) === 'app/api/generate-video-cinematic/route.ts' && (indice === 0 || indice === 3) && !t.includes(h.depois)) {
      const semLinha = retirarInsercao(t, h, indice)
      if (semLinha !== null) { t = semLinha; continue }
    }
    if (t.split(h.depois).length !== 2) throw new Error('desfaz-repeticao-free15-1011: trecho ausente ou repetido em ' + file)
    t = t.replace(h.depois, () => h.antes)
  }
  if (t.includes(MARCA)) throw new Error('desfaz-repeticao-free15-1011: sobrou edição desta entrega em ' + file)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}

/** O arquivo é exatamente origin/main + esta entrega? */
export function deltaRepeticaoFree151011Exato(source, upstream, file) {
  if (typeof source !== 'string' || typeof upstream !== 'string' || !ESCOPO[rel(file)]) return false
  const lf = (x) => String(x).replace(/\r\n/g, '\n')
  return lf(semRepeticaoFree151011(source, file)) === lf(upstream)
}
