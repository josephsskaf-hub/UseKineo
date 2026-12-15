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
const { cartoonPlans, cartoonCheckout } = load('lib/kidsCartoon/cartoonPlans.ts')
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
const { saveCartoonReturn, readCartoonReturn } = load('lib/kidsCartoon/cartoonReturnDraft.ts')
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
