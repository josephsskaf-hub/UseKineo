import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const controls = 'lib/create/publicFilmControls1112.ts'
const engines = 'lib/engineAffordability.ts' // a regra dos motores da tela mora aqui desde 27/12; controls só a reexporta
const generator = 'app/(dashboard)/generate/GenerateClient.tsx'
const studio = 'app/(dashboard)/studio/StudioClient.tsx'
const simple = 'components/studio/StudioSimples.tsx'
const bridge = 'components/ScriptToSeedanceBridge.tsx'

function allowedChoices(load) {
  const policy = load(controls)
  const editor = load('lib/create/motorOpcional.ts')
  const simplePolicy = load('lib/growth/studioSimples.ts')
  const state = { internal: true, h3max: true, s25Liberado: true, semFilme: false, plan: 'studio' }
  for (const engine of ['h3', 'h3max', 's25', 'veo', 'kling', 'omni', 'fast', null]) {
    assert.equal(policy.isPublicFilmEngine(engine), false, `retired film engine ${engine}`)
    assert.equal(editor.motorGeravel(engine ?? '', state), false, `retired dispatch ${engine}`)
    assert.equal(simplePolicy.motorDaCaixa(engine), 'seedance', `legacy link ${engine}`)
  }
  assert.equal(policy.isPublicFilmEngine('hollywood'), true)
  assert.equal(policy.isPublicFilmEngine('seedance'), true)
  assert.deepEqual(Array.from(policy.publicFilmDurations([15, 30, 35, 60, 90])), [15, 30, 35, 60], 'duration cap')
  assert.equal(policy.capNewFilmDuration(90), 60, 'old URL duration is capped')
  assert.equal(policy.capNewFilmDuration(60), 60)
  assert.equal(policy.capNewFilmDuration(15), 15)
  assert.deepEqual(Array.from(editor.motoresOpcionais(state), item => item.key), ['hollywood'])
  for (const key of ['seedance', 'hollywood']) {
    assert(editor.duracoesDoMotor(key, true).includes(60), `retain 60 s for ${key}`)
    assert(!editor.duracoesDoMotor(key, true).includes(90), `no 90 s for ${key}`)
  }
  assert.match(policy.publicStandardShortFilmLabel(15, '9:16'), /Gemini/)
  assert.doesNotMatch(policy.publicStandardShortFilmLabel(15, '9:16'), /H3/)
  assert.equal(policy.publicStandardShortFilmLabel(60, '9:16'), null)
}

function wired(read) {
  const generate = read(generator)
  const handle = generate.split('async function handleGenerate() {')[1]?.split('setScriptLinkRejected(false)')[0]
  assert.match(handle ?? '', /if \(duration > MAX_NEW_FILM_SECONDS\) \{[\s\S]*?setDuration\(MAX_NEW_FILM_SECONDS\)[\s\S]*?return\s*\}/, 'reject long legacy request before dispatch')
  assert.match(generate, /setDuration\(capNewFilmDuration\(handoff\.duration\)\)/, 'old URL duration is capped on arrival')
  assert.match(generate, /setDuration\(capNewFilmDuration\(draft\.duration as Duration\)\)/, 'checkout restores capped duration')
  assert.match(generate, /if \(legacyDurationNeedsReview && !confirmouNaRevisao\) \{\s*studioAutoFirePendingRef.current = false\s*return/, 'old URL cannot auto-dispatch')
  assert.match(generate, /const urlPickedEngine = \(urlEnginePick === 'fast' \|\| isPublicFilmEngine\(urlEnginePick\)\)/, 'retired engines cannot override plan defaults')
  assert.doesNotMatch(generate, /'SEEDANCE 1\.5', 'MINIMAX H3'/, 'payment modals show current engines')
  assert.match(generate, /publicFilmDurations\(supportedDurationsFor\('seedance'\)\)/, 'generator options')
  assert.match(read(studio), /ENGINES\.filter\(\(e\) => isPublicFilmEngine\(e\.key\) && \(!episodeHandoff/, 'studio picker')
  assert.doesNotMatch(read(studio), /onClick=\{\(\) => setDuration\(90\)/, 'no 90-second button')
  assert.match(read(simple), /setDuracao\(Math\.min\(saved\.duration, MAX_NEW_FILM_SECONDS\)\)/, 'resume caps saved duration')
  assert.match(read(bridge), /return `\/create\/film\?from=\$\{encodeURIComponent\(from\)\}_bridge`/, 'bridge keeps source and opens Film')
}

function mutation(path, from, to) {
  const code = source(path)
  assert(code.includes(from), `mutant anchor ${path}`)
  return { [path]: code.replace(from, to) }
}

allowedChoices(offlineModules())
wired(source)
console.log('PASS · selectors, legacy links and resume, Standard label and Film bridge')

for (const [file, from, to, failure] of [
  [engines, "return engine === 'seedance'", "return engine === 'h3' || engine === 'seedance'", /retired film engine h3/],
  [controls, 'MAX_NEW_FILM_SECONDS = 60', 'MAX_NEW_FILM_SECONDS = 90', /duration cap/],
]) {
  assert.throws(() => allowedChoices(offlineModules({ replacements: mutation(file, from, to) })), failure)
  console.log(`PASS · mutant ${failure.source}`)
}
for (const [file, from, to, failure] of [
  [generator, 'if (duration > MAX_NEW_FILM_SECONDS)', 'if (false)', /reject long legacy request/],
  [studio, 'isPublicFilmEngine(e.key) && (!episodeHandoff', '(!episodeHandoff', /studio picker/],
  [simple, 'setDuracao(Math.min(saved.duration, MAX_NEW_FILM_SECONDS))', 'setDuracao(saved.duration)', /resume caps saved duration/],
  [generator, 'setDuration(capNewFilmDuration(handoff.duration))', 'setDuration(handoff.duration)', /old URL duration is capped on arrival/],
  [generator, 'if (legacyDurationNeedsReview && !confirmouNaRevisao)', 'if (false)', /old URL cannot auto-dispatch/],
  [generator, "const urlPickedEngine = (urlEnginePick === 'fast' || isPublicFilmEngine(urlEnginePick))", "const urlPickedEngine = (urlEnginePick === 'h3' || isPublicFilmEngine(urlEnginePick))", /retired engines cannot override plan defaults/],
]) {
  const mutant = mutation(file, from, to)
  assert.throws(() => wired(path => mutant[path] ?? source(path)), failure)
  console.log(`PASS · mutant ${failure.source}`)
}
