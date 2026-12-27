import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const file = 'components/video/FilmReadyNotice1112.tsx'
const source = readFileSync(file, 'utf8')
const editor = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8')
const caixa = readFileSync('components/create/CaixaNovaDoFilme.tsx', 'utf8')
const beacon = readFileSync('components/video/useReadyBeacon.ts', 'utf8')
const css = readFileSync('components/video/film-ready-notice-1112.css', 'utf8')

function realm(sourceText = source) {
  const cells = []
  const effects = []
  const listeners = new Map()
  let next = 0
  let effectsQueue = []
  let permissions = 0
  const document = {
    hidden: false,
    addEventListener(type, fn) { listeners.set(type, fn) },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) },
  }
  const exports = {}
  const React = {
    useRef(initial) { const id = next++; return cells[id] ??= { current: initial } },
    useState(initial) { const id = next++; if (!(id in cells)) cells[id] = initial; return [cells[id], value => { cells[id] = value }] },
    useEffect(fn, deps) {
      const id = next++
      if (!effects[id] || deps.some((v, i) => v !== effects[id].deps[i])) effectsQueue.push(() => {
        effects[id]?.cleanup?.()
        effects[id] = { deps, cleanup: fn() }
      })
    },
  }
  const node = (type, props) => ({ type, props })
  let signals = 0
  const modules = {
    '@/lib/filmReadySignal1312': { signalFilmReady: () => { signals++ } },
    '@/lib/inscricaoDoAviso2712': { inscreverAviso2712: async () => true }, // AVISO-DE-PRONTO-2712 — provado em test-aviso-de-pronto-2712
    react: React, 'react/jsx-runtime': { jsx: node, jsxs: node },
    '@/components/InterfaceLanguage': {}, '@/lib/analytics': {}, './film-ready-notice-1112.css': {},
  }
  runInNewContext(ts.transpileModule(sourceText, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  }}).outputText, { exports, document,
    Notification: { permission: 'default', requestPermission: async () => { permissions++; return 'granted' } },
    require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name] },
  })
  function render(fn) {
    next = 0
    const result = fn()
    const queue = effectsQueue
    effectsQueue = []
    queue.forEach(run => run())
    return result
  }
  return { document, exports, render, signalCount: () => signals, visible() { document.hidden = false; listeners.get('visibilitychange')?.() }, permissionCount: () => permissions }
}

function revealControls(moduleSource) {
  const env = realm(moduleSource)
  const hook = env.exports.useFilmReadyReveal
  const render = patch => env.render(() => hook({ actor: 'A', attempt: '1', processing: false, readyKey: null, active: true, ...patch }))
  render({ readyKey: 'old' })
  assert.equal(render({ readyKey: 'old' }).visible, false, 'history must not pop a notice')
  const historySignals = env.signalCount()
  assert.equal(render({ processing: true }).visible, false)
  env.document.hidden = true
  assert.equal(render({ readyKey: 'new' }).visible, false)
  assert.equal(render({ readyKey: 'new' }).visible, false, 'hidden tab must wait for visibility')
  const hiddenSignals = env.signalCount()
  env.visible()
  const ready = render({ readyKey: 'new' })
  assert.equal(ready.visible, true)
  ready.close()
  assert.equal(render({ readyKey: 'new' }).visible, false, 'dismiss is durable for the same result')
  render({ processing: true, attempt: '2' })
  render({ actor: 'B', attempt: '2', readyKey: 'newer' })
  assert.equal(render({ actor: 'B', attempt: '2', readyKey: 'newer' }).visible, false, 'never reveal another actor’s attempt')
  render({ processing: true, attempt: '3' })
  render({ attempt: '3', active: false })
  render({ attempt: '3', readyKey: 'failed' })
  assert.equal(render({ attempt: '3', readyKey: 'failed' }).visible, false, 'a failed attempt cannot reopen the notice')

  render({ processing: true, attempt: '4' })
  render({ actor: 'B', processing: true, attempt: '4' })
  render({ actor: 'B', attempt: '4', readyKey: 'late-A' })
  const late = render({ actor: 'B', attempt: '4', readyKey: 'late-A' })
  assert.equal(late.visible, false, 'an in-flight attempt keeps its first actor')
  assert.equal(late.canSignal, false, 'the late result must not reach the browser beacon either')
  const lateSignals = env.signalCount()
  render({ actor: 'B', processing: true, attempt: '5' })
  render({ actor: 'B', attempt: '5', readyKey: 'new-B' })
  assert.equal(render({ actor: 'B', attempt: '5', readyKey: 'new-B' }).visible, true, 'a fresh attempt can belong to the new actor')
  assert.equal(render({ actor: 'B', attempt: '5', readyKey: 'new-B' }).canSignal, true)
  assert.equal(historySignals, 0, 'history must not notify another tab')
  assert.equal(hiddenSignals, 1, 'notify a visible sister tab even when hidden')
  assert.equal(lateSignals, 1, 'never broadcast a stale, failed or cross-actor attempt')
  assert.equal(env.signalCount(), 2, 'one new signal per new render')
}

function permissions(moduleSource) {
  const env = realm(moduleSource)
  const render = () => env.render(env.exports.useFilmReadyPermission)
  render()
  const before = render()
  before.requestOnGenerate()
  assert.equal(env.permissionCount(), 0, 'only opted in browser may request permission')
  before.option.props.children[0].props.onChange({currentTarget:{checked:true}})
  assert.equal(env.permissionCount(), 0, 'toggling the checkbox never asks the browser')
  render().requestOnGenerate()
  assert.equal(env.permissionCount(), 1)
}
revealControls(source)
permissions(source)
assert.match(editor, /filmReadyReveal\.visible && finalVideoUrl && publicVideoId && <FilmReadyNotice/)
assert.match(editor, /useReadyBeacon\(filmReadyReveal\.canSignal,/)
assert.match(editor, /onDownload=\{event => \{ void handleDownload\(event\) \}\}/)
assert.match(editor, /event\?\.currentTarget === optionsGenerateBtnRef\.current\) filmReadyPermission\.requestOnGenerate\(\)/)
assert.match(caixa, /if \(!c\.visitor\) filmReadyPermission\.requestOnGenerate\(\)/)
assert.match(beacon, /Notification\.permission === 'granted'/)
assert.match(beacon, /const removeBadge = badgeFavicon \? addReadyFavicon/)
assert.match(css, /min-height:48px/)
assert.throws(() => revealControls(source.replace('pending.current?.attempt !== attempt', 'false')), /failed attempt cannot reopen/)
assert.throws(() => revealControls(source.replaceAll('if (document.hidden) return', 'if (false) return').replace('if (!document.hidden) { reveal(); return }', '{ reveal(); return }')), /hidden tab/)
assert.throws(() => permissions(source.replace('!optedIn || ', '')), /only opted in/)
assert.throws(() => revealControls(source.replace('if (firstActor && firstActor !== actor) return', '').replace('if (!firstActor) owners.set(attempt, actor)', 'owners.set(attempt, actor)')), /keeps its first actor/)
assert.throws(() => revealControls(source.replace('signalFilmReady()', 'void 0')), /sister tab/)
console.log('PASS · ready transition, background, deduplication, in-flight actor isolation, click-only permission · 5/5 mutants')
