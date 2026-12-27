// Offline characterization, NOT a passing acceptance gate for the proposed UX.
// Executes the actual Studio URL reader and Generate callback extracted by AST.
// Routing, state, storage and analytics are simulated; no provider/API calls.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const root = path.resolve(import.meta.dirname, '..')
// Exercise the live URL reader and Generate body. Historical presentation
// adapters used to restore an obsolete Studio before this acceptance test.
const text = fs.readFileSync(path.join(root, 'app/(dashboard)/studio/StudioClient.tsx'), 'utf8')
// A historical claim uses a separately hashed source. Default acceptance
// and its mutants always use the live pair of functions.
export function studioActions(text) {
  const source = ts.createSourceFile('StudioClient.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const all = []
  function visit(node) { all.push(node); ts.forEachChild(node, visit) }
  visit(source)
  const reader = all.find((n) => ts.isCallExpression(n) && n.expression.getText(source) === 'useEffect' && n.arguments[0]?.getText(source).includes('new URLSearchParams(searchSignature)'))?.arguments[0]
  const generate = all.find((n) => ts.isVariableDeclaration(n) && n.name.getText(source) === 'generate')?.initializer
  const engines = all.find((n) => ts.isVariableDeclaration(n) && n.name.getText(source) === 'ENGINES')?.initializer
  assert.ok(reader && generate && engines && ts.isArrayLiteralExpression(engines), 'real entry points must exist')
  const engineKeys = engines.elements.map((entry) => entry.properties.find((p) => p.name?.getText(source) === 'key')?.initializer?.text)
  function evaluate(node, scope) {
    const output = ts.transpileModule('const action = ' + node.getText(source), {
      compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    }).outputText
    return new Function(...Object.keys(scope), output + '\nreturn action();')(...Object.values(scope))
  }
  return { reader, generate, engineKeys, evaluate }
}
const liveActions = studioActions(text)
export function beforePublicControls() {
  const previous = execFileSync('git', ['show', '2b441adbb:app/(dashboard)/studio/StudioClient.tsx'],
    { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }).replace(/\r\n/g, '\n')
  assert.equal(createHash('sha256').update(previous).digest('hex'), '0d793b80db75e91d2ecbd9f51d7edad5bc6fd18a839dc3fc220ce3ef4b9eae8b', 'unexpected historical Studio source')
  return studioActions(previous)
}
const seriesSource = fs.readFileSync(path.join(root, 'lib/seriesContinuation.ts'), 'utf8')
const seriesModule = { exports: {} }
new Function('exports', ts.transpileModule(seriesSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(seriesModule.exports)
const { buildSeriesContinuationHref } = seriesModule.exports
export function loadLocal(file) {
  const module = { exports: {} }
  const output = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  new Function('require', 'exports', output)((name) => {
    if (file === 'lib/textLanguage.ts' && name === './linguaDoTexto2612') return loadLocal('lib/linguaDoTexto2612.ts')
    if (file === 'lib/create/publicFilmControls1112.ts' && name === '../cinematic/standardFilmOffer0212') return loadLocal('lib/cinematic/standardFilmOffer0212.ts')
    if (file === 'lib/create/publicFilmControls1112.ts' && name === '../cinematic/filme15sSemH30212') return loadLocal('lib/cinematic/filme15sSemH30212.ts')
    if (file === 'lib/durationByEngine.ts' && name === './cinematic/standardFilmOffer0212') return loadLocal('lib/cinematic/standardFilmOffer0212.ts')
    if (file === 'lib/cinematic/standardFilmOffer0212.ts') {
      if (name === '../engineLaunch') return loadLocal('lib/engineLaunch.ts')
      if (name === '../engineLabel') return loadLocal('lib/engineLabel.ts')
      if (name === './filme15sSemH30212') return loadLocal('lib/cinematic/filme15sSemH30212.ts')
    }
    if ((file === 'lib/engineLaunch.ts' || file === 'lib/engineLabel.ts') && name === './cinematic/geminiNaEsteiraChave2511') return loadLocal('lib/cinematic/geminiNaEsteiraChave2511.ts')
    if (!name.startsWith('@/lib/')) throw new Error('Unexpected dependency: ' + name)
    return loadLocal(name.slice(2) + '.ts')
  }, module.exports)
  return module.exports
}
const review = loadLocal('lib/navigation/studioSeriesReview.ts')
// KINEO-IDIOMAS-15-2026-09-17 — o Studio passou a ler ?language= (catálogo de 16) e a levá-lo ao /generate.
const textLanguage = loadLocal('lib/textLanguage.ts')
const scriptInput = loadLocal('lib/scriptInput.ts')
const aspects = loadLocal('lib/aspect.ts')
const episode = loadLocal('lib/proximoEpisodioLink.ts')
const scriptLanguage = loadLocal('lib/linguaDoRoteiro.ts')
const controls = loadLocal('lib/create/publicFilmControls1112.ts')
const durations = loadLocal('lib/durationByEngine.ts')
const { voiceModeFields } = loadLocal('lib/cinematic/filmVoice2511.ts')
export function roundTrip(href, initial = {}, edits = {}, actions = liveActions, expectBlocked = false) {
  const { reader, generate, engineKeys, evaluate } = actions
  const query = href.slice(href.indexOf('?') + 1)
  const state = { engine: 'seedance', duration: 60, prompt: '', scriptMode: 'ai', aspect: '9:16', language: 'en', ...initial }
  const writes = []
  const navigations = []
  const events = []
  const frames = []
  let reviewFocus = 0
  const campaignRef = { current: 'studio_v4' }
  const onboardingGoalRef = { current: null }
  const storage = new Map()
  const sessionStorage = {
    getItem:key=>storage.get(key) ?? null,
    setItem:(key,value)=>{storage.set(key,value);if(key==='kineo:studio:go:v1')writes.push({key,value})},
    removeItem:key=>storage.delete(key),
  }
  evaluate(reader, {
    searchSignature: query,
    isPublicFilmEngine: controls.isPublicFilmEngine, MAX_NEW_FILM_SECONDS: controls.MAX_NEW_FILM_SECONDS,
    SEEDANCE_SHORT_SECONDS: durations.SEEDANCE_SHORT_SECONDS, MIN_DURATION_ALL_ENGINES: durations.MIN_DURATION_ALL_ENGINES,
    supportedDurationsFor: durations.supportedDurationsFor, userPickedEngineRef: { current: false },
    ENGINES: engineKeys.map((key) => ({ key })),
    setEngine: (v) => { state.engine = v },
    setPrompt: (v) => { state.prompt = v },
    setScriptMode: (v) => { state.scriptMode = v },
    setDuration: (v) => { state.duration = v },
    setChatGptQuickstart: () => {},
    setPreset: (v) => { state.preset = v },
    setAspect: (v) => { state.aspect = v },
    setLanguage: (v) => { state.language = v }, // KINEO-IDIOMAS-15
    narrationLanguage: textLanguage.narrationLanguage,
    ...scriptInput, allAspectSpecs:aspects.allAspectSpecs,
    sessionStorage, setOriginalIdea:()=>{}, h3maxOk:true,
    isStudioSeriesReview: review.isStudioSeriesReview,
    window: { requestAnimationFrame: (callback) => frames.push(callback) },
    promptRef: { current: { focus: () => { reviewFocus++ }, scrollIntoView: () => {} } },
    isChatGptQuickstartChoice: () => false,
    isOnboardingGoalId: () => false,
    campaignRef, onboardingGoalRef,
  })
  assert.equal(writes.length, 0, 'arrival must not grant spend consent')
  assert.equal(navigations.length, 0, 'arrival must not navigate to render')
  frames.forEach((frame) => frame())
  const arrived = { ...state }
  Object.assign(state, edits)
  evaluate(generate, {
    // Account without a parent approval step. This fixture exercises a short,
    // already valid script, with no extra voice or preview choice.
    reviewParent: null, reviewConfirmed: false, episodeOrigin: null,
    isPublicFilmEngine: controls.isPublicFilmEngine, MAX_NEW_FILM_SECONDS: controls.MAX_NEW_FILM_SECONDS,
    voiceModeFields, voiceMode: 'narrator', voiceAvailable: false, restoredStyle: undefined,
    medirRoteiro: () => null,
    ...state, limit: { over: false }, finalPrompt: state.prompt.trim(),
    // KINEO-1-COERENCIA-2026-09-16 — generate() agora barra a pílula sozinha (bareStarter); o simulador entra com a frase completa.
    bareStarter: false,
    // KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 — generate() consulta a decisão de conteúdo; o simulador entra com pedido limpo.
    sexualRefusal: { refuse: false, namedPerson: false, version: 'sim' }, setSexualRefusalShown: () => {},
    searchSignature: query,
    carryStudioSeriesReview: review.carryStudioSeriesReview,
    filmLook: undefined, // A continuation link does not carry an explicit film look.
    campaignRef, onboardingGoalRef,
    sessionStorage,
    ...scriptInput, ...episode, ...scriptLanguage,
    linguaTocadaRef:{current:true},
    trialFirstDeliveryStudioIntent: () => null,
    // KINEO-PRIMEIRO-FILME-2026-10-13 — generate() consulta a descida para o filme grátis de 15 s (lib/growth/descidaFilmeGratis.ts,
    // com guardião próprio: scripts/test-primeiro-filme-1310.mjs); o simulador entra com conta que não desce (o caminho de antes).
    estrelaLigada: false, balance: null, contaPaga: null, trialOn: false, seedance15Ok: false, SEEDANCE_SHORT_SECONDS: 15,
    custoSeedance: () => 0, decidirDescidaFilmeGratis: () => ({ descer: false, para: null, de: null }),
    DESCIDA_FILME_GRATIS_EVENT: 'trial_downshift_to_free_film', DESCIDA_FILME_GRATIS_PARAM: 'free_film_from', DESCIDA_FILME_GRATIS_VERSION: 'sim',
    trackEvent: (...event) => events.push(event),
    router: { push: (url) => navigations.push(url) },
  })
  if (expectBlocked) {
    assert.equal(writes.length, 0, 'blocked request granted spend consent')
    assert.equal(navigations.length, 0, 'blocked request navigated')
    return { state, arrived, reviewFocus, output: null }
  }
  assert.equal(writes.length, 1, 'only simulated Generate grants existing consent')
  assert.equal(navigations.length, 1)
  return { state, arrived, reviewFocus, output: new URL(navigations[0], 'https://example.invalid').searchParams }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const href = buildSeriesContinuationHref('A submarine beneath the ice.', 'studio_milestone')
assert.ok(href.startsWith('/studio/create?'))
const title = roundTrip(href)
assert.equal(title.output.get('prompt'), new URL(href, 'https://example.invalid').searchParams.get('prompt'))
assert.equal(title.output.get('series'), null)
assert.equal(title.output.get('continuation_source'), null)
assert.equal(title.output.get('duration'), '60')
assert.equal(title.output.get('aspect'), null, '9:16 must remain implicit')
assert.equal(title.output.get('script_mode'), 'ai')
const previous = beforePublicControls()
assert.equal(roundTrip(href, { scriptMode: 'verbatim', duration: 90 }, {}, previous).output.get('duration'), '90')
const retainedMode = roundTrip(href, { scriptMode: 'verbatim', duration: 60 })
assert.equal(retainedMode.output.get('script_mode'), 'verbatim')
assert.equal(retainedMode.output.get('duration'), '60')
roundTrip(href, { scriptMode: 'verbatim', duration: 90 }, {}, liveActions, true)
const script = 'HOOK\n¿Quién dejó la señal?\nMICRO REWARD\nLa luz volvió.\nESCALATION\nNadie tocó el interruptor.\nPAYOFF\nEra un temporizador.'
const authoredQuery = new URLSearchParams({ prompt: script, script_mode: 'verbatim', engine: 'h3', duration: '35', series: '1', continuation_source: 'done_screen', language: 'es', aspect: '1:1' })
const oldAuthored = roundTrip('/studio?' + authoredQuery, {}, {}, previous)
assert.equal(oldAuthored.output.get('engine'), 'h3')
assert.equal(oldAuthored.output.get('prompt'), script)
assert.equal(oldAuthored.output.get('duration'), '35')
assert.equal(oldAuthored.output.get('script_mode'), 'verbatim')
assert.equal(oldAuthored.output.get('aspect'), '1:1')
const authored = roundTrip('/studio?' + authoredQuery)
assert.equal(authored.output.get('prompt'), script)
assert.equal(authored.output.get('script_mode'), 'verbatim')
assert.equal(authored.output.get('engine'), 'seedance') // retired H3 URL cannot select an unavailable engine
assert.equal(authored.output.get('duration'), '35')
assert.equal(authored.output.get('language'), 'es') // KINEO-IDIOMAS-15: a língua VIAJA (antes morria na URL de chegada)
assert.equal(authored.output.get('aspect'), '1:1', 'an explicit non-default aspect must survive')
assert.equal(authored.output.get('series'), null)
console.log(JSON.stringify({
  classification: 'DIAGNOSTIC ONLY — existing reader, not an implemented fix',
  source: 'StudioClient URL useEffect + generate callback, real AST bodies; dependencies mocked',
  titleLink: { legacyPath: '/studio/create', hypotheticalStudioRoundTrip: { losesSeries: true, losesSource: true, defaultDuration: title.state.duration, staleModeSurvives: true } },
  authoredRoundTrip: { textPreserved: true, explicitVerbatimPreserved: true, retiredEngineIgnored: true, durationPreserved: true, losesLanguage: false, losesAspect: false },
  providerCalls: 0,
  warning: 'These assertions characterize defects of a path-only rewrite. They are not UX acceptance tests. Update to preservation gates when implementing the destination contract.',
}, null, 2))
}
