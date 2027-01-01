// Offline consent and activation checks. All identities and delivery endpoints are fixtures.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import * as crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { NextRequest } from 'next/server.js'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const consent = 'app/api/mcp/studio/oauth/authorize/route.ts'
const cron = 'app/api/cron/send-activation-nudge/route.ts'
const variant = 'lib/lifecycle/pluginNextStepEmail.ts'
const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const base = file => execFileSync('git', ['--no-lazy-fetch', 'show', 'f27c81c1d:' + file], { encoding: 'utf8' })
const history = [consent, cron].every(file => spawnSync('git', ['--no-lazy-fetch', 'cat-file', '-e', 'f27c81c1d:' + file]).status === 0)
const digest = value => crypto.createHash('sha256').update(value).digest('hex')
const prompt = 'Make a 15-second film about a lighthouse keeper who finds a tiny whale.'
const site = 'https://www.usekineo.com'
const destination = '/api/mcp/chatgpt/film/oauth/authorize'
const user = { id: 'fixture', email: 'alex@example.test' }
Object.assign(process.env, {
  MCP_STUDIO_LIVE: 'true', NEXT_PUBLIC_APP_URL: site, KINEO_LIFECYCLE_EMAILS_ENABLED: 'true',
  RESEND_API_KEY: 'offline', CRON_SECRET: 'offline', NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid',
  SUPABASE_SERVICE_ROLE_KEY: 'offline', UNSUBSCRIBE_SECRET: 'offline', UNSUBSCRIBE_MAILTO: '',
})
globalThis.fetch = async () => { throw Error('Unexpected fetch') }

async function page(plugin, old = false, email = user.email) {
  const path = plugin ? '/api/mcp/chatgpt/film' : '/api/mcp/studio'
  const client_id = plugin ? 'kineo-film_fixture' : 'kineo_fixture'
  const redirect_uri = plugin ? 'https://chatgpt.com/connector/oauth/vWVput9jBoHU' : 'https://claude.ai/api/mcp/auth_callback'
  const load = loader({
    crypto: plugin ? crypto : { ...crypto, randomBytes: n => Buffer.alloc(n, 1) },
    '@/lib/mcp/pluginCountry': {}, '@/lib/mcp/studioTools': {},
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: () => ({ data: { user: { ...user, email } } }) } }) },
    '@/lib/mcp/studioOauthStore': { studioAdmin: () => ({}), getClient: () => ({ client_id, client_name: 'Claude', redirect_uris: [redirect_uri] }) },
  }, old ? { [consent]: base(consent) } : {})
  const params = new URLSearchParams({ client_id, redirect_uri, response_type: 'code', state: 'fixture',
    code_challenge: 'A'.repeat(43), code_challenge_method: 'S256', scope: plugin ? 'kineo:video' : 'kineo:studio',
    resource: (plugin ? 'https://plugin.usekineo.com' : site) + path })
  const req = new NextRequest(site + path + '/oauth/authorize?' + params, { headers: { host: 'www.usekineo.com' } })
  const res = await load(plugin ? 'app/api/mcp/chatgpt/film/oauth/authorize/route.ts' : consent).GET(req)
  assert.equal(res.status, 200)
  return { html: await res.text(), headers: Object.fromEntries(res.headers) }
}
// Freeze cookie expiry as well as the form nonce for the Studio comparison.
const clock = Date.now
Date.now = () => Date.UTC(2027, 0, 1)
try {
  const studio = await page(false)
  if (history) assert.deepEqual(studio, await page(false, true))
  else assert.equal(digest(studio.html), '9df518f1ff35e74228d3d0fc72a475f873ba3eac9f11577e89c4a20ba1149541')
} finally { Date.now = clock }
export const allow = await page(true)
function checkPage({ html, headers }) {
  const csp = headers['content-security-policy']
  const nonce = html.match(/<script nonce="([^"]+)">/)?.[1]
  assert.ok(nonce && nonce !== html.match(/name="nonce" value="([^"]+)"/)?.[1])
  assert.ok(csp.includes("script-src 'nonce-" + nonce + "'") && csp.includes("style-src 'nonce-" + nonce + "'"))
  assert.ok(html.includes('<style nonce="' + nonce + '">'))
  assert.match(csp, /default-src 'none'.*frame-ancestors 'none'/)
  // O navegador aplica form-action a cada redirecionamento depois do envio. O ChatGPT escolhe a própria volta.
  assert.doesNotMatch(csp, /form-action/)
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/)
  assert.equal(headers['cache-control'], 'no-store')
  const noJS = html.replace(/<script[^>]*>[^]*?<\/script>/g, '')
  assert.match(noJS, /<h1>Allow ChatGPT[^]*Read your credit balance and recent videos[^]*spend credits only after you confirm[^]*chatgpt.com[^]*30 days[^]*Next, in ChatGPT/)
  assert.ok(noJS.includes(prompt) && noJS.includes('Type your own idea the same way. You see the length and the credits before anything is filmed.'))
  assert.match(noJS, /<button id="copy" type="button" hidden [^>]*>Copy<\/button>/)
  assert.ok(noJS.includes('<form method="post" action="' + destination + '">'))
  assert.match(noJS, /name="nonce"[^]*value="deny"[^]*Cancel[^]*value="allow"[^]*Allow/)
  assert.doesNotMatch(noJS, /\bfree\b|onclick=|<img /i)
}
checkPage(allow)
assert.notEqual(allow.headers['content-security-policy'], (await page(true)).headers['content-security-policy'])
assert.ok((await page(true, false, '<b>account</b>')).html.includes('&lt;b&gt;account&lt;/b&gt;'))
for (const part of [' hidden aria-live', prompt, 'only after you confirm', 'value="allow"', '<script nonce=']) {
  assert.throws(() => checkPage({ ...allow, html: allow.html.replace(part, '') }), assert.AssertionError)
}
const copy = { hidden: true, addEventListener(event, fn) { assert.equal(event, 'click'); this.click = fn } }
let clipboard
runInNewContext(allow.html.match(/<script [^>]+>([^]*?)<\/script>/)[1], {
  navigator: { clipboard: { writeText: async text => { clipboard = text } } },
  document: { getElementById: id => id === 'copy' ? copy : { textContent: allow.html.match(/<p id="prompt">([^<]+)/)[1] } },
})
assert.equal(copy.hidden, false)
await copy.click()
assert.equal(clipboard, prompt)
assert.equal(copy.textContent, 'Copied')
console.log('PASS Studio bytes, consent, CSP, copy and no-script form')

const current = source(variant)
const withMode = mode => current.replace(/('off' \| 'live' = )'(?:off|live)'/, "$1'" + mode + "'")
const off = withMode('off'), live = withMode('live')
assert.notEqual(off, live)
assert.equal(current, live, 'the owner turned this on')
const token = { client_id: 'kineo-film_fixture', last_used_at: null, revoked_at: null, refresh_expires_at: '2099-01-01' }
const login = { name: 'chatgpt_plugin_logged_in' }
const callback = { name: 'auth_callback_completed', destination }
async function send(mode, { signals = [login], tokens = [token], videos = 0, attempts = 0, suppressed = false, dry = false, idea = null } = {}) {
  const mail = [], events = [], reads = []
  const db = { from(table) {
    let select, names
    const filters = {}
    return {
      filters, select(cols) { select = cols; return this },
      eq(key, value) { filters[key] = value; return this }, is(key, value) { return this.eq(key, value) },
      gte(key, value) { filters['from.' + key] = Date.parse(value); return this },
      lte(key, value) { filters['to.' + key] = Date.parse(value); return this },
      update() { return this }, in(_, list) { names = list; return this }, order() { return this },
      limit() { return { data: [{ metadata: { idea } }] } }, maybeSingle() { return { data: {} } },
      then(resolve) {
        if (table === 'videos') return resolve({ count: videos })
        if (table === 'events' && select === 'id') return resolve({ count: attempts })
        if (table === 'profiles') return resolve({})
        reads.push([table, filters.user_id])
        const data = table === 'mcp_oauth_tokens' ? tokens : signals.filter(s => names.includes(s.name))
        resolve({ data, count: data?.length })
      },
    }
  } }
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, 'https://api.resend.com/emails')
    mail.push(opts.body)
    return { ok: true }
  }
  const load = loader({
    '@supabase/supabase-js': { createClient: () => db },
    '@/lib/supabase/readAll': { readAll: query => {
      const { filters } = query()
      assert.equal(filters.email_opted_out, false)
      assert.equal(filters.activation_nudge_sent_at, null)
      assert.ok(Math.abs(filters['to.created_at'] - filters['from.created_at'] - 330 * 60_000) < 1000)
      return { data: [{ ...user, plan: 'free', created_at: new Date(Date.now() - 3600_000).toISOString() }] }
    } },
    '@/lib/lifecycle/suppression': { loadLifecycleSuppression: () => ({ isSuppressed: () => suppressed }) },
    '@/lib/lifecycle/regionFirstFilmEmail': { filmeDeRegiaoNoSaldo: () => false },
    '@/lib/credits/regraDaConta2701': { regrasParaTexto: () => () => 'filme' },
    '@/lib/serverEvents': { writeServerEvent: event => events.push(event.name) },
    '@/lib/viralTopics': { getViralNowTopics: () => [] },
    '@/lib/lifecycle/primeiroFilmeIdeias': { nichoDoCadastro: () => null, ideiasDoPrimeiroFilme: () => ({ ideias: [] }), comMotorDeEntrada: s => s },
  }, mode === 'base' ? { [cron]: base(cron) } : { [variant]: mode === 'live' ? live : off })
  const req = new NextRequest(site + '/api/cron/send-activation-nudge' + (dry ? '?dry_run=1' : ''), { headers: { authorization: 'Bearer offline' } })
  assert.equal((await load(cron).GET(req)).status, 200)
  if (mode !== 'live') assert.deepEqual(reads, [])
  for (const [, owner] of reads) assert.equal(owner, user.id)
  assert.deepEqual(events, mail.map(() => 'activation_nudge_sent'))
  assert.ok(mail.length <= 1)
  return mail[0]
}
const original = await send('off')
assert.ok(original)
const custom = { idea: 'A voyage to the moon' }
const personalized = await send('off', custom)
assert.notEqual(personalized, original)
if (history) {
  assert.equal(original, await send('base'))
  assert.equal(personalized, await send('base', custom))
} else {
  // Serialized requests captured from f27c81c1d for shallow checkouts.
  assert.equal(digest(original), '588d72b3e39e3d0a77562f34c56196fbf7d4ef021b094678cf7be3c0e056da4b')
  assert.equal(digest(personalized), '95d3afcef4c301bc08e60facdd6cda2be49427c536ea97887443416d9146420c')
}
const changed = await send('live')
assert.notEqual(changed, original)
assert.equal(await send('live', { signals: [callback] }), changed)
export const email = JSON.parse(changed)
assert.equal(email.subject, 'Your Kineo plugin is ready. Here is what to type')
assert.deepEqual(email.headers, JSON.parse(original).headers)
for (const body of [email.text, email.html]) {
  assert.ok(body.includes(prompt) && body.includes('Kineo Team') && body.includes('Unsubscribe'))
  assert.ok(body.includes('https://chatgpt.com/plugins/plugin_asdk_app_6aecf36fb8148191a9588909d082662b'))
  assert.ok(body.includes(site + '/generate?utm_source=lifecycle'))
  assert.doesNotMatch(body, /\bfree\b/i)
}
for (const options of [
  { signals: [] }, { signals: [{ ...callback, destination: '/studio' }] }, { tokens: [] }, { tokens: null },
  { tokens: [{ ...token, revoked_at: '2027-01-01' }] }, { tokens: [{ ...token, refresh_expires_at: '2001-01-01' }] },
  { tokens: [token, { ...token, last_used_at: '2027-01-01', revoked_at: '2027-01-01' }] },
  ...['chatgpt_plugin_called', 'chatgpt_plugin_filmed', 'mcp_studio_tool_called'].map(name => ({ signals: [login, { name }] })),
]) assert.equal(await send('live', options), original)
for (const options of [{ videos: 1 }, { attempts: 1 }, { suppressed: true }, { dry: true }]) {
  assert.equal(await send('live', options), undefined)
}
console.log('PASS activation payload bytes in off, eligibility, suppression and single delivery in simulated live')
