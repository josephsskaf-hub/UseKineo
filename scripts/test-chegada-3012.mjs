// Offline. Run from repository root with node scripts/test-chegada-3012.mjs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { gzipSync } from 'node:zlib'
import ts from 'typescript'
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
const fixtures = ['/', '/free-ai-shorts/cartoon', '/ai-video-generator/for/youtube-shorts', '/create/film', '/signup', '/ai-video-generator/for/urdu']
const signal = '?utm_source=instagram'
const read = path => readFileSync(path, 'utf8').replaceAll('\r', '')

// 30/12/2026 · origin/main 32e6872e9 · 38 arquivos locais. Mesma emissão
// JS em qualquer checkout (LF, UTF-8, sem tipos, comentários ou dependências npm).
const baseBytes = 136612
function middlewareGraph(source = read) {
  const modules = new Map()
  function visit(file) {
    if (modules.has(file)) return
    const code = file.endsWith('.json') ? JSON.stringify(JSON.parse(source(file))) :
      ts.transpileModule(source(file), {
        fileName: file,
        compilerOptions: { removeComments: true, target: ts.ScriptTarget.ESNext,
          module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, newLine: ts.NewLineKind.LineFeed },
      }).outputText
    modules.set(file, code)
    if (file.endsWith('.json')) return
    for (const { fileName: spec } of ts.preProcessFile(code, true, true).importedFiles) {
      if (!spec.startsWith('@/') && !spec.startsWith('.')) continue
      const ref = spec.startsWith('@/') ? spec.slice(2) : posix.join(posix.dirname(file), spec)
      const target = ts.resolveModuleName('./' + ref, 'middleware.ts',
        { moduleResolution: ts.ModuleResolutionKind.Bundler, allowJs: true, resolveJsonModule: true }, ts.sys).resolvedModule
      assert.ok(target && !target.resolvedFileName.endsWith('.d.ts'), file + ' → ' + spec)
      visit(target.resolvedFileName.replaceAll('\\', '/'))
    }
  }
  visit('middleware.ts')
  const graph = [...modules.values()].join('')
  const bytes = Buffer.byteLength(graph)
  assert.ok(bytes <= baseBytes + 40_000, `Middleware cresceu ${bytes - baseBytes} bytes (limite de 40 KB)`)
  return { files: modules.size, bytes, gzip: gzipSync(graph).length }
}
const graph = middlewareGraph()
console.log('Middleware:', graph, 'base:', baseBytes, 'delta:', graph.bytes - baseBytes)
assert.throws(() => middlewareGraph(file => file === arrival
  ? read(file) + "\nimport '../seo/intentPages'\nimport '../seo/freeShortsGeneratorLangs'\n"
  : read(file)), /Middleware cresceu/, 'catálogos de volta ao middleware')

function server(over = {}, options = {}) {
  const calls = []
  let now = Date.parse('2026-12-30T14:00:00Z')
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])) }
    static now() { return now }
  }
  const session = () => ({ auth: { getUser: async () => ({ data: { user: options.user ?? null } }) } })
  const load = createOfflineLoader({
    source: (path, text) => over[path] ?? text,
    env: { ...env, ...options.env },
    mocks: { 'next/server': next, '@supabase/ssr': { createServerClient: session },
      ...(options.status ? { '@/lib/supabase/middleware': { updateSession: async () => new next.NextResponse(null, { status: options.status }) } } : {}),
      crypto: {}, 'node:crypto': {} },
    globals: {
      Date: Clock, Headers, Response, Request, AbortSignal, setTimeout, clearTimeout, btoa,
      crypto: { subtle: crypto.subtle, getRandomValues: a => a.fill(1), randomUUID: () => '00000000-0000-4000-8000-000000000001' },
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
    return { bytes, work, done, status: res.status }
  }
  return { run, config, load, tick(ms) { now += ms },
    withOptions: extra => server(over, { ...options, ...extra }) }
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
async function landing(path, referrer, storage = new Map(), agent = ua) {
  let posted
  const location = new URL(path, 'https://' + host)
  const load = createOfflineLoader({
    globals: { window: { location }, document: { referrer }, navigator: { userAgent: agent, language: 'pt-BR' },
      sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) } },
    mocks: {
      react: { useEffect: fn => fn() }, '@/lib/referral': { captureRefOnce() {} },
      '@/lib/analytics': { captureSourceOnce() {}, trackEvent: (name, meta) => { posted = post(name, meta, location.pathname, { ...headers, 'user-agent': agent }) } },
    },
  })
  load('components/SourceCapture.tsx').default()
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
    assert.equal(url, env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/events?on_conflict=id')
    assert.equal(init.headers.Prefer, 'resolution=ignore-duplicates,return=minimal')
    assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.equal(init.method, 'POST')
    assert.match(row.metadata.ip_hash, /^[0-9a-f]{64}$/)
    assert.match(row.created_at, /^\d{4}-\d\d-\d\dT/)
    const { source, utm_medium, utm_campaign, ip_hash, country, device } = visit.metadata
    assert.deepEqual(row, { id: row.id, name: 'arrival_seen', path: visit.path, user_id: null, session_id: null,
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

// Revisor 2, C3, 30/12: all 22 named bypasses, then six negative controls.
// The original report did not identify its six blocked UAs.
const robots = [
  'facebookexternalhit/1.1', 'facebookcatalog/1.0', 'meta-externalads/1.1', 'WhatsApp/2.24.10.81 A', 'Pinterest/0.2',
  'Mediapartners-Google', 'APIs-Google', 'GoogleOther', 'Google-Extended', 'Claude-Web/1.0', 'anthropic-ai',
  'Chrome-Lighthouse', 'Google PageSpeed Insights', 'Vercel-Screenshot/1.0', 'Datadog/Synthetics', 'Checkly/1.0',
  'Puppeteer/22.0', 'Playwright/1.48', 'Go-http-client/1.1', 'okhttp/4.12.0', 'axios/1.7.2', 'Scrapy/2.11.2',
  'Googlebot/2.1', 'AdsBot-Google', 'bingbot/2.0', 'GPTBot/1.2', 'ChatGPT-User/1.0', 'Claude-User/1.0',
]
const webview = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83'
const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.81 Mobile Safari/537.36'
const browsers = [
  webview + ' Instagram 358.0.0.35.90', android + ' Instagram 359.0.0.0 Android',
  webview + ' [FBAN/FBIOS;FBAV/491.0.0.0;]', android + ' [FB_IAB/FB4A;FBAV/490.0.0.63.82;]',
  webview + ' ChatGPT/1.2026.001', android + ' ChatGPT-Android/1.2026.001',
  webview + ' Version/18.1 Safari/604.1', android.replace('; wv', ''),
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
]
const ad = '/' + signal + '&fbclid=ad123'
const hits = async (s, ...args) => (await s.run(...args)).done()
const jardim = '/create/film?utm_source=instagram&utm_medium=cpc&utm_campaign=kineo-ig-claude-2912&utm_term=claude-jardim'
const ads = [
  jardim,
  '/create/film?example=baleia-que-salta&utm_source=instagram&utm_medium=cpc&utm_campaign=kineo-ig-baleia-3012&utm_term=baleia',
  jardim + '&fbclid=abc',
]
async function instagram(s) {
  for (const path of ads) {
    for (const agent of browsers.slice(0, 2)) {
      const visit = await landing(path, '', new Map(), agent)
      assert.equal(visit.name, 'landing_session_started')
      assert.equal(visit.metadata.is_bot, false)
      for (const dest of [null, 'document']) {
        const calls = await hits(s, path, { 'user-agent': agent, 'sec-fetch-dest': dest })
        assert.equal(calls.length, 1, path)
        const [{ row, init }] = calls
        assert.equal(row.path, '/create/film')
        assert.equal(row.metadata.source, 'instagram')
        assert.equal(row.metadata.utm_medium, 'cpc')
        assert.equal(row.metadata.utm_campaign, visit.metadata.utm_campaign)
        assert.doesNotMatch(init.body, /fbclid|utm_term|claude-jardim|baleia-que-salta/)
      }
    }
  }
}
async function countries(s) {
  const { carimbarPaisDaVisita } = s.load('lib/growth/paisDaVisita')
  for (const value of [null, '', ' br ', 'US', 'xx', 'T1', 'ß', 'BRA', '1a']) {
    const geo = {}
    const h = { 'x-vercel-ip-country': value }
    carimbarPaisDaVisita(geo, new Headers(value === null ? {} : h))
    const [{ row }] = await hits(s, ad, h)
    assert.equal(row.metadata.country, geo.country ?? null, String(value))
  }
}
async function agents(s) {
  const { isLikelyBot } = s.load('lib/requestIdentityCore')
  for (const agent of robots.slice(0, 22)) assert.equal(isLikelyBot(agent), false, agent)
  for (const dest of [null, 'document']) {
    for (const agent of [...robots, 'meta-externalagent/1.1', 'Slack/1.0', ...browsers]) {
      const calls = await hits(s, ad, { 'user-agent': agent, 'sec-fetch-dest': dest })
      assert.equal(calls.length, Number(browsers.includes(agent)), agent)
    }
  }
  for (const purpose of ['preview', 'anonymous-client-ip; Preview']) {
    assert.equal((await hits(s, ad, { 'sec-purpose': purpose })).length, 0, purpose)
  }
}
async function reloads(s) {
  const cookie = 'kineo_sn_vid=0123456789abcdef'
  const referer = 'https://' + host + ad
  const tab = new Map()
  let arrivals = 0, visits = 0
  for (const h of [{}, { cookie, 'sec-fetch-site': 'same-origin' },
    { cookie: 'kineo_vid=existing', referer, 'cache-control': 'max-age=0' }]) {
    arrivals += (await hits(s, ad, h)).length
    if (await landing(ad, h.referer ?? '', tab)) visits++
  }
  assert.deepEqual([arrivals, visits], [1, 1])
  const reload = { cookie, referer, 'cache-control': 'private, No-Cache', 'sec-fetch-mode': 'navigate' }
  assert.equal((await hits(s, ad, reload)).length, 0)
  assert.equal((await hits(s, ad, { 'sec-fetch-site': 'same-origin' })).length, 0)
  for (const change of [{ cookie: null }, { cookie: 'other=value' }, { 'cache-control': 'max-age=60' },
    { referer: 'https://' + host + '/?utm_source=bing' }, { referer: 'https://google.com/' }]) {
    assert.equal((await hits(s, ad, { ...reload, ...change })).length, 1, JSON.stringify(change))
  }
}
async function dedupe(s) {
  const id = async (path = ad, h) => {
    const calls = await hits(s, path, h)
    assert.equal(calls.length, 1)
    return calls[0].row.id
  }
  const first = await id()
  const ids = new Set([first])
  for (let i = 1; i < 50; i++) ids.add(await id('/' + signal + '&fbclid=' + i))
  assert.equal(ids.size, 1)
  assert.equal(await id('/', { referer: 'https://l.instagram.com/' }), first)
  assert.notEqual(await id(ad, { 'x-forwarded-for': '192.0.2.9' }), first)
  assert.notEqual(await id('/create/film' + signal), first)
  assert.notEqual(await id('/?utm_source=google'), first)
  assert.notEqual(await id('/?fbclid=1'), first)
  assert.equal(await id('/?fbclid=1'), await id('/?gclid=2'))
  s.tick(299999)
  assert.equal(await id(), first)
  s.tick(1)
  assert.notEqual(await id(), first)
}
async function pages(s) {
  const logged = s.withOptions({ user: { id: 'synthetic' } })
  for (const [client, path] of [[logged, '/signup'], [logged, '/login'], [s, '/history'], [s, '/my-videos']]) {
    const result = await client.run(path + signal)
    assert.equal(result.status, 307, path)
    assert.equal(result.work.length, 0, path)
    assert.equal((await result.done()).length, 0)
  }
  for (const status of [204, 299, 300, 304, 404, 503]) {
    const result = await s.withOptions({ status }).run()
    assert.equal(result.status, status)
    assert.equal((await result.done()).length, Number(status < 300), String(status))
  }
  for (const path of ['/nonexistent-page-404', '/guides', '/examples', '/omni-flash-vs-sora', '/v/private', '/recreate/private',
    '/create/invalid', '/create/film/extra', '/compare', '/effects', '/free-shorts-generator', '/ai-faceless-video-generator',
    '/ai-video-generator/for/bad_slug', '/de/unknown', '/FREE-AI-SHORTS/cartoon', '/free-ai-shorts/cartoon/',
    ...Array.from({ length: 20 }, (_, i) => '/wp-admin-scan-' + i)]) {
    assert.equal((await hits(s, path + signal)).length, 0, path)
  }
  for (const path of ['/pricing?film_complete=bad', '/create/film?engine=invalid', '/create/clip?effect=unknown']) {
    assert.equal((await hits(s, path + '&utm_source=google')).length, 0, path)
  }
  for (const path of ['/pricing', '/signup', '/login', '/free-ai-shorts/horror', '/free-ai-shorts/mythology',
    '/ai-video-generator/for/nao-existe', '/ai-video-generator/for/youtube', '/free-ai-shorts/unknown', '/free-shorts-generator/zz',
    '/free-shorts-generator/de', '/facts', '/ai-video-generator/for', '/ai-video-generator/for/story-videos']) {
    assert.equal((await hits(s, path + signal)).length, 1, path)
  }
}
// Cross-check catalogs against the actual page tree. The middleware cannot
// infer a final app-router 404 from NextResponse.next().
async function inventory(s) {
  const catalog = 'lib/acquisitionSource.ts'
  const content = createOfflineLoader({ source: (file, src) => file === catalog
    ? src + '\nexport { CONTENT_LANDING_SEGMENTS, LOCALIZED_CONTENT_LANDING_PATHS }\n' : src })(catalog)
  const paths = [...Array.from(content.CONTENT_LANDING_SEGMENTS, key => '/' + key),
    ...content.LOCALIZED_CONTENT_LANDING_PATHS]
  const redirects = new Set(Array.from(read('next.config.js').matchAll(/source: '(\/[^']+)'/g), m => m[1]))
  const entries = s.load('lib/visitPage').PUBLIC_ENTRY_PAGES
  let accepted = 0
  for (const path of [...paths, ...entries]) {
    const sent = await hits(s, path + signal)
    if (entries.has(path)) assert.equal(sent.length, 1, path)
    if (!sent.length) continue
    assert.ok(!redirects.has(path), path)
    const route = path.startsWith('/create/') ? '/create/[tab]' : path === '/' ? '' : path
    assert.ok(['app', 'app/(auth)'].some(dir => existsSync(dir + route + '/page.tsx')), path)
    accepted++
  }
  const keys = (file, name) => Array.from(read(file).split('const ' + name + ':')[1].split('\n}')[0]
    .matchAll(/^  '?([a-z0-9-]+)'?: \{/gm), m => m[1])
  const niches = [...keys('app/free-ai-shorts/[niche]/page.tsx', 'NICHES'),
    ...keys('lib/seo/paginasLote1.ts', 'LOTE1_NICHES'), ...keys('lib/seo/paginasIa0111.ts', 'IA0111_NICHES')]
  assert.deepEqual(new Set(niches), new Set([...Object.keys(s.load('lib/growth/studioPreenchido1211').NICHE_FIRST_IDEA),
    ...s.load('lib/seo/paginasLote1Paths').LOTE1_NICHE_SLUG_LIST, ...s.load('lib/seo/paginasIa0111Paths').PAGINAS_IA_0111_NICHE_SLUGS]))
  const { INTENT_SLUGS, intentPagePath } = s.load('lib/seo/intentPages')
  const languages = s.load('lib/seo/freeShortsGeneratorLangs').FREE_SHORTS_LANGS
  // The noindex branch (languages outside the five we sell in) stays byte for byte as it was: it never counts.
  const { caminhoForaDasLinguas } = s.load('lib/seo/linguasPublicas0311')
  let outside = 0
  for (const path of [...niches.map(slug => '/free-ai-shorts/' + slug), ...INTENT_SLUGS.map(intentPagePath),
    ...languages.map(l => '/free-shorts-generator/' + l.code)]) {
    const out = caminhoForaDasLinguas(path)
    if (out) outside++
    assert.equal((await hits(s, path + signal)).length, out ? 0 : 1, path)
  }
  assert.ok(outside > 0)
  console.log('Catálogos conferidos:', accepted, 'entradas exatas,', niches.length, 'nichos,', INTENT_SLUGS.length, 'intenções,', languages.length, 'idiomas.')
}
async function disabled(s) {
  for (const value of ['off', ' OFF ']) {
    const off = s.withOptions({ env: { ARRIVAL_SEEN_LOG: value } })
    const r = await off.run()
    assert.equal(r.work.length, 0)
    assert.equal((await r.done()).length, 0)
    const ai = await off.run(ad, { 'user-agent': 'ChatGPT-User' })
    assert.equal(ai.work.length, 1)
    assert.equal((await ai.done()).length, 0)
  }
  assert.equal((await hits(s.withOptions({ env: { AI_FETCH_LOG: 'off' } }))).length, 1)
}
async function privacy(s) {
  const ids = new Set()
  for (const referer of ['https://private-shop.myshopify.com/checkout?email=private', 'https://private-client.atlassian.net/',
    'https://alice.private.example.com/', 'android-app://com.example.private/', 'https://private.instagram.com.example.org/']) {
    const calls = await hits(s, ad, { referer })
    assert.equal(calls.length, 1)
    const [{ row, init }] = calls
    assert.equal(row.metadata.source, 'other_site')
    assert.doesNotMatch(init.body, /private|myshopify|atlassian|example|ad123/i)
    ids.add(row.id)
  }
  assert.equal(ids.size, 1)
  const [unknown] = await hits(s, '/', { referer: 'https://private.shop/' })
  assert.equal(unknown?.row.metadata.source, 'other_site')
}

const call = 'if (response.ok) recordArrival(request, event, hostname, hadVisitor)'
const baseline = server({}, { env: { ARRIVAL_SEEN_LOG: 'off' } })
async function responseProof(s) {
  const { caminhoForaDasLinguas } = s.load('lib/seo/linguasPublicas0311')
  for (const path of fixtures) {
    for (const changes of [{}, { 'user-agent': 'Googlebot' }, { 'sec-fetch-dest': null, 'user-agent': 'Mozilla/5.0 Desktop' }]) {
      const input = path + signal + '&fbclid=fake-private'
      const before = await baseline.run(input, changes)
      const after = await s.run(input, changes)
      assert.deepEqual(after.bytes, before.bytes)
      assert.equal((await after.done()).length, changes['user-agent'] === 'Googlebot' || caminhoForaDasLinguas(path) ? 0 : 1)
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
// Same SQL window and aggregates as the standalone query. Substitute only the
// data source, timestamp arithmetic and local date for in-memory SQLite.
const report = read('scripts/test-support/chegada-3012.sql')
function checkPairs(query) {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(':memory:')
  const day = 86400, now = 1120
  const sql = query.replaceAll('public.events', 'events')
    .replaceAll('now()', String(now))
    .replaceAll(/interval '(\d+) days'/g, (_, days) => String(Number(days) * day))
    .replaceAll("interval '2 minutes'", '120')
    .replace("(created_at AT TIME ZONE 'America/Sao_Paulo')::date", '1')
  const missing = '/ai-video-generator/for/nao-existe'
  const data = [
    [0, 'a'], [1, 'a'], [2, 'a', 'visit'], [3, 'a', 'visit'], // only the last arrival pairs
    [0, 'b'], [120, 'b', 'visit'], [0, 'c'], [121, 'c', 'visit'],
    [0, null], [1, null, 'visit'], [0, 'd'], [1, 'd', 'visit', '/other'],
    [0, 'e'], [1, 'e', 'internal'], [999, 'f'], [1001, 'f', 'visit'],
    [1000, 'g'], [1001, 'g', 'visit'],
    [0, 'h', null, '/known'], [now - 30 * day, 'z', 'visit', '/known'],
    [now - 8 * day, 'z', null, '/known'], // outside the arrival window
    [0, 'i', null, missing], [1, 'i', 'bot', missing], [2, 'i', 'family', missing],
    [0, 'j', null, '/old'], [now - 30 * day - 1, 'z', 'visit', '/old'],
    [0, 'k', null, '/house'], [1, 'z', 'internal', '/house'],
    [0, 'l', null, '/unseen'], [now, 'z', 'visit', '/unseen'], [1, 'z', 'unstamped', '/unseen'],
  ]
  db.exec('CREATE TABLE events(id, name, created_at, path, metadata)')
  const insert = db.prepare('INSERT INTO events VALUES (?, ?, ?, ?, ?)')
  data.forEach(([time, h, type, path = '/'], i) => {
    const metadata = { ip_hash: h, source: type ? 'different' : path === missing ? 'instagram' : 'test' }
    // PostgreSQL ->> returns text even for a JSON boolean.
    if (type && type !== 'unstamped') metadata.is_bot = String(type === 'bot')
    if (type === 'internal') metadata.site_novo_reason = 'internal'
    if (type === 'family') metadata.bot_family = 'monitor'
    insert.run(i, type ? 'landing_session_started' : 'arrival_seen', time, path, JSON.stringify(metadata))
  })
  const rows = db.prepare(sql).all()
  db.close()
  assert.deepEqual(rows.map(row => ({ ...row })), [
    { dia: 1, origem: 'test', chegadas: 8, hashes_distintos: 6, visitas_pareadas: 3, sem_hash: 1, com_hash_sem_visita: 4 },
    { dia: 1, origem: 'endereco sem pagina', chegadas: 4, hashes_distintos: 4, visitas_pareadas: 0, sem_hash: 0, com_hash_sem_visita: 4 },
  ])
}
checkPairs(report)
const sqlMutants = [
  ['filha inexistente', 'p.path IS NULL', 'false'],
  ['só a semana', "interval '30 days'", "interval '7 days'"],
  ['visita vencida', "interval '30 days'", "interval '31 days'"],
  ['robô confirma página', "e.metadata->>'is_bot' = 'false'", 'true'],
  ['família confirma página', "coalesce(e.metadata->>'bot_family', 'nenhum') = 'nenhum'", 'true'],
  ['interno confirma página', "coalesce(e.metadata->>'site_novo_reason', '') <> 'internal'", 'true'],
]
for (const [name, from, to] of sqlMutants) {
  assert.throws(() => checkPairs(report.replace(from, to)), { code: 'ERR_ASSERTION' }, name)
}
const real = server()
const matchers = getMiddlewareMatchers(real.config.matcher, {})
for (const path of fixtures) assert.ok(matchers.some(m => new RegExp(m.regexp).test(path)), path)
await agents(real)
await instagram(real)
await countries(real)
await reloads(real)
await dedupe(real)
await pages(real)
await inventory(real)
await disabled(real)
await privacy(real)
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
  ['família', "botFamily(ua) !== 'nenhum'", 'false', agents],
  ['legado', 'return ROBO.test(ua)', 'return ROBO.test(ua) || /facebookexternalhit/i.test(ua)', agents, 'lib/requestIdentityCore.ts'],
  ['prévia social', 'linkPreviewAgent(ua)', 'false', agents],
  ['bibliotecas', 'AUTOMATED_CLIENT.test(ua)', 'false', agents],
  ['preview', "/preview/i.test(headers.get('sec-purpose') ?? '')", 'false', agents],
  ['navegador interno', '!ua?.trim()', '!ua?.trim() || /Instagram|FB_IAB|ChatGPT/i.test(ua)', agents],
  ['navegação interna', "headers.get('sec-fetch-site') === 'same-origin'", 'false', reloads],
  ['F5', 'max-age', 'max-stale', reloads],
  ['puxar', 'no-cache', 'no-store', reloads],
  ['cookie novo', '!hadVisitor ||', '', reloads],
  ['endereço diferente', 'return !!referer &&', 'return !!referer ||', reloads],
  ['janela', '300_000', '60_000', dedupe],
  ['janela longa', '300_000', '600_000', dedupe],
  ['sem IP', "'arrival_seen', ip_hash,", "'arrival_seen',", dedupe],
  ['sem caminho', 'ip_hash, path, origin.source', 'ip_hash, origin.source', dedupe],
  ['sem canal', 'path, origin.source, bucket', 'path, bucket', dedupe],
  ['query no id', 'origin.source, bucket', 'origin.source, nextUrl.search, bucket', dedupe],
  ['conflito', '?on_conflict=id', '', parity],
  ['sobrescrita', 'ignore-duplicates', 'merge-duplicates', parity],
  ['307', 'if (response.ok)', 'if (true)', pages, 'middleware.ts'],
  ['404', '!entryPage(pathname, searchParams)', 'false', pages],
  ['anúncio com exemplo', "path === '/create/film' && !filmParamsSupported", "path === '/create/film' && params.has('example') || path === '/create/film' && !filmParamsSupported", instagram],
  ['interruptor', 'ARRIVAL_SEEN_LOG', 'AI_FETCH_LOG', disabled],
  ['host arbitrário', "allowedArrivalUtmSource(channel) ?? 'other_site'", 'channel', privacy],
  ['origem', '!landing.source &&', 'false &&', filters],
  ['precedência', 'referrerHost ?? utm', 'utm ?? referrerHost', parity],
  ['query', 'const path = nextUrl.pathname', 'const path = nextUrl.search', parity],
  ['IP', 'await hashIp(clientIp(headers), sha256Hex)', 'clientIp(headers)', parity],
  ['duplicado', 'event.waitUntil(work()', 'event.waitUntil(work()); event.waitUntil(work()', parity],
  ['resposta', call, call + "; response.headers.set('vary','cookie')", responseProof, 'middleware.ts'],
  ['banco', 'work().catch(() => undefined)', 'work()', failure],
]
for (const [name, from, to, proof, file = arrival] of mutants) {
  const original = read(file)
  assert.equal(original.split(from).length, 2, name)
  const changed = { [file]: original.replace(from, to) }
  await assert.rejects(() => proof === failure ? failure(changed) : proof(server(changed)), { code: 'ERR_ASSERTION' }, name)
}
console.log('CHEGADA-3012 OK:', robots.length, 'robôs + meta-externalagent e Slack,', browsers.length, 'navegadores,', ads.length, 'links do Instagram,', fixtures.length, 'rotas de paridade,', cases.length, 'origens,', mutants.length + sqlMutants.length + 1, 'mutantes detectados (inclui o grafo). Sem rede.')
