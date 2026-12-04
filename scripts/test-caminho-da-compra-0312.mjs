import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader, read, React, renderToStaticMarkup } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
import { execFileSync } from 'node:child_process'
const gate = 'lib/growth/checkoutRobotGate.ts'
const gatePlan = 'lib/growth/checkoutGatePlan0312.ts'
const baseline = execFileSync('git', ['show', '510788226:' + gate], {encoding:'utf8'}).replaceAll('\r\n','\n')
const release = 'lib/growth/purchasePath0312.ts'
// Published behavior before activating the purchase path (floor 5).
const rollbackBase = '663d381b9f806551d939a9b9d48ff543c3a0da86'
const rollbackSource = file => execFileSync('git', ['show', rollbackBase + ':' + file], {encoding:'utf8'})
const previous = loader({}, Object.fromEntries([release, gate, gatePlan].map(file => [file, rollbackSource(file)])))
const previousQuote = previous(gatePlan).checkoutGatePlan
const previousTaps = previous(release).checkoutTaps
assert.equal(previous(release).CAMINHO_DA_COMPRA_0312, 'off')
const table = 'components/pricing/PricingPlanEntry.tsx'
const home = 'app/KineoLanding.tsx'

function check(overrides = {}) {
  const load = loader({}, overrides)
  const { confirmedVisitor } = load(release)
  assert.ok(confirmedVisitor(null, {name:'AuthSessionMissingError'}))
  assert.equal(confirmedVisitor(null, {name:'AuthRetryableFetchError'}),false)
  assert.equal(confirmedVisitor({id:'signed-in'}),false)
  const { checkoutTaps, CAMINHO_DA_COMPRA_0312 } = load(release)
  assert.equal(CAMINHO_DA_COMPRA_0312, 'on')
  const landing = overrides[home] ?? read(home)
  assert.match(landing, /const showPlans = !isSignedIn && CAMINHO_DA_COMPRA_0312 === "on"[ \t]*$/m, 'no country filter in navigation')
  assert.match(landing, /showPlans && <HomePlansButton mobile \/>/, 'mobile pricing is present')
  const gateNow = load(gate)
  const gateBefore = loader({}, {[gate]:baseline})(gate)
  assert.equal(gateNow.decideCheckoutGate.toString(), gateBefore.decideCheckoutGate.toString(), 'same access decision')
  assert.equal(gateNow.checkoutGateHtml('no_click_proof'), gateBefore.checkoutGateHtml('no_click_proof'), 'OFF is byte-identical')
  const quote = load(gatePlan).checkoutGatePlan
  const pricing = load('lib/checkoutPricing')
  for (const tier of ['starter','basic','pro']) for (const billing of ['monthly','annual']) {
    const query = new URLSearchParams({tier,billing})
    const offQuote = quote(query,'off')
    assert.equal(offQuote, undefined)
    assert.equal(gateNow.checkoutGateHtml('no_click_proof',offQuote),
      previous(gate).checkoutGateHtml('no_click_proof',previousQuote(query)), 'OFF gate equals floor 5 byte for byte')
    const html = gateNow.checkoutGateHtml('no_click_proof',quote(query))
    const amount = (billing === 'annual' ? pricing.getAnnualPrice : pricing.getTierPrice)(tier,'usd','standard')
    assert.ok(html.includes(pricing.formatCheckoutMoney('usd',amount)), 'gate uses the catalog price')
    assert.ok(html.includes('<h1>'+pricing.INDIVIDUAL_PLAN_NAMES[tier]+'</h1>'))
    assert.ok(html.includes('id="kineo-checkout-form" method="post"'))
  }
  assert.deepEqual(Object.keys(quote(new URLSearchParams({pack:'credits'}),'on')),[])
  const Table = load(table).default
  const args = { billing:'monthly',currency:'usd',region:'standard',settlement:'usd',creatorFirst:false,onChoose:()=>{},onBuy:()=>{} }
  for (const [tier, name] of [['starter','Starter'],['basic','Creator'],['pro','Studio']]) {
    const html = renderToStaticMarkup(React.createElement(Table, {...args,selected:tier}))
    const expected = ['starter','basic','pro'].map(t => pricing.formatCheckoutMoney('usd', pricing.getTierPrice(t,'usd','standard')))
    assert.deepEqual(Array.from(html.matchAll(/<strong>([^<]+)<\/strong>/g),m=>m[1]),expected,'prices are the canonical checkout prices')
    assert.equal((html.match(/data-selected="true"/g)||[]).length,1)
    assert.ok(html.includes('Get '+name+'</button>'))
    assert.equal((html.match(/>Get /g)||[]).length,3, 'every plan buys directly')
  }
  const interactive = loader({react:{...React,useContext:()=>false}},overrides)(table).default
  const destinations = []
  const tree = interactive({...args, selected:'basic', onBuy:tier=>destinations.push(tier), onChoose:()=>assert.fail('Get must open checkout')})
  for (const card of tree.props.children[1].props.children) card.props.children[2].props.onClick()
  assert.deepEqual(destinations, ['starter','basic','pro'], 'each Get opens its own plan')
  for (const raw of ['1','3',null,'1000']) {
    assert.equal(checkoutTaps(raw,'off'), previousTaps(raw), 'OFF tap count equals floor 5')
    assert.equal(checkoutTaps(raw,'off'), null)
  }
  assert.equal(checkoutTaps('1'),1)
  assert.equal(checkoutTaps('3'),3)
  assert.equal(checkoutTaps('1','on'),1)
  assert.equal(checkoutTaps('3','on'),3)
  for(const value of [null,'0','-1','1.2','infinite','3abc','1000'])assert.equal(checkoutTaps(value,'on'),null)
}
check()
for(const [file,from,to,error] of [
  [home,'showPlans && <HomePlansButton mobile','false && <HomePlansButton mobile',/mobile pricing/],
  [home,'!isSignedIn && CAMINHO_DA_COMPRA_0312 === "on"','!isSignedIn && CAMINHO_DA_COMPRA_0312 === "on" && freeFilmInCountry',/no country filter/],
  [gatePlan,"formatCheckoutMoney('usd', readPrice(tier, 'usd', 'standard'))","'Incorrect quote'",/catalog price/],
  [table,'onClick={() => onBuy(tier)}',"onClick={() => onBuy('basic')}",/each Get opens its own plan/],
  [table,'formatCheckoutMoney(currency, readAmount(tier, currency, region))',"'USD 9.99'",/canonical checkout prices/],
]) {
  const source=read(file);assert.ok(source.includes(from))
  assert.throws(()=>check({[file]:source.replace(from,to)}),error)
}
console.log('PASS · mobile navigation, SSR, three one-touch plans, monthly and annual gate quotes, identical access decision and OFF HTML, telemetry and five mutants')


const { render: renderPricing } = createRequire(import.meta.url)('../docs/revisoes/pricing-enxuta-1711/preview.cjs')
const baseSource = path => execFileSync('git', ['show', '510788226:' + path], { encoding: 'utf8' })
const moduleSources = Object.fromEntries(
  ['components/pricing/PlanValueStage.tsx', 'components/pricing/PricingPlanEntry.tsx', 'lib/checkoutPricing.ts']
    .map(path => [path, baseSource(path)])
)
function findElement(node, predicate) {
  if (!React.isValidElement(node)) return
  if (predicate(node.props)) return node
  for (const child of React.Children.toArray(node.props.children)) {
    const match = findElement(child, predicate)
    if (match) return match
  }
}
function pricingVisit(options) {
  let checkoutUrl
  const html = renderPricing(false, false, false, {
    ...options,
    launch: (_tier, url) => { checkoutUrl = url; return false },
    inspect: tree => {
      const buy = findElement(tree, props => props.tier === 'starter' && typeof props.onBuy === 'function')
      assert.ok(buy, 'Starter card has a working checkout entry')
      buy.props.onBuy()
    },
  })
  assert.ok(checkoutUrl, 'actual handler launched checkout')
  assert.equal((html.match(/data-pricing-free-film-top=/g) || []).length, 1, 'single invitation')
  assert.ok(html.includes('id="plans"'))
  return { html, checkoutUrl }
}
const { visitorPlanEntry } = loader({})(release)
for (const key of ['gclid','msclkid','fbclid','ttclid','ref','intent_campaign','utm_source']) {
  assert.equal(visitorPlanEntry({[key]:'example',billing:'monthly'}),'basic')
}
assert.equal(visitorPlanEntry({intent_campaign:'home_news_bar_k4',utm_source:'house'}),'starter')
for(const key of ['promo','preview','tier','resume']) assert.equal(visitorPlanEntry({[key]:'example'}),undefined)
assert.equal(visitorPlanEntry({from:'scene_preview'}),undefined)
const mainVisit = pricingVisit({ release: 'off', sourceOverride: baseSource('app/pricing/PricingClient.tsx'), moduleSources })
const rollbackModules = Object.fromEntries([
  ...Object.keys(moduleSources), release, 'components/PublicSiteHeader.tsx',
].map(file => [file, rollbackSource(file)]))
for (const purchaseEntry of [undefined, 'starter', 'basic']) {
  const floorFive = pricingVisit({
    sourceOverride: rollbackSource('app/pricing/PricingClient.tsx'), moduleSources: rollbackModules, purchaseEntry,
  })
  const off = pricingVisit({ release: 'off', purchaseEntry })
  assert.ok(off.html === floorFive.html, 'OFF renders the exact /pricing markup from floor 5')
  assert.equal(off.checkoutUrl, floorFive.checkoutUrl, 'OFF checkout equals floor 5 byte for byte')
  assert.ok(off.html === mainVisit.html, 'OFF renders the exact /pricing markup from main')
  assert.equal(off.checkoutUrl, mainVisit.checkoutUrl, 'OFF checkout matches main byte for byte')
  assert.ok(off.html.indexOf('data-pricing-free-film-top=') < off.html.indexOf('id="plans"'))
}
const active = pricingVisit({ purchaseEntry: 'starter' })
function checkCookieSlot(html) {
  assert.match(html, /Get Studio<\/button>[\s\S]*?<\/ul><\/section><div id="pricing-cookie-slot"><\/div>/, 'the cookie slot follows the three direct checkout actions')
}
checkCookieSlot(active.html)
const pricingSource = read('app/pricing/PricingClient.tsx')
const missingSlot = pricingSource.replace('id="pricing-cookie-slot"', 'id="unmounted-cookie-slot"')
assert.notEqual(missingSlot, pricingSource)
assert.throws(() => checkCookieSlot(pricingVisit({ purchaseEntry: 'starter', sourceOverride: missingSlot }).html), /the cookie slot follows/)
assert.ok(active.html.indexOf('data-pricing-free-film-top=') > active.html.indexOf('id="plans"'))
const billingPosition = active.html.indexOf('>Monthly</button>')
const tablePosition = active.html.indexOf('id="pricing-plan-entry-title"')
assert.ok(billingPosition >= 0 && tablePosition > billingPosition, 'billing control precedes all direct checkout prices')
assert.ok(/<details class="pricing-purchase-details"><summary>See plan details<\/summary>/.test(active.html), 'full breakdown requires explicit expansion')
assert.ok(gateBeforeLogo().includes(read('public/favicon.svg').match(/d="(M[^"]+)"/)[1]),'brand uses the official bolt outline')

function gateBeforeLogo(){
  const gateApi = loader({})(gate)
  return gateApi.checkoutGateHtml('no_click_proof',{name:'Starter'})
}
const tracked = new URL(active.checkoutUrl, 'https://example.test')
assert.equal(tracked.searchParams.get('taps_to_checkout'), '1')
assert.equal(tracked.searchParams.get('tap_origin'), 'pricing')
console.log('PASS · /pricing OFF identical to main, including checkout, for default and supplied entries; ON moves the invitation and records a tap.')
