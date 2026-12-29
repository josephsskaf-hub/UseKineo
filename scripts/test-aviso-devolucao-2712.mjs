// UI real, sessão sintética. Nenhum cliente de rede, banco ou pagamento é importado.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const rendererPath = require.resolve('react-test-renderer')
const rendererRequire = createRequire(rendererPath)
const { create, act } = require(rendererPath)
const React = rendererRequire('react')
const jsx = rendererRequire('react/jsx-runtime')
const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')

const owner = '00888888-aaaa-4888-8999-111111111111'
const other = '00888888-aaaa-4888-8999-222222222222'
const A = '00777777-bbbb-4888-8999-333333333333'
const B = '00777777-bbbb-4888-8999-444444444444'
const C = '00777777-bbbb-4888-8999-555555555555'
const receipts = { refunds: [{ videoId: B, credits: 17 }, { videoId: A, credits: 3 }] }
const film = { ownerId: owner, videoId: A }
const balance = { ownerId: owner, balance: true }
const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
const browser = new EventTarget()
const requests = []
const mockFetch = (url, options) => new Promise((resolve, reject) => {
  // Mesmo depois de abortar, uma resposta pode estar em trânsito.
  requests.push({ url, options, resolve, reject })
})
const imports = new Map([['react', React], ['react/jsx-runtime', jsx]])
function load(file) {
  const { outputText } = ts.transpileModule(source(file), { fileName: file, compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
  } })
  const result = {}
  const localRequire = name => {
    assert.ok(imports.has(name), 'Dependência fora da simulação local ' + name)
    return imports.get(name)
  }
  new Function('exports', 'require', 'fetch', 'document', 'window', outputText)(result, localRequire, mockFetch, page, browser)
  return result
}
const actor = load('components/AccountActorContext.ts')
let language = 'en'
imports.set('@/components/AccountActorContext', actor)
imports.set('@/components/Maestro2912', { useMensagem: (_tipo, ativa) => ativa === true })
imports.set('@/components/InterfaceLanguage', { useInterfaceLanguage(mode) {
  assert.equal(mode, 'avisos')
  return language
} })
function component(enabled) {
  imports.set('@/lib/qualityRefunds2712', { QUALITY_REFUNDS_2712: enabled })
  return load('components/billing/QualityRefundNotice2712.tsx').default
}
const Off = component(false)
const On = component(true)
let tree
async function render(Component, props, session) {
  const node = React.createElement(actor.AccountActorContext.Provider, { value: session }, React.createElement(Component, props))
  await act(async () => { if (tree) tree.update(node); else tree = create(node) })
}
const blank = () => assert.equal(tree.toJSON(), null, 'Um comprovante ausente ou inválido não gera aviso')
const notice = () => tree.root.findByProps({ role: 'status' })
const message = () => notice().children[0]
const last = () => requests.at(-1)
async function answer(request, data = receipts, ok = true) {
  await act(async () => { request.resolve({ ok, json: async () => data }) })
}
async function start(props = film, session = owner) {
  const count = requests.length
  await render(On, props, session)
  blank()
  assert.equal(requests.length, count + 1)
  const request = last()
  assert.equal(request.url, '/api/quality-refunds')
  assert.equal(request.options.method, 'GET')
  assert.equal(request.options.credentials, 'same-origin')
  assert.equal(request.options.cache, 'no-store')
  assert.equal(request.options.headers['X-Kineo-Owner'], session)
  assert.equal(request.options.headers['X-Kineo-Film'], props.balance ? undefined : props.videoId.toLowerCase())
  assert.equal(request.options.signal.aborted, false)
  return request
}

for (const props of [film, balance]) {
  await render(Off, props, owner)
  blank()
  for (const session of [undefined, null, other]) {
    await render(On, props, session)
    blank()
  }
}
for (const bad of ['', null, undefined, 'bad-id']) {
  await render(On, { ...film, videoId: bad }, owner)
  blank()
  await render(On, { ...balance, ownerId: bad }, bad)
  blank()
}
assert.equal(requests.length, 0, 'Chave desligada, sessão divergente ou ID inválido não fazem GET')

await answer(await start())
assert.equal(message(), "This one didn't come out right, so we gave your 3 credits back.")
assert.equal(tree.root.findAllByType('a').length, 0)
await answer(await start({ ...film, videoId: C }))
blank()
await answer(await start(balance))
assert.equal(message(), "This one didn't come out right, so we gave your 17 credits back.")
assert.equal(tree.root.findByType('a').props.href, '/library?v=' + B)

const labels = { en: 'View film', es: 'Ver vídeo', de: 'Film ansehen', fr: 'Voir le film', it: 'Guarda il film',
  ru: 'Смотреть фильм', he: 'לצפייה בסרט', nl: 'Film bekijken', pl: 'Obejrzyj film' }
const before = requests.length
for (const [locale, expected] of Object.entries(labels)) {
  language = locale
  await render(On, balance, owner)
  assert.equal(tree.root.findByType('a').children.join(''), expected)
  assert.equal(notice().props.dir, locale === 'he' ? 'rtl' : 'ltr')
  assert.match(message(), /17/)
  if (locale !== 'en') assert.doesNotMatch(message(), /didn't come out/)
}
assert.equal(requests.length, before, 'Trocar o idioma preserva a leitura já confirmada')
language = 'en'
await render(On, balance, null)
blank()
const stale = await start(balance)
await render(On, balance, other)
assert.ok(stale.options.signal.aborted)
const second = await start({ ...balance, ownerId: other }, other)
await answer(second, { refunds: [{ videoId: C, credits: 1 }] })
await answer(stale)
assert.equal(message(), "This one didn't come out right, so we gave your 1 credit back.")
assert.equal(tree.root.findByType('a').props.href, '/library?v=' + C)
const oldFilm = await start()
const newFilm = await start({ ...film, videoId: B })
assert.ok(oldFilm.options.signal.aborted)
await answer(newFilm)
await answer(oldFilm)
assert.match(message(), /17 credits/)

for (const malformed of [
  null, {}, { refunds: [] }, { refunds: 'bad' }, { refunds: [null] },
  { refunds: [{ videoId: 'bad-id', credits: 8 }] },
  { refunds: [{ videoId: A, credits: 7 }, { videoId: A, credits: 8 }] },
  ...[0, -1, '17', null, 3.25, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map(credits => ({ refunds: [{ videoId: A, credits }] })),
]) {
  await render(On, balance, null)
  await answer(await start(balance), malformed)
  blank()
}
await answer(await start(), receipts, false)
blank()
const failed = await start(balance)
await act(async () => { failed.reject(new Error('offline')) })
blank()
await act(async () => { page.visibilityState = 'hidden'; page.dispatchEvent(new Event('visibilitychange')) })
blank()
assert.equal(last(), failed)
await act(async () => { page.visibilityState = 'visible'; page.dispatchEvent(new Event('visibilitychange')) })
assert.notEqual(last(), failed)
await answer(last())
assert.match(message(), /17 credits/)
const pending = await start()
await act(async () => { tree.unmount() })
assert.ok(pending.options.signal.aborted)
await answer(pending)
assert.equal(tree.toJSON(), null)

// A prova da lógica acima não substitui o vínculo às superfícies privadas.
for (const [path, binding] of [
  ['app/(dashboard)/generate/GenerateClient.tsx', /<QualityRefundNotice2712\s+ownerId=\{initialUserId\}\s+videoId=\{publicVideoId\}/],
  ['app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx', /<QualityRefundNotice2712\s+ownerId=\{actor\}\s+videoId=\{film\.id\}/],
  ['components/library/LibraryCinema0912.tsx', /<QualityRefundNotice2712\s+ownerId=\{ownerId\}\s+videoId=\{activeFilm\.id\}/],
  ['app/(dashboard)/account/page.tsx', /<AccountClient\s+ownerId=\{user\.id\}/],
  ['components/AccountPanel.tsx', /<QualityRefundNotice2712\s+ownerId=\{openedBy\}\s+balance\b/],
]) assert.match(source(path), binding, path)
assert.equal(source('app/(dashboard)/account/AccountClient.tsx').match(/<QualityRefundNotice2712\s+ownerId=\{ownerId\}\s+balance\b/g)?.length, 2)
console.log('OK aviso privado de devolução por qualidade, filme, saldo, idiomas e troca de sessão')
