// Offline fixtures. No live checkout, storage or film requests.
import assert from 'node:assert/strict'
import React from 'react'
import jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const door = 'components/growth/PortaDoFilme2912.tsx'
const comparison = 'components/growth/FilmPlanComparison0101.tsx'
const { STANDARD_DURATIONS } = load('lib/standardDurations')
const { creditCostForDuration } = load('lib/credits/engineCost')
const { creditosDoPlano } = load('lib/credits/regraDoCredito2701')
const { getTierPrice, MONTHLY_REFUND_DAYS } = load('lib/checkoutPricing')
const { planSettlementAmountMinor } = load('lib/settlementCurrency')
const { portaMoney, portaPlanCheckout } = load('lib/growth/portaCheckout2912')
const { monthlyFirstMonthMinor, monthlyFirstMonthPercentAt } = load('lib/billing/monthlyFirstMonthOffer')
const { nextMonthlyDate } = load('lib/growth/portaOferta2912')
const { ofertaDaRevelacao } = load('lib/growth/ofertaDaRevelacao0912')
const nowMs = Date.parse('2027-01-31T12:00:00Z')
const percentOff = monthlyFirstMonthPercentAt(nowMs)
const intentId = '10000000-0000-4000-8000-000000000001'
const videoId = '10000000-0000-4000-8000-000000000002'
const actor = '10000000-0000-4000-8000-000000000003'

function render({ currency = 'usd', regra = 'segundo', left = 1, tier = 'starter', native = false, partner = false, source } = {}) {
  const quote = { confirmed: true, currency, region: 'standard', nowMs, percentOff, remaining: () => left }
  const read = createOfflineLoader({ source, globals: { window: { Capacitor: { isNativePlatform: () => native, getPlatform: () => 'ios' } } },
    mocks: {
      react: { ...React, useState: initial => React.useState(initial === 'starter' ? tier : initial === null ? partner : initial) },
      'react/jsx-runtime': jsx, '@/lib/analytics': {},
      '@/lib/credits/regraNaTela2701': { useRegraDaCompra: () => regra },
      '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
      '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({}) },
      '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
      './useSameFilmQuote': { useSameFilmQuote: () => quote },
      '@/components/growth/useSameFilmQuote': { useSameFilmQuote: () => quote },
      './usePortaFotos2912': { usePortaFotos: () => ({ cover: { title: 'Lamp' }, count: 0, photos: [], loaded: [] }) },
    } })
  const show = (file, props) => renderToStaticMarkup(React.createElement(read(file).default, props))
  if (native) return show('components/FilmReadyFullVersionUpsell.tsx', { actor, videoId, freeFilmSeconds: STANDARD_DURATIONS[0] })
  const html = show(door, { videoId, quote, regra, seconds: STANDARD_DURATIONS[0], texto: { state: 'none', scenes: [] } })
  const modal = html.match(/<dialog[\s\S]*?<\/dialog>/)[0]
  const plans = show(comparison, { actor, videoId, intentId, language: 'en' })
  return { modal, plans }
}

function check(options) {
  const { modal, plans } = render(options)
  const { regra, currency, left } = options
  const rows = plans.match(/<label[\s\S]*?<\/label>/g)
  assert.equal(rows.length, 3)
  for (const [index, tier] of ['starter', 'basic', 'pro'].entries()) {
    const month = planSettlementAmountMinor(tier, 'monthly', currency, getTierPrice(tier, 'usd', 'standard'))
    const due = portaMoney(currency, left > 0 ? monthlyFirstMonthMinor(month, percentOff) : month)
    assert.ok(rows[index].includes(due), tier + ' ' + due)
    for (const seconds of STANDARD_DURATIONS.slice(0, 2)) {
      const count = Math.floor(creditosDoPlano(tier, regra) / creditCostForDuration('cinematic_ai', true, seconds, regra))
      const label = count + ' × ' + seconds + ' s'
      assert.ok(rows[index].includes(label), tier + ' ' + label)
      if (tier === 'starter') assert.ok(modal.includes(label), label)
    }
    if (tier !== 'starter') continue
    assert.ok(modal.includes('then ' + portaMoney(currency, month) + '/month'))
    assert.equal(modal.match(/class="pf-pay"[^>]*>([^<]*)/)[1], 'Film the rest · ' + due + ' today')
    if (!left) assert.ok(!(modal + plans).includes(portaMoney(currency, monthlyFirstMonthMinor(month, percentOff)) + ' today'))
  }
  assert.ok(modal.includes('Feb 28, 2027'))
  assert.ok(modal.includes('Cancel anytime') && modal.includes(MONTHLY_REFUND_DAYS + ' days'))
  assert.ok(modal.includes('Compare plans') && modal.includes('plans=1'))
  assert.ok(plans.includes('film_complete=' + intentId))
  if (currency === 'brl') assert.doesNotMatch(plans + modal, /US\$/)
}

for (const currency of ['usd', 'brl']) for (const regra of ['filme', 'segundo']) for (const left of [1, 0]) check({ currency, regra, left })
assert.equal(nextMonthlyDate(Date.UTC(2028, 0, 31), 'en'), 'Feb 29, 2028')
assert.equal(nextMonthlyDate(Date.UTC(2027, 11, 31), 'en'), 'Jan 31, 2028')
assert.equal(render({ native: true }), '')
const film = { quality: 'cinematic_ai', seconds: STANDARD_DURATIONS[0], delivered: true }
for (const [plan, hasPaid] of [['free', true], ['starter', false], ['basic', true], [null, false]]) {
  assert.equal(ofertaDaRevelacao({ ...film, plan, hasPaid }), 'none')
}
assert.equal(ofertaDaRevelacao({ ...film, plan: 'free', hasPaid: false }), 'full_version')
assert.ok(render({ tier: 'basic' }).plans.includes(portaPlanCheckout(intentId, 'basic', 'monthly', 'en').replaceAll('&', '&amp;')))
assert.doesNotMatch(render({ tier: 'pro' }).plans, /\/api\/stripe/)
assert.ok(render({ tier: 'pro' }).plans.includes('film_complete=' + intentId))
const partner = render({ partner: true, left: 0 }).plans.match(/<label[\s\S]*?<\/label>/g)
const regular = render({ left: 0 }).plans.match(/<label[\s\S]*?<\/label>/g)
assert.equal(partner[0], regular[0])
assert.notEqual(partner[1], regular[1])
assert.notEqual(partner[2], regular[2])

const changes = [
  [door, 'isolate(price.today)', "isolate(price.today + '0')"],
  [door, 'quote.remaining() > 0', 'true'],
  [door, 'quote.nowMs, language', 'undefined, language'],
  [comparison, 'value.hoje)', 'value.hoje + 1)'],
  [comparison, 'quote.remaining() > 0', 'true'],
  [comparison, 'monthlyFilms(choice, regra)', "monthlyFilms(choice, 'filme')"],
  [comparison, 'portaPlanCheckout(intentId,', 'portaPlanCheckout(videoId,'],
]
for (const [file, before, after] of changes) {
  let changed = false
  const source = (name, text) => {
    if (file !== name) return text
    changed = text.includes(before)
    return text.replace(before, after)
  }
  assert.throws(() => check({ source, regra: 'segundo', currency: 'brl', left: 0 }), { code: 'ERR_ASSERTION' }, before)
  assert.ok(changed, before)
}
const entries = new Map(), listeners = new Map(), replaced = []
const storage = { setItem: (k,v) => entries.set(k,v), getItem: k => entries.get(k), removeItem: k => entries.delete(k) }
const location = { pathname: '/library', search: '', replace: url => replaced.push(url) }
const browser = { location, addEventListener: (event, f) => listeners.set(event,f), removeEventListener: event => listeners.delete(event) }
let type = 'navigate'
const returns = createOfflineLoader({ globals: { window: browser, sessionStorage: storage, performance: { getEntriesByType: () => [{ type }] } } })('lib/growth/filmReturn0101')
const pay = new URL(portaPlanCheckout(intentId, 'starter', 'monthly', 'en'), 'https://test.invalid')
returns.watchFilmReturn()
returns.rememberFilmCheckout(pay)
assert.equal(entries.size, 0)
listeners.get('pagehide')()
listeners.get('pageshow')({ persisted: true })
assert.deepEqual(replaced, ['/film-complete?intent=' + intentId + '&cancelled=1'])
location.pathname = '/film-complete'
location.search = '?intent=' + intentId + '&cancelled=1'
returns.watchFilmReturn()
assert.equal(entries.size, 0, 'even a missing film must not redirect again')
assert.equal(returns.takeFilmReturn(intentId).screen, '/library')
assert.equal(returns.takeFilmReturn(intentId), null, 'no second impression')
location.pathname = '/library'
location.search = ''
listeners.get('pageshow')({ persisted: true })
assert.equal(replaced.length, 1)
returns.rememberFilmCheckout(pay)
listeners.get('popstate')()
assert.equal(listeners.has('pagehide'), false)
returns.rememberFilmCheckout(pay)
listeners.get('pagehide')()
type = 'back_forward'
returns.watchFilmReturn()
assert.equal(replaced.length, 2)
location.pathname = '/film-complete'
location.search = '?intent=' + intentId + '&session_id=cs_test'
returns.watchFilmReturn()
assert.equal(entries.size, 0)
type = 'reload'
returns.watchFilmReturn()
assert.equal(replaced.length, 2)
console.log('OK · prices, expiry, currencies, credit rules, eligibility, native app, saved order, history and ' + changes.length + ' rejected mutations')
