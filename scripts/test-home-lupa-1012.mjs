import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const detailFile = 'components/siteNovo/OpeningDetail.tsx'
const openingFile = 'components/siteNovo/SalviaOpening.tsx'
const sourceText = file => source(file).replaceAll('\r\n', '\n')

function eventTarget(props = {}) {
  const handlers = new Map()
  return {
    ...props,
    addEventListener(name, callback) { handlers.set(name, callback) },
    removeEventListener(name) { handlers.delete(name) },
    emit(name, args) { handlers.get(name)?.(args) },
  }
}

function runEffect(file, text, refs, globals) {
  const effects = []
  const module = { exports: {} }
  const react = {
    useRef(value) { return { current: refs.length ? refs.shift() : value } },
    useState(value) { return [value, () => {}] },
    useEffect(effect) { effects.push(effect) },
  }
  const localRequire = name => {
    if (name === 'react') return react
    if (name === 'react/jsx-runtime') return require(name)
    if (name === '@/lib/analytics') return { trackEvent() {} }
    if (name === '@/components/InterfaceLanguage') return { UiLabel: React.Fragment }
    if (name === '@/components/home/HomePluginEntry') return { HomePluginOpening: () => null }
    if (name === './OpeningDetail' || name === '@/components/LiveStatsBadge') return () => null
    throw new Error('Unexpected import: ' + name)
  }
  const code = ts.transpileModule(text, { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  } }).outputText
  vm.runInNewContext(code, { module, exports: module.exports, require: localRequire, ...globals }, { filename: file })
  return props => {
    module.exports.default(props)
    return effects.map(effect => effect())
  }
}

const openingMocks = {
  'components/InterfaceLanguage.tsx': { UiLabel: React.Fragment },
  'components/LiveStatsBadge.tsx': { __esModule: true, default: () => null },
  'components/home/HomePluginEntry.tsx': { HomePluginOpening: () => null },
  'lib/analytics.ts': { trackEvent() {} },
}

function verifyMarkup(opening, detail) {
  const load = offlineModules({ mocks: openingMocks, replacements: { [openingFile]: opening, [detailFile]: detail } })
  const html = renderToStaticMarkup(React.createElement(load(openingFile).default, { idea: '', box: React.createRef() }))
  assert.equal((html.match(/<video\b/g) ?? []).length, 1, 'single video')
  assert.doesNotMatch(html, /edition-detail-(layer|marker|panel)/, 'decorative zoom stays out of the opening')
  assert.doesNotMatch(html, /data-ready/, 'SSR starts hidden')
}

function verifyDetail(text) {
  const calls = []
  let blocked = false
  let objectPosition = 'center'
  const frame = { width: 390, height: 780, top: 64, left: 0, bottom: 844 }
  const player = eventTarget({ readyState: 1, videoWidth: 0, videoHeight: 604, currentTime: 0, paused: true, getBoundingClientRect: () => frame })
  const layer = {
    dataset: {},
    style: { setProperty() {} },
    parentElement: eventTarget({ querySelector: () => ({ getBoundingClientRect: () => ({ top: 480 }) }) }),
    getBoundingClientRect: () => frame,
  }
  const marker = { style: {} }
  const panel = { clientWidth: 105, width: 512, height: 384, getContext: () => ({
    drawImage(_video, ...values) {
      if (blocked) throw new DOMException('frame unavailable', 'InvalidStateError')
      calls.push(values)
    },
  }) }
  const [cleanup] = runEffect(detailFile, text, [layer, marker, panel], {
    window: eventTarget(), document: { hidden: false }, getComputedStyle: () => ({ objectPosition }),
    DOMException,
  })({ video: { current: player } })
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), false, 'first frame required')
  player.readyState = 2
  player.emit('loadeddata')
  assert.equal(calls.length, 0, 'zero video must not draw')
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), false, 'zero video stays hidden')
  player.videoWidth = 1080
  panel.clientWidth = 0
  player.emit('loadeddata')
  assert.equal(calls.length, 0, 'zero panel must not draw')
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), false, 'zero panel stays hidden')
  panel.clientWidth = 105
  blocked = true
  player.emit('loadeddata')
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), false, 'failed draw stays hidden')
  blocked = false
  player.emit('loadeddata')
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), true, 'first successful draw reveals the panel')
  assert.ok(calls.at(-1).every(Number.isFinite), 'CSS keyword uses a finite crop')
  objectPosition = '55% 50%'
  player.emit('loadeddata')
  assert.notEqual(calls.at(-1)[0], calls.at(-2)[0], 'respects explicit CSS percentage')
  player.readyState = 0
  player.emit('emptied')
  assert.equal(Object.hasOwn(layer.dataset, 'ready'), false, 'empty video hides previous frame')
  cleanup()
}

function verifyPlayback(text, reduced) {
  let observe
  const player = { closest: () => null, paused: true, play() { this.paused = false; return Promise.resolve() }, pause() { this.paused = true } }
  const globals = {
    window: eventTarget(reduced === null ? {} : { matchMedia: () => eventTarget({ matches: reduced }) }),
    navigator: {},
    document: eventTarget({ hidden: false }),
    ...(reduced === null ? {} : { IntersectionObserver: class {
      constructor(onChange) { observe = visible => onChange([{ isIntersecting: visible, intersectionRatio: visible ? 1 : 0 }]) }
      observe() {}
      disconnect() {}
    } }),
  }
  const [, cleanup] = runEffect(openingFile, text, [player], globals)({ idea: '' })
  if (reduced !== null) {
    observe(true)
    assert.equal(player.paused, reduced, 'honors reduced motion on entry')
    observe(false)
    assert.equal(player.paused, true, 'pauses when offscreen')
  } else {
    assert.equal(player.paused, true, 'no browser APIs means manual playback')
  }
  cleanup?.()
}

const opening = sourceText(openingFile)
const detail = sourceText(detailFile)
verifyMarkup(opening, detail)
verifyDetail(detail)
for (const reduced of [false, true, null]) verifyPlayback(opening, reduced)

const mutate = (text, from, to) => {
  assert.ok(text.includes(from), 'mutant must change real source')
  return text.replace(from, to)
}
assert.throws(() => verifyMarkup(mutate(opening, '<div className="edition-screen-shade" aria-hidden="true" />', '<div className="edition-screen-shade" aria-hidden="true" /><video />'), detail), /single video/)
assert.throws(() => verifyDetail(mutate(detail, 'hasArea(width, height, frame.width', 'hasArea(height, frame.width')), /zero video must not draw/)
assert.throws(() => verifyDetail(mutate(detail, 'frame.height, panelWidth, panel.width', 'frame.height, panel.width')), /zero panel must not draw/)
assert.throws(() => verifyDetail(mutate(detail, 'Number.isFinite(cssX) ? cssX : 50', 'cssX')), /CSS keyword uses a finite crop/)
assert.throws(() => verifyPlayback(mutate(opening, 'if (visible && !preview?.open && !document.hidden', 'if (!document.hidden'), false), /pauses when offscreen/)
console.log('PASS home lupa · SSR, primeiro quadro, dimensões, fallback, liberação e pausa · 5/5 mutantes')
