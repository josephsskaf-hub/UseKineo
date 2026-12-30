// Offline. Runs the ready-slot expression, the episode rules, the offer component and the real card.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const load = createOfflineLoader()
const rules = load('lib/growth/telaPronta2212.ts')
const policy = load('lib/growth/ofertaMesmoFilme0712.ts')
const pricing = load('lib/checkoutPricing.ts')
const { creditCostForDuration } = load('lib/credits/engineCost.ts')
const film = '00000000-0000-4000-8000-000000000021'
const other = '00000000-0000-4000-8000-000000000022'
const actor = 'fixture-owner'
const episode = { title: 'The Keeper Comes Back', script: 'HOOK\nThe lamp was lit again.', parentId: film }
const transpile = (code, name) => ts.transpileModule(code, { fileName: name, compilerOptions: {
  target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
function run(file, imports, globals = {}) {
  const exports = {}
  vm.runInNewContext(transpile(read(file), file), { exports, URLSearchParams, AbortController, ...globals,
    require(id) { assert.ok(Object.hasOwn(imports, id), 'Unexpected dependency: ' + id); return imports[id] } })
  return exports
}
let n = 0
const ok = label => { n++; console.log('ok · ' + label) }

// 1. Which episode may open the card
assert.equal(rules.readyEpisodeTitle(film, episode), episode.title)
for (const [f, e] of [[film, null], [null, episode], [other, episode], [film, { ...episode, parentId: null }], [film, { ...episode, script: ' ' }],
  [film, { ...episode, title: ' ' }], [film, { ...episode, title: 'Next chapter' }], [film, { ...episode, title: 'Episode 2' }]])
  assert.equal(rules.readyEpisodeTitle(f, e), null)
assert.equal(rules.readyEpisodeTitle(film, episode, false), null)
ok('only the real title written for this film opens the card')

// 2. The promise is the plan's own arithmetic
const cost = creditCostForDuration('cinematic_ai', true, rules.NEXT_EPISODE_SECONDS)
const credits = pricing.TIER_CREDITS.starter
assert.ok(cost > 0 && cost <= credits)
const shorts = Math.floor(credits / creditCostForDuration('cinematic_ai', true, rules.SHORT_FILM_SECONDS))
assert.ok(shorts >= 2)
assert.ok(load('lib/standardDurations.ts').STANDARD_DURATIONS.includes(rules.NEXT_EPISODE_SECONDS))
const seen = new Set()
for (const lang of ['en', 'de', 'fr', 'es', 'pt']) {
  const t = rules.readyEpisodeCopy(lang, episode.title)
  for (const value of [credits, rules.NEXT_EPISODE_SECONDS, rules.SHORT_FILM_SECONDS, shorts, pricing.INDIVIDUAL_PLAN_NAMES.starter, 'Standard']) assert.ok(t.covers.includes(String(value)), lang)
  assert.doesNotMatch(JSON.stringify(t), /[{][a-z]+[}]|[$]/)
  seen.add(t.kicker)
}
assert.equal(seen.size, 5)
assert.equal(rules.readyEpisodeCopy('xx', episode.title).kicker, rules.readyEpisodeCopy('en', episode.title).kicker)
assert.equal(rules.readyEpisodeCopy('en', null), null)
assert.equal(rules.readyEpisodeCopy('en', episode.title, credits + 1, credits), null)
ok('five languages, cost and credits from the code, no promise the plan cannot pay')

// 3. The slot in the product: eligible, no episode, another film, paid account
const generator = read('app/(dashboard)/generate/GenerateClient.tsx')
const from = generator.indexOf('const readyEpisode ='), to = generator.indexOf('// Aguarde a recuperação do filme em curso e o saldo do pacote.')
assert.ok(from > 0 && to > from)
const eligibleRule = generator.match(/const sameFilmEligible = ([\s\S]+?)\n  const /)[1]
function slot({ prioridadeLivre = true, nextEpisode = episode, card = 'same_film', ...account } = {}) {
  const scope = { sameFilmOfferEnabled: true, episodeActor: actor, initialUserId: actor, phase: 'done', publicVideoId: film,
    finalVideoUrl: 'file', serverWatermark: true, wmUnlocking: false, activationAccountStatus: 'free', notPaidProven: true, hasPaid: false, planTier: 'free', ...account }
  const exports = {}
  vm.runInNewContext(transpile(generator.match(/const destaque = useMensagem\([^\n]+/)[0] + '\n' + generator.slice(from, to) + '\nexport const out = readyOfferForFilm("ordinary")', 'slot.tsx'), {
    ...scope, useMensagem: (tipo, ativo) => tipo === 'entrega' && ativo && prioridadeLivre, READY_CARD_2312: card, exports, require: () => jsx, SameFilmDownloadOffer: 'offer', readyEpisodeTitle: rules.readyEpisodeTitle, nextEpisode,
    sameFilmEligible: vm.runInNewContext(eligibleRule, scope), fullVersionOfferEligible: true, playerFailed: false, capacityLocale: 'en',
    intentCampaign: null, sameFilmImpression: { current: null }, postFilmPlans: true, sameFilmRequested: false })
  return exports.out
}
assert.equal(slot({ prioridadeLivre: false }), null, 'aviso financeiro toma o lugar da oferta')
assert.equal(slot({ phase: 'failed' }), null)
assert.equal(slot().props.episodeTitle, episode.title)
assert.equal(slot().props.fallback, 'ordinary')
assert.equal(rules.READY_CARD_2312, 'full_version')
assert.equal(slot({ card: rules.READY_CARD_2312 }), 'ordinary', 'the full version is the card on sale')
assert.equal(slot({ nextEpisode: null }).props.episodeTitle, null)
assert.equal(slot({ nextEpisode: { ...episode, parentId: other } }).props.episodeTitle, null)
for (const paid of [{ hasPaid: true }, { planTier: 'starter' }, { activationAccountStatus: 'paid' }, { notPaidProven: false }]) assert.equal(slot(paid), 'ordinary')
const player = generator.indexOf('data-testid="done-download-top"'), follow = generator.indexOf('followUp={<>{readyOfferForFilm(')
assert.ok(player > 0 && follow > player, 'Free download stays outside the offer slot, above it')
ok('slot: eligible opens with the episode; no episode or another film keeps the old card; paid accounts see neither')

// 4. The offer component: same checkout, same events, one new field
async function mount({ title = episode.title, placement = 'ready', status = 'stored' } = {}) {
  let i = 0, observe = null
  const state = [], effects = [], events = [], checkouts = [], saves = [], impression = { current: null }, node = {}
  const hooks = {
    useState(v) { const k = i++; if (!(k in state)) state[k] = v; return [state[k], x => { state[k] = typeof x === 'function' ? x(state[k]) : x }] },
    useRef(v) { const k = i++; return state[k] ??= { current: v } },
    useEffect(fn, deps) { const k = i++; if (state[k]?.deps.every((d, j) => Object.is(d, deps[j]))) return; state[k]?.cleanup?.(); state[k] = { deps }; effects.push(() => { state[k].cleanup = fn() }) },
  }
  const { SameFilmDownloadOffer } = run('components/growth/SameFilmDownloadOffer.tsx', {
    react: hooks, 'react/jsx-runtime': jsx, '@/components/growth/DownloadUpsell': { DownloadUpsellCard: () => null },
    '@/lib/analytics': { trackEvent: (name, meta) => { events.push({ name, meta }) } },
    '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, error: null, launch: (tier, url) => { checkouts.push({ tier, url }); return true } }) },
    './useSameFilmQuote': { useSameFilmQuote: () => ({ ready: true, currency: 'usd', region: 'standard', deadline: null, remaining: () => 0 }) },
    '@/lib/growth/ofertaMesmoFilme0712': policy, '@/lib/growth/telaPronta2212': rules, '@/lib/credits/regraNaTela2701': { useRegraDaConta: () => 'filme', useRegraDaCompra: () => 'filme' }, // KINEO-CREDITO-POR-SEGUNDO-2612
    '@/lib/growth/voltaEpisodio2212': { savePaidEpisode: (...kept) => { saves.push(kept) } },
  }, { document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }, performance: { now: () => 0 },
    IntersectionObserver: class { constructor(cb) { observe = cb } observe() {} unobserve() {} disconnect() {} },
    fetch: async () => ({ ok: true, json: async () => ({ video_id: film, status, checkout_ready: true }) }) })
  const paint = next => { i = 0; if (next !== undefined) title = next
    const el = SameFilmDownloadOffer({ actor, film, language: 'en', campaign: null, impression, placement, episodeTitle: title, episodeScript: title ? episode.script : null, fallback: 'ordinary' })
    if (el?.props?.impressionRef) el.props.impressionRef.current = node
    for (const e of effects.splice(0)) e()
    return el }
  paint(); await new Promise(r => setImmediate(r))
  return { el: paint(), paint, events, checkouts, saves, show: () => observe([{ isIntersecting: true, intersectionRatio: 1 }]) }
}
const withEpisode = await mount()
withEpisode.show(); withEpisode.show(); withEpisode.el.props.onBuy()
assert.deepEqual(withEpisode.events.map(e => [e.name, e.meta.layout, e.meta.video_id]),
  [[policy.SAME_FILM_EVENTS.seen, 'next_episode_2212', film], [policy.SAME_FILM_EVENTS.plan, 'next_episode_2212', film]])
const plain = await mount({ title: null })
plain.show(); plain.el.props.onBuy()
assert.ok(plain.events.every(e => e.meta.layout === 'clean_copy') && plain.el.props.episode === null)
assert.deepEqual(withEpisode.checkouts, plain.checkouts, 'The checkout is untouched')
assert.deepEqual(withEpisode.saves.map(s => [s[0], s[1], s[2].title, s[2].script]), [[actor, film, episode.title, episode.script]])
assert.deepEqual(plain.saves, [[actor, film, null]], 'Without the episode a purchase keeps nothing')
const late = await mount({ title: null })
late.show(); late.paint(episode.title); late.show(); late.show()
assert.deepEqual(late.events.map(e => e.meta.layout), ['clean_copy', 'next_episode_2212'], 'An episode that arrives late counts once in its own layout')
assert.equal((await mount({ placement: 'download' })).el.props.episode, null)
assert.equal((await mount({ status: 'unavailable' })).el, 'ordinary')
ok('same checkout and events, layout recorded, one impression per layout')

assert.equal(withEpisode.el.props.layout, 'next_episode_2212')
late.paint(null); late.show(); late.paint(episode.title); late.show()
assert.equal(late.events.length, 2, 'Going back to a layout already counted adds nothing')

// The first touch opens the confirmation: it must carry the layout even when the person goes back
function touch(enabled) {
  let i = 0, bought = 0
  const state = [], events = []
  const hooks = { useId: () => 'id', useEffect() {}, useRef(v) { const k = i++; return state[k] ??= { current: v } },
    useState(v) { const k = i++; if (!(k in state)) state[k] = v; return [state[k], x => { state[k] = typeof x === 'function' ? x(state[k]) : x }] } }
  const { useStudioCheckoutPlanStep } = run('components/pricing/StudioCheckoutPlanStep1012.tsx', {
    react: hooks, 'react/jsx-runtime': jsx, '@/lib/growth/checkoutSubmit1012': { submitCheckout1012() {} },
    '@/lib/analytics': { trackEvent: (name, meta) => { events.push({ name, ...meta }) } },
    '@/components/pricing/PlanFilmExample': {}, '@/lib/growth/studioCheckoutPlanStep1012': { STUDIO_CHECKOUT_PLAN_STEP_1012: true } })
  const paint = () => { i = 0; return useStudioCheckoutPlanStep('film_ready_download', enabled, { checkout: 'Pay', back: 'Back' },
    { placement: 'ready', videoId: film, layout: 'next_episode_2212' }) }
  const find = (n, label) => !n || typeof n !== 'object' ? null : Array.isArray(n) ? n.map(x => find(x, label)).find(Boolean) ?? null
    : n.type === 'button' && n.props.children === label ? n : find(n.props?.children, label)
  paint().open('starter', 'secret summary', () => { bought++ })
  return { events, bought: () => bought, press: label => find(paint().panel, label).props.onClick({ preventDefault() {} }) }
}
const back = touch(true)
back.press('Back')
assert.deepEqual(back.events.map(e => [e.phase, e.layout]), [['shown', 'next_episode_2212'], ['dismissed', 'next_episode_2212']])
assert.equal(back.bought(), 0)
const paid = touch(true)
paid.press('Pay')
assert.equal(paid.bought(), 1)
assert.equal(paid.events.filter(e => e.phase === 'shown').length, 1)
const direct = touch(false)
assert.deepEqual([direct.bought(), direct.events.length], [1, 0])
assert.doesNotMatch(JSON.stringify([back.events, paid.events]), /secret|Night/)
ok('first touch: back, confirm and direct each count once, with the layout and no title')

// 5. The real card
const { DownloadUpsellCard } = run('components/growth/DownloadUpsell.tsx', {
  react: React, 'react/jsx-runtime': jsx, '@/lib/checkoutTelemetry': {}, '@/lib/analytics': {},
  '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({ open() {}, panel: null }) },
  '@/lib/offers/avulsoUnico3110': { FILM_PASS_LIVE: true }, '@/lib/growth/firstFilmGuarantee': { firstFilmGuarantee: () => '' },
  '@/lib/growth/downloadUpsell': {}, '@/lib/growth/deliveryOfferAnalytics': {}, '@/lib/downloadNosso': {} })
const html = el => renderToStaticMarkup(React.createElement(DownloadUpsellCard, el.props)).replaceAll('&#x27;', "'")
const copy = policy.sameFilmCopy('en', 'standard', 'usd')
const card = html(withEpisode.el), old = html(plain.el)
const order = [episode.title, 'monthly credits cover it', copy.priceLine, copy.button, 'Also included'].map(s => card.indexOf(s))
assert.ok(order.every((p, k) => p > 0 && (k === 0 || p > order[k - 1])), 'Episode, what it costs, price, button, then the clean copy')
assert.ok(!card.includes(copy.title) && old.includes(copy.title) && !old.includes('data-ready-episode'))
for (const same of [copy.priceLine, copy.features, copy.guarantee, copy.button, copy.plans]) assert.ok(card.includes(same) && old.includes(same), same)
assert.equal((card.match(/<button/g) || []).length, 1)
assert.ok(html((await mount({ status: 'reexport' })).el).includes(copy.detail), 'The re-export notice stays')
ok('card: episode first, one button, price, credits, guarantee and re-export notice unchanged')
console.log(`PASS · ${n}/6`)
