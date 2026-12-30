import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { loader, read, React, renderToStaticMarkup } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const component = 'components/pricing/PricingPlanEntry.tsx'
const release = 'lib/growth/pricingPlanEntryRelease.ts'
const layout = 'app/pricing/layout.tsx'
const cardFile = 'components/pricing/PlanoEmCartas.tsx'
const pricingClient = 'app/pricing/PricingClient.tsx'
const house = loader()('lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const props = { billing: 'monthly', currency: 'usd', region: 'standard', settlement: 'usd', creatorFirst: false, onChoose() {} }

async function verify(overrides = {}) {
  const start = (email, mode) => {
    const reads = []
    const sources = { ...overrides }
    if (mode) sources[release] = (sources[release] ?? read(release)).replace("'off' as InternalRelease", "'" + mode + "' as InternalRelease")
    const load = loader({ '@/lib/supabase/server': { createClient: () => ({ auth: {
      getUser: async () => {
        reads.push(true)
        return { data: { user: email ? { email } : null } }
      },
    } }) } }, sources)
    async function show(extra) {
      const PricingLayout = load(layout).default
      const Entry = load(component).default
      const children = React.createElement(Entry, { ...props, ...extra })
      return renderToStaticMarkup(await PricingLayout({ children }))
    }
    return { load, reads, show }
  }

  const off = start(house)
  assert.equal(await off.show(), '', 'off stays hidden on the pricing layout')
  assert.equal(off.reads.length, 0, 'off does not read auth')
  const publicPage = start(null, 'public')
  const monthly = await publicPage.show()
  assert.equal(publicPage.reads.length, 0, 'public does not read auth')
  assert.match(monthly, /Compare starting prices/, 'public shows the entry from pricing')
  const staff = start(house, 'internal')
  assert.match(await staff.show(), /Compare starting prices/, 'house account sees internal')
  assert.equal(staff.reads.length, 1, 'internal reads one authenticated user')
  assert.equal(await start(house + '.invalid', 'internal').show(), '', 'internal checks the exact email')

  const { formatCheckoutMoney, getTierPrice, getAnnualPrice } = publicPage.load('lib/checkoutPricing')
  const { TIER_CREDITS, REGRA_DA_VITRINE } = publicPage.load('lib/credits/vitrine2701') // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra de quem chega no dia em que o teste roda
  const { contaDeFilmes } = publicPage.load('lib/contaDeFilmes')
  const { settlementNote, planSettlementAmountMinor } = publicPage.load('lib/settlementCurrency')
  const { pricingTierCardId } = publicPage.load('lib/growth/pricingTierHandoff')
  const amountText = markup => Array.from(markup.matchAll(/<strong>([^<]+)<\/strong>/g), m => m[1])
  const tiers = ['starter', 'basic', 'pro']
  const filmLabels = markup => Array.from(markup.matchAll(/<span>(\d+ standard films? per month · 60 s)<\/span>/g), m => m[1])
  const expectedFilmLabels = order => order.map(tier => {
    const count = contaDeFilmes(TIER_CREDITS[tier], REGRA_DA_VITRINE).padrao60
    return `${count} standard ${count === 1 ? 'film' : 'films'} per month · 60 s`
  })
  const format = (currency, amount) => renderToStaticMarkup(formatCheckoutMoney(currency, amount))
  assert.deepEqual(amountText(monthly), tiers.map(tier => format('usd', getTierPrice(tier, 'usd', props.region))), 'monthly display uses checkout amounts')
  const annual = await publicPage.show({ billing: 'annual', currency: 'usd', settlement: 'brl', creatorFirst: true })
  const creatorFirst = ['basic', 'starter', 'pro']
  assert.deepEqual(filmLabels(monthly), expectedFilmLabels(tiers), 'film capacity follows each checkout grant')
  assert.deepEqual(filmLabels(annual), expectedFilmLabels(creatorFirst), 'annual billing preserves monthly film capacity')
  assert.deepEqual(amountText(annual), creatorFirst.map(tier => format('usd', getAnnualPrice(tier, 'usd', props.region))), 'annual total follows selected display currency and plan order')

  assert.match(annual, />per year</, 'annual period is marked as yearly')
  for (const tier of tiers) {
    const brl = planSettlementAmountMinor(tier, 'annual', 'brl', getAnnualPrice(tier, 'usd', props.region))
    assert.ok(annual.includes(renderToStaticMarkup(settlementNote(brl, 'brl', 'yr'))), 'Brazil sees the existing settlement amount')
    assert.ok(monthly.includes('href="#' + pricingTierCardId(tier) + '"'), 'entry links to its pricing card')
  }
  const selected = []
  const exercise = loader({ react: { ...React, useContext: () => true } }, overrides)
  const htmlTree = exercise(component).default({ ...props, onChoose: tier => selected.push(tier) })
  const list = htmlTree.props.children[1].props.children
  list[1].props.children[2].props.onClick()
  assert.deepEqual(selected, ['basic'], 'Creator click tracks the selected plan only')
}

function findElement(node, predicate) {
  if (Array.isArray(node)) return node.flatMap(child => findElement(child, predicate))
  if (!React.isValidElement(node)) return []
  return [...(predicate(node) ? [node] : []), ...findElement(node.props.children, predicate)]
}

async function verifyPricingPage(overrides = {}, india = false) {
  // Render the actual page inside its layout, with the live card components.
  // Only the unrelated widgets and I/O use offline doubles.
  const effects = [], state = []
  let nextState = 0
  const react = {
    ...React,
    useEffect: effect => effects.push(effect),
    useRef: current => ({ current }),
    useContext: context => context._currentValue, // KINEO-CREDITO-POR-SEGUNDO-2612 — o valor de quem não tem provedor
    useState(initial) {
      const slot = nextState++
      if (!Object.hasOwn(state, slot)) state[slot] = typeof initial === 'function' ? initial() : initial
      return [state[slot], value => { state[slot] = typeof value === 'function' ? value(state[slot]) : value }]
    },
  }
  const empty = () => null
  const forbidden = () => assert.fail('no database read or checkout in the pricing-entry test')
  const widget = new Proxy({ __esModule: true }, { get: (_, key) => key === '__esModule' ? true : empty })
  const realWidgets = new Set([
    '@/components/pricing/rotulosDoCartao', '@/components/pricing/estilosDaPrevia',
    '@/components/pricing/PricingPlanEntry', '@/components/pricing/PlanValueStage', '@/components/pricing/TwoProductsPricing',
    '@/components/pricing/PlanoEmCartas',
  ])
  const widgetModules = Object.fromEntries(
    [...read(pricingClient).matchAll(/from '(@\/components\/[^']+)'/g)]
      .filter(([, name]) => !realWidgets.has(name))
      .map(([, name]) => [name, widget]),
  )
  const load = loader({
    ...widgetModules,
    react,
    'next/link': ({ prefetch, ...props }) => React.createElement('a', props),
    './AutopilotBreakEvenCalculator': empty,
    '@/components/pricing/AnnualOfferCountdown': {
      AnnualOfferCountdown: empty,
      useWelcomeOffers: () => ({ annual: null, monthly: { deadlineMs: null } }),
    },
    '@/lib/home/homeZeroTexto': { useTextoZero: () => english => english },
    '@/components/homeZero/emCena': { useEmCena: () => false, useMovimento: () => false },
    '@/components/homeZero/Parede': { Trecho: empty },
    '@/components/NaLingua': { __esModule: true, default: ({ children }) => children, useNaLingua: () => (node) => node },
    '@/components/InterfaceLanguage': {
      UiLabel: ({ children }) => children,
      useInterfaceLanguage: () => 'en',
      useUiCopy: () => english => english,
    },
    '@/components/FreeTierOfferProvider': { useFreeTierOffer: () => load('lib/freeTierOffer').buildFreeTierOffer(false) },
    '@/lib/growth/useWelcome20Deadline': { useWelcome20Deadline: () => ({ ready: false }) },
    '@/lib/analytics': { trackEvent: () => {}, rememberSignupCampaign: () => {} },
    '@/lib/trackClick': { trackCheckoutClick: forbidden },
    '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ launch: forbidden }) },
    '@/lib/supabase/server': { createClient: () => ({ auth: {
      getUser: async () => ({ data: { user: { id: 'pricing-member' } }, error: null }),
    } }) },
    '@/lib/supabase/client': { createClient: forbidden },
    '@supabase/supabase-js': { createClient: forbidden },
  }, {
    ...overrides,
    [release]: read(release).replace("'off' as InternalRelease", "'public' as InternalRelease"),
  })
  const { formatCheckoutMoney, getTierPrice, getAnnualPrice } = load('lib/checkoutPricing')
  const { planSettlementAmountMinor, settlementNote } = load('lib/settlementCurrency')
  const { pricingTierCardId } = load('lib/growth/pricingTierHandoff')
  const naRegra = load('app/pricing/page.tsx').default({ searchParams: { billing: 'monthly' } })
  const [conteudo, preview] = React.Children.toArray((await naRegra.type(naRegra.props)).props.children)
  assert.equal(conteudo.type, load('app/pricing/ConteudoDosPlanos.tsx').default)
  const route = conteudo.props.children
  assert.equal(preview.props.src, '/home-zero/ideias/leao.mp4', 'pricing metadata describes the first public plan card')
  const Client = load(pricingClient).default
  const page = route.type === Client ? route : await route.type(route.props)
  assert.equal(page.type, Client, 'the resolved route mounts the real pricing client')
  assert.equal(page.props.purchaseEntry, undefined, 'a signed-in member keeps the regular pricing cards')
  const PricingLayout = load(layout).default
  const tiers = ['starter', 'basic', 'pro']
  const render = async (extra = {}) => {
    nextState = 0
    effects.length = 0
    const tree = page.type({ ...page.props, ...extra })
    const html = renderToStaticMarkup(await PricingLayout({ children: tree }))
    // KINEO-PRECOS-CARTAS-2312: the page has one card per plan; price, period, settlement and button live in it.
    const section = html.match(/<div id="plans" class="pc-tres"[\s\S]*?<\/article><\/div>/)?.[0]
    assert.ok(section, 'the real /pricing page mounts its plan cards')
    assert.doesNotMatch(html, /class="pricing-plan-entry"/, 'the page shows each price in one place only')
    for (const tier of tiers) {
      const card = new RegExp('<article(?=[^>]*data-tier="' + tier + '")(?=[^>]*id="' + pricingTierCardId(tier) + '")[^>]*>')
      assert.match(section, card, 'the pricing link reaches real card ' + tier)
    }
    return { tree, section }
  }
  const plain = html => html.replace(/<[^>]+>/g, '')
  const amounts = html => [...html.matchAll(/<div class="pc-preco"><strong>([\s\S]*?)<\/strong>/g)].map(match => plain(match[1]))
  const periods = html => [...html.matchAll(/<p class="pc-per">([\s\S]*?)<\/p>/g)].map(match => plain(match[1]))
  let resolveGeo
  const geo = new Promise(resolve => { resolveGeo = resolve })
  const originalFetch = globalThis.fetch
  const requests = []
  globalThis.fetch = path => {
    requests.push(path)
    assert.equal(path, '/api/geo', 'only the geography request may run')
    return geo
  }
  let stopGeo
  try {
    const initial = await render()
// The visitor can submit before hydration or the first geography result.
    const cards = require('next/dist/compiled/node-html-parser').parse(initial.section)
    for (const tier of tiers) {
      const item = cards.querySelector('article[data-tier="' + tier + '"]')
      const form = item.querySelector('form')
      const button = item.querySelector('button.pc-botao')
      assert.equal(form?.getAttribute('method'), 'post', 'native checkout uses POST')
      assert.equal(button?.getAttribute('type'), 'submit')
      assert.ok(!button.hasAttribute('disabled'))
      assert.equal(button.getAttribute('form'), form.getAttribute('id'))
      assert.equal(button.getAttribute('name'), 'checkout_confirm', 'native confirmation field')
      assert.equal(button.getAttribute('value'), '1')
      const url = new URL(form.getAttribute('action'), 'https://www.usekineo.com')
      assert.equal(url.origin + url.pathname, 'https://www.usekineo.com/api/stripe/checkout')
      assert.equal(url.searchParams.get('tier'), tier)
      assert.equal(url.searchParams.get('billing'), 'monthly')
      assert.ok(!['price', 'amount', 'text', 'draft'].some(key => url.searchParams.has(key)))
    }
    const order = '00000000-0000-4000-8000-000000000001'
    const ordered = require('next/dist/compiled/node-html-parser').parse((await render({ pedidoDoFilme: order })).section)
    const { cost } = load('lib/growth/filmCompleteCopy').filmCompleteStarterNumbers(load('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE)
    for (const tier of tiers) {
      const item = ordered.querySelector('article[data-tier="' + tier + '"]')
      const target = new URL(item.querySelector('form').getAttribute('action'), 'https://www.usekineo.com')
      assert.equal(target.searchParams.get('film_complete'),tier === 'pro' ? null : order)
      const previous = cards.querySelector('article[data-tier="' + tier + '"] .pc-creditos').text
      assert.equal(item.querySelector('.pc-creditos').text, previous + (tier === 'pro' ? '' : ` This film uses ${cost} of them.`))
    }
    await render()
    const geoEffects = effects.filter(effect => effect.toString().includes("'/api/geo'"))
    assert.equal(geoEffects.length, 1, 'actual geography effect is mounted once')
    stopGeo = geoEffects[0]()
    assert.deepEqual(requests, ['/api/geo'])
    // One currency on screen since 19/08: before the country arrives the card shows the same USD price that will be charged,
    // never another amount, and nothing about local money until the server says so.
    assert.deepEqual(amounts(initial.section), tiers.map(tier => formatCheckoutMoney('usd', getTierPrice(tier, 'usd', 'standard'))), 'pending geography shows the catalog price')
    assert.doesNotMatch(initial.section, /Charged in BRL|R\$/, 'the pending card has no settlement amounts')

    const region = 'standard'
    const offer = india ? load('lib/indiaPrice0912').indiaOfferForDisplay() : null
    resolveGeo(Response.json(india ? { country: 'IN', region, local_method: 'upi', india_offer: offer } : { country: 'BR', currency: 'usd', region, settlement_currency: 'brl' }))
    await new Promise(resolve => setImmediate(resolve))
    const monthly = await render()
    assert.deepEqual(amounts(monthly.section), amounts(initial.section), 'the price does not change when the country arrives')
    assert.deepEqual(periods(monthly.section), ['/month', '/month', '/month'])

    const annualButton = findElement(monthly.tree, node => node.type === 'button' &&
      React.Children.toArray(node.props.children).some(child => typeof child === 'string' && child.trim() === 'Annual'))
    assert.equal(annualButton.length, 1, 'the real annual selector is reachable')
    annualButton[0].props.onClick()
    const annual = await render()
    assert.deepEqual(amounts(annual.section), tiers.map(tier => formatCheckoutMoney('usd', getAnnualPrice(tier, 'usd', region) / 12)), 'the actual selector updates the cards to the annual price per month')
    assert.deepEqual(periods(annual.section), tiers.map(tier => '/month, ' + formatCheckoutMoney('usd', getAnnualPrice(tier, 'usd', region)) + ' billed yearly'), 'the whole annual charge is written under the price')

    if (offer) {
      const { parse } = require('next/dist/compiled/node-html-parser')
      const html = parse(monthly.section)
      assert.doesNotMatch(initial.section + annual.section, /india-price-|india-upi-|₹/, 'India is conditional on geography and monthly billing')
      for (const tier of tiers) {
        const plan = offer.plans.find(item => item.tier === tier)
        const card = html.querySelector('article[data-tier="' + tier + '"]')
        const note = card.querySelector('.pc-nota [data-testid="india-price-' + tier + '"]')
        assert.ok(note, 'India price on ' + tier)
        assert.ok(note.text.includes('India price: ' + plan.priceLabel + '/month ' + plan.taxLabel + ' · ' + plan.credits + ' credits'))
        const link = note.querySelector('a[data-testid="india-upi-' + tier + '"]')
        const url = new URL(link.getAttribute('href'), 'https://www.usekineo.com')
        assert.equal(url.pathname, '/api/dodo/checkout')
        assert.equal(url.searchParams.get('price'), 'india')
        assert.equal(url.searchParams.get('tier'), tier)
        assert.equal(card.querySelectorAll('button.pc-botao[type="submit"]').length, 1)
      }
      return
    }
    for (const [view, billing, price, period] of [
      [monthly, 'monthly', getTierPrice, 'mo'],
      [annual, 'annual', getAnnualPrice, 'yr'],
    ]) {
      for (const tier of tiers) {
        const brl = planSettlementAmountMinor(tier, billing, 'brl', price(tier, 'usd', region))
        assert.ok(view.section.includes(renderToStaticMarkup(settlementNote(brl, 'brl', period))), 'resolved geography shows BRL for ' + tier + '/' + billing)
      }
    }
  } finally {
    stopGeo?.()
    globalThis.fetch = originalFetch
  }
}

await verifyPricingPage()
await verifyPricingPage({}, true)
await assert.rejects(verifyPricingPage({ [pricingClient]: read(pricingClient).replace('indiaPlanNote0912(tier)', 'undefined') }, true), /India price on starter/)
await verify()
for (const [file, before, after, reason] of [
  [release, "'off' as InternalRelease", "'public' as InternalRelease", /off stays hidden/],
  [component, 'if (!visible && !selected) return null', '', /off stays hidden/],
  [release, 'return releaseVisible(email, release)', "return release === 'public' || (release === 'internal' && !!email)", /internal checks the exact email/],
  [component, 'annual ? getAnnualPrice : getTierPrice', 'getTierPrice', /annual total follows/],
  [component, "annual ? 'per year' : 'per month'", "'per month'", /annual period is marked as yearly/],
  [component, "settlement === 'brl' ? settlementNote(", "settlement === 'usd' ? settlementNote(", /Brazil sees the existing settlement amount/],
  [component, "'#' + pricingTierCardId(tier)", "'/api/stripe/checkout'", /entry links to its pricing card/],
  [component, 'onChoose(tier)', "onChoose('starter')", /Creator click tracks/],
  [component, 'contaDeFilmes(TIER_CREDITS[tier], regra).padrao60', 'contaDeFilmes(TIER_CREDITS.starter, regra).padrao60', /film capacity follows/],
  [component, 'per month · 60 s', '· 60 s', /film capacity follows/],
]) {
  const src = read(file).replaceAll('\r\n', '\n')
  assert.equal(src.split(before).length, 2, 'mutation must target a single statement')
  await assert.rejects(verify({ [file]: src.replace(before, after) }), { name: 'AssertionError', message: reason })
}
for (const [file, before, after, reason] of [
  [pricingClient, '        {gradeDePlanos}\n        <EmTodoPlano />\n        {avisosDoCheckout}\n        <div id="pricing-cookie-slot"', '        {avisosDoCheckout}\n        <div id="pricing-cookie-slot"', /real \/pricing page mounts its plan cards/],
  [pricingClient, 'formatCheckoutMoney(resolvedCurrency, monthly3h) : p.price}', "formatCheckoutMoney(resolvedCurrency, monthly3h) : displayCurrency ? p.price : '$1'}", /pending geography shows the catalog price/],
  [pricingClient, "useState<SettlementCurrency>('usd')", "useState<SettlementCurrency>('brl')", /pending card has no settlement amounts/],
  [cardFile, `<p className="pc-per">{terms ? 'today, then ' + props.renewal + '/month' : props.per}</p>`, '<p className="pc-per">/month</p>', /whole annual charge is written/],
  [cardFile, '{props.note ? <div className="pc-nota">{props.note}</div> : null}', '', /resolved geography shows BRL/],
  [pricingClient, "settlement_currency === 'brl' ? 'brl' : 'usd'", "'usd'", /resolved geography shows BRL/],
  [pricingClient, 'cardId={pricingTierCardId(p.tier as PricingTierHandoffTier)}', 'cardId={"broken-plan-card"}', /pricing link reaches real card/],
  [cardFile, 'hidden method="post"', 'hidden method="get"', /native checkout uses POST/],
  [cardFile, 'name="checkout_confirm"', 'name="wrong"', /native confirmation field/],
  [pricingClient, "onClick={() => setBilling('annual')}", "onClick={() => setBilling('monthly')}", /actual selector updates the cards/],
]) {
  const src = read(file).replaceAll('\r\n', '\n')
  assert.equal(src.split(before).length, 2, 'mutation must target a single statement')
  await assert.rejects(verifyPricingPage({ [file]: src.replace(before, after) }), { name: 'AssertionError', message: reason })
}
console.log('PASS · página /pricing, três cartões, POST nativo, capacidade mensal de filmes, seletor real, geo pendente, BRL e Índia · 20 mutantes mortos')
