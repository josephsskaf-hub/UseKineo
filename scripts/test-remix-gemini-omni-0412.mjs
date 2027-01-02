// KINEO-REMIX-GEMINI-OMNI-0412 (Missão BG · Aposta 2) — guardião offline com mutantes:
// Garante que filmes compartilhados em /v/[id] gravados com `gemini_omni_flash` ou `omni` (15 s)
// abrem o Studio com `engine=seedance&duration=15` (em vez de cair em `duration=35` sem motor),
// preservando selo honesto (`Gemini Omni Flash 1.2`), `mixed:...` sem chute e o restante dos motores.
// Rodar: node scripts/test-remix-gemini-omni-0412.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const UUID = '3f2b8c1e-7a4d-4e9b-9c11-0a1b2c3d4e5f'

function loadRemix(srcOverride) {
  const cache = new Map()
  function compile(relPath, override) {
    if (!override && cache.has(relPath)) return cache.get(relPath)
    const raw = override ?? read(relPath)
    const js = ts.transpileModule(raw, { compilerOptions: { module: 1, target: 9 } }).outputText
    const exports = {}
    const req = (id) => {
      if (id === './cinematic/nomeMotor0201') return compile('lib/cinematic/nomeMotor0201.ts')
      if (id === './engineLabel') return compile('lib/engineLabel.ts')
      if (id === './cinematic/geminiNaEsteiraChave2511') return compile('lib/cinematic/geminiNaEsteiraChave2511.ts')
      throw new Error(`import inesperado: ${id}`)
    }
    vm.runInNewContext(js, { exports, require: req, URLSearchParams, URL, Map, Set, Array, Object, String, Number, RegExp })
    if (!override) cache.set(relPath, exports)
    return exports
  }
  return compile('lib/remixPaginas3110.ts', srcOverride)
}

function checkAll(L) {
  // G1: gemini_omni_flash 15s -> engine=seedance, duration=15, selo honesto
  assert.equal(L.remixEngineFromEngineUsed('gemini_omni_flash'), 'seedance', 'G1a: gemini_omni_flash maps to seedance')
  assert.equal(L.remixEngineFromEngineUsed('  GEMINI_OMNI_FLASH '), 'seedance', 'G1b: case/space insensitive')
  assert.equal(L.remixEngineLabel('gemini_omni_flash'), 'Gemini Omni Flash 1.2', 'G1c: honest engine label')
  const p1 = new URL(L.buildRemixStudioPath({ title: 'The Mary Celeste mystery', sourceVideoId: UUID, engineUsed: 'gemini_omni_flash', durationSeconds: 15 }), 'https://www.usekineo.com')
  assert.equal(p1.pathname, '/studio', 'G1d: studio path')
  assert.equal(p1.searchParams.get('engine'), 'seedance', 'G1e: engine=seedance')
  assert.equal(p1.searchParams.get('duration'), '15', 'G1f: duration=15 (not 35)')
  assert.equal(p1.searchParams.get('utm_content'), UUID, 'G1g: source video preserved')
  assert.equal(p1.searchParams.get('intent_campaign'), 'public_video_remake', 'G1h: campaign preserved')

  // G2: omni alias 15s/18s/22s -> engine=seedance, duration=15
  assert.equal(L.remixEngineFromEngineUsed('omni'), 'seedance', 'G2a: omni alias maps to seedance')
  assert.equal(L.remixEngineLabel('omni'), 'Gemini Omni Flash 1.2', 'G2b: omni honest label')
  for (const sec of [15, 18, 22]) {
    const p2 = new URL(L.buildRemixStudioPath({ title: 'Fermi Paradox', sourceVideoId: UUID, engineUsed: 'omni', durationSeconds: sec }), 'https://www.usekineo.com')
    assert.equal(p2.searchParams.get('engine'), 'seedance', `G2c(${sec}s): engine=seedance`)
    assert.equal(p2.searchParams.get('duration'), '15', `G2d(${sec}s): duration=15`)
  }

  // G3: gemini_omni_flash 35s / 60s -> preserves 35 / 60
  const p35 = new URL(L.buildRemixStudioPath({ title: 'Longer story', sourceVideoId: UUID, engineUsed: 'gemini_omni_flash', durationSeconds: 35 }), 'https://www.usekineo.com')
  assert.equal(p35.searchParams.get('engine'), 'seedance', 'G3a: 35s engine=seedance')
  assert.equal(p35.searchParams.get('duration'), '35', 'G3b: 35s duration=35')
  const p60 = new URL(L.buildRemixStudioPath({ title: 'Minute story', sourceVideoId: UUID, engineUsed: 'gemini_omni_flash', durationSeconds: 60 }), 'https://www.usekineo.com')
  assert.equal(p60.searchParams.get('duration'), '60', 'G3c: 60s duration=60')

  // G4: mixed engines and unknown engines never guess a single engine
  assert.equal(L.remixEngineFromEngineUsed('mixed:kling4,omni'), null, 'G4a: mixed does not guess engine')
  assert.equal(L.remixEngineFromEngineUsed('mixed:gemini_omni_flash,kling4'), null, 'G4b: mixed alias does not guess')
  assert.equal(L.remixEngineFromEngineUsed('unknown_engine'), null, 'G4c: unknown returns null')
  assert.equal(L.remixEngineFromEngineUsed(null), null, 'G4d: null returns null')
  assert.equal(L.remixDurationFrom(15, null), 35, 'G4e: null engine keeps 35s Studio default')

  // G5: existing engines unchanged
  assert.equal(L.remixEngineFromEngineUsed('kling4'), 'hollywood', 'G5a: kling4 -> hollywood')
  assert.equal(L.remixDurationFrom(15, 'hollywood'), 35, 'G5b: kling4 15s -> 35')
  assert.equal(L.remixEngineFromEngineUsed('h3_max_turbo'), 'seedance', 'G5c: h3_max_turbo -> seedance')
  assert.equal(L.remixEngineFromEngineUsed('seedance15_fallback'), 'seedance', 'G5d: seedance15_fallback -> seedance')

  // G6: buildRemixHref end-to-end carries prompt, attribution, and 15s redirect
  const href = L.buildRemixHref({ title: '  Why   the sky went dark  ', sourceVideoId: UUID, engineUsed: 'gemini_omni_flash', durationSeconds: 15 })
  const u = new URL(href, 'https://www.usekineo.com')
  assert.equal(u.pathname, '/signup', 'G6a: signup entry')
  assert.equal(u.searchParams.get('prompt'), 'Why the sky went dark', 'G6b: normalized prompt')
  const redir = new URL(u.searchParams.get('redirect'), 'https://www.usekineo.com')
  assert.equal(redir.pathname, '/studio', 'G6c: redirect studio')
  assert.equal(redir.searchParams.get('engine'), 'seedance', 'G6d: redirect engine=seedance')
  assert.equal(redir.searchParams.get('duration'), '15', 'G6e: redirect duration=15')
  assert.equal(redir.searchParams.get('utm_content'), UUID, 'G6f: redirect utm_content')
}

const realSrc = read('lib/remixPaginas3110.ts')
checkAll(loadRemix(realSrc))

const mutants = [
  ['M1_drop_gemini_omni_flash', realSrc.replace(" || e === 'gemini_omni_flash'", '')],
  ['M2_drop_omni', realSrc.replace(" || e === 'omni'", '')],
  ['M3_guess_mixed_as_seedance', realSrc.replace("if (e === 'kling4') return 'hollywood'", "if (e.startsWith('mixed:')) return 'seedance'\n  if (e === 'kling4') return 'hollywood'")],
  ['M4_break_15s_duration', realSrc.replace("if (s <= 22 && engine === 'seedance') return 15", "if (false && s <= 22 && engine === 'seedance') return 15")],
]

let killed = 0
for (const [name, mutated] of mutants) {
  assert.notEqual(mutated, realSrc, `mutant ${name} must change source`)
  let failed = false
  try {
    checkAll(loadRemix(mutated))
  } catch {
    failed = true
  }
  assert.equal(failed, true, `mutant ${name} MUST be killed`)
  killed++
}

console.log(`PASS · test-remix-gemini-omni-0412 · G1–G6 ok · ${killed}/${mutants.length} mutantes mortos`)
