#!/usr/bin/env node
/**
 * Guardião offline — KINEO-OFFER-COPY-FILME-PRIMEIRO-1012 (P2)
 *
 * Prova (executando lib/freeTierOffer.ts real via TS + VM, sem rede/banco) que:
 *  1. `OFFER.copy.headline`, `OFFER.copy.chip` e `OFFER.copy.chipLower` (modo reverseTrial ON,
 *     CARD_ENTRY_ONLY=false):
 *     - abrem pelo 1º filme grátis (duração derivada de `TRIAL_FREE_FILM_SECONDS`), nunca
 *       por "Start with 10 free credits" ou "10 free credits — ...";
 *     - mantêm `"10 free credits"` (derivado de `TRIAL_GRANT_CREDITS_COPY`) como mecanismo citado;
 *     - preservam a cláusula de país (`in supported countries`) e não digitam número literal;
 *     - `chipLower` começa em minúscula para compor frases inline.
 *  2. Com `CARD_ENTRY_ONLY=true` REAL em execução, `headline`, `chip` e `chipLower` devolvem
 *     `CARD_ENTRY_COPY` (zero "free", zero "10 free credits", zero "no card").
 *  3. `components/Footer.tsx` continua consumindo `OFFER.copy.headline` via `ft(...)`.
 *  4. Mata 6 mutantes reais.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'

const ROOT = path.resolve(import.meta.dirname, '..')
const requireRepo = createRequire(path.join(ROOT, 'package.json'))
const ts = requireRepo('typescript')

const FTO_PATH = 'lib/freeTierOffer.ts'
const FOOTER_PATH = 'components/Footer.tsx'

function readSrc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function createTsLoader(overrides = {}, env = {}) {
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
    const prevEnv = {}
    for (const [k, v] of Object.entries(env)) {
      prevEnv[k] = process.env[k]
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
    try {
      const fn = new vm.Script(`(function(exports, require, module, __filename, __dirname){${outputText}\n})`, { filename: absPath }).runInThisContext()
      fn(mod.exports, localRequire, mod, absPath, dir)
    } finally {
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k]
        else process.env[k] = v
      }
    }
    return mod.exports
  }
  return (rel) => load(path.join(ROOT, rel))
}

function assertInvariants(ftoSrc) {
  const footerSrc = readSrc(FOOTER_PATH)
  assert.ok(footerSrc.includes('OFFER.copy.headline'), `${FOOTER_PATH} deve continuar lendo OFFER.copy.headline`)

  // 1. Modo produção (reverseTrial=true, CARD_ENTRY_ONLY=false)
  const loadOn = createTsLoader({ [FTO_PATH]: ftoSrc })
  const fto = loadOn(FTO_PATH)
  const offer = fto.buildFreeTierOffer(true)
  assert.equal(offer.reverseTrial, true, 'reverseTrial deve estar ON')
  assert.equal(offer.cardEntry, false, 'cardEntry deve estar OFF')

  const secs = fto.TRIAL_FREE_FILM_SECONDS
  const credits = fto.TRIAL_GRANT_CREDITS_COPY
  const { headline, chip, chipLower } = offer.copy

  for (const [field, val] of [['headline', headline], ['chip', chip], ['chipLower', chipLower]]) {
    const filmIdx = val.toLowerCase().indexOf(`${secs}-second ai film`)
    const credIdx = val.toLowerCase().indexOf(`${credits} free credits`)
    assert.ok(filmIdx >= 0, `${field}: deve citar "${secs}-second AI film": "${val}"`)
    assert.ok(credIdx > filmIdx, `${field}: filme precisa vir ANTES de "${credits} free credits": "${val}"`)
    assert.match(val, /in supported countries/i, `${field}: deve manter cláusula de país: "${val}"`)
    assert.ok(!/^Start with \d+ free credits/i.test(val), `${field}: não pode abrir com "Start with N free credits"`)
    assert.ok(!/^\d+ free credits/i.test(val), `${field}: não pode abrir com "N free credits"`)
    assert.ok(!/Kineo 1|every week|unlimited|daily/i.test(val), `${field}: termos vetados encontrados: "${val}"`)
  }
  assert.match(headline, /watermarked/i, 'headline deve manter aviso de marca d agua')
  assert.equal(chip[0], chip[0].toUpperCase(), 'chip deve começar em maiúscula')
  assert.equal(chipLower[0], chipLower[0].toLowerCase(), 'chipLower deve começar em minúscula')

  // Sem número literal hardcoded nas 3 propriedades em ON_COPY
  const onCopyBlock = ftoSrc.slice(ftoSrc.indexOf('const ON_COPY: FreeTierCopy = {'), ftoSrc.indexOf('const DAY_MS'))
  const stripped = onCopyBlock.replace(/\$\{[^}]+\}/g, '').replace(/\/\/[^\n]*/g, '')
  const hLine = stripped.match(/headline:[\s\S]*?,/)?.[0] ?? ''
  const cLine = stripped.match(/chip:[^\n]+/)?.[0] ?? ''
  const clLine = stripped.match(/chipLower:[^\n]+/)?.[0] ?? ''
  for (const [name, line] of [['headline', hLine], ['chip', cLine], ['chipLower', clLine]]) {
    assert.ok(!/\d/.test(line), `ON_COPY.${name} não pode ter dígito literal fora de \${...}: ${line}`)
  }

  // 2. Execução REAL com CARD_ENTRY_ONLY = true
  const entrySrc = readSrc('lib/entryPolicy.ts')
  assert.ok(entrySrc.includes('export const CARD_ENTRY_ONLY = false'), 'âncora CARD_ENTRY_ONLY ausente')
  const loadCard = createTsLoader(
    {
      [FTO_PATH]: ftoSrc,
      'lib/entryPolicy.ts': entrySrc.replace('export const CARD_ENTRY_ONLY = false', 'export const CARD_ENTRY_ONLY = true'),
    },
    { KINEO_REVERSE_TRIAL_ENABLED: 'true' },
  )
  const ftoCard = loadCard(FTO_PATH)
  const entryCard = loadCard('lib/entryPolicy.ts')
  const cardOffer = ftoCard.buildFreeTierOffer(true)
  assert.equal(cardOffer.cardEntry, true)
  assert.equal(cardOffer.copy.headline, entryCard.CARD_ENTRY_COPY.headline)
  assert.equal(cardOffer.copy.chip, entryCard.CARD_ENTRY_COPY.chip)
  assert.equal(cardOffer.copy.chipLower, entryCard.CARD_ENTRY_COPY.chip)
  for (const val of [cardOffer.copy.headline, cardOffer.copy.chip, cardOffer.copy.chipLower]) {
    assert.ok(!/10 free credits|free credits|no card/i.test(val), `CARD_ENTRY_ONLY vazou frase grátis: "${val}"`)
  }
}

const base = readSrc(FTO_PATH)
assertInvariants(base)
console.log('PASS base: ON_COPY headline/chip/chipLower (filme primeiro + 10 free credits mecanismo) + CARD_ENTRY_ONLY=true real + Footer.tsx')

function mut(src, target, repl) {
  const count = src.split(target).length - 1
  assert.equal(count, 1, `âncora de mutante deve ocorrer 1x, achei ${count}: ${target}`)
  return src.replace(target, repl)
}

const mutants = [
  [
    'M1: headline volta para "Start with 10 free credits"',
    () => mut(
      base,
      '`Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits on signup). Longer films depend on engine and duration. Trial videos are watermarked; upgrade for clean downloads.`,',
      '`Start with ${TRIAL_GRANT_CREDITS_COPY} free credits${CC}. The cost depends on your engine and duration. Trial videos are watermarked; upgrade for clean downloads.`,',
    ),
  ],
  [
    'M2: headline apaga "10 free credits" (perde mecanismo citado)',
    () => mut(
      base,
      '`Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits on signup). Longer films depend on engine and duration. Trial videos are watermarked; upgrade for clean downloads.`,',
      '`Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC}. Longer films depend on engine and duration. Trial videos are watermarked; upgrade for clean downloads.`,',
    ),
  ],
  [
    'M3: chip volta a abrir com créditos antes do filme',
    () => mut(
      base,
      'chip: `First ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,',
      'chip: `${TRIAL_GRANT_CREDITS_COPY} free credits${CC} — ${TRIAL_FIRST_FILM_PHRASE}`,',
    ),
  ],
  [
    'M4: chipLower perde minúscula inicial',
    () => mut(
      base,
      'chipLower: `first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,',
      'chipLower: `First ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,',
    ),
  ],
  [
    'M5: chip digita número literal "15" em vez de TRIAL_FREE_FILM_SECONDS',
    () => mut(
      base,
      'chip: `First ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,',
      'chip: `First 15-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,',
    ),
  ],
  [
    'M6: headline perde cláusula de país ${CC}',
    () => mut(
      base,
      '`Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits on signup).',
      '`Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free (${TRIAL_GRANT_CREDITS_COPY} free credits on signup).',
    ),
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
