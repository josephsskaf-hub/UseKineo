import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const local = new Map()
const st = {
  getItem: k => local.get(k) ?? null,
  setItem: (k, v) => local.set(k, v),
  removeItem: k => local.delete(k),
}
const location = { search: '', hostname: 'www.usekineo.com', pathname: '/signup', origin: 'https://www.usekineo.com' }
const document = { referrer: '', cookie: '' }
const load = offlineModules({ globals: {
  window: { location, localStorage: st, sessionStorage: st }, localStorage: st, sessionStorage: st, document,
} })
const { captureSourceOnce } = load('lib/analytics.ts')
const capture = search => { location.search = search; captureSourceOnce() }
const key = 'kineo_src'
const {acquisitionSource} = load('lib/acquisitionSource.ts')
for (const host of ['chat.openai.com','chatgpt.com','www.google.com.br']) {
  const channel = host.includes('google') ? 'google' : 'chatgpt'
  const referrer = 'https://'+host+'/private/path?q=secret'
  assert.equal(acquisitionSource({referrer}),channel)
  assert.equal(acquisitionSource({utmSource:host}),channel)
  for (const stale of ['nav','home_card']) {
    local.clear()
    const previous = JSON.stringify({utm_source:stale,utm_campaign:'internal'})
    local.set(key,previous)
    document.cookie = key+'='+encodeURIComponent(previous)
    document.referrer = referrer
    capture('?utm_source=seo')
    const fresh = JSON.parse(local.get(key))
    assert.equal(fresh.referrer,'https://'+host+'/')
    assert.equal(fresh.utm_source,undefined)
    assert.equal(fresh.utm_campaign,undefined)
    assert.equal(load('lib/analytics.ts').editorSignupAttribution().has('utm_source'),false)
  }
}
for (const host of ['chat.openai.com.invalid','notchat.openai.com','openai.com']) {
  assert.notEqual(acquisitionSource({referrer:'https://'+host+'/'}),'chatgpt')
}
local.clear()
local.set(key,JSON.stringify({utm_source:'home_card'}))
document.cookie = key+'='+encodeURIComponent(JSON.stringify({utm_source:'partner',utm_campaign:'original'}))
capture('?utm_source=chatgpt')
const fromPartner=load('lib/analytics.ts').editorSignupAttribution()
assert.equal(fromPartner.get('utm_source'),'partner')
assert.equal(fromPartner.get('utm_campaign'),'original')
local.clear()
document.cookie = ''
document.referrer = 'https://www.google.com/search?q=secret'
capture('?gclid=paid-click&utm_campaign=guide')
local.delete('sfa_utms')
location.search = ''
document.referrer = ''
const preserved = load('lib/analytics.ts').editorSignupAttribution()
assert.equal(preserved.get('gclid'),'paid-click')
assert.equal(preserved.get('utm_campaign'),'guide')
assert.ok(!local.get(key).includes('secret'))
local.clear()
document.cookie = ''
document.referrer = ''
capture('?utm_campaign=intent_story-videos')
assert.equal(local.has(key), false)
for (const prior of [null, '{"utm_campaign":"intent_story-videos"}', '{']) {
  local.clear()
  document.cookie = ''
  if (prior) local.set(key, prior)
  capture('?utm_source=chatgpt.com')
  assert.equal(JSON.parse(local.get(key)).utm_source, 'chatgpt')
  capture('?utm_source=google')
  assert.equal(JSON.parse(local.get(key)).utm_source, 'chatgpt')
}
local.clear()
document.cookie = ''
document.referrer = 'https://www.google.com/'
capture('')
document.referrer = ''
capture('?utm_source=chatgpt.com')
assert.match(JSON.parse(local.get(key)).referrer, /google\.com/)
const { buildPublicPlanFitLink, readPublicPlanFitHandoff } = load('lib/growth/publicPlanFitHandoff.ts')
// Standard supports five current durations. Old 90 s estimates retain cadence at 60 s.
for (const seconds of [15, 30, 35, 45, 60, 90]) {
  const link = buildPublicPlanFitLink({ shortsPerWeek: 3, seconds })
  const query = new URL(link.href, location.origin).searchParams
  assert.equal(query.get('engine'), 'cinematic_ai')
  const expected = seconds === 90 ? 60 : seconds
  assert.equal(link.seconds, expected)
  assert.equal(link.monthlyVideos, 14)
  assert.equal(query.get('seconds'), String(expected))
  assert.equal(readPublicPlanFitHandoff(query).seconds, expected)
  // Read old bookmarks directly as well as freshly normalized calculator links.
  query.set('seconds', String(seconds))
  for (const engine of ['cinematic_h3', 'cinematic_h3max', 'fast', 'cinematic_hollywood', 'cinematic_ai']) {
    query.set('engine', engine)
    const handoff = readPublicPlanFitHandoff(query)
    assert.equal(handoff.seconds, expected)
    assert.equal(handoff.monthlyVideos, link.monthlyVideos)
    assert.equal(handoff.quality, engine === 'cinematic_hollywood' && seconds === 60 ? engine : 'cinematic_ai')
  }
  query.set('engine', 'invalid')
  assert.equal(readPublicPlanFitHandoff(query), null)
  query.set('engine', 'cinematic_ai')
  for (const length of ['0', '29', '61', '89', '90s', '91']) {
    query.set('seconds', length)
    assert.equal(readPublicPlanFitHandoff(query), null)
  }
}
assert.doesNotMatch(source('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx'), /MiniMax|cinematic_h3/i)
console.log('PASS first actual source, legacy bookmarks, monthly volume and calculator catalogue')

const { planosPorFilmeTexto0511 } = load('lib/seo/paginasCitadas0511.ts')
const { TRAFFIC_CITATIONS } = load('lib/seo/trafficCitation2310.ts')
const { buyCreatorCopy } = load('lib/growth/buyCreatorOffer.ts')
for (const copy of [
  planosPorFilmeTexto0511(false), planosPorFilmeTexto0511(true),
  TRAFFIC_CITATIONS.text, TRAFFIC_CITATIONS.horror,
  ...['en', 'pt', 'es'].flatMap(lang => [buyCreatorCopy(lang), buyCreatorCopy(lang, false, 'off')]),
]) {
  assert.ok(copy)
  assert.doesNotMatch(JSON.stringify(copy), /MiniMax|H3 Turbo/i)
}
console.log('PASS credit tables, Creator copy and organic answers')
