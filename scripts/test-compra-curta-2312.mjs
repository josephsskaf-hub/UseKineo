// The ready film's button opens payment in one tap: no extra page of ours, and the original link whenever anything fails.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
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
  await Promise.all(Array.from({ length: taps }, () => exports.openFilmCheckout(href)))
  return { went, posted, asked }
}
const good = { body: { url: '/api/stripe/checkout?tier=starter' } }
const checks = async edit => {
  const a = await tap({ answer: good, edit }), twice = await tap({ answer: good, taps: 2, edit }), bad = []
  for (const answer of ['down', 'slow', { ok: false, body: good.body }, { body: {} }, { body: { url: 'https://other.example/x' } }, { body: { url: '//other.example/x' } }, { body: { url: '/\\other.example' } }]) bad.push(await tap({ answer, edit }))
  const done = await tap({ answer: { body: { url: '/film-complete?intent=1' } }, accepts: false, edit })
  return [
    a.posted.join() === good.body.url && !a.went.length, a.asked.join() === href + '&respond=json', twice.posted.length === 1 && twice.asked.length === 1,
    bad.every(b => b.went.join() === href && !b.posted.length), done.went.join() === '/film-complete?intent=1',
  ]
}
assert.deepEqual(await checks(s => s), Array(5).fill(true))
let caught = 0
for (const [from, to] of [['if (opening === href) return\n', '\n'], ['if (response.ok) url', 'url'], ['/^\\/(?![/\\\\])/.test(url)', 'true'], ['if (!submitCheckout1012(url)) ', ''], ['} else window.location.assign(href)', '}']]) {
  assert.ok(read(LIB).includes(from), from); assert.ok((await checks(s => s.replace(from, to))).includes(false), 'mutant: ' + from); caught++
}

async function server(query, { paid = null, user = { id: 'u' }, intent = true, edit = s => s } = {}) {
  const exports = {}, rows = [], json = (b, o = {}) => ({ kind: 'json', body: b, status: o.status ?? 200, headers: new Map() })
  const mocks = { 'next/server': { NextResponse: { json, redirect: u => ({ kind: 'redirect', to: u.pathname + u.search, headers: new Map() }) } }, 'node:crypto': createRequire(import.meta.url)('node:crypto'),
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user }, error: null }) } }) },
    '@/lib/filmComplete/server': { filmCompleteAdmin: () => ({ from: () => ({ insert: async r => { rows.push(r); return {} } }) }), createFilmCompleteIntent: async () => intent && { id: 'i1', sourceVideoId: 'v', metadata: { paid_session_id: paid } } },
    '@/lib/growth/filmComplete': { filmCompleteRequestedTier: () => 'starter', FILM_COMPLETE_CAMPAIGN: 'c' } }
  vm.runInNewContext(js(edit(read(ROUTE))), { exports, URL, URLSearchParams, require: id => mocks[id] ?? {} })
  const nextUrl = new URL('https://www.usekineo.com' + href + query)
  return { ...await exports.GET({ nextUrl, url: nextUrl.href, headers: new Headers() }), rows }
}
const direct = await server('&respond=json'), plain = await server('')
assert.equal(direct.kind, 'json'); assert.equal(plain.kind, 'redirect'); assert.equal(direct.body.url, plain.to); assert.match(direct.body.url, /^\/api\/stripe\/checkout\?tier=starter&billing=monthly/); assert.equal(direct.rows.length, 1)
assert.equal((await server('&respond=json', { paid: 's' })).body.url, '/film-complete?intent=i1'); assert.equal((await server('', { paid: 's' })).to, '/film-complete?intent=i1')
assert.equal((await server('&respond=json', { user: null })).kind, 'redirect'); assert.equal((await server('&respond=json', { intent: null })).status, 404)
const card = read('components/FilmReadyFullVersionUpsell.tsx')
assert.match(card, /data-cta-primario="" onClick=\{event => \{[\s\S]{0,1000}openFilmCheckout\(primaryCheckout\)/); assert.match(card, /<a href=\{primaryCheckout\}/)
console.log(`ok · one tap from the ready film to payment · ${caught} mutants caught`)
