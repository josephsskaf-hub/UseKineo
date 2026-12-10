import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require('react')
const flag = 'lib/growth/studioCheckoutPlanStep1012.ts'
const source = readFileSync(flag, 'utf8')
const load = loader({})
const { STUDIO_CHECKOUT_PLAN_STEP_1012: release, downgradePlanStepPrice } = load(flag)
const rates = load('lib/checkoutPricing.ts')
assert.equal(release, false, 'candidate release stays off')
for (const unsafe of ['true']) {
  const mutated = source.replace(' = false', ' = ' + unsafe)
  assert.notEqual(mutated, source)
  assert.throws(() => assert.equal(loader({}, { [flag]: mutated })(flag).STUDIO_CHECKOUT_PLAN_STEP_1012, false, 'candidate release stays off'), /candidate release stays off/)
}

const sources = ['trial_active_banner', 'trial_downgrade_modal', 'film_ready']
const pendingRoute = '/api/film-complete/checkout?video=fixture&offer=opaque'
for (const enabled of [false, true]) for (const door of sources) {
  let state = null, proceeds = 0, prevented = 0, routes = []
  const pending = { current: false }
  const dialog = { current: { open: false, setAttribute(name) { assert.equal(name, 'open'); this.open = true },
    focus() { this.focused = true } } }
  const events = []
  globalThis.window = { location: { assign: url => routes.push(url) } }
  let refs = 0
  let effect
  const mocks = {
    react: { ...React, useId: () => 'plans', useState: () => [state, value => { state = value }],
      useRef: () => refs++ % 2 === 0 ? dialog : pending, useEffect(fn) { effect = fn } },
    '@/lib/analytics': { trackEvent: (name, data) => events.push([name, data]) },
    '@/components/pricing/PlanFilmExample': { PlanStandardFilmCount: () => null },
    '@/lib/growth/studioCheckoutPlanStep1012': { STUDIO_CHECKOUT_PLAN_STEP_1012: enabled },
  }
  const { useStudioCheckoutPlanStep } = loader(mocks)('components/pricing/StudioCheckoutPlanStep1012.tsx')
  const step = useStudioCheckoutPlanStep(door)
  const click = { button: 0, preventDefault() { prevented++ } }
  if (door === 'film_ready' && enabled) {
    for (const extra of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
      step.follow({ ...click, ...extra }, pendingRoute, 'starter', '', () => { throw Error('native link only') })
    }
    assert.equal(prevented, 0)
    assert.equal(events.length, 0)
  }
  const afterClick = () => { proceeds++ }
  if (door === 'film_ready') step.follow(click, pendingRoute, 'starter', 'Display price', afterClick)
  else step.open('starter', 'Display price', afterClick)
  assert.equal(proceeds, enabled ? 0 : 1)
  if (!enabled) { assert.deepEqual(events, []); continue }
  assert.equal(prevented, door === 'film_ready' ? 1 : 0)
  assert.deepEqual(routes, [], 'checkout waits for confirmation')
  assert.equal(events[0][1].source, door)
  assert.equal(events[0][1].phase, 'shown')
  const panel = useStudioCheckoutPlanStep(door).panel
  effect()
  assert.equal(dialog.current.open, true, 'webview without showModal still opens the confirmation')
  assert.equal(dialog.current.focused, true)
  const confirm = panel.props.children.find(child => child?.props?.children === 'Continue to secure checkout')
  confirm.props.onClick()
  confirm.props.onClick()
  assert.equal(proceeds, 1, 'confirmation is single use')
  assert.equal(events[1][1].phase, 'continued')
  assert.deepEqual(routes, door === 'film_ready' ? [pendingRoute] : [], 'original checkout is retained')
}
console.log('PASS release off, mutation true, three doors, deferred checkout, single confirmation and exact original destination')
for (const tier of ['starter', 'basic']) {
  assert.equal(downgradePlanStepPrice(tier, null, 'standard'), null)
  for (const currency of Object.keys(rates.CURRENCY_DISPLAY)) for (const region of ['standard', 'value']) {
    const monthly = rates.formatCheckoutMoney(currency, rates.getTierPrice(tier, currency, region))
    const summary = downgradePlanStepPrice(tier, currency, region)
    assert.ok(summary.includes(monthly + '/month') && summary.endsWith(currency.toUpperCase()))
    if (rates.hasIntroOffer(tier, currency, region)) assert.ok(summary.startsWith(rates.formatCheckoutMoney(currency, rates.getIntroPrice(tier, currency, region))))
  }
}
console.log('PASS canonical price and currency for both downgrade buttons')
