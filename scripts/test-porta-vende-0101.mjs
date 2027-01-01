// Offline fixtures. No live checkout, storage or film requests.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
const { portaMoney, portaPlanCheckout, portaPlanNotice } = load('lib/growth/portaCheckout2912')
const { paypalPlanMinor } = load('lib/paypalCatalog')
const photos = ['one.webp', 'two.webp', 'three.webp']
const scenes = ['A stranger appears in the rain.', 'The clock stops at midnight.', 'The lighthouse flashes twice.']
const house = { enabled: true, paid: false, prices: Object.fromEntries(['starter', 'basic', 'pro'].map(t => [t, { monthly: paypalPlanMinor(t, 'monthly') }])) }
const { monthlyFirstMonthMinor, monthlyFirstMonthPercentAt } = load('lib/billing/monthlyFirstMonthOffer')
const { nextMonthlyDate } = load('lib/growth/portaOferta2912')
const { ofertaDaRevelacao } = load('lib/growth/ofertaDaRevelacao0912')
const nowMs = Date.parse('2027-01-31T12:00:00Z')
const percentOff = monthlyFirstMonthPercentAt(nowMs)
const intentId = '10000000-0000-4000-8000-000000000001'
const videoId = '10000000-0000-4000-8000-000000000002'
const actor = '10000000-0000-4000-8000-000000000003'

function render({ currency = 'usd', regra = 'segundo', left = 1, tier = 'starter', native = false, partner = false, source, audience = null } = {}) {
  const quote = { confirmed: true, currency, region: 'standard', nowMs, percentOff, remaining: () => left }
  const payment = createOfflineLoader({ source, mocks: { react: React, 'react/jsx-runtime': jsx } })('components/billing/PayPalButton0101.tsx')
  const buttons = []
  const read = createOfflineLoader({ source, globals: { window: { Capacitor: { isNativePlatform: () => native, getPlatform: () => 'ios' } } },
    mocks: {
      react: { ...React, useState: initial => React.useState(initial === 'starter' ? tier : initial === null ? partner : initial) },
      'react/jsx-runtime': jsx, '@/lib/analytics': {},
      '@/components/billing/PayPalButton0101': { ...payment, usePayPalScreen: () => audience,
        PayPalButton: props => { buttons.push(props); return React.createElement(payment.PayPalButton, props) } },
      '@/lib/credits/regraNaTela2701': { useRegraDaCompra: () => regra },
      '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
      '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({}) },
      '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
      './useSameFilmQuote': { useSameFilmQuote: () => quote },
      '@/components/growth/useSameFilmQuote': { useSameFilmQuote: () => quote },
      './usePortaFotos2912': { usePortaFotos: () => ({ cover: { title: 'Lamp' }, count: photos.length, photos, loaded: photos }) },
    } })
  const show = (file, props) => renderToStaticMarkup(React.createElement(read(file).default, props))
  if (native) return show('components/FilmReadyFullVersionUpsell.tsx', { actor, videoId, freeFilmSeconds: STANDARD_DURATIONS[0] })
  const html = show(door, { videoId, quote, regra, seconds: STANDARD_DURATIONS[0], texto: { state: 'ready', scenes } })
  const modal = html.match(/<dialog[\s\S]*?<\/dialog>/)[0]
  const plans = show(comparison, { actor, videoId, intentId, language: 'en' })
  return { modal, plans, buttons }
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
assert.equal(nextMonthlyDate(Date.UTC(2028, 0, 31), 'en', 'UTC'), 'Feb 29, 2028')
assert.equal(nextMonthlyDate(Date.UTC(2027, 11, 31), 'en', 'UTC'), 'Jan 31, 2028')
// The evening before, in the Americas, the charge still falls on the local day shown.
assert.equal(nextMonthlyDate(Date.UTC(2027, 1, 1, 1), 'en', 'America/New_York'), 'Feb 28, 2027')
assert.equal(nextMonthlyDate(Date.UTC(2027, 1, 1, 1), 'en', 'UTC'), 'Mar 1, 2027')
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

const cssPath = 'components/growth/portaDoFilme2912.css'
const pricingPath = 'app/pricing/PricingClient.tsx'
const returnPath = 'app/film-complete/page.tsx'
const languages = [...load('lib/ui/interfaceLanguage').INTERFACE_LANGUAGE_OPTIONS.map(l => l.code), 'he']
for (const auto of [true, false]) {
  const translations = languages.map(lang => portaPlanNotice(lang, auto))
  assert.equal(new Set(translations).size, languages.length)
  assert.ok(translations.every(line => line.length > 10 && !/Stripe|PayPal|Starter|Creator/.test(line)))
  assert.equal(portaPlanNotice('unknown', auto), portaPlanNotice('en', auto))
}
for (const tier of ['starter', 'basic', 'pro']) {
  assert.equal(portaPlanCheckout(intentId, tier, 'annual', 'en'), null)
  for (const currency of ['usd', 'brl']) {
    const { modal, plans, buttons } = render({ tier, currency, audience: house })
    assert.ok(plans.includes(portaPlanNotice('en', tier !== 'pro')))
    if (currency === 'brl') {
      assert.equal(buttons.length, 0)
      assert.doesNotMatch(modal + plans, /PayPal/)
    } else if (tier === 'pro') {
      assert.doesNotMatch(plans, /PayPal/)
    } else {
      assert.ok(modal.includes('or pay with PayPal') && plans.includes('or pay with PayPal'))
      assert.equal(buttons[1].tier, tier)
    }
  }
}
const sourceText = (path, change) => change(path, readFileSync(path, 'utf8').replaceAll('\r', ''))
function screenContracts(change = (_, text) => text) {
  const css = sourceText(cssPath, change)
  const page = sourceText(returnPath, change)
  const pricing = sourceText(pricingPath, change)
  const { modal, plans, buttons } = render({ source: change, audience: house })
  const client = render({ source: change, tier: 'pro' })
  assert.doesNotMatch(client.modal + client.plans, /PayPal/)
  assert.equal(client.buttons.length, 0)
  assert.ok(modal.includes('Compare plans') && modal.includes('or pay with PayPal'))
  assert.ok(plans.includes('or pay with PayPal'))
  assert.deepEqual(buttons.map(p => [p.billing, p.video, p.film]), [['monthly', videoId, undefined], ['monthly', undefined, intentId]])
  assert.match(page, /!paypal && !\/\^cs_/)
  assert.match(pricing, /sourceFilmId && <a href=.*film-ready/)
  assert.match(pricing, /<PayPalButton audience=\{paypal\} tier=\{tier\} billing=\{billing\}/)
  assert.match(pricing, /film=\{portaPlanCheckout\(pedidoDoFilme, tier, billing, menuLanguage\) \? pedidoDoFilme : undefined\}/)
  assert.equal((pricing.match(/\{upiNotice\}/g) ?? []).length, 3)
  assert.match(pricing, /upiNotice = pedidoDoFilme && .*portaPlanNotice\(menuLanguage, false\)/)
  assert.match(pricing, /portaPlanNotice\(menuLanguage, !!portaPlanCheckout\(pedidoDoFilme, tier, billing, menuLanguage\)\)/)
  assert.ok(plans.includes('Your full film starts right after payment.'))
  assert.ok(client.plans.includes('This payment won’t start your full film.'))
  const cards = modal.match(/<li data-photo="true">.*?<\/li>/g)
  assert.equal(cards?.length, 3)
  for (const [i, line] of [scenes[0], scenes[1], 'The lighthouse flashes…'].entries()) {
    assert.ok(cards[i].includes(photos[i]) && cards[i].includes('title="' + line + '">' + line + '</p>'))
  }
  assert.doesNotMatch(css, /\.pf-scenes[^{]*p\s*\{[^}]*display:\s*none/)
  assert.match(css, /\.pf-scenes li\[data-photo=true\]::after[^}]*linear-gradient/)
  assert.match(css, /\.pf-scenes li \{[^}]*align-items:flex-end/)
  assert.match(css, /\.pf-scenes p \{[^}]*-webkit-line-clamp:2/)
  assert.match(css, /min-height:800px\) \{\s*\.pf-scenes p \{ -webkit-line-clamp:3/)
  assert.match(css, /\.pf-player \{[^}]*width:min\(100%,31.5svh,315px\)[^}]*aspect-ratio:9\/16; object-fit:contain/)
  assert.match(css, /\.pf-player\[poster\] \{ object-fit:cover;/)
  const player = page.match(/<video className="pf-player"[\s\S]*?\/>/)?.[0]
  assert.ok(player?.includes("onPlaying={event => event.currentTarget.removeAttribute('poster')}"))
  assert.ok(player?.includes('controls playsInline') && player.includes('src={sourceUrl}'))
  assert.doesNotMatch(player, /autoPlay|muted/i)
  assert.match(page, /src=\{sourceUrl\} \/>\s*<FilmPlanComparison/)
}
screenContracts()
const brokenScreens = [
  [door, 'billing="monthly"', 'billing="annual"'],
  [door, 'video={second ? undefined : videoId}', 'video="wrong"'],
  [comparison, 'film={intentId}', 'film={videoId}'],
  [returnPath, '!paypal && !', '!'],
  [pricingPath, 'portaPlanNotice(menuLanguage, false)', 'portaPlanNotice(menuLanguage, true)'],
  [comparison, 'portaPlanNotice(language, !!checkout)', 'portaPlanNotice(language, true)'],
  [door, 'title={line}', 'title=""'],
  [cssPath, 'li[data-photo=true]::after', 'li[data-photo=false]::after'],
  [cssPath, '.pf-scenes p { display:-webkit-box;', '.pf-scenes p { display:none;'],
  [cssPath, '.pf-scenes p { -webkit-line-clamp:3', '.pf-scenes p { -webkit-line-clamp:5'],
  [cssPath, 'aspect-ratio:9/16', 'aspect-ratio:16/9'],
  [returnPath, "removeAttribute('poster')", "removeAttribute('title')"],
  [returnPath, 'className="pf-player"', 'className="pf-player" autoPlay'],
]
for (const [path, before, after] of brokenScreens) {
  let mutated = false
  assert.throws(() => screenContracts((file, text) => {
    if (file !== path) return text
    mutated = text.includes(before)
    return text.replace(before, after)
  }), { code: 'ERR_ASSERTION' }, before)
  assert.ok(mutated, before)
}
console.log('OK · payment routes, plan copy, scene captions, portrait player and ' + brokenScreens.length + ' rejected mutations')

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
const tap = (pathname, search) => listeners.get('click')({ target: { closest: () => ({ pathname, search }) } })
returns.rememberFilmCheckout(pay)
tap(pay.pathname, pay.search)
assert.ok(listeners.has('pagehide'), 'second tap on the same button')
tap('/pricing', '?door=2912&film_complete=' + intentId)
assert.equal(listeners.has('pagehide'), false, 'leaving for another page')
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
