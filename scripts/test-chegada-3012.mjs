// Offline. Run from repository root with node scripts/test-chegada-3012.mjs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const next = require('next/server')
const { getMiddlewareMatchers } = require('next/dist/build/analysis/get-page-static-info')
const arrival = 'lib/growth/arrivalSeen.ts'
const host = 'www.usekineo.com'
const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'mock', KINEO_TRIAL_FINGERPRINT_SALT: ' synthetic ' }
const ua = 'Mozilla/5.0 Android Mobile'
const auth = () => ({ auth: { getUser: async () => ({ data: { user: null } }) } })
const headers = { host, 'user-agent': ua, 'sec-fetch-dest': 'document', accept: 'text/html', 'x-vercel-ip-country': 'br', 'x-forwarded-for': '192.0.2.7, 192.0.2.8' }
const fixtures = ['/', '/free-ai-shorts/cartoon', '/ai-video-generator/for/youtube', '/create/film']
const signal = '?utm_source=instagram'
const read = path => readFileSync(path, 'utf8').replaceAll('\r', '')

function server(over = {}, options = {}) {
  const calls = []
  const load = createOfflineLoader({
    source: (path, text) => over[path] ?? text,
    env: { ...env, ...options.env },
    mocks: { 'next/server': next, '@supabase/ssr': { createServerClient: auth },
      crypto: {}, 'node:crypto': {} },
    globals: {
      Headers, Response, Request, AbortSignal, setTimeout, clearTimeout,
      crypto: { subtle: crypto.subtle, randomUUID: () => '00000000-0000-4000-8000-000000000001' },
      fetch: async (url, init) => {
        calls.push({ url, init, row: JSON.parse(init.body) })
        return options.db ? options.db() : new Response(null, { status: 201 })
      },
    },
  })
  const { middleware, config } = load('middleware.ts')
  async function run(path = '/' + signal, changes = {}, method = 'GET') {
    const h = new Headers(headers)
    for (const [k, v] of Object.entries(changes)) v === null ? h.delete(k) : h.set(k, v)
    const request = new next.NextRequest('https://' + host + path, { method, headers: h })
    const work = []
    const start = calls.length
    const res = await middleware(request, { waitUntil: p => work.push(p) })
    const bytes = Buffer.concat([Buffer.from(JSON.stringify([res.status, res.statusText, [...res.headers]])), Buffer.from(await res.arrayBuffer())])
    const done = async () => {
      for (const p of work) await p
      return calls.slice(start).filter(c => c.row.name === 'arrival_seen')
    }
    return { bytes, work, done }
  }
  return { run, config, load }
}

// Execute the real React effect and the /api/events POST. Only storage, auth,
// browser plumbing and the network are doubles.
const inserted = []
const sink = createOfflineLoader({
  env, globals: { Headers, Response, Request, console },
  mocks: {
    'next/server': next, '@/lib/supabase/server': { createClient: auth },
    '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert: async row => { inserted.push(row); return {} } }) }) },
  },
})('app/api/events/route.ts')
async function post(name, metadata, path, h = headers) {
  const n = inserted.length
  const response = await sink.POST({ nextUrl: { hostname: host }, headers: new Headers(h), json: async () => ({ name, metadata, path }) })
  const result = await response.json()
  assert.equal(result.stored, name !== 'arrival_seen')
  assert.equal(inserted.length - n, Number(result.stored))
  return inserted[n]
}
async function landing(path, referrer) {
  let posted
  const location = new URL(path, 'https://' + host)
  const load = createOfflineLoader({
    globals: { window: { location }, document: { referrer }, navigator: { userAgent: ua, language: 'pt-BR' },
      sessionStorage: { getItem: () => null, setItem() {} } },
    mocks: {
      react: { useEffect: fn => fn() }, '@/lib/referral': { captureRefOnce() {} },
      '@/lib/analytics': { captureSourceOnce() {}, trackEvent: (name, meta) => { posted = post(name, meta, location.pathname) } },
    },
  })
  load('components/SourceCapture.tsx').default()
  assert.ok(posted)
  return posted
}

const cases = [
  ['?utm_source=%20ChatGPT.com%20', '', 'chatgpt.com'],
  ['', 'https://chatgpt.com/c/private?q=omit', 'chatgpt'],
  ['?utm_source=Instagram&utm_medium=SOCIAL&utm_campaign=Bio', '', 'instagram'],
  ['?utm_source=bing&msclkid=private-id', '', 'bing'],
  ['?msclkid=private-id', 'https://www.bing.com/search?q=private', 'bing.com'],
  ['?gclid=private-id', 'https://www.google.com.br/search?q=private', 'google'],
  ['', 'https://theresanaiforthat.com/ai/private/', 'taaft'],
  ['?utm_source=google', 'https://l.instagram.com/?q=omit', 'instagram'],
  ['?utm_source=chatgpt_business_agent&utm_campaign=kineo_chatgpt_business_agent', 'https://chatgpt.com/', 'chatgpt_business_agent'],
  ['?utm_source=homepage', 'https://www.usekineo.com/abc', null, false],
  ['?utm_source=nav-mobile&utm_medium=dm&utm_campaign=bio', 'https://youtu.be/private', 'youtube'],
  ['?fbclid=private-id', '', null],
]
const reference = []
for (const [search, referer, expected, seen = true] of cases) {
  const path = '/create/film' + search
  const visit = await landing(path, referer)
  assert.equal(visit.name, 'landing_session_started')
  assert.equal(visit.metadata.source, expected)
  reference.push({ path, referer, visit, seen })
}
await post('arrival_seen', {}, '/')

async function parity(s) {
  for (const { path, referer, visit, seen } of reference) {
    const result = await s.run(path, { referer })
    const sent = await result.done()
    assert.equal(sent.length, Number(seen), path)
    assert.equal(result.work.length, Number(seen), path)
    if (!seen) continue
    const [{ row, url, init }] = sent
    assert.equal(url, env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/events')
    assert.equal(init.method, 'POST')
    assert.match(row.metadata.ip_hash, /^[0-9a-f]{64}$/)
    assert.match(row.created_at, /^\d{4}-\d\d-\d\dT/)
    const { source, utm_medium, utm_campaign, ip_hash, country, device } = visit.metadata
    assert.deepEqual(row, { name: 'arrival_seen', path: visit.path, user_id: null, session_id: null,
      created_at: row.created_at, metadata: { source, utm_medium, utm_campaign, country, ip_hash, device } })
  }
}

async function filters(s) {
  const no = async (...args) => assert.equal((await (await s.run(...args)).done()).length, 0, JSON.stringify(args))
  for (const key of ['rsc', 'next-router-prefetch', 'next-router-segment-prefetch', 'x-middleware-prefetch', 'next-router-state-tree', 'x-nextjs-data']) await no(undefined, { [key]: '1' })
  for (const key of ['purpose', 'sec-purpose', 'x-purpose', 'x-moz']) await no(undefined, { [key]: 'prefetch' })
  await no(undefined, { 'sec-purpose': 'prefetch;prerender' })
  await no(undefined, { accept: 'text/x-component, text/html' })
  await no(undefined, { 'sec-fetch-dest': null, accept: '*/*' })
  await no(undefined, { 'sec-fetch-dest': 'iframe' })
  await no(undefined, { 'sec-fetch-dest': 'empty' })
  for (const method of ['HEAD', 'POST']) await no(undefined, {}, method)
  for (const path of ['/api/events', '/api', '/_next/static/foo', '/admin', '/library/x', '/widget/embed', '/a/abc', '/robots.txt', '/sitemap.xml', '/a.js', '/foto.png', '/go/private', '/start', '/foo%3Fsecret']) await no(path + signal)
  for (const path of ['/', '/free-ai-shorts/cartoon', '/?utm_source=home_card', '/?utm_source=sticky_cta', '/?utm_source=usekineo.com', '/?utm_source=chatgpt_business_agent', '/?gclid=%20', '/?utm_campaign=bio', '/?utm_source=person%40example.com', '/?utm_source=john-doe', '/?utm_source=private.instagram.com', '/?utm_source=551199999999', '/' + signal + '&_rsc=x']) await no(path)
  for (const referer of ['https://usekineo.com/', 'https://shortsforgeai.com/', 'https://192.0.2.7/', 'https://[2001:db8::1]/', 'https://accounts.google.com/', 'https://checkout.stripe.com/', 'invalid']) await no('/', { referer })
  for (const bot of ['Googlebot', 'curl', null, ...s.load('lib/seo/aiFetchLog').AI_FETCHERS.map(f => f.bot)]) await no(undefined, { 'user-agent': bot })
  await no(undefined, { host: 'qa.invalid' })
}

const call = 'recordArrival(request, event, hostname)'
const baseline = server({ 'middleware.ts': read('middleware.ts').replace(call, '') })
async function responseProof(s) {
  for (const path of fixtures) {
    for (const changes of [{}, { 'user-agent': 'Googlebot' }, { 'sec-fetch-dest': null, 'user-agent': 'Mozilla/5.0 Desktop' }]) {
      const input = path + signal + '&fbclid=fake-private'
      const before = await baseline.run(input, changes)
      const after = await s.run(input, changes)
      assert.deepEqual(after.bytes, before.bytes)
      assert.equal((await after.done()).length, changes['user-agent'] === 'Googlebot' ? 0 : 1)
    }
  }
}
async function failure(over) {
  for (const db of [() => { throw new Error('offline') }, () => new Response(null, { status: 503 })]) {
    const result = await server(over, { db }).run()
    assert.deepEqual(result.bytes, (await baseline.run()).bytes)
    await assert.doesNotReject(result.done)
    assert.equal((await result.done()).length, 1)
  }
}
// Same SQL window and aggregates as the document. Substitute only the
// data source, timestamp arithmetic and local date for in-memory SQLite.
function checkPairs() {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const sql = read('scripts/test-support/chegada-3012.sql').split('), sequencia AS (')[1].split('ORDER BY dia, chegadas DESC, origem;')[0]
    .replace("(created_at AT TIME ZONE 'America/Sao_Paulo')::date", '1')
    .replace("interval '2 minutes'", '120')
  const data = [
    [0, 'a'], [1, 'a'], [2, 'a', 'visit'], [3, 'a', 'visit'], // only the last arrival pairs
    [0, 'b'], [120, 'b', 'visit'], [0, 'c'], [121, 'c', 'visit'],
    [0, null], [1, null, 'visit'], [0, 'd'], [1, 'd', 'visit', '/other'],
    [0, 'e'], [1, 'e', 'internal'], [999, 'f'], [1001, 'f', 'visit'],
    [1000, 'g'], [1001, 'g', 'visit'],
  ]
  const bindings = data.flatMap(([time, h, type, path = '/'], i) =>
    [i, type ? 'landing_session_started' : 'arrival_seen', time, path, 1000, h, type ? 'different' : 'test', Number(type === 'internal')])
  const rows = db.prepare('WITH eventos(id,name,created_at,path,fim,h,origem,interno) AS (VALUES ' +
    data.map(() => '(?,?,?,?,?,?,?,?)').join(',') + '), sequencia AS (' + sql).all(...bindings)
  db.close()
  assert.deepEqual(rows.map(row => ({ ...row })), [{ dia: 1, origem: 'test', chegadas: 7,
    hashes_distintos: 5, visitas_pareadas: 3, sem_hash: 1, com_hash_sem_visita: 3 }])
}
checkPairs()
const real = server()
const matchers = getMiddlewareMatchers(real.config.matcher, {})
for (const path of fixtures) assert.ok(matchers.some(m => new RegExp(m.regexp).test(path)), path)
await filters(real)
await parity(real)
await responseProof(real)
await failure({})
const blocked = Promise.withResolvers()
const pending = await server({}, { db: () => blocked.promise }).run()
assert.deepEqual(pending.bytes, (await baseline.run()).bytes)
assert.equal(pending.work.length, 1)
blocked.resolve()
assert.equal((await pending.done()).length, 1)

for (const key of ['fbclid', 'gclid', 'msclkid', 'gbraid', 'wbraid']) {
  const [{ row }] = await (await real.run('/?' + key + '=PRIVATE&utm_source=user%40example.com&utm_medium=private&utm_campaign=private&text=private', {
    'x-vercel-ip-country': 'XX', 'x-forwarded-for': null, 'x-real-ip': '2001:db8::1', 'user-agent': 'Mozilla Desktop',
  })).done()
  assert.equal(row.metadata.country, null)
  assert.equal(row.metadata.device, 'desktop')
  assert.equal(row.metadata.source, null)
  assert.equal(row.metadata.utm_medium, null)
  assert.equal(row.metadata.utm_campaign, null)
  assert.doesNotMatch(JSON.stringify(row), /private|example|2001:|\?/i)
  assert.equal(row.metadata.ip_hash, (await post('landing_session_started', {}, '/', { 'x-real-ip': '2001:db8::1' })).metadata.ip_hash)
}

const mutants = [
  ['medium livre', '...origin, country:', "...origin, utm_medium: nextUrl.searchParams.get('utm_medium'), country:", parity],
  ['campanha livre', '...origin, country:', "...origin, utm_campaign: nextUrl.searchParams.get('utm_campaign'), country:", parity],
  ['prefetch', 'isDeclaredPrefetch(headers)', 'false', filters],
  ['RSC', "headers.has('rsc')", 'false', filters],
  ['bot', 'isLikelyBot(ua)', 'false', filters],
  ['IA', 'classifyAiFetcher(ua)', 'false', filters],
  ['origem', '!landing.source &&', 'false &&', filters],
  ['elegibilidade', '!shouldRecordLandingSession(pathname)', 'false', filters],
  ['precedência', 'referrerHost ?? utm', 'utm ?? referrerHost', parity],
  ['query', 'path: nextUrl.pathname', 'path: nextUrl.search', parity],
  ['IP', 'await hashIp(clientIp(headers), sha256Hex)', 'clientIp(headers)', parity],
  ['duplicado', 'event.waitUntil(work()', 'event.waitUntil(work()); event.waitUntil(work()', parity],
  ['resposta', call, call + "; request.headers.set('vary','cookie')", responseProof, 'middleware.ts'],
  ['banco', 'work().catch(() => undefined)', 'work()', failure],
]
for (const [name, from, to, proof, file = arrival] of mutants) {
  const original = read(file)
  assert.equal(original.split(from).length, 2, name)
  const changed = { [file]: original.replace(from, to) }
  await assert.rejects(() => proof === failure ? failure(changed) : proof(server(changed)), { code: 'ERR_ASSERTION' }, name)
}
console.log('CHEGADA-3012 OK:', fixtures.length, 'rotas,', cases.length, 'origens,', mutants.length, 'mutantes detectados. Sem rede.')
