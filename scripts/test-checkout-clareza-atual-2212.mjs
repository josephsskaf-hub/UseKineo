// Current commercial contract. The separate October test compares historical
// source text. These checks use the mounted plan cards and launch callbacks,
// with transport, browser, accounts and promotions disabled.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

function checkCurrentCheckout({ card: cardSource, page: sourceOverride } = {}) {
  const require = createRequire(import.meta.url)
  const { render } = require('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
  const { loader, React: ui } = require('../docs/studio-na-moldura-1011/runtime.cjs')
  const CARD = 'components/pricing/PlanoEmCartas'
  // KINEO-PRECOS-CARTAS-2312: one card per plan, with the price and the only purchase button of that plan.
  const load = loader({
    '@/components/NaLingua': { __esModule: true, default: ({ children }) => children, useNaLingua: () => node => node },
    '@/lib/home/homeZeroTexto': { useTextoZero: () => english => english },
    '@/lib/credits/regraNaTela2701': { useRegraDaConta: () => 'filme', useRegraDaCompra: () => 'filme' }, // KINEO-CREDITO-POR-SEGUNDO-2612
  }, cardSource ? { [CARD + '.tsx']: cardSource } : {})
  const prices = load('lib/checkoutPricing')
  const dates = load('lib/growth/welcome20Deadline')
  const card = load(CARD).default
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
    if (!cardSource && !sourceOverride) {
      const off = render(false, false, false, { billing, release:'off' })
      for (const purchaseEntry of ['starter', 'basic']) {
        const handoff = render(false, false, false, { billing, purchaseEntry, release:'off' })
        assert.equal(off === handoff, true, 'OFF must ignore any supplied purchase entry')
      }
    }
    let rows
    const clicks = []
    const html = render(false, false, false, {
      billing, purchaseEntry: 'starter', release: 'on', sourceOverride,
      inspect: tree => { rows = find(tree, n => n.props.cardId && n.props.onBuy) },
      launch(tier, url) { clicks.push({ tier, url: new URL(url, 'https://example.invalid') }); return false },
    })
    assert.ok(html.includes('data-testid="pricing-refund-notice">' + prices.MONEY_BACK_GUARANTEE + '</p>'), 'refund terms next to the plans')
    assert.deepEqual(rows.map(row => row.props.tier), ['starter', 'basic', 'pro'])
    for (const { props } of rows) {
      const { tier } = props
      const drawn = card(props)
      const only = (className, tag) => {
        const found = find(drawn, n => n.props.className === className && (!tag || n.type === tag))
        assert.equal(found.length, 1, className)
        return found[0]
      }
      assert.equal(find(drawn, n => n.type === 'h2')[0].props.children, prices.INDIVIDUAL_PLAN_NAMES[tier])
      const amount = (billing === 'annual' ? prices.getAnnualPrice : prices.getTierPrice)(tier, 'usd')
      const words = node => typeof node === 'string' || typeof node === 'number' ? String(node)
        : ui.isValidElement(node) ? words(node.props.children) : Array.isArray(node) ? node.map(words).join('') : ''
      // Annual shows the price of one month and, right below it, the whole yearly charge.
      assert.equal(words(find(only('pc-preco'), n => n.type === 'strong')[0]), prices.formatCheckoutMoney('usd', billing === 'annual' ? amount / 12 : amount))
      assert.equal(words(only('pc-per')), billing === 'annual' ? `/month, ${prices.formatCheckoutMoney('usd', amount)} billed yearly` : '/month')
      assert.equal(find(drawn, n => n.type === 'button').length, 1)
      const button = only('pc-botao', 'button')
      assert.ok(!button.props.disabled)
      button.props.onClick()
      assert.equal(clicks.length, 1)
      const clicked = clicks.shift()
      assert.equal(clicked.tier, tier)
      assert.equal(clicked.url.origin, 'https://example.invalid')
      assert.equal(clicked.url.pathname, '/api/stripe/checkout')
      for (const [field, value] of Object.entries({ tier, billing, tap_origin: 'pricing', taps_to_checkout: '1' })) {
        assert.deepEqual(clicked.url.searchParams.getAll(field), [value])
      }
      if (clicked.url.searchParams.has('intro')) {
        assert.equal(billing, 'monthly')
        assert.equal(prices.getIntroPrice(tier, 'usd'), amount)
      }
    }
  }
}
checkCurrentCheckout()
const { readFileSync } = await import('node:fs')
const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const card = source('components/pricing/PlanoEmCartas.tsx'), page = source('app/pricing/PricingClient.tsx')
for (const [name, key, text, from, to] of [
  ['button without a purchase', 'card', card, '    props.onBuy()\n', ''],
  ['price of another period', 'card', card, `<p className="pc-per">{terms ? 'today, then ' + props.renewal + '/month' : props.per}</p>`, '<p className="pc-per">/month</p>'],
  ['typed price', 'card', card, 'const preco = partesDoPreco(props.amount)', "const preco = partesDoPreco('$1')"],
  ['every card buys Creator', 'page', page, 'onBuy={() => handleBuy(tier)}', "onBuy={() => handleBuy('basic')}"],
  ['refund terms missing', 'page', page, '<p data-testid="pricing-refund-notice">{MONEY_BACK_GUARANTEE}</p>', ''],
]) {
  assert.equal(text.split(from).length, 2, 'counterproof target: ' + name)
  assert.throws(() => checkCurrentCheckout({ [key]: text.replace(from, () => to) }), { name: 'AssertionError' }, 'survived: ' + name)
}
console.log('PASS current pricing: 6 real button handlers, tiers, periods, USD, refund terms, deadline and 5 counterproofs')
