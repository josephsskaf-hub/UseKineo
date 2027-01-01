import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as jsx from 'react/jsx-runtime'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const settings = load('lib/growth/homeScriptEntry0312.ts')
const { filmEntry } = load('lib/create/publicEditor.ts')
const component = fs.readFileSync('components/home/HomeIdeaBox.tsx', 'utf8')
assert.equal(settings.HOME_SCRIPT_ENTRY_0312, false)
const from = '?utm_source=chatgpt.com&utm_id=a&utm_source_platform=chatgpt&prompt=private&redirect=https://invalid.test'
const href = settings.homeScriptEditorHref(from)
const destination = new URL(href, 'https://example.invalid')
assert.equal(destination.pathname, '/create/film')
assert.equal(destination.searchParams.get('utm_source_platform'), 'chatgpt')
assert.equal(destination.searchParams.get('utm_id'), 'a')
assert.equal(destination.searchParams.get('utm_source'), 'chatgpt.com')
assert.equal(destination.searchParams.has('prompt') || destination.searchParams.has('redirect'), false)
assert.equal(filmEntry(Object.fromEntries(destination.searchParams), true, false).verbatim, true)

function render({ enabled, signedIn, text = '', publicFilm = true, source = component, edition = false, cartoon = false }) {
  const calls = [], effects = [], state = []
  let observed, visibilityChanged, stateIndex = 0
  const document = { visibilityState: 'hidden', addEventListener: (_, fn) => { visibilityChanged = fn }, removeEventListener() {} }
  const Observer = class {
    constructor(callback) { observed = callback }
    observe() {}
    disconnect() {}
  }
  const fakeReact = {
    useState(initial) {
      const n = stateIndex++
      if (!(n in state)) state[n] = n === 0 ? text : typeof initial === 'function' ? initial() : initial
      return [state[n], v => { state[n] = v }]
    },
    useRef: initial => ({ current: initial ?? {} }), useEffect: fn => effects.push(fn), useLayoutEffect: fn => effects.push(fn),
  }
  const modules = {
    'react/jsx-runtime': jsx, react: fakeReact,
    '@/lib/create/useTextoPublico': { useCampoDaAba: () => [false, () => {}] },
    '@/components/seo/ScriptEntry': { useScriptEntry: () => ({}) },
    '@/lib/siteNovoContext': { useSiteNovoActive: () => edition },
    '@/lib/create/cartoonWorld': { CARTOON_WORLDS: [] },
    '@/lib/kidsCartoon/cartoonReturnDraft': {},
    '@/lib/kidsCartoon/kidsCartoon': {},
    '@/components/siteNovo/SalviaOpening': { default: () => null },
    '@/lib/create/homeFilmIdea': {},
    '@/lib/create/ideiaDaAba2512': { ideiaDaAba: () => null, guardarIdeiaDaAba: () => {} }, // IDEIA-DA-ABA-2512: sem ideia guardada nesta aba
    '@/lib/analyzeLimits': {},
    '@/lib/growth/homeScriptEntry0312': { ...settings, HOME_SCRIPT_ENTRY_0312: enabled },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useInterfaceLanguage: () => 'en' },
    '@/lib/analytics': { trackClosedEvent: (...args) => calls.push(args), trackEvent: (...args) => calls.push(args) },
    '@/lib/home/twoDoorsShowcase': {
      SHOWCASE_FILMS: [], showcaseEditorHref: () => publicFilm ? '/create/film?intent_campaign=home_card' : '/studio', SHOWCASE_FREE_FILM_LINE: '',
    },
  }
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const exports = {}
  vm.runInNewContext(js, { exports, require: id => { assert.ok(id in modules, id); return modules[id] }, IntersectionObserver: Observer, document, window: { location: { search: from }, IntersectionObserver: Observer }, URLSearchParams })
  const props = { signedIn, ...(edition ? { openingOwner: null, stage: { active: { kind: cartoon ? 'cartoon' : 'film' } } } : {}) }
  const tree = exports.default(props)
  function link(node) {
    if (Array.isArray(node)) return node.map(link).find(Boolean)
    if (!node?.props) return null
    return node.props['data-home-script-entry'] !== undefined ? node : link(node.props.controls ?? node.props.children)
  }
  const initialLink = link(tree)
  initialLink?.props.onClick()
  effects.forEach(fn => fn())
  stateIndex = 0
  return { initialLink, link: link(exports.default(props)), calls, view(ratio, visible) { document.visibilityState = visible ? 'visible' : 'hidden'; observed?.([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]); visibilityChanged?.() } }
}

function check(source) {
  for (const enabled of [true, false]) {
    for (const signedIn of [true, false]) for (const edition of [false,true]) {
      const page = render({ enabled, signedIn, source, edition })
      assert.equal(Boolean(page.link), enabled && !signedIn)
      assert.equal(page.calls.length, 0)
      page.view(1, false)
      page.view(0.1, true)
      assert.equal(page.calls.length, 0)
      page.view(0.8, true)
      page.view(1, true)
      assert.equal(page.calls.length, signedIn ? 0 : 1)
      if (!signedIn) assert.equal(page.calls[0][1].variant, enabled ? 'script_link' : 'control')
      if (page.link) {
        assert.equal(page.initialLink.props.href, undefined)
        assert.equal(page.initialLink.props['aria-disabled'], true)
        assert.equal(page.link.props.href, href)
        page.link.props.onClick()
        assert.equal(page.calls[1][0], 'home_script_entry_clicked')
      }
    }
  }
  assert.ok(!render({ source, enabled: true, signedIn: false, text: 'work already begun' }).link)
  assert.ok(!render({ source, enabled: true, signedIn: false, publicFilm: false }).link)
  const cartoonPage = render({ source, enabled: true, signedIn: false, edition: true, cartoon: true })
  cartoonPage.view(1, true)
  assert.ok(!cartoonPage.link)
  assert.equal(cartoonPage.calls.length, 0)
}
check(component)
for (const [target, mutant] of [
  ['!signedIn && HOME_SCRIPT_ENTRY_0312', 'HOME_SCRIPT_ENTRY_0312'],
  ['scriptEntry && !idea', 'scriptEntry'],
  ['entry.intersectionRatio >= 0.5', 'true'],
  ["document.visibilityState !== 'visible'", 'false'],
  ['if (exposureRecorded.current || !visible', 'if (!visible'],
  ['useState<string | null>(null)', "useState(() => homeScriptEditorHref(''))"],
  ['href={scriptHref ?? undefined}', 'href="/create/film"'],
  ["&& showcaseEditorHref('film', false).startsWith('/create/film?')", ''],
]) {
  assert.ok(component.includes(target), target)
  assert.throws(() => check(component.replace(target, mutant)), assert.AssertionError)
}
console.log('PASS · control/treatment, account, draft, availability, visible impression, click, Film input and attribution · 8 mutants')
