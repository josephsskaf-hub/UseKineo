// KINEO-AVISO-GRATIS-2212 — a refused free film says so, with no Retry; every other failure keeps its own card.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), ts = require('typescript')
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const load = (src, req = {}) => { const m = { exports: {} }; new Function('module', 'exports', 'require', ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText)(m, m.exports, n => req[n] ?? require(n)); return m.exports }
const lib = load(read('lib/entrega/freeFilmNotice2212.ts'))
const client = read('app/(dashboard)/generate/GenerateClient.tsx'), route = read('app/api/generate-video-cinematic/route.ts')
const { unavailableFilm } = load(read('lib/cinematic/newFilmPolicy.ts'), { '@/lib/classicSceneRetry': {}, '../classicSceneRetry': {} })
let n = 0; const check = (name, fn) => { fn(); n++; console.log('PASS ' + name) }

const refusal = { ...unavailableFilm, freeAttemptUnavailable: true, error: 'x' }
check('only the server refusal of a free film opens the notice', () => {
  assert.match(route, /\.\.\.unavailableFilm, freeAttemptUnavailable: true/)
  assert.equal(lib.freeFilmRefused(422, refusal), true)
  assert.equal(lib.freeFilmRefused(422, unavailableFilm), false, 'an engine that is off is not the free-film rule')
  for (const [status, body] of [[500, refusal], [422, { ...refusal, charged: true }], [422, { ...refusal, retryable: true }], [422, { ...refusal, reason: 'other' }], [422, null], [422, 'x']]) assert.equal(lib.freeFilmRefused(status, body), false)
})
check('six languages, complete, with no check named, no promised time and no invented price', () => {
  const keys = Object.keys(lib.freeFilmNoticeCopy('en'))
  for (const ui of ['en', 'pt', 'es', 'de', 'fr', 'it']) {
    const c = lib.freeFilmNoticeCopy(ui); assert.deepEqual(Object.keys(c), keys)
    if (ui !== 'en') assert.notEqual(c.title, lib.freeFilmNoticeCopy('en').title)
    const all = Object.values(c).join(' ')
    assert.doesNotMatch(all, /device|dispositivo|aparelho|Gerät|appareil|\bIP\b|fraud|tomorrow|amanhã|mañana|morgen|demain|domani|\d|[$€£]/i)
  }
  assert.equal(lib.freeFilmNoticeCopy('pt-BR').plans, 'Ver planos'); assert.equal(lib.freeFilmNoticeCopy('tr').plans, 'See plans'); assert.equal(lib.freeFilmNoticeCopy(null).plans, 'See plans')
})
check('the card: plans, videos and support, and nothing that starts a film', () => {
  const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
  const Card = load(read('components/create/FreeFilmNotice.tsx'), { '@/lib/analytics': { trackEvent() {} }, '@/lib/entrega/freeFilmNotice2212': lib }).default
  const html = renderToStaticMarkup(React.createElement(Card, { language: 'en', plansHref: '/pricing?intent_campaign=a#plans' }))
  assert.match(html, /href="\/pricing\?intent_campaign=a#plans"/); assert.match(html, /href="\/library"/); assert.match(html, /mailto:support@usekineo\.com/)
  assert.doesNotMatch(html, /<button|Retry|retry/)
})
check('the screen: the refusal reaches the card, the heading changes, other failures keep Retry', () => {
  assert.match(client, /freeFilmRefused: freeFilmRefused\(res\.status, data\)/)
  assert.match(client, /at: Date\.now\(\),\n\s*freeFilmRefused: extra\?\.freeFilmRefused === true/, 'any later failure clears it')
  assert.match(client, /\{showGenericFailure && \(sinalDaFalha\?\.freeFilmRefused\n\s*\? <FreeFilmNotice [^\n]+\n\s*: <section/)
  assert.match(client, /plansHref=\{`\$\{withIntentCampaign\('\/pricing'\)\}#plans`\}/, 'the campaign goes before the anchor')
  assert.match(client, /if \(showGenericFailure && sinalDaFalha\?\.freeFilmRefused\) \{ const c = freeFilmNoticeCopy\(capacityLocale\); e\.titulo = c\.title/)
  assert.ok(client.includes("'🔄 Retry'"))
})
console.log(`\n${n} checks ok`)
