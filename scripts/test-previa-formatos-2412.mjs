// KINEO-PREVIA-FORMATOS-2412 — a prévia das cenas lê os formatos que o escritor devolve de verdade (histórias inventadas).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url), ts = require('typescript')
const LIB = fs.readFileSync(new URL('../lib/scenePreview.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const load = (src) => { const mod = { exports: {} }; new Function('module', 'exports', 'require', ts.transpileModule(src, { compilerOptions: { module: 1, target: 7 } }).outputText)(mod, mod.exports, (p) => createOfflineLoader()(p)); return mod.exports }
const F = ['A lamp wakes up.', 'It hears the sea.', 'A door opens.', 'The boat is home.'], C = ['old lamp', 'dark sea', 'red door', 'small boat']
const FORMATOS = {
  linhas: C.map((c, i) => `[PEXELS: ${c}] ${F[i]}`).join('\n\n'),
  corrida: C.map((c, i) => `[Pexels: ${c}] ${F[i]}`).join(' '),
  rotulo_dentro: C.map((c, i) => `[${['HOOK (0-2s)', 'MICRO REWARD 1', 'ESCALATION', 'PAYOFF'][i]}: Pexels: ${c}] ${F[i]}`).join(' '),
  rotulo_antes: C.map((c, i) => `[${['HOOK', 'MICRO REWARD 1', 'ESCALATION', 'PAYOFF'][i]}] [Pexels: ${c}] ${F[i]}`).join('\n\n'),
  tudo_dentro: C.map((c, i) => `[${['HOOK', 'MICRO REWARD 1', 'ESCALATION', 'PAYOFF'][i]}: [Pexels: ${c}] ${F[i]}]`).join(' '),
  rotulo_traduzido: C.map((c, i) => `${['ACCROCHE', 'RÉCOMPENSE 1', 'ESCALADE', 'CHUTE'][i]}: [Pexels: ${c}] ${F[i]}`).join('\n\n'),
}
const HOSTIS = [
  ['sem fechar', 'Pexels: '.repeat(20_000)],
  ['fecha no fim', 'Pexels: '.repeat(20_000) + '\r]'],
  ['muitos abertos', '[Pexels: a] ' + '['.repeat(40_000) + ']]'],
  ['abertos com texto', '[Pexels: a] ' + '[x'.repeat(20_000) + ']]'],
  ['muitos fechados', '[Pexels: a] ' + ']'.repeat(40_000)],
  ['muitas marcas', '[Pexels: a] b '.repeat(8_000)],
  ['rotulos soltos', '[Pexels: a] ' + '\na: '.repeat(20_000) + 'x'],
  ['espacos', '[Pexels: a] ' + 'Visual' + ' '.repeat(40_000) + ']'],
]
function suite(src) {
  const P = load(src)
  for (const [nome, roteiro] of Object.entries(FORMATOS)) {
    const cenas = P.pickPreviaScenes(P.parsePreviaScenes(roteiro))
    assert.deepEqual(cenas.map((c) => [c.cue, c.text]), C.map((c, i) => [c, F[i]]), nome)
    assert.equal(cenas[0].label, 'HOOK', nome); assert.equal(cenas[3].label, 'PAYOFF', nome)
  }
  const classico = `HOOK: [Pexels: a] Um.\nMICRO REWARD 1: [Pexels: b] Dois.\nRHYTHM: [Pexels: c] Três.\nPAYOFF: [Pexels: d] Quatro.`
  assert.deepEqual(P.parsePreviaScenes(classico).map((c) => c.label), ['HOOK', 'MICRO REWARD 1', 'RHYTHM', 'PAYOFF'], 'o formato de sempre continua igual')
  assert.deepEqual(P.parsePreviaScenes('HOOK: [Pexels: a] Um. [Pexels: a2] Mais.\nESCALATION: [Pexels: b] Dois. [Pexels: b2] Mais.\nPAYOFF: [Pexels: c] Três.').map((c) => c.cue), ['a', 'b', 'c'], 'três seções bastam: a leitura de sempre manda')
  for (const x of [null, '', 'texto solto', '[Pexels: sala] Uma cena só.']) assert.ok(P.parsePreviaScenes(x).length < P.PREVIA_MIN_SCENES, 'sem três cenas continua recusado')
  assert.deepEqual(P.parsePreviaScenes('[Pexels: a] Um [nota] dois. [Pexels: b\n] Fora. [Pexels: c] Três. [Pexels: d] Quatro [resto').map((c) => [c.cue, c.text]), [['a', 'Um dois.'], ['c', 'Três.'], ['d', 'Quatro']].map((x, i) => i ? x : ['a', P.parsePreviaScenes('[Pexels: a] Um [nota] dois. [Pexels: b\n] Fora. [Pexels: c] Três. [Pexels: d] Quatro [resto')[0].text]), 'marca quebrada em duas linhas não vira cena; colchete aberto no fim sai')
  assert.equal(P.parsePreviaScenes('[Pexels: a] Um [nota] dois. [Pexels: b] Dois. [Pexels: c] Três.')[0].text, 'Um dois.', 'marca no meio da fala sai')
  // Texto hostil: o tempo cresce com o tamanho, nunca com o quadrado dele.
  for (const [nome, x] of HOSTIS) { const t = performance.now(); P.parsePreviaScenes(x); const ms = performance.now() - t; assert.ok(ms < 400, nome + ' levou ' + Math.round(ms) + ' ms') }
  assert.equal(P.pickPreviaScenes(P.parsePreviaScenes(Array.from({ length: 7 }, (_, i) => `[Pexels: cena ${i}] Fala ${i}.`).join(' '))).length, P.PREVIA_MAX_SCENES, 'nunca mais imagens que o teto')
}
suite(LIB)
const mutantes = [
  ["return indicacoes.length > secoes.length ? indicacoes : secoes", 'return secoes'],
  [".length >= PREVIA_MIN_SCENES) return secoes", '.length >= 99) return secoes'],
  ['aberto < 0 ? falado : falado.slice(0, aberto)', 'falado'],
  ['semRotulos(aberto', '(aberto'],
  ["trecho.lastIndexOf('\\n')", '-1'],
  ['falado.lastIndexOf(\']\') + 1', '0'],
  [".replace(/\\n[^\\n:]{1,40}:\\s*$/, ' ')", ''],
  [".filter((c) => c.cue && c.text)", '.concat([{ cue: "x", text: "y" }])'],
  ["i === cenas.length - 1 ? 'PAYOFF'", "false ? 'PAYOFF'"],
]
let mortos = 0
for (const [a, b] of mutantes) { assert.equal(LIB.split(a).length, 2, 'ancora: ' + a); let morreu = false; try { suite(LIB.replace(a, () => b)) } catch { morreu = true } assert.ok(morreu, 'sobreviveu: ' + a); mortos++ }
console.log(`PASS prévia lê ${Object.keys(FORMATOS).length} formatos · ${mortos}/${mutantes.length} mutantes mortos`)
