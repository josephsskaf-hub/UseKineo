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
let tab = new Map()
let state = [], effects = [], updates = [], opened
const webStorage = get => ({
  get length() { return get().size },
  key: index => [...get().keys()][index] ?? null,
  getItem: key => get().get(key) ?? null,
  setItem: (key, value) => get().set(key, value),
  removeItem: key => get().delete(key),
})
const jsx = (type, props) => ({ type, props })
const browser = { location: { href: '', origin: 'https://example.invalid', search: '' }, sessionStorage: webStorage(() => tab) }
let liberarPrevia = true
const mockedLoad = createOfflineLoader({
  mocks: {
    '@/components/Maestro2912': { useMensagem: (tipo, ativa) => tipo === 'previa' && ativa && liberarPrevia },
    react: { useState: initial => [state.length ? state.shift() : initial, value => updates.push(value)], useEffect: effect => effects.push(effect), useCallback: fn => fn },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/link': 'a',
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
    '@/lib/analytics': { trackEvent: () => {} },
    '@/lib/growth/openFilmCheckout2312': { openFilmCheckout: href => { opened = href } },
    '@/components/PreviewPricingStrip': () => null
  },
  globals: {
    window: browser, crypto: globalThis.crypto,
    localStorage: webStorage(() => storage), sessionStorage: webStorage(() => tab),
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
const params = Object.fromEntries(toParams(previewUrl))
assert.equal(episode.origemDoEpisodioNaPagina({ ...params, series_parent: [parent, parent] }), null)
const owner = 'account-a'
const A = { ...record, parent }
const B = { ...record, previewId: '33333333-2222-4333-8444-555555555555', parent: '33333333-90ab-cdef-1234-123456789abc', script: 'Different second episode.' }

function openPricing(item) {
  state = [item.idea, false, null, 1, item, 'pronto', false]
  const screen = show({ initialIdea: item.idea, from: 'generate', parentVideoId: item.parent, ownerId: owner })
  find(screen, 'scene-preview-to-film').props.onClick()
  assert.equal(toParams(browser.location.href).get('preview'), item.previewId)
  assert.equal(toParams(browser.location.href).has('prompt'), false)
  state = [{ ...item, ownerId: owner, show: true, qa: false, price: 'test', films: 1, go: '/checkout-test' }]
  return find(strip({ surface: 'pricing' }), 'region-preview-pricing-cta').props.onClick
}
function resume(account) {
  effects = []; updates = []; state = []
  banner({ ownerId: account })
  effects.forEach(fn => fn())
  state = [updates.at(-1) ?? null]
  const screen = banner({ ownerId: account })
  const links = node => !node || typeof node !== 'object' ? [] :
    [node.props?.href, ...[node.props?.children ?? []].flat(Infinity).flatMap(links)].filter(Boolean)
  return links(screen)[0]
}
for (const order of [[A,B],[B,A]]) {
  for (const paymentOrder of [[0,1],[1,0]]) {
    storage.clear()
    const tabs = [new Map(), new Map()]
    const buttons = order.map((item,i) => { tab = tabs[i]; return openPricing(item) })
    for (const i of paymentOrder) { tab = tabs[i]; buttons[i]() }
    for (const [i,item] of order.entries()) {
      tab = tabs[i]
      liberarPrevia = false
      assert.equal(resume(owner), undefined, 'a prévia aguarda sem consumir o roteiro')
      liberarPrevia = true
      const query = toParams(resume(owner))
      assert.deepEqual([query.get('prompt'),query.get('series_parent'),query.get('script_mode')], [item.script,item.parent,'verbatim'])
      assert.equal(query.has('autoanalyze'),false)
      assert.equal(resume('account-b'),undefined)
      state = [{ ...item, ownerId: owner, t: Date.now() }]
      assert.equal(banner({ ownerId: 'account-b' }),null,'prior state flashed before effect')
    }
  }
}
storage.clear(); tab.clear()
for (const parentVideoId of [undefined,parent]) {
  storage.set(key, JSON.stringify({...record,parentVideoId,t:Date.now()}))
  for (const id of [owner,'account-b','']) assert.equal(resume(id),undefined)
}
storage.set(key, JSON.stringify({...record,ownerId:owner,parentVideoId:parent,t:Date.now()}))
assert.equal(toParams(resume(owner)).get('series_parent'),parent)
assert.equal(resume('account-b'),undefined)
const card = load('@/lib/growth/cardEntryResumeDraft')
const paid = { prompt: A.script, quality:'cinematic_ai', duration:15, mode:'cinematic_ai', engine:'seedance', at:Date.now() }
const raw = card.serializeCardEntryDraft({...paid,ownerId:owner})
assert.equal(card.readCardEntryDraft(raw,Date.now(),owner,true).prompt,A.script)
assert.equal(card.readCardEntryDraft(raw,Date.now(),'account-b'),null)
assert.equal(card.readCardEntryDraft(card.serializeCardEntryDraft(paid),Date.now(),owner,true),null)
console.log('Two preview orders × two checkout orders, both Studio links, account switch before effects, legacy drafts and single-film owner passed.')

const host = 'https://storage.example.invalid'
const scene = { image: host + '/storage/v1/object/public/sample/fixture.jpg', text: 'fixture', label: 'fixture' }
const rows = [B,A].map(item => ({user_id:owner,name:'scene_preview_shown',metadata:{...item,reservation:item.previewId,scenes:[scene]}}))
let authenticated = owner, profileFailure = false
const db = {from(table) {
  const filters = []
  const query = {
    select() { return query },
    eq(k,v) { filters.push([k,v]); return query },
    order() { return query },
    async maybeSingle() { assert.equal(table,'profiles'); return profileFailure ? { data: null, error: {} } : {data:{trial_status:'region_paid_only',plan:'free'}} },
    async limit(n) {
      assert.equal(table,'events')
      return {data:rows.filter(r => filters.every(([k,v]) => (k === 'metadata->>reservation' ? r.metadata.reservation : r[k]) === v)).slice(0,n)}
    }
  }
  return query
}}
const get = createOfflineLoader({env:{NEXT_PUBLIC_SUPABASE_URL:host,SUPABASE_SERVICE_ROLE_KEY:'offline-fixture'},mocks:{
  'next/server': {NextResponse:{json:x=>x,redirect:url=>url}},
  '@supabase/supabase-js':{createClient:()=>db},
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:authenticated ? {id:authenticated} : null}})}})},
  '@/lib/serverEvents':{writeServerEvent:async()=>{}},
  '@/lib/recreate/access':{releaseVisible:()=>false},
  '@/lib/stripe/regiaoFilme199Checkout':{},
}})('./app/api/scene-preview/pricing-strip/route.ts').GET
async function lookup(id) {
  const url = new URL('/api/scene-preview/pricing-strip?surface=preview_limit','https://example.invalid')
  if (id) url.searchParams.set('preview',id)
  return get({nextUrl:url,url:url.href})
}
for (const item of [A,B]) {
  const view = await lookup(item.previewId)
  assert.deepEqual([view.ownerId,view.previewId,view.script],[owner,item.previewId,item.script])
}
// O botão Starter, a rota intermediária e a referência de retorno usada pela tela de sucesso.
const editor = mockedLoad('@/lib/create/editorAttemptClient')
const receipts = mockedLoad('@/lib/create/libraryFilmDraft')
const { linkEditorAttempt } = load('@/lib/create/editorAttempt')
const origin = browser.location.origin
const route = href => get({ nextUrl: new URL(href, origin), url: new URL(href, origin).href })
tab = new Map()
const returns = []
for (const item of [A, B]) {
  openPricing(item)
  state = [await lookup(item.previewId)]
  const button = find(strip({ surface: 'pricing' }), 'region-preview-pricing-cta').props
  opened = null
  button.onClick({ preventDefault() {}, currentTarget: { getAttribute: key => key === 'href' ? button.href : null } })
  const checkout = new URL((await route(opened + '&respond=json')).url, origin)
  assert.equal((await route(opened)).href, checkout.href)
  assert.equal(checkout.pathname, '/api/stripe/checkout')
  assert.equal(checkout.searchParams.get('tier'), 'starter')
  assert.ok(!checkout.href.includes(item.previewId) && !checkout.searchParams.has('prompt'))
  const urls = { success_url: origin + '/checkout/success?success=true', cancel_url: origin + '/checkout/cancelled?tier=starter&billing=monthly' }
  linkEditorAttempt(checkout.searchParams, 'starter', 'monthly', origin, urls)
  returns.push([item, toParams(urls.success_url)])
}
for (const [item, query] of returns) {
  assert.equal(editor.purchasedEditorHref(query, 'another'), null)
  const href = editor.purchasedEditorHref(query, owner)
  assert.equal(href, '/create/film?checkout_return=' + item.previewId)
  const restored = receipts.takeLibraryFilmDraft(owner, toParams(href).get('checkout_return'))
  assert.deepEqual([restored.text, restored.verbatim, restored.origem.episodioDe], [item.script, true, item.parent])
  assert.equal(editor.purchasedEditorHref(query, owner), null)
}
assert.equal((await lookup('bad')).show,false)
const go = (await lookup(A.previewId)).go
authenticated = null
const login = await route(go)
assert.equal(login.pathname, '/login')
assert.equal((await route(go + '&respond=json')).url, login.pathname + login.search)
assert.equal(login.searchParams.get('reason'), 'checkout')
assert.equal(login.searchParams.get('redirect'), '/pricing?from=scene_preview&preview=' + A.previewId)
assert.equal((await lookup(A.previewId)).show, false)
authenticated = owner
profileFailure = true
const retry = await route(go)
assert.equal(retry.pathname, '/pricing')
assert.equal((await route(go + '&respond=json')).url, retry.pathname + retry.search)
assert.equal(retry.searchParams.get('from'), 'scene_preview')
assert.equal(retry.searchParams.get('preview'), A.previewId)
assert.match(retry.searchParams.get('checkout_error'), /read your account/)
profileFailure = false
assert.equal((await lookup(retry.searchParams.get('preview'))).script, A.script)
authenticated = 'account-b'
assert.equal((await lookup(A.previewId)).show,false)
console.log('Authenticated GET returned each selected reservation, refused a foreign account and an invalid selector; database and events simulated.')
