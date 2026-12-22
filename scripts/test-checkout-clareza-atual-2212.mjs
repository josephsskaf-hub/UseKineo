// Current commercial contract. The separate October test compares historical
// source text. These checks use the mounted price entry and launch callbacks,
// with transport, browser, accounts and promotions disabled.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

function checkCurrentCheckout() {
  const require = createRequire(import.meta.url)
  const { render } = require('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
  const { loader, React: ui } = require('../docs/studio-na-moldura-1011/runtime.cjs')
  const load = loader({ react: { ...ui, useContext: () => true } })
  const prices = load('lib/checkoutPricing')
  const dates = load('lib/growth/welcome20Deadline')
  const entry = load('components/pricing/PricingPlanEntry').default
  assert.equal(prices.checkPricingInvariants().length, 0)
  assert.equal(prices.MONTHLY_REFUND_DAYS, 7)
  assert.equal(prices.ANNUAL_REFUND_DAYS, 14)
  assert.equal(dates.WELCOME20_DEADLINE_LIVE, true)
  const t = Date.UTC(2026, 9, 16)
  const state = ms => dates.welcome20DeadlineFrom(new Date(t).toISOString(), t + ms).state
  const limit = 48 * 3600000
  assert.equal(state(limit - 1), 'active')
  assert.equal(state(limit), 'expired')
  for (const requestedWelcome of [true, false]) {
    const select = ms => dates.welcome20CheckoutDecision({
      state: state(ms), requestedWelcome, autoWelcome: !requestedWelcome,
    })
    assert.equal(select(limit - 1), 'allow')
    assert.equal(select(limit), requestedWelcome ? 'drop_requested' : 'block_auto')
  }
  function find(node, match, list = []) {
    if (ui.isValidElement(node)) {
      if (match(node)) list.push(node)
      for (const child of ui.Children.toArray(node.props.children)) find(child, match, list)
    }
    return list
  }
  // An inactive entry feature cannot activate a saved plan or change a CTA.
  for (const billing of ['monthly', 'annual']) {
    const off = render(false, false, false, { billing, release:'off' })
    for (const purchaseEntry of ['starter', 'basic']) {
      const handoff = render(false, false, false, { billing, purchaseEntry, release:'off' })
      assert.equal(off === handoff, true, 'OFF must ignore any supplied purchase entry')
    }
    let props
    const clicks = []
    const html = render(false, false, false, {
      billing, purchaseEntry: 'starter', release: 'on',
      inspect: tree => {
        const buttons = find(tree, n => n.props.billing && n.props.onBuy && n.props.selected)
        if (buttons.length) props = buttons[0].props
      },
      launch(tier, url) { clicks.push({ tier, url: new URL(url, 'https://example.invalid') }); return false },
    })
    assert.ok(html.includes(prices.MONEY_BACK_GUARANTEE))
    assert.equal(props?.billing, billing)
    assert.equal(props.currency, 'usd')
    const rows = find(entry(props), n => n.type === 'li')
    assert.equal(rows.length, 3)
    const seen = new Set()
    for (const row of rows) {
      const title = find(row, n => n.type === 'h3')[0].props.children
      const tier = Object.keys(prices.INDIVIDUAL_PLAN_NAMES).find(k => prices.INDIVIDUAL_PLAN_NAMES[k] === title)
      assert.ok(tier && !seen.has(tier))
      seen.add(tier)
      const amount = (billing === 'annual' ? prices.getAnnualPrice : prices.getTierPrice)(tier, 'usd')
      const text = prices.formatCheckoutMoney('usd', amount)
      const per = billing === 'annual' ? 'per year' : 'per month'
      const label = find(row, n => n.props.className === 'pricing-plan-entry-price')[0]
      assert.equal(find(label, n => n.type === 'strong')[0].props.children, text)
      assert.equal(find(label, n => n.type === 'span')[0].props.children, per)
      const buttons = find(row, n => n.type === 'button' && n.props.className === 'pricing-plan-entry-choose')
      assert.equal(buttons.length, 1)
      assert.ok(!buttons[0].props.disabled)
      buttons[0].props.onClick()
      assert.equal(clicks.length, 1)
      const clicked = clicks.shift()
      assert.equal(clicked.tier, tier)
      assert.equal(clicked.url.origin, 'https://example.invalid')
      assert.equal(clicked.url.pathname, '/api/stripe/checkout')
      for (const [field, value] of Object.entries({ tier, billing })) {
        assert.deepEqual(clicked.url.searchParams.getAll(field), [value])
      }
      if (clicked.url.searchParams.has('intro')) {
        assert.equal(billing, 'monthly')
        assert.equal(prices.getIntroPrice(tier, 'usd'), amount)
      }
    }
  }
  console.log('PASS current pricing: 6 real button handlers, tiers, periods, USD, refund terms and deadline')
}
checkCurrentCheckout()
