import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader, read, React, renderToStaticMarkup } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
import { execFileSync } from 'node:child_process'
const gate = 'lib/growth/checkoutRobotGate.ts'
const gatePlan = 'lib/growth/checkoutGatePlan0312.ts'
const baseline = execFileSync('git', ['show', '510788226:' + gate], {encoding:'utf8'}).replaceAll('\r\n','\n')
const release = 'lib/growth/purchasePath0312.ts'
const table = 'components/pricing/PricingPlanEntry.tsx'
const home = 'app/KineoLanding.tsx'

function check(overrides = {}) {
  const load = loader({}, overrides)
  const { confirmedVisitor } = load(release)
  assert.ok(confirmedVisitor(null, {name:'AuthSessionMissingError'}))
  assert.equal(confirmedVisitor(null, {name:'AuthRetryableFetchError'}),false)
  assert.equal(confirmedVisitor({id:'signed-in'}),false)
  const { checkoutTaps, CAMINHO_DA_COMPRA_0312 } = load(release)
  assert.equal(CAMINHO_DA_COMPRA_0312, 'off')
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
    assert.equal(quote(query), undefined)
    const html = gateNow.checkoutGateHtml('no_click_proof',quote(query,'on'))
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
  assert.equal(checkoutTaps('1'),null)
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
