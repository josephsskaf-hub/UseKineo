#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(join(root, rel), 'utf8').replace(/\r\n/g, '\n')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')

function loadTs(rel) {
  const output = ts.transpileModule(read(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: join(root, rel),
  }).outputText
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output)(
    (id) => { throw new Error(`unexpected import: ${id}`) },
    module,
    module.exports,
  )
  return module.exports
}

let checks = 0
const equal = (actual, expected, message) => {
  assert.deepEqual(actual, expected, message)
  checks++
}
const ok = (value, message) => {
  assert.ok(value, message)
  checks++
}

const policy = loadTs('lib/growth/checkoutSuccessEntitlement.ts')
equal(
  policy.SELF_SERVE_CHECKOUT_SUCCESS_VERSION,
  'self_serve_checkout_success_entitlement_v1',
  'self-serve entitlement contract is versioned',
)

for (const input of [
  { entitlementsResolved: false, hasPaid: true, plan: 'basic' },
  { entitlementsResolved: null, hasPaid: true, plan: 'basic' },
  { entitlementsResolved: undefined, hasPaid: true, plan: 'basic' },
]) {
  equal(policy.selfServeEntitlementState(input), 'unresolved', 'unresolved entitlement never becomes active')
}

for (const hasPaid of [false, null, undefined]) {
  equal(
    policy.selfServeEntitlementState({ entitlementsResolved: true, hasPaid, plan: 'basic' }),
    'payment_pending',
    'credits or plan cannot replace the paid flag',
  )
}

for (const plan of [null, '', 'free', 'autopilot', 'unknown']) {
  equal(
    policy.selfServeEntitlementState({ entitlementsResolved: true, hasPaid: true, plan }),
    'plan_pending',
    `non-self-serve plan is not ready: ${String(plan)}`,
  )
}

for (const plan of [
  'starter', 'starter_trial',
  'basic', 'basic_trial', 'creator', 'creator_trial',
  'pro', 'pro_trial', 'studio', 'studio_trial',
]) {
  const input = { entitlementsResolved: true, hasPaid: true, plan }
  equal(policy.selfServeEntitlementState(input), 'ready', `paid plan is recognized: ${plan}`)
  equal(policy.isSelfServeEntitlementReady(input), true, `ready helper agrees: ${plan}`)
}

const page = read('app/checkout/success/page.tsx')
ok(page.includes('current?.entitlementsResolved'), 'poll reads authoritative entitlement resolution')
ok(page.includes('current?.hasPaid'), 'poll reads authoritative payment state')
ok(page.includes('isSelfServeEntitlementReady({'), 'poll uses the executable self-serve policy')
ok(!page.includes('create_intent=') && !page.includes('armFirstWinHandshake'), 'no topic dispatch after payment')
ok(page.includes('checkoutReady ? packPurchase ? c.balance : c.active : c.confirming'), 'pending checkout cannot claim an active subscription')
ok(!page.includes('Your checkout is complete'), 'pending copy never asserts payment')
ok(page.includes('delayed && <p className="vp-ideia">{access || actor === null ? c.buyer : c.delay}'), 'delay offers guidance')
ok(page.includes("'checkout_success_entitlement_ready'"), 'ready state is measurable')
ok(page.includes("'checkout_success_entitlement_delayed'"), 'delayed state is measurable')
ok(/checkoutReady\s*\?\s*readyCheckoutSuccessDestination/.test(page), 'redirect is gated by paid entitlement')
ok(page.includes('{destination ? <Link href={destination}'), 'only a verified destination is linked')
ok(page.includes('href="/account">{c.account}'), 'delayed buyer has a manual status path')
ok(page.includes('window.location.reload()}>{c.retry}') && page.includes('!checkoutReady && (countdown <= 0'), 'bounded retry')
equal((page.match(/trackEvent\('checkout_success_viewed'/g) ?? []).length, 1, 'canonical success view remains exactly once')
// R1: pixels moved behind authenticated verification. Actual route/observer/page
// execution and dedupe are covered by test-verified-checkout-purchase.mjs.
equal((page.match(/gtag\('event', 'conversion'/g) ?? []).length, 0, 'no unverified inline Google pixel')
equal((page.match(/ttq\.track\('Purchase'/g) ?? []).length, 0, 'no unverified inline TikTok pixel')

for (const eventName of ['checkout_success_entitlement_ready', 'checkout_success_entitlement_delayed']) {
  const start = page.indexOf(`'${eventName}'`)
  const block = page.slice(start, start + 260)
  for (const forbidden of ['session_id', 'stripe_session_id', 'email', 'url', 'price', 'amount', 'credits']) {
    ok(!block.includes(forbidden), `${eventName} excludes ${forbidden}`)
  }
}

const creditsRoute = read('app/api/credits/route.ts')
ok(creditsRoute.includes('hasPaid,'), 'existing account API already returns hasPaid')
ok(creditsRoute.includes('entitlementsResolved,'), 'existing account API already returns entitlement resolution')
ok(creditsRoute.includes('plan: planVal'), 'existing account API already returns the resolved plan')

console.log(`Checkout success entitlement: ${checks}/${checks} checks passed`)
