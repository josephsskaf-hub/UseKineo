// KINEO-NARRADOR-AMPLO-1112 [CEO 11/12 06:35 · filme de cliente 408f6c20 (render fe74defa), legenda "NARRATOR: A BLUE EXPLOSION"] — guardião offline.
//   1. o texto REAL do filme sai limpo (voz: parseUserScript.narration e stripScriptMarkers; trechos [Pexels]; legenda shortCaptionFromVoiceover)
//      e "Project Bionic: Eliminate all subjects." fica (não é narrador: a regra de 08/12 com 2 nomes o tiraria);
//   2. os rótulos novos (Narration, Narrateur, Erzähler, Erzählerin), em qualquer caixa, na cabeça, em linha própria, depois de fim de frase,
//      em negrito e com parêntese, saem — também SOZINHOS (um rótulo só);
//   3. no meio da frase ("the narration: …") fica; "Narrations:" e "Narrationist:" não são rótulo;
//   4. byte a byte: em todo texto SEM um rótulo novo, a chave 'on' dá exatamente o mesmo que 'off' (= a lista de 10/12) — num corpo de milhares
//      de frases tiradas dos próprios guardiões do repositório, em semRotuloDePapel, stripScriptMarkers e parseUserScript;
//   5. mutantes: chave 'off', sem cada palavra nova, sem o "ä" decomposto, tirando no meio da frase.
// Rodar: node scripts/test-narrador-amplo-1112.mjs   (sem rede, sem custo)
import fs from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const PARSER = 'lib/scriptParser.ts'
const lf = (s) => String(s).replace(/\r\n/g, '\n')
const FONTE = lf(fs.readFileSync(PARSER, 'utf8'))
const carrega = (troca = (s) => s) => {
  const ld = createOfflineLoader({ source: (rel, src) => (rel.replace(/\\/g, '/').endsWith(PARSER) ? troca(lf(src)) : src) })
  return { P: ld('@/' + PARSER), R: ld('@/lib/runway.ts') }
}
const DESLIGA = (s) => s.replace("export const NARRADOR_AMPLO_1112: 'off' | 'on' = 'on'", "export const NARRADOR_AMPLO_1112: 'off' | 'on' = 'off'")

// O pedido real do filme 408f6c20 (compose_submission_claim.topic) e a narração assinada que foi à voz e à legenda em 08/12.
const PEDIDO_408 = '**HOOK (0-2s):**  Narrator: Five people—about to become extraordinary.\n\n**MICRO REWARD 1:**  Narrator: A blue explosion lights up the city.\n\n**MICRO REWARD 2:**  Narrator: Jax has super strength; Maya moves objects.\n\n**PAYOFF:**  Narrator: They weren’t just given powers. Project Bionic: Eliminate all subjects.'
const NARRACAO_408 = 'Five people—about to become extraordinary. Narrator: A blue explosion lights up the city. Narrator: Jax has super strength; Maya moves objects. Narrator: They weren’t just given powers. Project Bionic: Eliminate all subjects.'
const LIMPA_408 = 'Five people—about to become extraordinary. A blue explosion lights up the city. Jax has super strength; Maya moves objects. They weren’t just given powers. Project Bionic: Eliminate all subjects.'
const COM_PEXELS_408 = PEDIDO_408.replace('**HOOK (0-2s):**', '**HOOK (0-2s):** [Pexels: city skyline explosion]').replace('**MICRO REWARD 1:**', '**MICRO REWARD 1:** [Pexels: blue explosion]').replace('**MICRO REWARD 2:**', '**MICRO REWARD 2:** [Pexels: strong man]').replace('**PAYOFF:**', '**PAYOFF:** [Pexels: lab]')

const CASOS = [
  ['Narration na cabeça e depois de ponto', 'Narration: The city slept. Narration: Then it burned.', 'The city slept. Then it burned.'],
  ['Narration sozinho', 'Narration: The city slept.', 'The city slept.'],
  ['NARRATION em maiúsculas', 'NARRATION: The city slept. NARRATION: Then it burned.', 'The city slept. Then it burned.'],
  ['narration em minúsculas na cabeça', 'narration: the city slept.', 'the city slept.'],
  ['Narrateur (fr)', 'Narrateur: La ville dormait. Narrateur: Puis elle brûla.', 'La ville dormait. Puis elle brûla.'],
  ['Narrateur sozinho', 'Narrateur : La ville dormait.', 'La ville dormait.'],
  ['Erzähler (de)', 'Erzähler: Die Stadt schlief. Erzähler: Dann brannte sie.', 'Die Stadt schlief. Dann brannte sie.'],
  ['Erzählerin (de)', 'Erzählerin: Die Stadt schlief.', 'Die Stadt schlief.'],
  ['Erzähler com ä decomposto', 'Erzähler: Die Stadt schlief.', 'Die Stadt schlief.'],
  ['ERZÄHLER em maiúsculas', 'ERZÄHLER: Die Stadt schlief.', 'Die Stadt schlief.'],
  ['Narration com parêntese', 'Narration (calm): The city slept.', 'The city slept.'],
  ['Narration em linha própria', 'The city slept.\nNarration: Then it burned.', 'The city slept.\nThen it burned.'],
  ['Narration como cabeçalho (do corpo dos guardiões)', 'Narration:\n\nAt 2:13 AM, Daniel received a call.', 'At 2:13 AM, Daniel received a call.'],
]
const FICAM = [
  ['narration no meio da frase', 'They hated the narration: it was too slow.'],
  ['Narrations (plural) não é rótulo', 'Narrations: three versions were recorded.'],
  ['Narrationist não é rótulo', 'Narrationist: a new word.'],
  ['narrateur no meio da frase', 'Il écoute le narrateur: une voix grave.'],
  ['Project Bionic (não é narrador)', 'They weren’t just given powers. Project Bionic: Eliminate all subjects.'],
  ['Note sozinha', 'Note: the bridge is closed.'],
]

let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; if (!process.env.QUIETO) console.log('  ok   ' + m) } else { fail++; if (!process.env.QUIETO) console.log('  FALHA ' + m) } }
const temRotuloNovo = (t) => /(?:narration|narrateur|erz(?:ä|ä)hler(?:in)?)[*_]{0,2}\s*(?:\([^)\n]{1,40}\))?\s*(?::|：)/iu.test(t)

// O corpo de frases para a prova byte a byte: todo literal de string de uma linha (≥ 12 caracteres, com espaço) dos guardiões do repositório.
const CORPO = (() => {
  const s = new Set()
  for (const f of fs.readdirSync('scripts').filter((n) => /^test-.*\.m?[jt]s$/.test(n))) {
    const src = fs.readFileSync(path.join('scripts', f), 'utf8')
    for (const m of src.matchAll(/'((?:[^'\\\n]|\\.){12,600})'|"((?:[^"\\\n]|\\.){12,600})"/g)) {
      const v = (m[1] ?? m[2]).replace(/\\n/g, '\n').replace(/\\'/g, "'").replace(/\\"/g, '"')
      if (v.includes(' ')) s.add(v)
    }
  }
  return [...s]
})()

async function checagens({ P, R }, { semCorpo = false } = {}) {
  const antes = [pass, fail]
  // 1. o filme real
  ok(P.parseUserScript(PEDIDO_408).narration === LIMPA_408, '408f6c20: o pedido real → voz limpa (parseUserScript)')
  ok(P.stripScriptMarkers(PEDIDO_408) === LIMPA_408, '408f6c20: o pedido real → voz limpa (stripScriptMarkers, a voz do compose)')
  ok(P.parseUserScript(NARRACAO_408).narration === LIMPA_408 && P.stripScriptMarkers(NARRACAO_408) === LIMPA_408, '408f6c20: a narração assinada de 08/12 → limpa')
  const segs = P.parseUserScript(COM_PEXELS_408).segments
  ok(segs.length === 4 && segs.every((s) => !/narrator/i.test(s.voiceover)), `408f6c20 com [Pexels]: ${segs.length} trechos, nenhum com "Narrator"`)
  ok(segs.every((s) => !/narrator/i.test(R.shortCaptionFromVoiceover(s.voiceover))), '408f6c20: a legenda de cada trecho (shortCaptionFromVoiceover) sem "NARRATOR"')
  ok(P.parseUserScript(PEDIDO_408).narration.endsWith('Project Bionic: Eliminate all subjects.'), '408f6c20: "Project Bionic: Eliminate all subjects." fica')
  // 2. os rótulos novos
  for (const [nome, t, esperado] of CASOS) {
    ok(P.semRotuloDePapel(t) === esperado, `${nome}: semRotuloDePapel → ${JSON.stringify(P.semRotuloDePapel(t))}`)
    ok(P.parseUserScript(t).narration.replace(/\s+/g, ' ') === esperado.replace(/\s+/g, ' '), `${nome}: a voz (parseUserScript) sem o rótulo`)
  }
  // 2b. em negrito ("**Narration:** …"): a voz e os trechos tiram o markdown antes da regra
  ok(P.parseUserScript('**Narration:** The city slept. **Narration:** Then it burned.').narration === 'The city slept. Then it burned.', 'Narration em negrito: a voz sem o rótulo')
  // 3. o que fica
  for (const [nome, t] of FICAM) ok(P.semRotuloDePapel(t) === t, `${nome}: fica igual`)
  // 4. byte a byte contra 'off' em todo texto sem rótulo novo
  if (!semCorpo) {
    const OFF = carrega(DESLIGA).P
    let comparados = 0, iguais = 0, mudou = null
    for (const t of CORPO) {
      if (temRotuloNovo(t)) continue
      comparados++
      const a = [P.semRotuloDePapel(t), P.stripScriptMarkers(t), JSON.stringify(P.parseUserScript(t))]
      const b = [OFF.semRotuloDePapel(t), OFF.stripScriptMarkers(t), JSON.stringify(OFF.parseUserScript(t))]
      if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2]) iguais++
      else if (!mudou) mudou = t
    }
    ok(comparados > 2000 && iguais === comparados, `byte a byte: ${iguais}/${comparados} textos sem rótulo novo iguais a 'off' (semRotuloDePapel, stripScriptMarkers, parseUserScript)${mudou ? ' — MUDOU: ' + JSON.stringify(mudou.slice(0, 80)) : ''}`)
    ok(CORPO.some(temRotuloNovo), `o corpo também tem ${CORPO.filter(temRotuloNovo).length} textos com a palavra (código "narration:" e cabeçalhos): ficam fora da comparação e o caso de cabeçalho é checado acima`)
  }
  const r = [pass - antes[0], fail - antes[1]]
  return r
}

console.log('KINEO-NARRADOR-AMPLO-1112')
const [, f0] = await checagens(carrega())
// O 'off' devolve a lista de 10/12: os rótulos novos ficam, o filme real continua limpo (a regra de 10/12 já cobre "Narrator").
{
  const OFF = carrega(DESLIGA).P
  ok(OFF.semRotuloDePapel('Erzähler: Die Stadt schlief.') === 'Erzähler: Die Stadt schlief.' && OFF.parseUserScript(PEDIDO_408).narration === LIMPA_408, "'off' = a lista de 10/12 (Erzähler fica; o 408f6c20 já sai limpo desde 10/12)")
}

const MUTANTES = [
  ['chave off', DESLIGA],
  ['sem Narration', (s) => s.replace('`|narration|narrateur', '`|narrateur')],
  ['sem o ä decomposto', (s) => s.replace('erz(?:ä|a\\u0308)hler(?:in)?', 'erzähler(?:in)?')],
  ['sem Erzählerin', (s) => s.replace('erz(?:ä|a\\u0308)hler(?:in)?', 'erz(?:ä|a\\u0308)hler')],
  ['sem Narrateur', (s) => s.replace('|narrateur', '')],
  ['tira no meio da frase', (s) => s.replace("const NARRADOR_NO_MEIO_1012 = new RegExp(String.raw`${FIM_DE_FRASE_0312}${NARRADOR_1012}", "const NARRADOR_NO_MEIO_1012 = new RegExp(String.raw`(\\s|^)${NARRADOR_1012}")],
]
let mortos = 0
process.env.QUIETO = '1'
for (const [nome, troca] of MUTANTES) {
  if (troca(FONTE) === FONTE) { console.log('  MUTANTE NÃO APLICOU: ' + nome); continue }
  const [p0, f00] = [pass, fail]
  let morreu = false
  try { const [, f] = await checagens(carrega(troca), { semCorpo: true }); morreu = f > 0 } catch { morreu = true }
  ;[pass, fail] = [p0, f00]
  if (morreu) mortos++
  console.log(`  ${morreu ? 'morto' : 'VIVO '}  ${nome}`)
}
delete process.env.QUIETO
ok(mortos === MUTANTES.length, `mutantes ${mortos}/${MUTANTES.length} mortos`)
console.log(fail ? `REPROVADO · ${pass} ok · ${fail} falha(s)` : `PASS · ${pass} ok · 0 falhas · mutantes ${mortos}/${MUTANTES.length} · corpo ${CORPO.length} textos`)
process.exit(fail || f0 ? 1 : 0)
