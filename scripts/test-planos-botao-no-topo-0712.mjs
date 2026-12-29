import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const { loader, read, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const { render } = require('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
const route = 'app/pricing/page.tsx'
const baseline = execFileSync('git', ['show', 'ee1feb07c00b60917d4944c0e9cb9c08af761500:' + route], { encoding: 'utf8' })
const source = read(route)
// Colunas de profiles conferidas no information_schema pela CEO em 07/12 às 16h25.
const profileColumns = new Set(['id', 'plan', 'has_paid', 'is_pro', 'stripe_subscription_id', 'paypal_subscription_id', 'paddle_subscription_id'])
const failedEvent = 'pricing_free_plans_profile_read_failed'
const free = { id: 'owner', plan: 'free', has_paid: false, is_pro: false, stripe_subscription_id: null,
  paypal_subscription_id: null, paddle_subscription_id: null }
const member = { id: free.id }
const draft = '6b513184-e00d-4d70-994b-64bdcfd4314b'

function mountPage(code) {
  const Client = () => null
  const Preview = () => null
  const Cartoon = () => null
  let state, reads, events, unknownColumns
  const writer = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline' },
    mocks: { '@supabase/supabase-js': { createClient: () => ({ from(table) {
      assert.equal(table, 'events')
      return { async insert(row) { events.push(JSON.parse(JSON.stringify(row))); return { error: null } } }
    } }) } },
  })('@/lib/serverEvents')
  const load = loader({
    './PricingClient': Client,
    '@/components/pricing/ExtrasDosPlanos': { PreviewPricingStrip: Preview, CartoonPricingReturn: Cartoon },
    '@/components/PreviewPricingStrip': Preview,
    '@/components/kidsCartoon/CartoonPricingReturn': Cartoon,
    '@/lib/serverEvents': writer,
    '@/lib/supabase/server': { createClient: () => ({
      auth: { getUser: async () => {
        if (state.authUnavailable) throw Error('auth transport unavailable')
        return { data: { user: state.user }, error: state.authError }
      } },
      from(table) {
        assert.equal(table, 'profiles')
        reads++
        let rows = state.rows.slice()
        let selected
        function check(column) {
          if (!profileColumns.has(column)) unknownColumns.push(column)
        }
        const query = {
          select(columns) { selected = columns.split(','); selected.forEach(check); return query },
          eq(column, value) { check(column); rows = rows.filter(row => row[column] === value); return query },
          is(column, value) { return query.eq(column, value) },
          async maybeSingle() {
            if (unknownColumns.length) return { data: null, error: { code: '42703' } }
            if (state.unavailable) throw Error('profile transport unavailable')
            const row = state.wrongOwner ? { ...free, id: 'other' } : rows[0]
            return { data: row ? Object.fromEntries(selected.map(column => [column, row[column]])) : null, error: state.profileError }
          },
        }
        return query
      },
    }) },
  }, { [route]: code })
  const Page = load(route).default
  return async (params = {}, account = {}) => {
    state = { user: member, rows: [free], ...account }
    reads = 0
    events = []
    unknownColumns = []
    let node = Page({ searchParams: params })
    const strips = []
    if (node.type === React.Fragment) {
      const [strip, plans] = node.props.children
      strips.push([strip.type === Preview ? 'preview' : strip.type === Cartoon ? 'cartoon' : 'unknown', strip.props])
      node = plans
    }
    if (node.type?.name === 'PlanosNaRegra') node = node.props.children // KINEO-CREDITO-POR-SEGUNDO-2612 — por fora, só a regra do crédito
    if (node.type !== Client) node = await node.type(node.props)
    assert.equal(node.type, Client)
    const { envio, ...props } = node.props
    if (code === baseline) assert.equal(envio, undefined)
    else assert.deepEqual(envio, { campanha: null, promo: params.promo ?? null, tentativa: '' }, 'atribuição do POST sem dados do editor')
    return { props, key: node.key, strips, reads, events, unknownColumns }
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
    { stripe_subscription_id: 'sub' }, { paypal_subscription_id: 'sub' }, { paddle_subscription_id: 'sub' }]
    .map(change => ({ rows: [{ ...free, ...change }] })),
]
for (const params of queries) {
  for (const account of notFree) {
    const candidate = await live(params, account)
    assert.deepEqual(candidate.unknownColumns, [], 'a consulta usa somente colunas confirmadas em produção')
    assert.deepEqual(readUI(candidate), readUI(await base(params, account)), 'existing visitor, subscriber or unresolved entry')
    if (account.user === null || account.authError) assert.equal(candidate.reads, 0)
    if (!account.unavailable && !account.profileError) assert.deepEqual(candidate.events, [], 'sem erro de perfil, nenhum evento de falha')
  }
}

function change(code, anchor, value) {
  assert.equal(code.split(anchor).length, 2, 'unique mutation target ' + anchor)
  return code.replace(anchor, value)
}
async function checkFailure(page, account, reason) {
  const result = await page({}, account)
  assert.deepEqual(readUI(result), readUI(await base({})), 'profile read failure keeps the original pricing')
  assert.deepEqual(result.events, [{
    name: failedEvent, user_id: member.id, path: '/pricing', metadata: { reason },
  }], 'exactly one server failure event for the confirmed account')
  return result
}
await checkFailure(live, { profileError: { code: '42703', message: 'private diagnostic' } }, 'column_unavailable')
await checkFailure(live, { profileError: { code: '503' } }, 'read_failed')
await checkFailure(live, { unavailable: true }, 'read_failed')
assert.deepEqual((await live({}, { authUnavailable: true })).events, [], 'failed auth never starts a profile read')
const paddle = ".is('paddle_subscription_id', null)"
const unknownColumn = mountPage(change(source, paddle, paddle + ".is('dodo_subscription_id', null)"))
const lostComparator = await checkFailure(unknownColumn, {}, 'column_unavailable')
assert.deepEqual(lostComparator.unknownColumns, ['dodo_subscription_id'])
assert.notEqual(lostComparator.props.purchaseEntry, 'basic', 'the missing-column mutant must hide the comparator')
const silent = mountPage(change(source, 'if (profileError) throw profileError', 'if (profileError) return usual'))
await assert.rejects(checkFailure(silent, { profileError: { code: '503' } }, 'read_failed'), /exactly one server failure event/)
console.log('Mutantes detectados: coluna fora do schema e erro PostgREST sem evento')

const sink = 'app/api/events/route.ts'
async function browserEvent(code, field) {
  const stored = []
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline' },
    source: (path, text) => path === sink ? code : text,
    mocks: {
      'next/server': { NextResponse: { json: body => body } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: member } }) } }) },
      '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert: async row => { stored.push(row.name); return { error: null } } }) }) },
    },
  })
  const result = await load(sink).POST({
    nextUrl: new URL('https://fixture.invalid/api/events'), headers: new Headers(),
    json: async () => ({ [field]: failedEvent }),
  })
  return { stored, result }
}
const sinkCode = read(sink)
for (const field of ['name', 'event_name']) {
  const attempt = await browserEvent(sinkCode, field)
  assert.equal(attempt.result.ignored, true)
  assert.equal(attempt.result.stored, false)
  assert.deepEqual(attempt.stored, [])
}
const unreserved = await browserEvent(change(sinkCode, "'" + failedEvent + "',", ''), 'name')
assert.equal(unreserved.result.stored, true, 'unreserving the failure lets the browser write it')
assert.deepEqual(unreserved.stored, [failedEvent])
console.log('Mutante detectado: evento de servidor aberto no receptor do navegador')

const flag = 'PLANOS_BOTAO_NO_TOPO_0712 = true'
const off = mountPage(change(source, flag, 'PLANOS_BOTAO_NO_TOPO_0712 = false'))
for (const params of queries) {
  const usual = await base(params)
  const rollback = await off(params)
  assert.equal(rollback.reads, 0, 'rollback does not query the profile')
  assert.deepEqual(rollback.events, [])
  assert.deepEqual(readUI(rollback), readUI(usual), 'rollback returns the original route')
  const candidate = await live(params)
  assert.deepEqual(candidate.unknownColumns, [])
  assert.deepEqual(candidate.events, [])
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
  ...['stripe', 'paypal', 'paddle'].map(rail => {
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
