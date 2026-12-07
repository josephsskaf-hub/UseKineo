import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { loader, read, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const { render } = require('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
const route = 'app/pricing/page.tsx'
const baseline = execFileSync('git', ['show', 'ee1feb07c00b60917d4944c0e9cb9c08af761500:' + route], { encoding: 'utf8' })
const source = read(route)
const free = { id: 'owner', plan: 'free', has_paid: false, is_pro: false, stripe_subscription_id: null,
  paypal_subscription_id: null, paddle_subscription_id: null, dodo_subscription_id: null }
const member = { id: free.id }
const draft = '6b513184-e00d-4d70-994b-64bdcfd4314b'

function mountPage(code) {
  const Client = () => null
  const Preview = () => null
  const Cartoon = () => null
  let state, reads
  const load = loader({
    './PricingClient': Client,
    '@/components/PreviewPricingStrip': Preview,
    '@/components/kidsCartoon/CartoonPricingReturn': Cartoon,
    '@/lib/supabase/server': { createClient: () => ({
      auth: { getUser: async () => ({ data: { user: state.user }, error: state.authError }) },
      from(table) {
        assert.equal(table, 'profiles')
        reads++
        if (state.unavailable) throw Error('Offline')
        let rows = state.rows.slice()
        const query = {
          select(columns) { assert.equal(columns, 'id'); return query },
          eq(column, value) { rows = rows.filter(row => row[column] === value); return query },
          is(column, value) { return query.eq(column, value) },
          async maybeSingle() { return { data: state.wrongOwner ? { id: 'other' } : rows[0] ?? null, error: state.profileError } },
        }
        return query
      },
    }) },
  }, { [route]: code })
  const Page = load(route).default
  return async (params = {}, account = {}) => {
    state = { user: member, rows: [free], ...account }
    reads = 0
    let node = Page({ searchParams: params })
    const strips = []
    if (node.type === React.Fragment) {
      const [strip, plans] = node.props.children
      strips.push([strip.type === Preview ? 'preview' : strip.type === Cartoon ? 'cartoon' : 'unknown', strip.props])
      node = plans
    }
    if (node.type !== Client) node = await node.type(node.props)
    assert.equal(node.type, Client)
    return { props: node.props, key: node.key, strips, reads }
  }
}

const live = mountPage(source)
const base = mountPage(baseline)
const readUI = ({ props, key, strips }) => ({ props, key, strips })
const queries = [{}, { from: 'home_plans' }, { billing: 'annual', utm_source: 'demo' },
  { from: 'scene_preview' }, { from: 'cartoon', draft }, { promo: 'example' }]
const notFree = [
  { user: null }, { user: null, authError: { name: 'AuthSessionMissingError' } },
  { authError: { name: 'ReadError' } }, { rows: [] }, { unavailable: true },
  { rows: [{ ...free, id: 'other' }] }, { profileError: { code: 'unavailable' } }, { wrongOwner: true },
  ...[{ has_paid: true }, { has_paid: null }, { is_pro: true }, { plan: 'basic_trial' }, { plan: 'starter' },
    { stripe_subscription_id: 'sub' }, { paypal_subscription_id: 'sub' }, { paddle_subscription_id: 'sub' },
    { dodo_subscription_id: 'sub' }].map(change => ({ rows: [{ ...free, ...change }] })),
]
for (const params of queries) {
  for (const account of notFree) {
    const candidate = await live(params, account)
    assert.deepEqual(readUI(candidate), readUI(await base(params, account)), 'existing visitor, subscriber or unresolved entry')
    if (account.user === null || account.authError) assert.equal(candidate.reads, 0)
  }
}

function change(code, anchor, value) {
  assert.equal(code.split(anchor).length, 2, 'unique mutation target ' + anchor)
  return code.replace(anchor, value)
}
const flag = 'PLANOS_BOTAO_NO_TOPO_0712 = true'
const off = mountPage(change(source, flag, 'PLANOS_BOTAO_NO_TOPO_0712 = false'))
for (const params of queries) {
  const usual = await base(params)
  const rollback = await off(params)
  assert.equal(rollback.reads, 0, 'rollback does not query the profile')
  assert.deepEqual(readUI(rollback), readUI(usual), 'rollback returns the original route')
  const candidate = await live(params)
  assert.equal(candidate.props.purchaseEntry, 'basic', 'only a confirmed free account opens Creator first')
  const { purchaseEntry, ...rest } = candidate.props
  assert.deepEqual(rest, usual.props, 'billing and character limits preserved')
  assert.deepEqual(candidate.strips, usual.strips, 'preview and Cartoon handoffs remain ahead of the same plans')
}

function compact(node) {
  if (node?.props?.creatorFirst && typeof node.props.onBuy === 'function') return node
  return React.Children.toArray(node?.props?.children).map(compact).find(Boolean)
}
const { classifyCheckoutEntrySurface } = loader()('lib/growth/checkoutEntrySurface')
const tariffs = loader()('lib/checkoutPricing')
for (const billing of ['monthly', 'annual']) {
  const { props } = await live({ billing })
  const launches = []
  const html = render(false, true, false, {
    billing: props.initialBilling, purchaseEntry: props.purchaseEntry,
    launch(tier, href) { launches.push([tier, new URL(href, 'https://www.usekineo.com')]); return false },
    inspect(tree) {
      const entry = compact(tree)
      assert.ok(entry, 'real comparator is mounted')
      for (const tier of ['basic', 'starter', 'pro']) entry.props.onBuy(tier)
    },
  })
  const section = html.match(/<section class="pricing-plan-entry"[\s\S]*?<\/section>/)?.[0]
  assert.ok(section)
  assert.deepEqual([...section.matchAll(/>Get (Creator|Starter|Studio)<\/button>/g)].map(m => m[1]), ['Creator', 'Starter', 'Studio'])
  const readAmount = billing === 'annual' ? tariffs.getAnnualPrice : tariffs.getTierPrice
  assert.deepEqual([...section.matchAll(/<strong>([^<]+)<\/strong>/g)].map(m => m[1]),
    ['basic', 'starter', 'pro'].map(tier => tariffs.formatCheckoutMoney('usd', readAmount(tier, 'usd', 'standard'))))
  const details = html.indexOf('>See plan details</summary>')
  const examples = html.indexOf('data-pricing-free-film-top=')
  assert.ok(details > html.indexOf(section) && examples > details, 'details and film examples follow the comparator')
  assert.equal(launches.length, 3)
  for (const [tier, url] of launches) {
    assert.equal(url.pathname, '/api/stripe/checkout')
    assert.equal(url.searchParams.get('tier'), tier)
    assert.equal(url.searchParams.get('billing'), billing)
    assert.equal(classifyCheckoutEntrySurface(url.origin + '/pricing', url.origin, url.searchParams.get('checkout_entry_surface')), 'pricing')
  }
}
for (const [name, needle, replacement, account, expected] of [
  ['flag desligada', flag, 'PLANOS_BOTAO_NO_TOPO_0712 = false', {}, 'basic'],
  ['ordem dos planos', 'purchaseEntry="basic"', 'purchaseEntry="starter"', {}, 'basic'],
  ...['has_paid', 'is_pro'].map(key => [key, ".eq('" + key + "', false)", '', { rows: [{ ...free, [key]: true }] }, undefined]),
  ...['stripe', 'paypal', 'paddle', 'dodo'].map(rail => {
    const key = rail + '_subscription_id'
    return [rail, ".is('" + key + "', null)", '', { rows: [{ ...free, [key]: 'sub' }] }, undefined]
  }),
  ['titular divergente', 'freeAccount?.id === data.user.id', 'Boolean(freeAccount)', { wrongOwner: true }, undefined],
]) {
  const mutated = await mountPage(change(source, needle, replacement))({}, account)
  assert.notEqual(mutated.props.purchaseEntry, expected, 'expected regression from ' + name)
  console.log('Mutante detectado:', name)
}
console.log('OK: entradas, perfis, retorno legado, duas periodicidades e três ações de compra.')
