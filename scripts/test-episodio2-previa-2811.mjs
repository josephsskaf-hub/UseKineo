import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const preview = load('@/lib/previaDoEpisodio')
const episode = load('@/lib/proximoEpisodioLink')
const parent = '12345678-90ab-cdef-1234-123456789abc'
const toParams = href => new URL(href, 'https://example.test').searchParams
const input = { prompt: 'The lighthouse keeper follows the second signal.', engine: 'seedance', duration: '15', language: 'en' }
const first = toParams(episode.linkDoProximoEpisodio({ ...input, parentVideoId: parent }))
const previewUrl = preview.previaPath({ ...input, parentVideoId: episode.filmeDeOrigemDoLink(first) })
assert.equal(episode.filmeDeOrigemDoLink(toParams(previewUrl)), parent, 'episode 2 lost its source film entering preview')
const draft = { t: 1, idea: input.prompt, script: 'An approved script.', language: 'en', parentVideoId: parent }
assert.equal(episode.filmeDeOrigemDoLink(toParams(preview.previaResumeStudioHref(draft))), parent)
assert.equal(toParams(preview.previaResumeStudioHref(draft)).get('prompt'), draft.script)
for (const invalid of ['', 'unrelated', parent + '&autoanalyze=1']) {
  assert.equal(preview.previaPath({ ...input, parentVideoId: invalid }), preview.previaPath(input))
  assert.equal(toParams(preview.previaResumeStudioHref({ ...draft, parentVideoId: invalid })).has('series'), false)
}
assert.equal(episode.filmeDeOrigemDoLink(toParams('/studio?series_parent=' + parent)), null)
assert.equal(toParams(previewUrl).has('autoanalyze'), false)
console.log('Episode 2: preview entry, approved script, Studio return, negative contexts and manual generation passed.')

const ts = (await import('typescript')).default
const storage = new Map()
let state = []
const jsx = (type, props) => ({ type, props })
const browser = { location: { href: '' } }
const mockedLoad = createOfflineLoader({
  mocks: {
    react: { useState: initial => [state.length ? state.shift() : initial, () => {}], useEffect: () => {}, useCallback: fn => fn },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/link': 'a',
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
    '@/lib/analytics': { trackEvent: () => {} },
    '@/components/PreviewPricingStrip': () => null
  },
  globals: {
    window: browser,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    fetch: async url => { assert.equal(url, '/api/scene-preview/cta'); return { ok: true } }
  },
  source: (file, src) => file.endsWith('.tsx') ? ts.transpileModule(src, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText : src
})
function find(node, testId) {
  if (!node || typeof node !== 'object') return undefined
  if (node.props?.['data-testid'] === testId) return node
  const children = Array.isArray(node) ? node : [node.props?.children]
  return children.map(child => find(child, testId)).find(Boolean)
}
const show = mockedLoad('./app/(dashboard)/studio/previa/ScenePreviewClient.tsx').default
const strip = mockedLoad('./components/PreviewPricingStrip.tsx').default
const banner = mockedLoad('./components/ScenePreviewResumeBanner.tsx').default
const key = load('@/lib/scenePreview').PREVIA_RESUME_STORAGE_KEY
const previewId = '11111111-2222-4333-8444-555555555555'
const record = { idea: draft.idea, script: draft.script, language: 'en', previewId, scenes: [] }
const readSaved = () => JSON.parse(storage.get(key))
const priceClick = data => {
  state = [{ ...data, show: true, qa: false, price: 'test', films: 1, go: '/checkout-test' }]
  find(strip({ surface: 'pricing' }), 'region-preview-pricing-cta').props.onClick()
}
const params = Object.fromEntries(toParams(previewUrl))
assert.equal(episode.origemDoEpisodioNaPagina({ ...params, series_parent: [parent, parent] }), null)
state = [draft.idea, false, null, 1, record, 'pronto', false]
const screen = show({ initialIdea: draft.idea, from: 'generate', parentVideoId: episode.origemDoEpisodioNaPagina(params), ownerId: 'account-a' })
find(screen, 'scene-preview-to-film').props.onClick()
assert.equal(readSaved().parentVideoId, parent)
assert.equal(readSaved().ownerId, 'account-a')
priceClick(record)
assert.equal(readSaved().parentVideoId, parent, 'matching pricing preview lost the source')
state = [readSaved()]
assert.equal(banner({ ownerId: 'account-b' }), null, 'source from another account was offered')
state = [readSaved()]
assert.ok(banner({ ownerId: 'account-a' }))
priceClick({ ...record, previewId: '33333333-2222-4333-8444-555555555555' })
assert.equal(readSaved().parentVideoId, undefined, 'different preview inherited the previous episode')
console.log('Real preview, pricing and resume components passed matching, mismatched and cross-account cases.')
