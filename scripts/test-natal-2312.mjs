// Holiday offer (23/12): the same 30% off the first month, for accounts that never paid and for buyers without an account, until 31/12 in New York.
// January 2027 takes over at that very instant with its own percent (test-janeiro-50-3012). Here it is switched off, so what is read is this offer alone; the handover is checked at the end.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve, relative } from 'node:path'
import vm from 'node:vm'

const require = createRequire(import.meta.url), ts = require('typescript'), root = process.cwd()
const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const RULE = 'lib/billing/monthlyFirstMonthOffer.ts', COUPON = 'lib/billing/monthlyFirstMonthCoupon.ts', API = 'app/api/offers/annual-welcome/route.ts', CLOCK = 'lib/billing/annualWelcomeOffer.ts', BOX = 'lib/ui/caixaPresente0511.ts'
const H = 3600_000, END = Date.parse('2027-01-01T05:00:00.000Z'), XMAS = Date.parse('2026-12-25T15:00:00Z')

const alone = s => s.replace('JANUARY_2027_LIVE = true', 'JANUARY_2027_LIVE = false')
function world({ now = XMAS, edits = {}, mocks = {}, january = false } = {}) {
  const cache = new Map()
  const clock = class extends Date { constructor(...a) { a.length ? super(...a) : super(now) } static now() { return now } }
  const find = b => ['', '.ts', '.tsx', '/index.ts'].map(x => b + x).find(x => fs.existsSync(x) && fs.statSync(x).isFile())
  const load = name => {
    if (cache.has(name)) return cache.get(name)
    const exports = {}
    cache.set(name, exports)
    const plain = name === RULE && !january ? alone(read(name)) : read(name)
    const source = edits[name] ? edits[name](plain) : plain
    if (edits[name]) assert.notEqual(source, plain, 'edit applies: ' + edits[name])
    const code = ts.transpileModule(source, { fileName: name, compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText
    vm.runInNewContext(code, { exports, URL, URLSearchParams, console, Intl, process: { env: {} }, Date: clock, require: id => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      const found = find(id.startsWith('@/') ? id.slice(2) : relative(root, resolve(root, dirname(name), id)).replaceAll('\\', '/'))
      if (!found) throw new Error('unexpected import ' + id)
      return load(found)
    } }, { filename: name })
    return exports
  }
  return load
}

function rule(edits) {
  const R = world({ edits })(RULE)
  const old = new Date(XMAS - 60 * 24 * H).toISOString()
  const base = { live: true, tier: 'starter', isAnnual: false, signedIn: true, accountCreatedAt: old, hasPaid: false, nowMs: XMAS }
  const d = (o = {}) => R.monthlyFirstMonthDecision({ ...base, ...o })
  const late = new Date(END - H).toISOString()
  return {
    'old free account': d().apply && d().endsAtMs === END,
    'three plans': ['starter', 'basic', 'pro'].every(tier => d({ tier }).apply) && ['business', 'autopilot'].every(tier => !d({ tier }).apply),
    'no annual': !d({ isAnnual: true }).apply,
    'never after a payment': d({ hasPaid: true }).reason === 'already_paid',
    'visitor': d({ signedIn: false, hasPaid: null, accountCreatedAt: null }).apply,
    'last second and end': d({ nowMs: END - 1 }).apply && !d({ nowMs: END }).apply,
    'before it starts': !d({ nowMs: Date.parse('2026-12-23T04:59:59Z') }).apply,
    'visitor after the end': d({ nowMs: END + 1, signedIn: false }).reason === 'signed_out',
    'new account keeps its 3 hours': d({ accountCreatedAt: late }).apply && d({ accountCreatedAt: late }).endsAtMs === END + 2 * H && d({ accountCreatedAt: late, nowMs: END + H }).apply && !d({ accountCreatedAt: late, nowMs: END + 2 * H }).apply,
    'never stacks': d({ affiliateOfferWins: true }).reason === 'affiliate_offer' && d({ otherDiscount: true }).reason === 'other_discount' && d({ usedBefore: true }).reason === 'used_before' && d({ privatePromo: true }).reason === 'private_promo' && d({ wantsTrial: true }).reason === 'card_trial',
    'off switch': !d({ live: false }).apply,
    'says it ended, for an hour': R.monthlyFirstMonthJustEnded(d({ nowMs: END + 60_000 }), END + 60_000) && !R.monthlyFirstMonthJustEnded(d({ nowMs: END + H }), END + H),
    'notice names no 3 hours': /^Your 30% off/.test(R.monthlyFirstMonthEndedNotice(d({ nowMs: END + 60_000 }).percentOff)) && !/3.hour/i.test(R.monthlyFirstMonthEndedNotice(30)),
    'thirty percent': [XMAS, END - 1, END, END + 20 * 24 * H].every(nowMs => R.monthlyFirstMonthPercentAt(nowMs) === 30 && d({ nowMs }).percentOff === 30),
    'prices': [900, 1900, 3900].map(x => R.monthlyFirstMonthMinor(x, d().percentOff)).join() === '630,1330,2730',
  }
}
const failed = r => Object.entries(r).filter(([, ok]) => !ok).map(([k]) => k)
assert.deepEqual(failed(rule()), [])

// Stripe: a holiday name, the same discount; if it cannot be created, the 3 hour coupon gives the same 30%.
async function coupon(edits, { existing = {}, broken = false, now = XMAS } = {}) {
  const made = [], store = { ...existing }
  const client = { coupons: {
    retrieve: async id => { if (broken && id.includes('HOLIDAY')) throw new Error('down'); if (!store[id]) throw Object.assign(new Error('x'), { code: 'resource_missing' }); return store[id] },
    create: async c => { made.push(c); return store[c.id] = { ...c, valid: true } },
  } }
  const C = world({ now, edits, mocks: { '@/lib/stripe': { stripe: client } } })(COUPON)
  return { first: await C.ensureMonthlyFirstMonthCoupon(), again: await C.ensureMonthlyFirstMonthCoupon(), plain: await C.ensureMonthlyFirstMonthCoupon(undefined, null), made }
}
const c1 = await coupon()
assert.equal(c1.first, 'KINEO_HOLIDAY_2026_30'); assert.equal(c1.again, c1.first); assert.equal(c1.plain, 'KINEO_MONTHLY_3H_30')
assert.deepEqual(c1.made.map(c => [c.id, c.percent_off, c.duration, c.name.includes('3 hours')]), [['KINEO_HOLIDAY_2026_30', 30, 'once', false], ['KINEO_MONTHLY_3H_30', 30, 'once', true]])
assert.equal((await coupon({}, { broken: true })).first, 'KINEO_MONTHLY_3H_30')
assert.equal((await coupon({}, { now: END })).first, 'KINEO_MONTHLY_3H_30')
assert.equal((await coupon({}, { existing: { KINEO_HOLIDAY_2026_30: { valid: true, percent_off: 90, duration: 'forever' } } })).first, 'KINEO_MONTHLY_3H_30')

// What the screens receive.
async function api({ user = null, error = null, paid = false, readError = null, throws = false, now = XMAS, edits } = {}) {
  const db = { auth: { getUser: async () => { if (throws) throw new Error('down'); return { data: { user }, error } } },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: readError ? null : { has_paid: paid }, error: readError }) }) }) }) }
  const route = world({ now, edits, mocks: { 'next/server': { NextResponse: { json: b => b } }, '@/lib/supabase/server': { createClient: () => db } } })(API)
  return route.GET()
}
const account = { id: 'u', created_at: '2026-11-01T00:00:00Z' }, missing = { name: 'AuthSessionMissingError' }
const shown = async o => (await api(o)).monthlyOffer !== null
const seen = async edits => [
  await shown({ user: account, edits }), await shown({ error: missing, edits }), !await shown({ user: account, paid: true, edits }), !await shown({ user: account, readError: {}, edits }),
  !await shown({ error: { name: 'AuthRetryableFetchError' }, edits }), !await shown({ throws: true, edits }), !await shown({ user: account, now: END, edits }), !await shown({ error: missing, now: END, edits }),
  (await api({ user: account, edits })).monthlyEndsAtMs === END, (await api({ user: account, edits })).offer === null,
]
assert.deepEqual(await seen(), Array(10).fill(true))

const K = world()(CLOCK)
assert.deepEqual([K.annualOfferClock(8 * 24 * H + 4.5 * H), K.annualOfferClock(24 * H), K.annualOfferClock(24 * H - 1000), K.annualOfferClock(2 * H + 61_000)], ['8d 4h', '1d 0h', '23:59:59', '2:01:01'])
const box = world({ mocks: {} })(BOX)
const row = box.linhasDaCaixa({ annual: { nowMs: XMAS, offer: null, endsAtMs: null, monthlyOffer: 'first_month_3h', monthlyEndsAtMs: END }, credits: { entitlementsResolved: true, hasPaid: false } }, XMAS).find(l => l.id === 'anual')
assert.equal(row?.venceEmMs, END)

// Checkout without an account: same rule on the server, one discount, stamped, closing with the window.
const route = read('app/api/stripe/checkout/route.ts'), guest = route.slice(route.indexOf('  const guestDecision ='), route.indexOf('  const guestMetadata: Record'))
for (const part of ['signedIn: false, accountCreatedAt: null, hasPaid: null, nowMs: Date.now()', 'affiliateOfferWins: partnerEligible', 'Boolean(params.discounts?.length)', 'ensureMonthlyFirstMonthCoupon(undefined, guestDecision.campaign)',
  'delete params.allow_promotion_codes', 'annualOfferSessionRecovery(true)', 'monthlyFirstMonthSessionExpiresAt(', 'Object.assign(params.subscription_data!.metadata!, stamp)', 'amount: monthlyFirstMonthMinor(settlement.chargeAmount, guestDecision.percentOff)']) assert.ok(guest.includes(part), part)
assert.ok(route.indexOf('  const guestDecision =') > route.indexOf('      affiliateDiscountApplied = true\n      const partnerMetadata'), 'after the partner discount')
assert.ok(route.indexOf('  const guestDecision =') < route.indexOf('() => stripe.checkout.sessions.create(params, {'), 'before the session')
assert.match(read('app/pricing/PricingClient.tsx'), /holidayOffer \? 'Holiday offer: ' : 'Your '/) // the name comes from the server's clock, through the same answer as the price
assert.match(read('components/FilmReadyFullVersionUpsell.tsx'), /\{first\.welcome\.holiday \?/)

let caught = 0
for (const [from, to] of [
  ["signedIn !== true && !comData", 'signedIn !== true'], ['if (!comData && !annualWelcomeOpen', 'if (!annualWelcomeOpen'], ["if (input.hasPaid === true) return nao('already_paid')\n", ''],
  ['nowMs < Date.parse(HOLIDAY_2026_ENDS_AT)', 'nowMs <= Date.parse(HOLIDAY_2026_ENDS_AT)'], ['2027-01-01T05:00', '2027-01-02T05:00'], ['Math.max(fim, conta ?? fim)', 'fim'], ['HOLIDAY_2026_LIVE = true', 'HOLIDAY_2026_LIVE = false'],
]) { assert.ok(failed(rule({ [RULE]: s => s.replace(from, to) })).length, 'mutant: ' + from); caught++ }
for (const [from, to] of [["(!authError || authError.name === 'AuthSessionMissingError')", 'true'], ['    signedIn = false\n    hasPaid = true\n', '    signedIn = false\n    hasPaid = null\n'], [') hasPaid = null\n', ') hasPaid = true\n']]) {
  assert.ok((await seen({ [API]: s => s.replaceAll('\r\n', '\n').replace(from, to) })).includes(false), 'mutant: ' + from); caught++
}
// The handover: with January on, this offer keeps its name and its 30% to the last millisecond, no window of it goes past that instant, and nothing falls between the two.
const both = world({ january: true })(RULE), old = new Date(XMAS - 60 * 24 * H).toISOString(), at = (nowMs, accountCreatedAt = old) => both.monthlyFirstMonthDecision({ live: true, tier: 'starter', isAnnual: false, signedIn: true, hasPaid: false, accountCreatedAt, nowMs })
assert.deepEqual([at(XMAS), at(END - 1), at(END - H, new Date(END - 2 * H).toISOString())].map(d => [d.apply, d.percentOff, d.campaign, d.endsAtMs]), Array(3).fill([true, 30, 'holiday', END]))
assert.deepEqual([at(END).apply, at(END).campaign, both.HOLIDAY_2026_ENDS_AT], [true, 'january', both.JANUARY_2027_STARTS_AT])
console.log(`ok · holiday offer: rule, coupon, screens and checkout · ${caught} mutants caught`)
