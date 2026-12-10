#!/usr/bin/env node
/**
 * Guardião offline — KINEO-GEO-RODADA3-GRATIS-1012
 *
 * Prova (executando código real com TypeScript + VM, sem rede/banco) que:
 *  1. `lib/seo/geoRodada3Answers.ts` (`invideoAnswer` e `capcutAnswer`, consumidas
 *     em `/alternatives/invideo` e `/alternatives/capcut`, páginas citadas pelo ChatGPT):
 *     - No modo padrão (`CARD_ENTRY_ONLY=false`), a célula "Free path" usa
 *       `publicFreeFirstFilmOfferSentence('en')` + "Available to eligible new accounts.",
 *       mantendo cláusula de país e eliminando o lead antigo "10 free credits".
 *     - Com `CARD_ENTRY_ONLY=true` REAL em execução (`lib/entryPolicy.ts` mutado em memória),
 *       devolve `CARD_ENTRY_COPY.sentence` (elimina o bug literal "0 free credits — enough
 *       for the 1 free 15-second film" e nunca anuncia "no card").
 *  2. Mata 6 mutantes reais (3 em `invideoAnswer`/`capcutAnswer` e 3 em `freePathCell`).
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'

const ROOT = path.resolve(import.meta.dirname, '..')
const requireRepo = createRequire(path.join(ROOT, 'package.json'))
const ts = requireRepo('typescript')

const GEO_PATH = 'lib/seo/geoRodada3Answers.ts'
const ALT_PAGE_PATH = 'app/alternatives/[competitor]/page.tsx'

function readSrc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function createTsLoader(overrides = {}) {
  const cache = new Map()
  function resolveFile(fromDir, spec) {
    let base
    if (spec.startsWith('@/')) base = path.join(ROOT, spec.slice(2))
    else if (spec.startsWith('./') || spec.startsWith('../')) base = path.resolve(fromDir, spec)
    else return null
    for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}.json`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand
    }
    throw new Error(`Cannot resolve ${spec} from ${fromDir}`)
  }

  function load(absPath) {
    if (cache.has(absPath)) return cache.get(absPath).exports
    const rel = path.relative(ROOT, absPath).replace(/\\/g, '/')
    if (absPath.endsWith('.json')) {
      const mod = { exports: JSON.parse(overrides[rel] ?? fs.readFileSync(absPath, 'utf8')) }
      cache.set(absPath, mod)
      return mod.exports
    }
    const raw = overrides[rel] ?? fs.readFileSync(absPath, 'utf8')
    const { outputText } = ts.transpileModule(raw, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
      fileName: absPath,
    })
    const mod = { exports: {} }
    cache.set(absPath, mod)
    const dir = path.dirname(absPath)
    const localRequire = (spec) => {
      const resolved = resolveFile(dir, spec)
      if (!resolved) return requireRepo(spec)
      return load(resolved)
    }
    const fn = new vm.Script(`(function(exports, require, module, __filename, __dirname){${outputText}\n})`, { filename: absPath }).runInThisContext()
    fn(mod.exports, localRequire, mod, absPath, dir)
    return mod.exports
  }
  return (rel) => load(path.join(ROOT, rel))
}

function assertInvariants(geoSrc) {
  const altPageSrc = readSrc(ALT_PAGE_PATH)
  assert.match(altPageSrc, /round3AnswerFor|geoRodada3Answers/, `${ALT_PAGE_PATH} deve consumir geoRodada3Answers`)

  // 1. Execução real no modo padrão (CARD_ENTRY_ONLY=false)
  const loadDefault = createTsLoader({ [GEO_PATH]: geoSrc })
  const geoMod = loadDefault(GEO_PATH)
  const freeOfferMod = loadDefault('lib/freeTierOffer.ts')
  const entryPolicy = loadDefault('lib/entryPolicy.ts')
  const expectedDefault = `${freeOfferMod.publicFreeFirstFilmOfferSentence('en')} Available to eligible new accounts.`

  for (const [name, ans] of [['invideo', geoMod.invideoAnswer()], ['capcut', geoMod.capcutAnswer()]]) {
    assert.ok(ans, `${name}Answer() não deve ser null`)
    const row = ans.rows.find((r) => r.label === 'Free path')
    assert.ok(row, `${name}: linha "Free path" ausente`)
    const cell = row.cells[0]
    assert.equal(cell, expectedDefault, `${name}: Free path deve usar frase canônica + eligible new accounts`)
    assert.match(cell, /Free first film, no card/i, `${name}: deve abrir com "Free first film, no card"`)
    assert.match(cell, /supported countries/i, `${name}: deve manter cláusula de país`)
    assert.ok(!/\b(10|0)\s+free credits\b/i.test(cell), `${name}: não deve abrir com 10/0 free credits`)
  }

  // 2. Execução real com CARD_ENTRY_ONLY = true
  const entrySrc = readSrc('lib/entryPolicy.ts')
  assert.ok(entrySrc.includes('export const CARD_ENTRY_ONLY = false'), 'âncora CARD_ENTRY_ONLY ausente em lib/entryPolicy.ts')
  const cardEntryOverride = entrySrc.replace('export const CARD_ENTRY_ONLY = false', 'export const CARD_ENTRY_ONLY = true')
  const loadCardOnly = createTsLoader({
    [GEO_PATH]: geoSrc,
    'lib/entryPolicy.ts': cardEntryOverride,
  })
  const geoCardMod = loadCardOnly(GEO_PATH)
  const entryCardMod = loadCardOnly('lib/entryPolicy.ts')
  assert.equal(entryCardMod.CARD_ENTRY_ONLY, true, 'override CARD_ENTRY_ONLY=true deve estar ativo')

  for (const [name, ans] of [['invideo', geoCardMod.invideoAnswer()], ['capcut', geoCardMod.capcutAnswer()]]) {
    assert.ok(ans, `${name}Answer() sob CARD_ENTRY_ONLY=true não deve ser null`)
    const row = ans.rows.find((r) => r.label === 'Free path')
    assert.ok(row, `${name} (CARD_ENTRY_ONLY): linha "Free path" ausente`)
    const cell = row.cells[0]
    assert.equal(cell, entryCardMod.CARD_ENTRY_COPY.sentence, `${name} (CARD_ENTRY_ONLY): deve devolver CARD_ENTRY_COPY.sentence`)
    assert.ok(!/0 free credits/i.test(cell), `${name} (CARD_ENTRY_ONLY): jamais pode renderizar "0 free credits"`)
    assert.ok(!/no card/i.test(cell), `${name} (CARD_ENTRY_ONLY): jamais pode anunciar "no card"`)
  }
}

const geoBase = readSrc(GEO_PATH)
assertInvariants(geoBase)
console.log('PASS base: invideoAnswer + capcutAnswer (modo padrão + CARD_ENTRY_ONLY=true real)')

function mut(src, target, repl) {
  const count = src.split(target).length - 1
  assert.equal(count, 1, `âncora de mutante deve ocorrer 1x, achei ${count}: ${target}`)
  return src.replace(target, repl)
}

const mutants = [
  [
    'M1: invideoAnswer volta para "10 free credits"',
    () => mut(geoBase, "{ label: 'Free path', cells: [freePathCell(), iv.freeNote] },", "{ label: 'Free path', cells: ['10 free credits in supported countries — enough for the 1 free 15-second film, watermarked', iv.freeNote] },"),
  ],
  [
    'M2: capcutAnswer volta para "10 free credits"',
    () => mut(geoBase, "{ label: 'Free path', cells: [freePathCell(), 'A free editor; Pro features need the paid plan'] },", "{ label: 'Free path', cells: ['10 free credits in supported countries — enough for the 1 free 15-second film, watermarked', 'A free editor; Pro features need the paid plan'] },"),
  ],
  [
    'M3: invideoAnswer vaza "0 free credits"',
    () => mut(geoBase, "{ label: 'Free path', cells: [freePathCell(), iv.freeNote] },", "{ label: 'Free path', cells: ['0 free credits in supported countries — enough for the 1 free 15-second film, watermarked', iv.freeNote] },"),
  ],
  [
    'M4: freePathCell perde guarda CARD_ENTRY_ONLY e devolve "no card" mesmo com CARD_ENTRY_ONLY=true',
    () => mut(geoBase, "const freeOffer = publicFreeFirstFilmOfferSentence('en')\n  return freeOffer ? `${freeOffer} Available to eligible new accounts.` : CARD_ENTRY_COPY.sentence", "const freeOffer = publicFreeFirstFilmOfferSentence('en')\n  return `${freeOffer || 'Free first film, no card'} Available to eligible new accounts.`"),
  ],
  [
    'M5: freePathCell perde qualificação "Available to eligible new accounts."',
    () => mut(geoBase, 'return freeOffer ? `${freeOffer} Available to eligible new accounts.` : CARD_ENTRY_COPY.sentence', 'return freeOffer || CARD_ENTRY_COPY.sentence'),
  ],
  [
    'M6: freePathCell devolve string vazia sob CARD_ENTRY_ONLY=true em vez de CARD_ENTRY_COPY.sentence',
    () => mut(geoBase, 'return freeOffer ? `${freeOffer} Available to eligible new accounts.` : CARD_ENTRY_COPY.sentence', "return freeOffer ? `${freeOffer} Available to eligible new accounts.` : ''"),
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    assertInvariants(build())
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
