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

// 2. The Studio opens at the length the card promised, with this episode even without the server
const href = rules.atEpisodeLength('/studio?engine=h3max&duration=15&prompt=a%26b')
assert.equal(new URLSearchParams(href.split('?')[1]).get('duration'), '60')
assert.equal(new URLSearchParams(href.split('?')[1]).get('prompt'), 'a&b')
assert.equal(rules.atEpisodeLength('/library'), '/library')
const fallback = new URLSearchParams(rules.paidEpisodeFallback(film, episode, 'pt-BR').split('?')[1])
assert.deepEqual([fallback.get('duration'), fallback.get('language'), fallback.get('series_parent')], ['60', 'pt', film])
assert.ok(fallback.get('prompt').startsWith(episode.title) && fallback.get('prompt').includes('The lamp went out'))
ok('60 seconds in both paths, same text when the server is silent')

// 3. The receipt: paid film first, then the episode
const file = 'components/growth/SameFilmReceiptReturn.tsx'
const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
function receipt({ post, language = 'en', saved = true, enabled = true, bytes = true }) {
  store.clear()
  if (saved) rules.savePaidEpisode(owner, film, episode)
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
    '@/lib/videoDownload': { ehBlobDeVideo: () => true }, '@/lib/growth/voltaEpisodio2212': rules,
    '@/lib/proximoEpisodioCliente': { abrirProximoEpisodio: async p => { opened.push(p); p.navegar('/studio?engine=h3max&duration=15&prompt=x') },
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
  return { settle, find, opened, went, shown, poll: () => timers.filter(t => t.ms <= 15000).pop().fn(), html: el => renderToStaticMarkup(el) }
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
assert.match(flow.went[0], /^\/studio\?.*duration=60/)
ok('appears only after the paid film is delivered and opens the same episode at 60 seconds')

const none = receipt({ post: () => good, saved: false })
const plain = await none.settle()
assert.equal(none.find(plain), null)
assert.match(none.html(plain), /href="\/library"/)
for (const post of [() => ({ status: 503, body: {} }), () => ({ status: 404, body: {} })]) { const r = receipt({ post }); assert.equal(r.find(await r.settle()), null, 'Unconfirmed receipt') }
const off = receipt({ post: () => good, enabled: false })
assert.equal(off.find(await off.settle()), null)
const lost = receipt({ post: () => good, bytes: false })
assert.ok(lost.find(await lost.settle()), 'Paid, but the file failed: the episode is still there')
ok('no episode, unconfirmed or disabled receipt keeps today\'s screen; a paid download failure does not lose it')

for (const [language, title] of [['de', 'nächste Folge'], ['fr', 'prochain épisode'], ['es', 'próximo episodio'], ['pt', 'next episode']]) {
  const r = receipt({ post: () => good, language }); assert.ok(r.html(r.find(await r.settle())).includes(title), language)
}
ok('the languages this receipt already speaks')

// 4. The purchase keeps it, and only with the layout that showed it
const offer = fs.readFileSync('components/growth/SameFilmDownloadOffer.tsx', 'utf8').replaceAll('\r\n', '\n')
const buy = offer.slice(offer.indexOf('onBuy={() => {'))
assert.ok(buy.indexOf('savePaidEpisode(actor, film, episode && episodeTitle && episodeScript') > 0)
assert.ok(buy.indexOf('savePaidEpisode(') < buy.indexOf('checkout.launch('), 'Saved before leaving the page')
assert.doesNotMatch(offer.slice(offer.indexOf('const params = new'), offer.indexOf('return <DownloadUpsellCard')), /episodeScript/, 'The script never enters the checkout address')
ok('saved at the purchase, outside the checkout address')
console.log(`PASS · ${n}/6`)
