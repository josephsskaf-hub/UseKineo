import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const calls = []
const cookie = { cookie: 'kineo_consent=v1.granted' }
const navigator = { globalPrivacyControl: false }
const load = offlineModules({
  globals: { document: cookie, navigator },
  mocks: { 'lib/analytics.ts': { trackClosedEvent(...args) { calls.push(args) } } },
})
const Anchor = load('components/seo/BuyerRelatedAnchor.tsx').default
const Related = load('components/seo/BuyerRelatedLinks.tsx').default
const origin = '/ai-video-generator/for/story-videos'
const href = '/de/ki-story-videos-erstellen'
const name = 'buyer_related_link_clicked'
const session = '00000000-0000-4000-8000-000000000099'
const anchor = Anchor({ origin, href, lang: 'de', children: 'Deutsch' })
assert.equal(anchor.props.href, href)
assert.equal(anchor.props.lang, 'de')
assert.equal(anchor.props.target, undefined)
assert.deepEqual(calls, [], 'Rendering does not record clicks')
const event = button => ({ button, preventDefault() { assert.fail('Native navigation was blocked') } })
anchor.props.onClick(event(0))
anchor.props.onAuxClick(event(2))
anchor.props.onAuxClick(event(1))
cookie.cookie = 'kineo_consent=v1.denied'
anchor.props.onClick(event(0))
cookie.cookie = 'kineo_consent=v1.granted'
navigator.globalPrivacyControl = true
anchor.props.onClick(event(0))
assert.equal(calls.length, 2)
for (const [eventName, metadata, path] of calls) {
  assert.equal(eventName, name)
  assert.equal(metadata.destination, href)
  assert.equal(path, origin)
  assert.deepEqual(Object.keys(metadata), ['destination'])
}
assert.match(renderToStaticMarkup(React.createElement(Related, { origin })), new RegExp('href="' + href + '" lang="de"'))
assert.equal(renderToStaticMarkup(React.createElement(Related, { origin: '/pricing' })), '')

const rows = []
const collector = createOfflineLoader({
  env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture-only' },
  mocks: {
    'next/server': { NextResponse: { json: body => body } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
    '@supabase/supabase-js': { createClient: () => ({ from: () => ({
      async insert(row) { rows.push(structuredClone(row)); return { error: null } },
    }) }) },
  },
})('app/api/events/route.ts')
const submit = (overrides = {}, headers = {}) => collector.POST({
  nextUrl: new URL('https://fixture.invalid/api/events'),
  headers: new Headers({ 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', ...headers }),
  json: async () => ({ name, path: origin, session_id: session,
    metadata: { destination: href, utm_source: 'arbitrary', utm_content: 'arbitrary', ip_hash: 'forged' },
    ...overrides }),
})
assert.equal((await submit({}, { cookie: 'kineo_consent=v1.denied' })).stored, false)
assert.equal((await submit({}, { 'sec-gpc': '1', cookie: 'kineo_consent=v1.granted' })).stored, false)
assert.equal((await submit({ metadata: { destination: href + '?query=no' } })).stored, false)
assert.equal((await submit({ path: '/pricing' })).stored, false)
assert.equal((await submit({ session_id: 'unexpected-value!' })).stored, false)
assert.equal(rows.length, 0)
assert.equal((await submit()).stored, true)
assert.equal(rows.length, 1)
assert.deepEqual(rows[0].metadata, { destination: href, is_bot: false })
assert.equal(rows[0].session_id, session)

const pgliteModule = process.env.KINEO_PGLITE_MODULE
  ? pathToFileURL(process.env.KINEO_PGLITE_MODULE).href
  : '@electric-sql/pglite'
const { PGlite } = await import(pgliteModule)
const db = new PGlite()
try {
  await db.exec(`
    create table profiles (id text, email text);
    create table events (id int, name text, created_at timestamptz, session_id text,
      user_id text, path text, metadata jsonb);
    insert into profiles values ('house','house@fixture.invalid'), ('external','external@public.invalid');
    insert into events values
      (1, 'landing_session_started', '2026-12-10 17:38:00-03', 'house-tab', null, '${href}', '{"utm_source":"chatgpt.com"}'),
      (2, '${name}', '2026-12-10 17:39:00-03', 'house-tab', null, '${origin}', '{"destination":"${href}"}'),
      (3, 'signup_completed', '2026-12-10 17:40:00-03', 'house-tab', 'house', '/signup', '{}'),
      (4, 'landing_session_started', '2026-12-10 17:41:00-03', 'anon-tab', null, '${href}', '{"utm_source":"chatgpt.com"}'),
      (5, '${name}', '2026-12-10 17:42:00-03', 'anon-tab', null, '${origin}', '{"destination":"${href}"}'),
      (6, 'landing_session_started', '2026-12-09 17:44:00-03', 'external-tab', null, '${href}', '{}'),
      (7, 'signup_completed', '2026-12-09 17:45:00-03', 'external-tab', 'external', '/signup', '{}'),
      (8, 'landing_session_started', '2026-12-09 17:48:00-03', 'house-before', null, '${href}', '{}'),
      (9, 'signup_completed', '2026-12-10 17:52:00-03', 'house-before', 'house', '/signup', '{}');
  `)
  const run = (file) => db.query(source('docs/semana-3/' + file)
    .replace(":'anchor'", "'2026-12-10 17:29:00-03'")
    .replace(":'pairs_json'", "'" + JSON.stringify([{ origin, destination: href }]) + "'")
    .replace(":'destinations'", "array['" + href + "']")
    .replace(":'internal_exact'", "array['house@fixture.invalid']")
    .replace(":'internal_like'", 'array[]'))
  const measured = (await run('medida-links-18-1012.sql')).rows
  const click = measured.find(row => row.metric === 'click')
  const landing = measured.find(row => row.metric === 'landing')
  assert.equal(Number(click.events), 1)
  assert.equal(Number(click.sessions), 1)
  assert.equal(Number(landing.sessions), 1)
  assert.equal(Number(landing.chatgpt_sessions), 1)
  const [periods] = (await run('pousos-links-18-1012.sql')).rows
  assert.equal(Number(periods.before_sessions), 1)
  assert.equal(Number(periods.after_sessions), 1)
  assert.equal(Number(periods.after_chatgpt), 1)
} finally { await db.close() }

console.log('PASS client refusal/GPC, closed collector, and SQL fixtures for internal login after anonymous landing/click')
