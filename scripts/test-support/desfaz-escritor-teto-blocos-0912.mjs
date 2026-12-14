// KINEO-ESCRITOR-TETO-BLOCOS-0912 — recibo EXATO desta entrega no escritor (app/api/generate-script/route.ts: o import da condensação, o rastro e a
// condensação ao teto na duração em blocos). O hash de antes, o de depois e os trechos trocados. Um guardião histórico só ignora a camada se desfazer
// estes trechos devolver EXATAMENTE o antes — edição desconhecida, parcial ou a mais continua reprovando. É a camada MAIS NOVA do escritor:
// desfaz-multibloco-escritor-0912 a tira primeiro. Gerado por scripts/test-support/gerar-recibo-escritor-teto-blocos-0912.mjs. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const ESCRITOR_TETO_BLOCOS_0912_RECIBO = JSON.parse(readFileSync(new URL('./desfaz-escritor-teto-blocos-0912-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/').replace(/^.*?(app\/|lib\/|components\/|scripts\/)/, '$1')

// Camada de 13/12. Só reverte a instrução de cronologia na rota íntegra.
export const cronologia1312 = {
  before: "    const SYSTEM_PROMPT = buildSystemPrompt(language, alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo, faixaEmBlocos0912) // KINEO-REGUA-DO-ESCRITOR · KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912",
  after: "    const chronological = (body.engine === 'cinematic_ai' || body.engine === 'seedance') && [15, 35, 60].includes(alvoSegundos)\n    const storyOrder = chronological\n      ? '\\nFor narrative stories, prioritize the requested chronology over the generic hook template. Start on the first visible story beat. Never preview a later action in the hook and then replay it. No teaser filler like \"wait for the twist\". Each visual cue must show the current spoken action. Carry the same outfit and props across cuts unless the story changes them. Show the result when spoken and leave the last beat to see it. Respect explicit flashbacks or repetitions.'\n      : ''\n    const SYSTEM_PROMPT = buildSystemPrompt(language, alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo, faixaEmBlocos0912) + storyOrder // KINEO-REGUA-DO-ESCRITOR · KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912",
  afterSha256: 'b5695615766461a1fec223ffbf7b980bdc18225b3a6653376646b59fcbb84a49',
}

/** O texto de hoje sem esta entrega (exato) — ou o mesmo texto, se ele não é o "depois" desta entrega. */
export function semEscritorTetoBlocos0912(source, file) {
  const entry = ESCRITOR_TETO_BLOCOS_0912_RECIBO.scope[rel(file)]
  if (typeof source !== 'string' || !entry) return source
  let text = lf(source)
  if (rel(file) === 'app/api/generate-script/route.ts' && sha(text) === cronologia1312.afterSha256) {
    if (text.split(cronologia1312.after).length !== 2) throw Error('cronologia 1312: trecho ausente ou ambíguo')
    text = text.replace(cronologia1312.after, () => cronologia1312.before)
    if (sha(text) !== entry.afterSha256) throw Error('cronologia 1312: base divergente')
  }
  if (sha(text) !== entry.afterSha256) return source
  let result = text
  for (const h of entry.hunks) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-escritor-teto-blocos-0912: trecho ausente/ambiguo ' + rel(file))
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== entry.beforeSha256) throw Error('desfaz-escritor-teto-blocos-0912: resultado divergente ' + rel(file))
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
