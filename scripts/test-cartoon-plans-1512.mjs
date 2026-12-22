import assert from 'node:assert/strict'
import { offlineModules } from './gpt24h-offline-support.mjs'

const store = new Map()
let now = 5000
const load = offlineModules({ globals: {
  sessionStorage: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key),
    get length() { return store.size },
    key: index => Array.from(store.keys())[index],
  },
  Date: class extends Date { static now() { return now } },
} })
const { cartoonPlans, cartoonCheckout, cartoonGoals, reopenCartoonPlan } = load('lib/kidsCartoon/cartoonPlans.ts')
const prices = load('lib/checkoutPricing.ts')
const { planSettlementAmountMinor, formatSettlementMoney } = load('lib/settlementCurrency.ts')
const { creditCostForDuration } = load('lib/credits/engineCost.ts')
const { KIDS_CARTOON_DURATIONS } = load('lib/kidsCartoon/kidsCartoon.ts')
for (const seconds of KIDS_CARTOON_DURATIONS) {
  for (const currency of ['usd', 'brl']) {
    const plans = cartoonPlans(seconds, currency)
    assert.deepEqual(Array.from(plans, row => row.tier), ['starter', 'basic', 'pro'])
    for (const { tier, name, credits, cost, episodes, price } of plans) {
      assert.equal(name, prices.INDIVIDUAL_PLAN_NAMES[tier])
      assert.equal(credits, prices.TIER_CREDITS[tier])
      assert.equal(cost, creditCostForDuration('cinematic_ai', true, seconds))
      assert.ok(cost > 0 && Number.isInteger(episodes) && episodes * cost <= credits && (episodes + 1) * cost > credits)
      const usd = prices.getTierPrice(tier, 'usd')
      const amount = planSettlementAmountMinor(tier, 'monthly', currency, usd)
      assert.equal(price, currency === 'usd' ? prices.formatCheckoutMoney('usd', usd) : formatSettlementMoney('brl', amount))
      assert.equal(cartoonCheckout(tier), '/api/stripe/checkout?tier=' + tier + '&billing=monthly&intent_campaign=cartoon_series')
    }
  }
}
assert.throws(() => cartoonCheckout('basic&billing=annual'))
const { cartoonCompareHref } = load('lib/kidsCartoon/cartoonPlans.ts')
const comparison = '/pricing?from=cartoon&draft=11111111-2222-4333-8444-555555555555'
const tagged = comparison + '&intent_campaign=cartoon_series'
const noDraft = '/pricing?intent_campaign=cartoon_series'
for (const tier of ['starter','basic','pro']) {
  assert.equal(cartoonCompareHref(comparison,tier),tagged+'&billing=monthly&tier='+tier)
  assert.equal(cartoonCompareHref('/pricing',tier),noDraft+'&billing=monthly&tier='+tier)
}
assert.equal(cartoonCompareHref('/pricing',null),noDraft)
assert.equal(cartoonCompareHref(comparison,null),tagged)
assert.equal(cartoonCompareHref(comparison,'pro&billing=annual'),tagged)
assert.equal(cartoonCompareHref('https://example.org/','basic'),'/pricing?billing=monthly&tier=basic')
assert.equal(cartoonCompareHref(comparison+'&story=private',null),'/pricing')
for(const bad of [comparison+'&intent_campaign=cartoon_series', '/pricing?promo=DEMO', comparison+'#other', '/pricing?from=cartoon&draft=']) {
  assert.equal(cartoonCompareHref(bad,null),'/pricing')
  assert.equal(cartoonCompareHref(bad,'basic'),'/pricing?billing=monthly&tier=basic')
}
// No implicit checkout when the selected monthly output now requires
// a different tier. A direct tier choice does not imply a quantity.
let restored = 0, reselect = 0
for (const before of KIDS_CARTOON_DURATIONS) {
  const from = cartoonPlans(before, 'usd')
  const choices = [...cartoonGoals(from).map(row => ({ tier: row.tier, goal: row.count })),
    ...from.map(row => ({ tier: row.tier, goal: null }))]
  for (const after of KIDS_CARTOON_DURATIONS) for (const currency of ['usd', 'brl']) {
    const next = cartoonPlans(after, currency)
    for (const choice of choices) {
      const saved = { ...choice, at: now }
      const compatible = choice.goal === null || next.find(row => row.episodes >= choice.goal)?.tier === choice.tier
      const result = reopenCartoonPlan(saved, next, now + 1)
      if (compatible) { assert.deepEqual({ ...result }, choice); restored++ }
      else { assert.deepEqual({ ...result }, { tier: null, goal: null }); reselect++ }
      for (const clock of [now - 1, now + 45 * 60 * 1000]) {
        assert.deepEqual({ ...reopenCartoonPlan(saved, next, clock) }, { tier: 'basic', goal: null })
      }
    }
  }
}
assert.ok(restored && reselect)
assert.deepEqual({ ...reopenCartoonPlan(null, cartoonPlans(15, 'usd'), now) }, { tier: 'basic', goal: null })
console.log('Cartoon plan reopening OK', { restored, reselect })
const { saveCartoonReturn, readCartoonReturn, cartoonLoginHref, matchesCartoonReturn, markCartoonDelivered } = load('lib/kidsCartoon/cartoonReturnDraft.ts')
const { rememberEditorCheckout, editorCheckoutHref } = load('lib/create/editorCheckoutReturn1112.ts')
const ref = '91111111-1111-4111-8111-111111111111'
const draft = { character: 'fynn', idea: 'Fireflies', ideaId: null, language: 'es', duration: 35,
  script: 'La vela se encendió.', caption: 'Fynn', captions: false, stage: 'review' }
assert.equal(saveCartoonReturn(ref, 'owner', draft), true)
rememberEditorCheckout('cartoon', ref)
assert.equal(editorCheckoutHref(), '/create/cartoon?resume=1&draft=' + ref)
assert.equal(readCartoonReturn(ref, 'another'), null)
assert.equal(readCartoonReturn(ref, null), null)
assert.deepEqual(JSON.parse(JSON.stringify(readCartoonReturn(ref, 'owner'))), draft)
now += 45 * 60 * 1000
assert.equal(editorCheckoutHref(), null)
now += 2 * 60 * 60 * 1000
assert.equal(readCartoonReturn(ref, 'owner'), null)

// A second download or a new story using the same character isn't a sequel.
const { secondEpisodeLink, nextEpisodeLine } = load('lib/kidsCartoon/seriesPlan.ts')
const parent = 'aaaaaaaa-1111-4111-8111-111111111111'
const child = 'bbbbbbbb-1111-4111-8111-111111111111'
const line = nextEpisodeLine(parent, 'fynn')
const event = secondEpisodeLink(child, 'fynn', { ...line, script: 'never logged' })
assert.deepEqual({ ...event }, { episode_number: 2, video_id: child, parent_video_id: parent })
for (const [id, lead, link] of [
  [parent.toUpperCase(), 'fynn', line], [child, 'lumi', line], [child, 'fynn', undefined],
  [child, 'fynn', { ...line, root: ref }], [child, 'fynn', nextEpisodeLine(child, 'fynn', line)],
  ['bad id', 'fynn', line], [child, 'fynn', { ...line, part: 1 }],
]) assert.equal(Object.keys(secondEpisodeLink(id, lead, link)).length, 0)
console.log('Cartoon plans, checkout routing, owner, expiry and second episode OK')

// Expired auth may only carry an opaque pointer. It does not submit a render,
// create a checkout marker or let another account retrieve a reviewed story.
const loginRef = '91111111-1111-4111-8111-222222222222'
const jobRef = '91111111-1111-4111-8111-333333333333'
const pending = { ownerId: 'owner', draftRef: jobRef, generationId: 'accepted-job', character: 'fynn', boundDraft: true }
assert.equal(cartoonLoginHref(loginRef, null, draft), null)
assert.equal(cartoonLoginHref('not-a-reference', 'owner', draft), null)
assert.equal(cartoonLoginHref(loginRef, 'owner', draft),
  '/login?redirect=' + encodeURIComponent('/create/cartoon?resume=1&draft=' + loginRef))
assert.equal(editorCheckoutHref(), null)
assert.equal(readCartoonReturn(loginRef, 'other'), null)
assert.deepEqual(JSON.parse(JSON.stringify(readCartoonReturn(loginRef, 'owner'))), draft)
assert.equal(matchesCartoonReturn(loginRef, 'owner', pending), false)
assert.equal(matchesCartoonReturn(jobRef, 'owner', { ...pending, boundDraft: undefined }), false)
assert.equal(matchesCartoonReturn(jobRef, 'owner', pending), true, 'a new tab can resume only its own bound job')
assert.equal(matchesCartoonReturn(jobRef, 'other', pending), false)
assert.equal(matchesCartoonReturn(jobRef, null, { ...pending, ownerId: undefined }), false)
assert.equal(saveCartoonReturn(jobRef, 'owner', { ...draft, activeGeneration: pending.generationId }), true)
assert.equal(matchesCartoonReturn(jobRef, 'owner', pending), true)
assert.equal(matchesCartoonReturn(jobRef, 'owner', { ...pending, character: 'lumi' }), false)
assert.equal(matchesCartoonReturn(jobRef, 'owner', { ...pending, generationId: 'different' }), false)
assert.equal(matchesCartoonReturn(jobRef, 'owner', { ...pending, ownerId: undefined }), false)
assert.equal(matchesCartoonReturn(loginRef, 'owner', { ...pending, draftRef: loginRef }), false)
assert.equal(matchesCartoonReturn(loginRef, 'owner', { ...pending, draftRef: loginRef, boundDraft: undefined, line }), true)
const finished = { ...pending, duration: 35, language: 'es', captionChoice: false }
assert.equal(markCartoonDelivered('other', finished, child), false)
assert.equal(markCartoonDelivered('owner', { ...finished, generationId: 'different' }, child), false)
assert.equal(markCartoonDelivered('owner', finished, child), true)
const replay = readCartoonReturn(jobRef, 'owner')
assert.equal(replay.deliveredVideo, child)
assert.equal(replay.activeGeneration, undefined)
assert.equal(replay.captions, false)
assert.equal(replay.script, '')
assert.equal(matchesCartoonReturn(jobRef, 'owner', pending), false)
assert.equal(markCartoonDelivered('owner', finished, parent), false)
assert.equal(readCartoonReturn(jobRef, 'other'), null)
const cold = { ...finished, draftRef: parent }
assert.equal(markCartoonDelivered('owner', cold, 'https://example.invalid/private.mp4'), true)
assert.equal(readCartoonReturn(parent, 'owner').deliveredVideo, null)
assert.ok(!JSON.stringify([...store.values()]).includes('private.mp4'))
assert.equal(saveCartoonReturn(jobRef, 'owner', { ...draft, activeGeneration: pending.generationId }), true)
now += 2 * 60 * 60 * 1000
assert.equal(matchesCartoonReturn(jobRef, 'owner', pending), false, 'expired record is not a fresh tab')
console.log('Cartoon sign-in and accepted-order resume OK')

// House samples are optional and bound to the exact public catalog portrait.
const { existsSync } = await import('node:fs')
const { cartoonPlanSample } = load('lib/kidsCartoon/cartoonPlanSample.ts')
const { KIDS_CHARACTERS: catalog } = load('lib/kidsCartoon/kidsCartoon.ts')
const expected = {
  fynn: 'galeria/dragaozinho', lumi: 'galeria/raposa-lanterna', tico: 'galeria/tico-originals',
  pipa: 'home-card-novo-pumpkin', nori: 'home-card-novo-werewolf_pup',
}
const animated = ['leo', 'mia', 'dino', 'pip', 'bibi', 'ollie', 'preta', 'guilhermina', 'amora']
const clips = new Set()
for (const hero of catalog) {
  const clip = cartoonPlanSample(hero)
  assert.equal(clip, animated.includes(hero.id) ? '/kids-cartoon/loops/' + hero.id + '.mp4'
    : expected[hero.id] ? '/previews/' + expected[hero.id] + '.mp4' : null)
  assert.equal(cartoonPlanSample({ ...hero, portrait: 'blob:own-photo' }), null)
  if (clip) {
    assert.ok(existsSync('public' + clip) && existsSync('public' + hero.portrait))
    clips.add(clip)
  }
}
assert.equal(clips.size, 14)
for (const id of ['cora','constructor','__proto__','../tico','user-character']) {
  assert.equal(cartoonPlanSample({id, portrait:'/posters/galeria/boneco-de-neve.webp'}), null)
}
const { cartoonPlanCopy: previewText } = load('lib/kidsCartoon/cartoonPlanCopy.ts')
for (const lang of ['en','pt','es','it','de','fr']) {
  for (const k of ['viewSample','sample','backToPlans','sampleUnavailable']) assert.ok(previewText(lang)[k]?.trim())
}
console.log('Cartoon · 14 public samples checked, private and unknown portraits excluded')
