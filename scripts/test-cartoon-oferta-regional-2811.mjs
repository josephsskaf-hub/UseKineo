import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { setImmediate } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')
const offer = 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx'
const page = 'app/free-ai-shorts/[niche]/page.tsx'
const data = 'lib/seo/paginasLote1.ts'
const route = 'app/api/geo/route.ts'
const analytics = '@/lib/analytics'
const actor = '@/components/AccountActorContext'
const example = { id: 'raposa-lanterna', title: 'Fox and the lantern', poster: '/fox.jpg', video: '/fox.mp4' }
const ideas = ['3D animated short: A tiny dinosaur cannot stop dancing at bedtime.']
const text = '  Uma raposa & um farol\nA  lantern at dusk.  '
const tracking = 'utm_source=test-external&utm_source_platform=partner&utm_id=real-5&gclid=captured'
const checkout = loader()('lib/checkoutPricing')
const settlement = loader()('lib/settlementCurrency')

function storage() {
  const records = new Map()
  return { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) }
}

async function geo(country, language, overrides = {}) {
  const load = loader({
    '@/lib/dodo': { dodoMode: () => 'test', localMethodFor: () => null },
    'next/server': { NextResponse: { json: (body, init) => ({ body, ...init }) } },
  }, overrides)
  const headers = new Headers()
  if (country !== undefined) headers.set('x-vercel-ip-country', country)
  if (language) headers.set('accept-language', language)
  const result = await load(route).GET({ headers })
  assert.match(result.headers['Cache-Control'], /private, no-store/)
  return result.body
}

async function mount(response, overrides = {}, { failStorage = false, delayedActor = false } = {}) {
  let next = 0
  const states = []
  const actions = []
  const events = []
  let account = delayedActor ? undefined : null
  globalThis.sessionStorage = storage()
  globalThis.localStorage = storage()
  if (failStorage) sessionStorage.setItem = () => { throw new Error('not available') }
  globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { assign: href => actions.push(new URL(href, 'https://example.invalid')) } }
  globalThis.fetch = async (path, options) => {
    assert.equal(path, '/api/geo')
    assert.equal(options.cache, 'no-store')
    return { ok: response !== null, json: async () => response }
  }
  let didMount = false
  const effects = []
  const load = loader({
    react: { ...React,
      useRef: init => states[next++] ??= { current: init },
      useState: init => {
        const index = next++
        if (!Object.hasOwn(states, index)) states[index] = init
        return [states[index], value => { states[index] = value }]
      },
      useLayoutEffect: effect => { if (!didMount) effects.push(effect) }, useEffect: effect => { if (!didMount) effects.push(effect) },
    },
    [analytics]: { editorSignupAttribution: () => new URLSearchParams(tracking), trackEvent: (...args) => events.push(args), trackClosedEvent: (...args) => events.push(args) },
    [actor]: { useAccountActor: () => account },
  }, overrides)
  const draw = () => {
    next = 0
    return load(offer).default({ ideas, example })
  }
  const ssr = renderToStaticMarkup(draw())
  didMount = true
  effects.forEach(effect => effect())
  await setImmediate()
  return { load, actions, events, draw, ssr, html: () => renderToStaticMarkup(draw()), setAccount: id => { account = id } }
}

function descend(node, test) {
  if (!React.isValidElement(node)) return undefined
  if (test(node)) return node
  return React.Children.toArray(node.props.children).map(child => descend(child, test)).find(Boolean)
}

function edit(tab, value = text) {
  const textarea = descend(tab.draw(), node => node.type === 'textarea')
  textarea.props.onChange({ currentTarget: { value } })
}

function click(tab, path) {
  const link = descend(tab.draw(), node => node.type === 'a' && node.props.href.startsWith(path + '?'))
  assert.ok(link, path)
  let prevented = false
  link.props.onClick({ preventDefault() { prevented = true } })
  assert.equal(prevented, true, 'typed text requires a draft before navigation')
  return tab.actions.at(-1)
}

function assertHandoff(url, path) {
  assert.equal(url.pathname, path)
  assert.equal(url.searchParams.get('intent_campaign'), 'push63_niche_cartoon')
  for (const [key, value] of new URLSearchParams(tracking)) assert.equal(url.searchParams.get(key), value, key)
  for (const key of ['idea', 'prompt', 'ideia', 'script', 'create_intent']) assert.equal(url.searchParams.has(key), false, key)
  assert.match(url.searchParams.get('draft'), /^[a-f0-9-]{36}$/i)
}

async function regionCases(overrides = {}) {
  const [br, us, india, indiaBrl, missing, unknown, tor, invalid] = await Promise.all([
    geo('BR', undefined, overrides), geo('us', undefined, overrides), geo('IN', 'en-US', overrides), geo('IN', 'pt-BR', overrides),
    geo(undefined, undefined, overrides), geo('XX', undefined, overrides), geo('T1', undefined, overrides), geo('USA', undefined, overrides),
  ])
  assert.deepEqual([br, us, india, indiaBrl, missing, unknown, tor, invalid].map(g => g.first_film_country_eligible), [true, true, false, false, null, null, null, null])
  const usdAmount = checkout.getTierPrice('starter', 'usd')
  const brlAmount = settlement.planSettlementAmountMinor('starter', 'monthly', 'brl', usdAmount)
  const expectedBrl = settlement.formatSettlementMoney('brl', brlAmount) + ' BRL/month'
  const paid = await mount(india, overrides)
  assert.match(paid.html(), /data-country-offer="paid"/)
  const paidPrimary = descend(paid.draw(), node => node.type === 'a' && node.props.className === 'niche-cartoon-primary')
  assert.equal(new URL(paidPrimary.props.href, 'https://www.usekineo.com').pathname, '/create/cartoon', 'paid primary opens the editor before plans')
  assert.ok(paid.html().includes(settlement.formatSettlementMoney('usd', usdAmount) + ' USD/month'), 'paid display price follows checkout')
  assert.doesNotMatch(paid.html(), /film free|Try my first film/i)
  assert.doesNotMatch(paid.html(), /is free as a cartoon-style film|Make my free cartoon-style film/i, 'paid country cannot receive free offer')
  assert.match(paid.html(), /<video[^>]+src="\/fox.mp4"/)
  const free = await mount(br, overrides)
  assert.match(free.html(), /eligible accounts in Film/)
  assert.match(free.html(), /first 15-second film free/)
  assert.ok(free.html().includes(expectedBrl), 'BRL follows the settlement table, even beside Film')
  const paidBrl = await mount(indiaBrl, overrides)
  assert.ok(paidBrl.html().includes(expectedBrl), 'payment currency and trial region are independent')
  for (const geo of [missing, null, { country: 'US', first_film_country_eligible: 'true', settlement_currency: 'usd' }]) {
    const neutral = await mount(geo, overrides)
    assert.match(neutral.html(), /data-country-offer="unknown"/)
    assert.doesNotMatch(neutral.html(), /film free|Try my first film|USD\/month|BRL\/month/i)
    assert.match(neutral.html(), /See Cartoon plans/)
  }
  assert.equal(free.ssr, paid.ssr, 'cached SSR is identical for every country')
  assert.match(free.ssr, /data-country-offer="unknown"/)
  assert.doesNotMatch(free.ssr, /film free|Try my first film|USD\/month|BRL\/month/i)
}

async function handoffs(overrides = {}) {
  const fixed = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' }, overrides)
  edit(fixed)
  const film = click(fixed, '/create/film')
  assertHandoff(film, '/create/film')
  const restored = fixed.load('lib/create/publicEditor').restoreFilm(film.searchParams.get('draft'))
  assert.equal(restored.text, text)
  assert.equal(restored.duration, 15)
  assert.equal(fixed.events[0][1].destination, '/create/film')

  const paid = await mount({ first_film_country_eligible: false, settlement_currency: 'usd' }, overrides)
  edit(paid)
  const plans = click(paid, '/pricing')
  assertHandoff(plans, '/pricing')
  assert.equal(plans.searchParams.get('from'), 'cartoon')
  assert.equal(plans.searchParams.get('tier'), 'starter')
  const billingParams = Object.fromEntries(plans.searchParams)
  const pricing = 'lib/growth/pricingPlanChoiceAttribution.ts'
  const withAnnualDefault = loader({}, mutate(pricing, "KINEO_PRICING_MENSAL_1111 = 'on'", "KINEO_PRICING_MENSAL_1111 = 'off'"))(pricing)
  assert.equal(withAnnualDefault.pricingBillingHandoff(billingParams).initialBilling, 'monthly', 'CTA stays monthly with an annual default')
  const store = paid.load('lib/kidsCartoon/cartoonReturnDraft')
  const ref = plans.searchParams.get('draft')
  const draft = store.readCartoonReturn(ref, null)
  assert.equal(draft.idea, text)
  assert.equal(store.readCartoonReturn(ref, 'other-user'), null)
  assert.ok(checkout.TIER_CREDITS.starter >= paid.load('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, draft.duration))
  const cartoon = click(paid, '/create/cartoon')
  assertHandoff(cartoon, '/create/cartoon')
  assert.equal(cartoon.searchParams.get('resume'), '1')
  assert.equal(store.readCartoonReturn(cartoon.searchParams.get('draft'), null).idea, text)
  const secondary = descend(paid.draw(), node => node.type === 'a' && node.props.href.startsWith('/create/cartoon?') && !node.props.className)
  assert.ok(secondary, 'secondary Cartoon editor link')
  secondary.props.onClick({ preventDefault() {} })
  const secondaryCartoon = paid.actions.at(-1)
  assertHandoff(secondaryCartoon, '/create/cartoon')
  assert.equal(store.readCartoonReturn(secondaryCartoon.searchParams.get('draft'), null).idea, text)
  const cartoonClicks = paid.events.filter(([name, event]) => name === 'organic_cta_clicked' && event.destination === '/create/cartoon')
  assert.deepEqual(cartoonClicks.map(([, event]) => ({ placement: event.placement, position: event.cta_position })), [
    { placement: 'cartoon_cartoon', position: 'primary' },
    { placement: 'cartoon_cartoon', position: 'secondary' },
  ], 'Cartoon editor clicks keep the existing placement and distinguish position')
  const tooLongForCartoon = 'ç'.repeat(301)
  edit(paid, tooLongForCartoon)
  assert.equal(click(paid, '/pricing'), secondaryCartoon, 'Pricing does not redirect an oversized draft to Cartoon')
  assert.match(paid.html(), /Shorten your idea to 300 characters/)
  assert.match(paid.html(), /See plans in a new tab/)
  assert.equal(descend(paid.draw(), node => node.type === 'textarea').props.value, tooLongForCartoon)

  const blocked = await mount({ first_film_country_eligible: false, settlement_currency: 'usd' }, overrides, { failStorage: true })
  edit(blocked)
  assert.equal(click(blocked, '/pricing'), undefined)
  assert.match(blocked.html(), /role="alert"/)
  assert.equal(descend(blocked.draw(), node => node.type === 'textarea').props.value, text)

  const slow = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' }, overrides, { delayedActor: true })
  const longIdea = 'a'.repeat(997) + ' é '
  edit(slow, longIdea)
  slow.setAccount(null)
  assert.equal(descend(slow.draw(), node => node.type === 'textarea').props.value, longIdea, 'initial unknown session becomes the same visitor')
  assert.equal(click(slow, '/create/cartoon'), undefined)
  assert.match(slow.html(), /Shorten your idea to 300 characters/)
  assert.equal(descend(slow.draw(), node => node.type === 'textarea').props.value, longIdea, 'oversized Cartoon paste kept intact')
  const longFilm = click(slow, '/create/film')
  assert.equal(slow.load('lib/create/publicEditor').restoreFilm(longFilm.searchParams.get('draft')).text, longIdea)
  edit(slow, longIdea + 'z')
  assert.equal(click(slow, '/create/film'), longFilm, 'over-limit Film click leaves the previous navigation unchanged')
  assert.equal(descend(slow.draw(), node => node.type === 'textarea').props.value, longIdea + 'z')
  slow.setAccount('actor-A')
  assert.equal(descend(slow.draw(), node => node.type === 'textarea').props.value, '')
  edit(slow, 'Account A story')
  slow.setAccount('actor-B')
  assert.equal(descend(slow.draw(), node => node.type === 'textarea').props.value, '', 'no draft crosses real accounts')
}

await regionCases()
await handoffs()

// Both fox entry points should carry Lumi into the private draft. A custom
// story still takes precedence (including whitespace and punctuation above).
const starter = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' })
// Desde 24/12 a primeira tela tem só título, uma frase, a caixa e o botão: os planos vêm logo abaixo, sem link no topo.
const starterHtml = starter.html()
assert.ok(!starterHtml.slice(0, starterHtml.indexOf('class="nc-below"')).includes('#cartoon-plans'))
assert.ok(starterHtml.indexOf('id="cartoon-plans"') > starterHtml.indexOf('id="niche-cartoon-idea"'))
assert.ok(descend(starter.draw(), n => n.props.id === 'cartoon-plans' && n.props.tabIndex === -1))
const intro = click(starter, '/create/film')
const fox = starter.load('lib/create/publicEditor').restoreFilm(intro.searchParams.get('draft'))
assert.match(fox.text, /Lumi.*fox.*lantern/)
assert.equal(fox.duration, 15)
assert.ok(!intro.href.includes('Lumi') && intro.searchParams.get('look') === 'animated3d')
globalThis.document = { getElementById: () => null }
try {
  for (const label of ['Try Lumi’s story →', 'Use the fox story idea']) {
    const tab = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' })
    const choose = descend(tab.draw(), n => n.type === 'button' && n.props.children === label)
    choose.props.onClick()
    const plans = click(tab, '/pricing')
    assertHandoff(plans, '/pricing')
    const copy = tab.load('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(plans.searchParams.get('draft'), null)
    assert.equal(copy.character, 'lumi')
    assert.equal(copy.idea, fox.text)
    assert.ok(!plans.href.includes('Lumi'))
  }
  const sequel = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' })
  const nextButton = tab => descend(tab.draw(), n => n.type === 'button' && n.props.children === 'Edit episode 2 ↑')
  nextButton(sequel).props.onClick()
  assert.equal(sequel.actions.length, 0, 'selecting episode 2 never charges or navigates')
  assert.equal(nextButton(sequel), undefined, 'a draft cannot be replaced by the sample')
  assert.ok(sequel.events.some(([name]) => name === 'cartoon_sequel_idea_selected'))
  assert.deepEqual(sequel.events.find(([name]) => name === 'cartoon_sequel_idea_selected'),
    ['cartoon_sequel_idea_selected', { source:'push63_niche_cartoon', variant:'lumi_2112' }, '/free-ai-shorts/cartoon'])
  assert.ok(!JSON.stringify(sequel.events).includes('glowing lantern home'))
  const url = click(sequel, '/create/cartoon')
  assertHandoff(url, '/create/cartoon')
  const saved = sequel.load('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(url.searchParams.get('draft'), null)
  assert.equal(saved.character, 'lumi')
  assert.ok(saved.idea.includes('glowing lantern home') && !url.href.includes('lantern'))
  const typed = await mount({ first_film_country_eligible: false, settlement_currency: 'usd' })
  edit(typed)
  assert.equal(nextButton(typed), undefined, 'protect manual work')
  assert.equal(descend(typed.draw(), n => n.type === 'textarea').props.value, text)
  const option = (tab, label) => descend(tab.draw(), n => n.type === 'button' && n.props.children === label)
  const bridge = 'A hidden bridge'
  option(typed, bridge).props.onClick()
  assert.equal(nextButton(typed), undefined)
  assert.equal(descend(typed.draw(), n => n.type === 'textarea').props.value, text, 'preview keeps a manual draft intact')
  for (const route of ['/create/film', '/create/cartoon', '/pricing']) {
    const tab = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' })
    option(tab, 'Try Lumi’s story →').props.onClick()
    option(tab, bridge).props.onClick()
    assert.equal(option(tab, bridge).props['aria-pressed'], true)
    assert.equal(descend(tab.draw(), n => n.type === 'textarea').props.value, fox.text)
    nextButton(tab).props.onClick()
    const chosen = descend(tab.draw(), n => n.type === 'textarea').props.value
    assert.match(chosen, /Lumi.*green cape.*lantern.*bridge/)
    assert.equal(tab.actions.length, 0)
    option(tab, 'A glowing heart').props.onClick()
    assert.equal(nextButton(tab), undefined, 'only an untouched opening can switch to episode two')
    const edited = chosen + ' Three bells ring.'
    edit(tab, edited)
    const result = click(tab, route)
    assertHandoff(result, route)
    assert.doesNotMatch(result.href + JSON.stringify(tab.events), /bridge|Three.bells/)
    const id = result.searchParams.get('draft')
    if (route === '/create/film') {
      assert.equal(tab.load('lib/create/publicEditor').restoreFilm(id).text, edited)
    } else {
      const draft = tab.load('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(id, null)
      assert.equal(draft.idea, edited)
      assert.equal(draft.character, 'lumi')
    }
  }
} finally { delete globalThis.document }

const plain = () => null
const makePage = overrides => loader({
  [analytics]: {}, [actor]: { useAccountActor: () => null },
  'next/link': ({ children, ...props }) => React.createElement('a', props, children),
  'next/navigation': { notFound: () => { throw new Error('404') } },
  '@/components/Footer': plain, '@/components/seo/BuyerQuestions2111': { BuyerBatch2Lead: plain, BuyerBatch2Details: plain },
  '@/components/seo/TrafficCitation2310': { CitationDirectAnswer: plain, CitationDetails: plain },
  '@/components/NicheHouseFilm': plain, '@/components/BuyCreatorCta': plain,
  '@/components/OrganicCtaLink': ({ children, href }) => React.createElement('a', { href }, children),
  '@/components/seo/PaginaClara': { PaginaClaraTopo: plain, PaginaClaraCards: plain, PaginaClaraVitrine: plain },
  '@/app/youtube-shorts-from-topic/TopicGeneratorForm': plain,
}, overrides)(page)
const before = Object.fromEntries([page, data].map(file => [file, execFileSync('git', ['show', `ef87fcf4c:${file}`], { encoding: 'utf8' })]))
const candidate = makePage({})
const baseline = makePage(before)
const params = niche => ({ params: { niche } })
assert.equal(candidate.dynamic, 'force-static')
assert.deepEqual(candidate.generateStaticParams(), baseline.generateStaticParams())
const html = renderToStaticMarkup(candidate.default(params('cartoon')))
const meta = candidate.generateMetadata(params('cartoon'))
assert.match(html, /<main[^>]+data-cartoon-landing=""/)
assert.ok(html.includes('.kpl[data-cartoon-landing] .kpc-caixa{display:none}'), 'keep the generic mobile Film button off the Cartoon offer only')
assert.doesNotMatch(html, /Create my free Short|Make my best .* free|every 24h|Ready in about 6 minutes|Start free —/i)
assert.match(meta.description, /^Free first film, no card: a complete narrated Short with AI scenes, voiceover, captions and music \(\d+-second, watermarked\) in supported countries\./)
assert.match(meta.description, /Cartoon editor for series uses paid plan credits/)
// BreadcrumbList can precede the FAQ. Check the actual FAQ regardless of order.
const faq = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  match => JSON.parse(match[1])).find(schema => schema['@type'] === 'FAQPage')
assert.ok(faq, 'Cartoon FAQ is present')
assert.match(faq.mainEntity[0].acceptedAnswer.text, /Cartoon editor uses paid plan credits/)
for (const niche of ['ocean', 'money', 'localbusiness']) {
  const current = renderToStaticMarkup(candidate.default(params(niche)))
  // KINEO-NOME-HONESTO-2511. Only the historical Standard name changes in the ocean answer and its JSON-LD.
  const historical = renderToStaticMarkup(baseline.default(params(niche)))
  const previous = niche === 'ocean'
    ? historical.replaceAll('clean 60-second films on Seedance 1.5; Studio at', 'clean 60-second films on Gemini Omni Flash 1.2; Studio at')
    : historical
  if (niche === 'ocean') {
    assert.notEqual(previous, historical, 'dated baseline contains the historical engine name')
    assert.match(current, /clean 60-second films on Gemini Omni Flash 1\.2; Studio at/)
    assert.doesNotMatch(current, /clean 60-second films on Seedance/)
  }
  if (niche === 'localbusiness') {
    assert.equal(current, previous, 'business ad intake keeps its own layout')
  } else {
    const content = (markup, pattern) => (markup.match(pattern) ?? []).sort()
    assert.match(current, /data-kineo="arrival-fold"/, niche)
    assert.deepEqual(content(current, /<h1\b[^>]*>[^<]*<\/h1>/g), content(previous, /<h1\b[^>]*>[^<]*<\/h1>/g), niche)
    // The line about the script leads to the free writer unless that topic has a published shelf (test-links-ajuda-e-404-2512); every other paragraph stays.
    const script = /scripts? first\?/, paragraphs = markup => content(markup, /<p\b[^>]*>[\s\S]*?<\/p>/g)
    assert.equal(paragraphs(current).filter(p => script.test(p)).length, paragraphs(previous).filter(p => script.test(p)).length, niche)
    assert.deepEqual(paragraphs(current).filter(p => !script.test(p)), paragraphs(previous).filter(p => !script.test(p)), niche)
    assert.deepEqual(content(current, /<script type="application\/ld\+json">[\s\S]*?<\/script>/g), content(previous, /<script type="application\/ld\+json">[\s\S]*?<\/script>/g), niche)
  }
  assert.deepEqual(candidate.generateMetadata(params(niche)), baseline.generateMetadata(params(niche)), niche)
}

function mutate(file, from, to) {
  const original = read(file)
  assert.ok(original.includes(from), 'mutation source: ' + from)
  return { [file]: original.replace(from, to) }
}
await assert.rejects(regionCases(mutate(route, 'confirmedCountry === null ? null', 'confirmedCountry === null ? true')), /deep-equal/)
await assert.rejects(regionCases(mutate(route, 'private, no-store, max-age=0', 'public, max-age=3600')), /private, no-store/)
await assert.rejects(regionCases(mutate(offer, 'offer?.eligible === true && <p><strong>', 'offer !== null && <p><strong>')), /paid country cannot receive free offer/)
await assert.rejects(regionCases(mutate(offer, 'className="niche-cartoon-primary" href={href(\'cartoon\')}', 'className="niche-cartoon-primary" href={href(\'plans\')}')), /paid primary opens the editor before plans/)
await assert.rejects(regionCases(mutate(offer, 'planSettlementAmountMinor(tier, \'monthly\', offer.currency, getTierPrice(tier, \'usd\'))', 'getTierPrice(tier, \'usd\')')), /BRL follows/)
await assert.rejects(handoffs(mutate(offer, "q.set('intent_campaign', CARTOON_LANDING_CAMPAIGN)", "q.delete('intent_campaign')")), /push63_niche_cartoon/)
await assert.rejects(handoffs(mutate(offer, 'idea: text, ideaId:', "idea: '', ideaId:")), /Uma raposa/)
await assert.rejects(handoffs(mutate(offer, "if (destination === 'plans' && draft) q.set('from', 'cartoon')", "if (destination === 'plans' && draft) { q.set('from', 'cartoon'); q.set('idea', idea) }")), /idea/)
await assert.rejects(handoffs(mutate('lib/create/useTextoPublico.ts', 'pending.current === edit', 'false')), /same visitor/)
await assert.rejects(handoffs(mutate('lib/create/useTextoPublico.ts', 'edit.owner === owner', 'true')), /no draft crosses|expected values to be strictly equal/i)
await assert.rejects(handoffs(mutate(offer, "q.set('billing', 'monthly')", "q.delete('billing')")), /CTA stays monthly/)
await assert.rejects(handoffs(mutate(offer, 'cta_position: position', "cta_position: 'primary'")), /distinguish position/)
console.log('Cartoon offer: 8 country inputs, shared SSR, settlement price + paid credits, editor before plans, CTA position, monthly handoff, private drafts, typed lengths, account isolation, no storage, scoped metadata, 12 mutants.')
