// The ready film's button opens payment in one tap. A failed save never navigates.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ts = createRequire(import.meta.url)('typescript'), read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const js = s => ts.transpileModule(s, { compilerOptions: { module: 1, target: 9, esModuleInterop: true } }).outputText
const LIB = 'lib/growth/openFilmCheckout2312.ts', ROUTE = 'app/api/film-complete/checkout/route.ts', href = '/api/film-complete/checkout?v=film&surface=film_ready'

async function tap({ answer, taps = 1, accepts = true, edit = s => s } = {}) {
  const went = [], posted = [], asked = [], exports = {}
  const window = { setTimeout: (f, ms) => ms > 5000 && answer === 'slow' ? setImmediate(f) : 0, clearTimeout() {}, location: { assign: u => went.push(u) } }
  const fetch = async (u, { signal }) => {
    asked.push(u)
    if (answer === 'down') throw new Error('down')
    if (answer === 'slow') return new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('abort'))))
    return { ok: answer.ok !== false, json: async () => answer.body }
  }
  vm.runInNewContext(js(edit(read(LIB))), { exports, window, fetch, AbortController, require: () => ({ submitCheckout1012: u => { posted.push(u); return accepts } }) })
  const [result] = await Promise.all(Array.from({ length: taps }, () => exports.openFilmCheckout(href)))
  return { went, posted, asked, result }
}
// Two choices in a row, answered in the opposite order: only the last one opens payment.
async function change(edit = s => s) {
  const posted = [], went = [], waiting = [], exports = {}
  const window = { setTimeout: () => 0, clearTimeout() {}, location: { assign: u => went.push(u) } }
  const fetch = u => new Promise(ok => waiting.push(() => ok({ ok: true, json: async () => ({ url: '/api/stripe/checkout?credits=' + /credits=(\d+)/.exec(u)[1] }) })))
  vm.runInNewContext(js(edit(read(LIB))), { exports, window, fetch, AbortController, require: () => ({ submitCheckout1012: u => { posted.push(u); return true } }) })
  const both = [exports.openFilmCheckout('/api/billing/x?credits=60'), exports.openFilmCheckout('/api/billing/x?credits=350')]
  waiting[1](); await new Promise(r => setImmediate(r)); waiting[0](); await Promise.all(both)
  return posted.join() === '/api/stripe/checkout?credits=350' && !went.length
}
assert.equal(await change(), true); assert.equal(await change(s => s.replace('if (mine !== latest) return', 'if (false) return')), false)
const good = { body: { url: '/api/stripe/checkout?tier=starter' } }
const checks = async edit => {
  const a = await tap({ answer: good, edit }), twice = await tap({ answer: good, taps: 2, edit }), bad = []
  for (const answer of ['down', 'slow', { ok: false, body: good.body }, { body: {} }, { body: { url: 'https://other.example/x' } }, { body: { url: '//other.example/x' } }, { body: { url: '/\\other.example' } }]) bad.push(await tap({ answer, edit }))
  const done = await tap({ answer: { body: { url: '/film-complete?intent=1' } }, accepts: false, edit })
  return [
    a.posted.join() === good.body.url && !a.went.length, a.asked.join() === href + '&respond=json', twice.posted.length === 1 && twice.asked.length === 1,
    bad.every(b => b.result === 'failed' && !b.went.length && !b.posted.length), done.went.join() === '/film-complete?intent=1',
  ]
}
assert.deepEqual(await checks(s => s), Array(5).fill(true))
let caught = 0
for (const [from, to] of [['if (opening === href) return\n', '\n'], ['if (response.ok) url', 'url'], ["typeof url === 'string' && url.startsWith('/api/stripe/checkout?')", 'true'], ['!submitCheckout1012(url, dismissed)', 'true'], ["return 'failed'", 'return window.location.assign(href)']]) {
  assert.ok(read(LIB).includes(from), from); assert.ok((await checks(s => s.replace(from, to))).includes(false), 'mutant: ' + from); caught++
}

const consent = createOfflineLoader()('lib/consent.ts')
async function server(query, { paid = null, user = { id: 'u' }, intent = true, edit = s => s, headers = {} } = {}) {
  const exports = {}, rows = [], json = (b, o = {}) => ({ kind: 'json', body: b, status: o.status ?? 200, headers: new Map() })
  const mocks = { 'next/server': { NextResponse: { json, redirect: u => ({ kind: 'redirect', to: u.pathname + u.search, headers: new Map() }) } }, 'node:crypto': createRequire(import.meta.url)('node:crypto'),
    '@/lib/consent': consent,
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user }, error: null }) } }) },
    '@/lib/filmComplete/server': { canCheckoutFilm: order => !order.metadata.paid_session_id, filmCompleteAdmin: () => ({ from: () => ({ insert: async r => { rows.push(r); return {} } }) }), createFilmCompleteIntent: async () => intent && { id: 'i1', sourceVideoId: 'v', metadata: { paid_session_id: paid } } },
    '@/lib/growth/filmComplete': { filmCompleteRequestedTier: () => 'starter', FILM_COMPLETE_CAMPAIGN: 'c', FILM_COMPLETE_UUID: /^film$/ } }
  vm.runInNewContext(js(edit(read(ROUTE))), { exports, URL, URLSearchParams, require: id => mocks[id] ?? {} })
  const nextUrl = new URL('https://www.usekineo.com' + href + query)
  return { ...await exports.GET({ nextUrl, url: nextUrl.href, headers: new Headers(headers) }), rows }
}
const direct = await server('&respond=json'), plain = await server('')
assert.equal(direct.kind, 'json'); assert.equal(plain.kind, 'redirect'); assert.equal(direct.body.url, plain.to); assert.match(direct.body.url, /^\/api\/stripe\/checkout\?tier=starter&billing=monthly/); assert.equal(direct.rows.length, 1)
for (const headers of [{ 'sec-gpc': '1' }, { cookie: 'kineo_consent=v1.denied' }]) {
  const privateTap = await server('&respond=json', { headers })
  assert.equal(privateTap.body.url, plain.to)
  assert.equal(privateTap.rows.length, 0)
}
assert.equal((await server('&respond=json', { paid: 's' })).body.url, '/film-complete?intent=i1'); assert.equal((await server('', { paid: 's' })).to, '/film-complete?intent=i1')
const expired = await server('&respond=json', { user: null })
assert.equal(expired.kind, 'json'); assert.equal(expired.status, 401)
assert.equal(expired.body.url, (await server('', { user: null })).to)
assert.equal((await server('&respond=json', { intent: null })).status, 404)
const card = read('components/FilmReadyFullVersionUpsell.tsx')
assert.equal((await server('', {intent:null,headers:{'sec-fetch-mode':'navigate'}})).to,'/film-complete')
assert.match(card, /data-cta-primario="" onClick=\{event => \{[\s\S]{0,1500}openFilmCheckout\(primaryCheckout\)/); assert.match(card, /<a href=\{primaryCheckout\}/)
console.log(`ok · one tap from the ready film to payment · ${caught} mutants caught`)
