// KINEO-LLMS-K4-2910 — execute real public output offline, including rollback in memory.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import crypto from 'node:crypto'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require('typescript')
const read = rel => readFileSync(join(root, rel), 'utf8').replace(/\r\n/g, '\n')
const policy = 'lib/kling4TrialPolicy.ts'
const deny = name => { throw new Error(`Offline guardian forbids ${name}`) }

// KINEO-LLMS-K4-2910 — no credentials, network, database, rendering or on-disk switch changes.
function loader(overrides = {}) {
  const cache = new Map()
  const externals = {
    crypto, 'node:crypto': crypto,
    openai: { __esModule: true, default: class { constructor() { deny('OpenAI') } } },
    '@supabase/supabase-js': { createClient: () => deny('Supabase') },
  }
  function load(spec, parent = root) {
    if (Object.hasOwn(externals, spec)) return externals[spec]
    let file = spec.startsWith('@/') ? join(root, spec.slice(2)) : resolve(parent, spec)
    assert.ok(file.startsWith(root + sep), `Import outside repository: ${spec}`)
    if (!existsSync(file)) file += '.ts'
    const rel = file.slice(root.length + 1).split(sep).join('/')
    const source = overrides[rel] ?? read(rel)
    if (file.endsWith('.json')) return JSON.parse(source)
    if (cache.has(file)) return cache.get(file)
    const exports = {}
    cache.set(file, exports)
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText
    vm.runInNewContext(js, {
      exports, require: name => load(name, dirname(file)),
      Buffer, URL, URLSearchParams, TextEncoder, TextDecoder, Response,
      process: { env: { NODE_ENV: 'production', KINEO_REVERSE_TRIAL_ENABLED: 'true' } },
      console: { log() {}, warn() {}, error() {} },
      fetch: () => deny('network'), setTimeout: () => deny('timer'), clearTimeout() {},
    }, { filename: file, timeout: 10000 })
    return exports
  }
  return load
}

// KINEO-LLMS-K4-2910 — expectations are independent of the canonical copy implementation.
async function verify(live, overrides = {}, gemini = true, todos = true) { // KINEO-TRIAL-OMNI-0212: todos = TRIAL_OMNI_0212 'on' (todo filme grátis tenta o Gemini)
  const load = loader(overrides)
  assert.equal(load('lib/cinematic/trialOmni0212.ts').TRIAL_OMNI_0212 === 'on', todos) // KINEO-TRIAL-OMNI-0212
  const expected1111 = live ? 'Kling 4.0 / MiniMax H3 Turbo' : 'MiniMax H3 Turbo' // KINEO-COMPRA-SEM-SEEDANCE-1111 — a reserva do grátis roda no H3 Turbo desde ead4a920a (a fal tirou o Seedance 1.5 em 11/11) · KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "vai 16"] — selo honesto: Kling 4.0 só quando a história cabe em 15 s
  const expected = (live && gemini ? 'Gemini Omni Flash 1.2 / ' : '') + expected1111 // KINEO-NOME-HONESTO-2511 — com o Gemini 'public' e o Kling 4 grátis ligado, o Gemini entra PRIMEIRO (a ordem que o filme tenta)
  assert.equal(load('lib/cinematic/geminiNaEsteiraChave2511.ts').GEMINI_NA_ESTEIRA_2511 === 'public', gemini) // KINEO-NOME-HONESTO-2511
  const label = `free 15-second film (${expected})`
  assert.equal(load(policy).KLING4_TRIAL_LIVE, live)
  assert.equal(load('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME, expected)
  const offer = load('lib/freeTierOffer.ts')
  assert.equal(offer.FREE_FILM_LABEL, label)
  assert.equal(offer.TRIAL_FREE_FILM_SECONDS, 15)
  const facts = load('lib/kineoFacts.ts')
  assert.equal(facts.TRIAL_ACCESS.freeFilm.engine, expected)
  assert.equal(facts.TRIAL_ACCESS.freeFilm.seconds, 15)
  assert.ok(facts.TRIAL_COVERED_ENGINE_NAMES.startsWith(expected + ' ('))
  assert.ok(facts.START_HERE_FACT.action.includes(label))
  assert.ok(load('lib/entryPolicy.ts').FREE_ENTRY_COPY.sentence.includes(label))
  const payload = await load('app/api/facts/route.ts').GET().json()
  assert.equal(payload.trialAccess.freeFilm.engine, expected)
  const llms = await load('app/llms.txt/route.ts').GET().text()
  assert.ok(llms.includes(label), '/llms.txt must publish the switch-derived free-film label')
  assert.ok(llms.includes(`First film free — made with ${expected}`))
  if (live) {
    assert.doesNotMatch(llms, /free 15-second film \(Seedance 1\.5\)|free (?:first )?film (?:uses|runs on) Seedance 1\.5|trial film uses Seedance 1\.5/i)
    assert.match(offer.FREE_FILM_LABEL, /Kling 4\.0 \/ MiniMax H3 Turbo/) // KINEO-K4-NARRACAO-CABE-0111 — o rótulo nomeia os dois motores (antes: proibia citar o Seedance) · KINEO-COMPRA-SEM-SEEDANCE-1111 — o segundo é o H3 Turbo
    // KINEO-NOME-HONESTO-2511 [CEO 25/11: SIM] com o Gemini 'public' a cláusula diz quando cada motor entra; fora de 'public', a de antes byte a byte
    // KINEO-TRIAL-OMNI-0212 [dono 02/12: o filme grátis 100% no Gemini] com TRIAL_OMNI_0212 'on' o Gemini é o motor de todo filme que cabe em 15 s; Kling 4.0 e H3 Turbo só de reserva
    const clausula = gemini ? (todos ? ', on Gemini Omni Flash 1.2 when the story fits 15 seconds, with Kling 4.0 or MiniMax H3 Turbo only as a backup' : ', on Gemini Omni Flash 1.2 with an approved reference photo, otherwise on Kling 4.0 when the story fits 15 seconds') : ', on Kling 4.0 when the story fits 15 seconds'
    assert.equal(load('lib/freeFilmEngine.ts').FREE_FILM_ON_KLING4_CLAUSE, clausula, 'a cláusula derivada da chave')
    assert.ok(load('lib/entryPolicy.ts').FREE_ENTRY_COPY.sentence.includes(`free 15-second film (${expected})${clausula} — with no card`)) // KINEO-K4-NARRACAO-CABE-0111 · KINEO-NOME-HONESTO-2511 (o nome derivado)
  }
}

// KINEO-LLMS-K4-2910 — true is the checked-in production intent; false is a stub only.
assert.match(read(policy), /export const KLING4_TRIAL_LIVE = true\b/)
const off = { [policy]: read(policy).replace('export const KLING4_TRIAL_LIVE = true', 'export const KLING4_TRIAL_LIVE = false') }
await verify(true)
console.log('PASS live: /llms.txt, /api/facts, kineoFacts, FREE_FILM_LABEL and entryPolicy say Kling 4.0')
await verify(false, off)
// KINEO-NOME-HONESTO-2511 — o Gemini fora de 'public' devolve o texto de antes, byte a byte; com o Kling 4 grátis desligado, o Gemini também sai do nome
const CHAVE_G = 'lib/cinematic/geminiNaEsteiraChave2511.ts'
assert.match(read(CHAVE_G), /export const GEMINI_NA_ESTEIRA_2511: ModoGeminiNaEsteira2511 = 'public'/)
for (const modo of ['internal', 'off']) {
  const gemFora = { [CHAVE_G]: read(CHAVE_G).replace("GEMINI_NA_ESTEIRA_2511: ModoGeminiNaEsteira2511 = 'public'", `GEMINI_NA_ESTEIRA_2511: ModoGeminiNaEsteira2511 = '${modo}'`) }
  await verify(true, gemFora, false)
  assert.equal(loader(gemFora)('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME, 'Kling 4.0 / MiniMax H3 Turbo', `Gemini ${modo}: o texto de antes, byte a byte`)
}
await verify(false, { ...off, [CHAVE_G]: read(CHAVE_G).replace("= 'public'", "= 'internal'") }, false) // Kling 4 grátis desligado: MiniMax H3 Turbo com qualquer chave
// o nome que esquece o Gemini com a chave pública, ou o põe com a chave fora, fica vermelho
await assert.rejects(() => verify(true, { 'lib/freeFilmEngine.ts': "export const FREE_FILM_ENGINE_NAME = 'Kling 4.0 / MiniMax H3 Turbo'" }), /Gemini Omni Flash 1\.2/)
await assert.rejects(() => verify(true, { [CHAVE_G]: read(CHAVE_G).replace("= 'public'", "= 'internal'"), 'lib/freeFilmEngine.ts': "export const FREE_FILM_ENGINE_NAME = 'Gemini Omni Flash 1.2 / Kling 4.0 / MiniMax H3 Turbo'" }, false))
// KINEO-TRIAL-OMNI-0212 — 'off' devolve a cláusula da referência, byte a byte; a cláusula velha com 'on' (ou a nova com 'off') fica vermelha
const OMNI = 'lib/cinematic/trialOmni0212.ts'
assert.match(read(OMNI), /export const TRIAL_OMNI_0212: ModoTrialOmni0212 = 'on'/)
const omniOff = { [OMNI]: read(OMNI).replace("TRIAL_OMNI_0212: ModoTrialOmni0212 = 'on'", "TRIAL_OMNI_0212: ModoTrialOmni0212 = 'off'") }
await verify(true, omniOff, true, false)
const clausulaVelha = read('lib/freeFilmEngine.ts').replace("FREE_FILM_ALL_GEMINI = FREE_FILM_TRIES_GEMINI && TRIAL_OMNI_0212 === 'on'", 'FREE_FILM_ALL_GEMINI = false')
assert.notEqual(clausulaVelha, read('lib/freeFilmEngine.ts'))
await assert.rejects(() => verify(true, { 'lib/freeFilmEngine.ts': clausulaVelha }), /cláusula/)
await assert.rejects(() => verify(true, { ...omniOff, 'lib/freeFilmEngine.ts': read('lib/freeFilmEngine.ts').replace("TRIAL_OMNI_0212 === 'on'", "TRIAL_OMNI_0212 !== 'x'") }, true, false), /cláusula/)
console.log('PASS KINEO-TRIAL-OMNI-0212: on = "on Gemini Omni Flash 1.2 when the story fits 15 seconds, with Kling 4.0 or MiniMax H3 Turbo only as a backup"; off = a cláusula da referência')
console.log('PASS nome honesto: Gemini public = "Gemini Omni Flash 1.2 / Kling 4.0 / MiniMax H3 Turbo"; internal/off = o texto de antes; Kling 4 grátis desligado = MiniMax H3 Turbo')
console.log('PASS rollback stub: the same public output returns to MiniMax H3 Turbo') // KINEO-COMPRA-SEM-SEEDANCE-1111

// KINEO-LLMS-K4-2910 — stale engine labels and a broken rollback must still turn this guardian red.
const stale = { 'lib/freeFilmEngine.ts': "export const FREE_FILM_ENGINE_NAME = 'Seedance 1.5'" }
await assert.rejects(() => verify(true, stale), /Kling 4\.0/)
const stuck = { ...off, 'lib/freeFilmEngine.ts': "export const FREE_FILM_ENGINE_NAME = 'Kling 4.0'" }
await assert.rejects(() => verify(false, stuck), /MiniMax H3 Turbo/) // KINEO-COMPRA-SEM-SEEDANCE-1111
const staleFacts = { 'lib/kineoFacts.ts': read('lib/kineoFacts.ts').replace('freeFilm: { engine: FREE_FILM_ENGINE_NAME,', "freeFilm: { engine: 'Seedance 1.5',") }
assert.notEqual(staleFacts['lib/kineoFacts.ts'], read('lib/kineoFacts.ts'))
await assert.rejects(() => verify(true, staleFacts), /Kling 4\.0/)
console.log('PASS mutants: stale canonical label, stale facts and stuck rollback are rejected')
