#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r', '')
const allowlistPath = 'lib/growth/landingUtmAllowlist.ts'
const capturePath = 'components/SourceCapture.tsx'
const analyticsPath = 'lib/analytics.ts'

function load(source, imports = {}, globals = {}) {
  const module = { exports: {} }
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  runInNewContext(outputText, {
    exports: module.exports,
    require: (key) => {
      assert.ok(key in imports, 'Import inesperado: ' + key)
      return imports[key]
    },
    URL, URLSearchParams, ...globals,
  })
  return module.exports
}

const acquisition = load(read('lib/acquisitionSource.ts'))
const bridge = load(read('lib/growth/checkoutAuthSessionBridge.ts'))
const source = 'chatgpt_business_agent'
const campaign = 'kineo_chatgpt_business_agent'
const url = new URL('https://www.usekineo.com/create/film?utm_source=' + source +
  '&utm_medium=referral&utm_campaign=' + campaign + '&intent_campaign=' + campaign)

function browser(allowlist, capture, entry = url, referrer = 'https://chatgpt.com/') {
  const local = new Map()
  const session = new Map()
  const storage = (store) => ({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  })
  const calls = []
  const posted = []
  const window = { location: entry }
  const document = { referrer, cookie: '' }
  const globals = {
    window, document, navigator: { language: 'pt-BR' }, localStorage: storage(local), sessionStorage: storage(session),
    fetch: (_path, req) => {
      posted.push(JSON.parse(req.body))
      return Promise.resolve({ ok: true, json: async () => ({ ok: true }) })
    },
  }
  const analytics = load(read(analyticsPath), {
    '@/lib/acquisitionSource': acquisition,
    '@/lib/growth/checkoutAuthSessionBridge': bridge,
    '@/lib/growth/landingUtmAllowlist': allowlist,
  }, globals)
  const client = load(capture, {
    react: { useEffect: (fn) => fn() },
    '@/lib/ui/interfaceLanguage': load(read('lib/ui/interfaceLanguage.ts')),
    '@/lib/analytics': { ...analytics, trackEvent: (name, data) => calls.push([name, data]) },
    '@/lib/deviceClass': { deviceClass: () => 'desktop' },
    '@/lib/referral': { captureRefOnce: () => {} },
    '@/lib/growth/paidClickAttribution': { paidClickCookieWrite: () => null },
    '@/lib/acquisitionSource': acquisition,
    '@/lib/growth/landingSessionEligibility': { shouldRecordLandingSession: () => true },
    '@/lib/growth/landingUtmAllowlist': allowlist,
  }, globals)
  client.default()
  return { calls, posted, window, document, analytics }
}

function verify(allowlistCode, captureCode) {
  const allowlist = load(allowlistCode)
  assert.equal(allowlist.allowedLandingUtmCampaign(campaign), campaign)
  const positive = browser(allowlist, captureCode)
  const [name, event] = positive.calls.find(([key]) => key === 'landing_session_started')
  assert.equal(event.source, source)
  assert.equal(event.utm_source, source)
  assert.equal(event.utm_campaign, campaign)
  assert.equal(event.referrer_host, 'chatgpt')
  const sanitized = { ...event, source: 'chatgpt' }
  allowlist.sanitizarUtmPouso(name, sanitized)
  assert.equal(sanitized.source, source)

  positive.window.location = new URL('https://www.usekineo.com/studio')
  positive.document.referrer = 'https://www.usekineo.com/create/film'
  const signup = new URL(positive.analytics.publicEditorSignup('/create/film', new URLSearchParams()), url)
  const back = new URL(signup.searchParams.get('redirect'), url)
  assert.equal(signup.searchParams.get('utm_source'), source)
  assert.equal(back.searchParams.get('utm_campaign'), campaign)
  assert.equal(back.searchParams.get('intent_campaign'), campaign)
  positive.analytics.trackSignupSource()
  assert.equal(positive.posted[0].signup_utm_source, source)
  assert.equal(positive.posted[0].signup_utm_campaign, campaign)

  for (const path of ['/create/film','/create/cartoon','/ai-shorts-series','/chatgpt-to-youtube-shorts','/originals','/pricing']) {
    const entry = new URL(path + url.search, url)
    const page = browser(allowlist, captureCode, entry, '')
    const landing = page.calls.find(([key]) => key === name)?.[1]
    assert.equal(landing?.source, source, path)
    assert.equal(landing?.utm_campaign, campaign, path)
    page.analytics.trackSignupSource()
    assert.equal(page.posted[0]?.signup_utm_source, source, path)
    assert.equal(page.posted[0]?.signup_utm_campaign, campaign, path)
    if (path.startsWith('/create/')) {
      const redirect = new URL(page.analytics.publicEditorSignup(path, entry.searchParams), entry)
      const resume = new URL(redirect.searchParams.get('redirect'), entry)
      assert.equal(resume.pathname, path)
      assert.equal(resume.searchParams.get('utm_campaign'), campaign)
    }
  }

  const earlier = browser(allowlist, captureCode, new URL('https://www.usekineo.com/?utm_source=google'), '')
  earlier.window.location = url
  earlier.analytics.captureSourceOnce()
  earlier.analytics.trackSignupSource()
  assert.equal(earlier.posted[0].signup_utm_source, 'google')

  const unmarked = browser(allowlist, captureCode, new URL('https://www.usekineo.com/create/film'))
  assert.equal(unmarked.calls.find(([key]) => key === name)[1].source, 'chatgpt')
  const plugin = browser(allowlist, captureCode, new URL('https://www.usekineo.com/create/film?utm_source=chatgpt_plugin&utm_campaign=kineo_chatgpt_plugin'))
  assert.equal(plugin.calls.find(([key]) => key === name)[1].utm_campaign, 'kineo_chatgpt_plugin')
  assert.equal(plugin.calls.find(([key]) => key === name)[1].source, 'chatgpt')
  for (const fields of [
    { utm_source: source, intent_campaign: campaign },
    { utm_campaign: campaign, intent_campaign: campaign },
    { utm_source: source, utm_campaign: 'kineo_chatgpt_plugin', intent_campaign: campaign },
    { utm_source: 'chatgpt_plugin', utm_campaign: campaign, intent_campaign: campaign },
  ]) {
    const entry = new URL('/create/film', url)
    entry.search = new URLSearchParams(fields).toString()
    const incomplete = browser(allowlist, captureCode, entry)
    const destination = new URL(incomplete.analytics.publicEditorSignup('/create/film', new URLSearchParams()), url)
    incomplete.analytics.trackSignupSource()
    const body = incomplete.posted[0]
    assert.notEqual(body.signup_utm_source, source)
    assert.notEqual(body.utm_source, source)
    assert.notEqual(body.signup_utm_campaign, campaign)
    assert.equal(body.signup_referrer, 'https://chatgpt.com/')
    assert.notEqual(destination.searchParams.get('intent_campaign'), campaign)
    if (fields.utm_source === 'chatgpt_plugin') assert.equal(body.signup_utm_source, 'chatgpt_plugin')
    if (fields.utm_campaign === 'kineo_chatgpt_plugin') assert.equal(body.signup_utm_campaign, 'kineo_chatgpt_plugin')
  }
  const partial = { source, utm_source: source, utm_campaign: 'kineo_chatgpt_plugin', referrer_host: 'chatgpt' }
  allowlist.sanitizarUtmPouso(name, partial)
  assert.equal(partial.source, 'chatgpt')
  assert.equal(partial.utm_source, null)
}

async function signupPatch(allowlist, routeCode, body, cookie, profile = {}) {
  let patch = {}
  const db = { from: () => ({
    select: () => ({ eq: () => ({ single: async () => ({ data: profile }) }) }),
    update: (value) => ({ eq: async () => { patch = value } }),
  }) }
  const { POST } = load(routeCode, {
    'next/server': { NextResponse: { json: (data) => data } },
    '@/lib/supabase/server': { createClient: () => ({
      ...db, auth: { getUser: async () => ({ data: { user: { id: 'fixture' } } }) },
    }) },
    '@/lib/acquisitionSource': acquisition,
    '@/lib/growth/landingUtmAllowlist': allowlist,
    '@/lib/reverseTrial': { maybeActivateReverseTrial: async () => {} },
    '@/lib/freeFilmPolicy': { paisDoRequest: () => null },
    '@/lib/trialFingerprint': { trialFingerprintFromHeaders: () => null },
    '@/lib/growth/paidClickAttribution': { parsePaidClick: () => null },
    '@/lib/growth/googleAdsTeste0111': { signupFillFromPaidClick: () => ({}) },
  })
  const result = await POST({
    json: async () => body,
    nextUrl: url,
    headers: new Headers(),
    cookies: { get: (key) => key === 'kineo_src' && cookie ? { value: encodeURIComponent(JSON.stringify(cookie)) } : null },
  })
  assert.equal(result.ok, true)
  return patch
}

async function verifySignupRoute(allowlist, routeCode) {
  const referrer = 'https://chatgpt.com/'
  const pair = { utm_source: source, utm_campaign: campaign, referrer }
  const tagged = await signupPatch(allowlist, routeCode, {}, pair)
  assert.equal(tagged.signup_utm_source, source)
  assert.equal(tagged.signup_utm_campaign, campaign)
  const recovered = await signupPatch(allowlist, routeCode, { signup_utm_source: source }, pair)
  assert.equal(recovered.signup_utm_source, source)
  assert.equal(recovered.signup_utm_campaign, campaign)
  const cookieSourceOnly = await signupPatch(allowlist, routeCode, {}, { utm_source: source, referrer })
  assert.equal(cookieSourceOnly.signup_utm_source, undefined)
  assert.equal(cookieSourceOnly.signup_referrer, referrer)
  const bodyCampaignOnly = await signupPatch(allowlist, routeCode, {
    signup_utm_source: 'chatgpt_plugin', signup_utm_campaign: campaign, signup_referrer: referrer,
  })
  assert.equal(bodyCampaignOnly.signup_utm_source, 'chatgpt_plugin')
  assert.equal(bodyCampaignOnly.signup_utm_campaign, undefined)
  const mismatched = await signupPatch(allowlist, routeCode, {
    utm_source: source, signup_utm_source: source, signup_utm_campaign: 'kineo_chatgpt_plugin',
  })
  assert.equal(mismatched.signup_utm_source, undefined)
  assert.equal(mismatched.utm_source, undefined)
  assert.equal(mismatched.signup_utm_campaign, 'kineo_chatgpt_plugin')
  const existing = await signupPatch(allowlist, routeCode, {}, pair, { signup_utm_source: 'google' })
  assert.equal(existing.signup_utm_source, undefined)
  assert.equal(existing.signup_utm_campaign, undefined)
  const priorReferrer = await signupPatch(allowlist, routeCode, {
    utm_source: source, signup_utm_source: source, signup_utm_campaign: campaign,
  }, null, { signup_referrer: 'https://www.google.com/' })
  assert.equal(priorReferrer.signup_utm_source, undefined)
  assert.equal(priorReferrer.utm_source, undefined)
}

const allowlist = read(allowlistPath)
const capture = read(capturePath)
verify(allowlist, capture)
const mutants = [
  [allowlist.replace('  CHATGPT_BUSINESS_AGENT_CAMPAIGN,\n', ''), capture],
  [allowlist, capture.replace('? CHATGPT_BUSINESS_AGENT_SOURCE', '? referrerHost')],
  [allowlist.replace('metadata.source = CHATGPT_BUSINESS_AGENT_SOURCE', 'metadata.source = metadata.referrer_host'), capture],
  [allowlist.replace('metadata.utm_source = null', 'metadata.utm_source = CHATGPT_BUSINESS_AGENT_SOURCE'), capture],
]
for (const [index, [a, b]] of mutants.entries()) {
  assert.ok(a !== allowlist || b !== capture, 'Âncora ausente no mutante ' + (index + 1))
  assert.throws(() => verify(a, b), 'Mutante sobreviveu: ' + (index + 1))
}
const signupRoute = read('app/api/track-signup-source/route.ts')
await verifySignupRoute(load(allowlist), signupRoute)
const noSignupValidation = signupRoute.replaceAll('    cleanAgentAttribution()\n', '')
assert.notEqual(noSignupValidation, signupRoute)
await assert.rejects(() => verifySignupRoute(load(allowlist), noSignupValidation))
const killed = mutants.length + 1
console.log('OK: pouso, ida e volta do cadastro, primeiro toque, marca parcial, cookie e servidor. ' + killed + '/' + killed + ' mutantes.')
