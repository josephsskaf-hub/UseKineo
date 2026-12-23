// VOLTA-EPISODIO-2212: after paying, the person finds the same episode the card showed. Offline, no render, no charge.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const owner = '11111111-2222-4333-8444-555555555555', other = '99999999-8888-4777-8666-555555555555'
const film = 'a0000000-0000-4000-8000-00000000000a', film2 = 'b0000000-0000-4000-8000-00000000000b'
const session = 'cs_test_AAAAAAAAAAAAAAAAAAAAaaaa', SUPA = 'https://fixture.supabase.co'
const episode = { title: 'The Night the Sea Answered', script: 'HOOK: The lamp went out at two. '.repeat(20).trim() }
const store = new Map()
const sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) }
const product = createOfflineLoader({ globals: { sessionStorage } })
const rules = product('lib/growth/voltaEpisodio2212.ts')
let n = 0
const ok = text => { n++; console.log('ok · ' + text) }

// 1. Kept for the same account and film, for two hours, and never in an address
rules.savePaidEpisode(owner, film, episode, 1000)
assert.deepEqual({ ...rules.readPaidEpisode(owner, film, 2000) }, episode)
assert.equal(rules.readPaidEpisode(other, film, 2000), null)
assert.equal(rules.readPaidEpisode(owner, film2, 2000), null)
assert.equal(rules.readPaidEpisode(owner, film, 1000 + 2 * 3600 * 1000 + 1), null)
assert.equal(rules.readPaidEpisode(owner, film, 500), null)
rules.savePaidEpisode(owner, film, null)
assert.equal(rules.readPaidEpisode(owner, film), null, 'A purchase without the episode clears the previous one')
store.set('kineo:paid-next-episode:1', '{broken')
assert.equal(rules.readPaidEpisode(owner, film), null)
ok('kept per account and film, two hours, cleared by a purchase without it')

// 2. The Studio receives the whole written episode, word for word, as the card promised
const read = href => new URLSearchParams(href.slice('/studio?'.length))
const promised = q => [q.get('engine'), q.get('duration'), q.get('script_mode'), q.get('prompt')]
const checked = read(rules.withPaidEpisode('/studio?engine=h3max&duration=15&script_mode=ai&language=fr&look=anime&prompt=summary', episode))
assert.deepEqual(promised(checked), ['seedance', '60', 'verbatim', episode.script])
assert.deepEqual([checked.get('language'), checked.get('look')], ['fr', 'anime'], 'Language and look still come from the film')
const saved = read(rules.paidEpisodeHref(film, episode, 'pt-BR'))
assert.deepEqual(promised(saved), ['seedance', '60', 'verbatim', episode.script])
assert.deepEqual([saved.get('language'), saved.get('series_parent')], ['pt', film])
for (const letter of ['a', 'é', '海', '🎬']) {
  const fits = letter.repeat(1500 / letter.length), over = fits + '.'
  assert.equal(read(rules.paidEpisodeHref(film, { title: 't', script: fits }, 'en')).get('prompt'), fits, '1500 travels whole')
  assert.equal(rules.paidEpisodeHref(film, { title: 't', script: over }, 'en'), null, '1501 is never cut')
}
ok('whole script, word for word, Standard, 60 seconds; 1500 fits and 1501 is never cut')

// 3. The receipt: paid film first, then the episode
const file = 'components/growth/SameFilmReceiptReturn.tsx'
const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
function receipt({ post, language = 'en', saved = true, enabled = true, bytes = true, story = episode, answer = '/studio?engine=h3max&duration=15&prompt=x', video = true }) {
  store.clear()
  if (saved) rules.savePaidEpisode(owner, film, story)
  let i = 0, call = 0
  const state = [], effects = [], timers = [], opened = [], went = [], shown = []
  const hooks = {
    useState(v) { const k = i++; if (!(k in state)) state[k] = v; return [state[k], x => { state[k] = typeof x === 'function' ? x(state[k]) : x }] },
    useEffect(fn, deps) { const k = i++; if (state[k]?.deps.every((d, j) => Object.is(d, deps[j]))) return; state[k]?.cleanup?.(); state[k] = { deps }; effects.push(() => { state[k].cleanup = fn() }) },
  }
  class LocalUrl extends URL { static createObjectURL() { return 'blob:local' } static revokeObjectURL() {} }
  const imports = { react: hooks, 'react/jsx-runtime': jsx, 'next/link': { __esModule: true, default: ({ children, ...p }) => React.createElement('a', p, children) },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => language },
    '@/lib/supabase/client': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: owner } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } }) },
    '@/lib/videoDownload': { ehBlobDeVideo: () => video }, '@/lib/growth/voltaEpisodio2212': rules,
    '@/lib/proximoEpisodioCliente': { abrirProximoEpisodio: async p => { opened.push(p); if (answer) p.navegar(answer); return answer },
      useProximoEpisodioEmVoo: () => null, useProximoEpisodioVisto: (surface, count) => { shown.push([surface, count]) } } }
  const exports = {}
  vm.runInNewContext(compiled, { exports, URL: LocalUrl, URLSearchParams, AbortController, Date, JSON, sessionStorage,
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: SUPA } }, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length }, clearTimeout() {},
    window: { location: { assign: to => went.push(to) } }, document: { body: { appendChild() {} }, createElement: () => ({ click() {}, remove() {} }) },
    fetch: async url => url === '/api/compose/clean-copy' ? (r => ({ status: r.status, json: async () => r.body }))(post(++call))
      : bytes ? { ok: true, blob: async () => ({ size: 4, type: 'video/mp4' }) } : { ok: false },
    require: id => { assert.ok(Object.hasOwn(imports, id), 'Unexpected import ' + id); return imports[id] } })
  const paint = () => { i = 0; const el = exports.default({ owner, video: film, session, enabled }); for (const e of effects.splice(0)) e(); return el }
  const settle = async () => { for (let k = 0; k < 4; k++) { paint(); await new Promise(r => setImmediate(r)) } return paint() }
  const find = node => !node || typeof node !== 'object' ? null : Array.isArray(node) ? node.map(find).find(Boolean) ?? null
    : node.props?.['data-paid-episode'] !== undefined ? node : find(node.props?.children)
  return { settle, find, opened, went, shown, limit: () => timers.find(t => t.ms === 120000).fn(), retry: el => { const b = [el.props.children.props.children].flat(9).find(c => c?.type === 'button'); b.props.onClick() }, poll: () => timers.filter(t => t.ms <= 15000).pop().fn(), html: el => renderToStaticMarkup(el) }
}
const good = { status: 200, body: { video_id: film, url: SUPA + '/storage/v1/object/sign/copias-limpas/' + owner + '/' + film + '.mp4?token=x' } }
const wait = status => ({ status: 202, body: { status, retry_after_ms: 1000 } })

const flow = receipt({ post: k => k === 1 ? wait('awaiting_payment') : k === 2 ? wait('pending') : good })
assert.equal(flow.find(await flow.settle()), null, 'Not before the payment is confirmed')
flow.poll(); assert.equal(flow.find(await flow.settle()), null, 'Not while the paid film is still being prepared')
flow.poll(); const card = flow.find(await flow.settle())
assert.ok(card && flow.html(card).includes(episode.title))
assert.deepEqual(flow.shown.at(-1), ['receipt_return', 1])
assert.doesNotMatch(flow.html(card), /lamp went out/, 'Only the title is on screen')
card.props.children.find(c => c.type === 'button').props.onClick()
assert.deepEqual([flow.opened[0].videoId, flow.opened[0].episodio.script, flow.opened[0].surface], [film, episode.script, 'receipt_return'])
assert.equal(flow.opened[0].somenteEsteEpisodio, true)
assert.deepEqual(promised(read(flow.went[0])), ['seedance', '60', 'verbatim', episode.script])
ok('appears only after the paid film is delivered and opens the same episode at 60 seconds')

const none = receipt({ post: () => good, saved: false })
const plain = await none.settle()
assert.equal(none.find(plain), null)
assert.match(none.html(plain), /href="\/library"/)
for (const post of [() => ({ status: 503, body: {} }), () => ({ status: 404, body: {} })]) { const r = receipt({ post }); assert.equal(r.find(await r.settle()), null, 'Unconfirmed receipt') }
const off = receipt({ post: () => good, enabled: false })
assert.equal(off.find(await off.settle()), null)
for (const broken of [{ bytes: false }, { video: false }, { post: () => ({ status: 200, body: { ...good.body, video_id: film2 } }) },
  { post: () => ({ status: 200, body: { video_id: film, url: SUPA + '/storage/v1/object/sign/copias-limpas/' + other + '/' + film + '.mp4?token=x' } }) }]) {
  const r = receipt({ post: () => good, ...broken }); assert.equal(r.find(await r.settle()), null, 'No clean copy of this film for this account, no episode')
}
const late = receipt({ post: () => wait('pending') }); await late.settle()
late.limit(); assert.equal(late.find(await late.settle()), null, 'Paid but timed out: only the check button')
let up = false
const again = receipt({ post: () => up ? good : { status: 503, body: {} } })
assert.equal(again.find(await again.settle()), null)
up = true; again.retry(await again.settle()); assert.ok(again.find(await again.settle()), 'The retry that delivers brings it back')
again.retry(await again.settle()); up = false
ok('no episode without the delivered copy: unconfirmed, disabled, broken file, other film or account, timeout; a retry that delivers shows it')

const no = receipt({ post: () => good, answer: '' })
no.find(await no.settle()).props.children.find(c => c.type === 'button').props.onClick(); const review = no.find(await no.settle())
assert.equal(no.went.length, 0, 'A refused episode never opens another one')
const long = receipt({ post: () => good, story: { title: 'Long', script: 'Word '.repeat(400) + 'THE ENDING' } })
long.find(await long.settle()).props.children.find(c => c.type === 'button').props.onClick()
assert.match(long.html(long.find(await long.settle())), /THE ENDING/); assert.deepEqual([long.opened.length, long.went.length], [0, 0])
assert.match(no.html(review), /lamp went out/); assert.match(no.html(review), /href="\/studio\/create"/)
assert.doesNotMatch(no.html(review), /<button/)
ok('refused by the server: the saved script for review and a plain way out')

for (const [language, title] of [['de', 'nächste Folge'], ['fr', 'prochain épisode'], ['es', 'próximo episodio'], ['pt', 'próximo episódio'], ['pt-BR', 'próximo episódio'], ['ja', 'next episode']]) {
  const r = receipt({ post: () => good, language }); assert.ok(r.html(r.find(await r.settle())).includes(title), language)
}
ok('the languages this receipt already speaks')

// 4. The opener itself: only this episode, never a substitute
const client = ts.transpileModule(fs.readFileSync('lib/proximoEpisodioCliente.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
async function open(reply, only = true) {
  const went = [], events = [], exports = {}
  const link = product('lib/proximoEpisodioLink.ts')
  vm.runInNewContext(client, { exports, URL, AbortSignal, window: {}, fetch: async () => { if (!reply) throw Error('network'); return { ok: reply.status === 200, status: reply.status, json: async () => reply.body } },
    require: id => id === 'react' ? {} : id === '@/lib/analytics' ? { trackEvent: (name, data) => events.push([name, data]) } : id === '@/lib/proximoEpisodioLink' ? link
      : { EPISODE_CREDIT_ENABLED: false, forgetEpisodeChoice() {}, rememberEpisodeChoice() {} } })
  const result = await exports.abrirProximoEpisodio({ surface: 'receipt_return', videoId: film, fallbackHref: '/studio?saved=1', episodio: episode, somenteEsteEpisodio: only, navegar: to => went.push(to) })
  return [result, went, events.at(-1)[1].via]
}
const server = extra => ({ status: 200, body: { studioHref: '/studio?server=1', usedEpisode: true, episodeOffTopic: false, ...extra } })
assert.deepEqual(await open(server()), ['/studio?server=1', ['/studio?server=1'], 'server'])
for (const refused of [server({ usedEpisode: false }), server({ episodeOffTopic: true }), server({ studioHref: undefined }), server({ studioHref: 'https://elsewhere.example' }), { status: 404 }, { status: 422 }]) assert.deepEqual(await open(refused), ['', [], 'refused'])
for (const silent of [null, { status: 503 }]) assert.deepEqual(await open(silent), ['/studio?saved=1', ['/studio?saved=1'], 'fallback'])
assert.deepEqual(await open(server({ usedEpisode: false }), false), ['/studio?server=1', ['/studio?server=1'], 'server'], 'The other screens keep their behaviour')
ok('the opener refuses a substitute, uses the saved text only when the server is silent, and leaves other screens as they were')

// 5. The purchase keeps it, and only with the layout that showed it
const offer = fs.readFileSync('components/growth/SameFilmDownloadOffer.tsx', 'utf8').replaceAll('\r\n', '\n')
const buy = offer.slice(offer.indexOf('onBuy={() => {'))
assert.ok(buy.indexOf('savePaidEpisode(actor, film, episode && episodeTitle && episodeScript') > 0)
assert.ok(buy.indexOf('savePaidEpisode(') < buy.indexOf('checkout.launch('), 'Saved before leaving the page')
assert.doesNotMatch(offer.slice(offer.indexOf('const params = new'), offer.indexOf('return <DownloadUpsellCard')), /episodeScript/, 'The script never enters the checkout address')
ok('saved at the purchase, outside the checkout address')
console.log(`PASS · ${n}/8`)
