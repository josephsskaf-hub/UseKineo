// Exercise the actual Studio URL effect and Generate handler with in-memory storage and router.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const code = readFileSync('app/(dashboard)/studio/StudioClient.tsx', 'utf8')
const src = ts.createSourceFile('StudioClient.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const nodes = []
function visit(node) { nodes.push(node); ts.forEachChild(node, visit) }
visit(src)
const onClick = nodes.find(n => ts.isVariableDeclaration(n) && n.name.getText(src) === 'generate')?.initializer
const onOpen = nodes.find(n => ts.isCallExpression(n) && n.expression.getText(src) === 'useEffect' &&
  n.arguments[0]?.getText(src).includes('new URLSearchParams(searchSignature)'))?.arguments[0]
assert(onOpen && onClick)
const measure = nodes.find(n => ts.isVariableDeclaration(n) && n.name.getText(src) === 'medirRoteiro')?.initializer
function invoke(node, scope) {
  const js = ts.transpileModule('const action = ' + node.getText(src), { compilerOptions:{target:ts.ScriptTarget.ES2020} }).outputText
  return new Function(...Object.keys(scope), js + '; return action()')(...Object.values(scope))
}

const real = Object.assign({}, ...[
  'scriptInput', 'proximoEpisodioLink', 'navigation/studioSeriesReview', 'cinematic/filmVoice2511',
  'create/publicFilmControls1112', 'textLanguage', 'durationByEngine', 'linguaDoRoteiro', 'aspect',
  'growth/descidaFilmeGratis', 'growth/trialBalanceBridge', 'standardDurations', 'create/roteiroLongo',
].map(name => load('lib/' + name)))
const cost = load('lib/credits/engineCost').creditCostForDuration
const parent = '30000000-0000-4000-8000-000000000003'
const script = 'Lumi and Fynn follow a little golden feather into a sunlit forest.'
const noop = () => {}

function openAndClick(engine, duration, paid, parentVideoId) {
  const link = real.linkDoProximoEpisodio({parentVideoId, engine, duration, prompt:script, aspect:'9:16', language:'en'})
  const query = new URL(link, 'https://example.invalid').searchParams
  const store = new Map(), moves = []
  const state = {engine:'seedance', duration:60, scriptMode:'ai', language:'en', aspect:'9:16', prompt:''}
  const ctx = {
    ...real, searchSignature:query.toString(), searchParams:query, episodeOrigin:real.filmeDeOrigemDoLink(query),
    reviewParent:null, reviewConfirmed:false, episodeHandoff:null, ENGINES:[{key:'seedance'},{key:'hollywood'}],
    userPickedEngineRef:{current:false}, campaignRef:{current:'studio_v4'}, onboardingGoalRef:{current:null},
    linguaTocadaRef:{current:true}, sessionStorage:{
      getItem:k => store.get(k), setItem:(k,v) => store.set(k,v), removeItem:k => store.delete(k),
    },
    setScriptMode:v => state.scriptMode=v, setEngine:v => state.engine=v, setDuration:v => state.duration=v,
    setPrompt:v => state.prompt=v, setLanguage:v => state.language=v, setAspect:v => state.aspect=v,
    setOriginalIdea:noop, setPreset:noop, setChatGptQuickstart:noop, trackEvent:noop,
    isChatGptQuickstartChoice:() => false, isOnboardingGoalId:() => false, window:{requestAnimationFrame:noop},
    router:{push:url => moves.push(url)}, voiceMode:'narrator', voiceAvailable:false, restoredStyle:null, filmLook:null,
    limit:{over:false}, bareStarter:false, refusalStreak: { current: 0 }, sexualRefusal:{refuse:false}, estrelaLigada:false,
    custoSeedance:s => cost('cinematic_ai', true, s), contaPaga:paid, balance:paid ? 200 : 10, trialOn:!paid, seedance15Ok:true,
  }
  invoke(onOpen, ctx)
  assert.equal(moves.length, 0)
  assert(!store.has('kineo:studio:go:v1'))
  assert.equal(state.duration, duration)
  assert.equal(state.engine, engine)
  const click = (text, scriptMode = state.scriptMode) => {
    // The real length check runs on every click. Kling 4.0 is measured by the server.
    const now = {...ctx, ...state, scriptMode, prompt:text, finalPrompt:text.trim(), kling4Availability:null, ENGINE_QUALITY:{}, creditCostForDuration:cost,
      episodeActor:null, esquecerParte2:noop, setParte2SemGuarda:noop, setRoteiroLongo:v => state.tooLong=v}
    invoke(onClick, {...now, medirRoteiro:() => invoke(measure, now)})
  }
  if (engine === 'seedance' && paid) {
    click(('The keeper walked down to the quiet shore and waited for the boat. ').repeat(30), 'verbatim')
    assert.equal(moves.length, 0)
    assert(!store.has('kineo:studio:go:v1'))
    assert(state.tooLong?.falaSegundos > duration)
    state.tooLong = undefined
  }
  click(state.prompt)
  assert.equal(state.tooLong, undefined)
  assert.equal(moves.length, 1)
  const output = new URL(moves[0], 'https://example.invalid').searchParams
  assert.equal(output.get('engine'), engine)
  assert.equal(output.get('series_parent'), parentVideoId)
  return output
}

for (const [engine, choices] of [['seedance',[15,30,35,45,60]],['hollywood',[15,30,60]]]) {
  for (const duration of choices) for (const paid of [true,false]) {
    const output = openAndClick(engine, duration, paid, parent)
    assert.equal(Number(output.get('duration')), duration)
    assert(!output.has('free_film_from'))
  }
}
// The first-film offer still works for an eligible visitor with 10 credits.
const first = openAndClick('seedance', 45, false, null)
assert.equal(first.get('duration'), '15')
assert.equal(first.get('free_film_from'), '45')
console.log('PASS · 16 continuations, both account types, first-film downshift preserved')
