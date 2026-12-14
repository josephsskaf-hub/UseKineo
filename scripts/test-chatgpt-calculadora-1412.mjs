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
for (const seconds of [15, 35, 60, 90]) {
  const link = buildPublicPlanFitLink({ shortsPerWeek: 3, seconds })
  const query = new URL(link.href, location.origin).searchParams
  assert.equal(query.get('engine'), 'cinematic_ai')
  for (const engine of ['cinematic_h3', 'cinematic_h3max', 'fast', 'cinematic_hollywood', 'cinematic_ai']) {
    query.set('engine', engine)
    const handoff = readPublicPlanFitHandoff(query)
    assert.equal(handoff.seconds, seconds)
    assert.equal(handoff.monthlyVideos, link.monthlyVideos)
    assert.equal(handoff.quality, engine === 'cinematic_hollywood' && seconds === 60 ? engine : 'cinematic_ai')
  }
  query.set('engine', 'invalid')
  assert.equal(readPublicPlanFitHandoff(query), null)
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
