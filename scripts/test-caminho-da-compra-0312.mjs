import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { loader, read, React, renderToStaticMarkup } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
const eligibility = 'lib/growth/purchasePathCountry0312.ts'
const release = 'lib/growth/purchasePath0312.ts'
const table = 'components/pricing/PricingPlanEntry.tsx'
const home = 'components/home/HomeTwoFormatShowcase.tsx'

function check(overrides = {}) {
  const load = loader({}, overrides)
  const { plansCountry, confirmedVisitor } = load(eligibility)
  assert.ok(confirmedVisitor(null, {name:'AuthSessionMissingError'}))
  assert.equal(confirmedVisitor(null, {name:'AuthRetryableFetchError'}),false)
  assert.equal(confirmedVisitor({id:'signed-in'}),false)
  const { checkoutTaps, CAMINHO_DA_COMPRA_0312 } = load(release)
  assert.equal(CAMINHO_DA_COMPRA_0312, 'off')
  const headers = country => ({ get: key => key === 'x-vercel-ip-country' ? country : null })
  assert.equal(plansCountry(headers('US'), false, 'on'), 'US', 'buyer sees the entry')
  assert.equal(plansCountry(headers('IN'), false, 'on'), null, 'emerging country keeps usual page')
  for (const country of ['DE','GB','BR']) assert.equal(plansCountry(headers(country), false, 'on'), country)
  for (const code of [null,'XX','T1','PK']) assert.equal(plansCountry(headers(code), false, 'on'), null)
  assert.equal(plansCountry(headers('US'), false), null)
  assert.equal(plansCountry(headers('US'), true, 'on'), null)
  assert.match(overrides[home] ?? read(home), /!signedIn && buyerCountry \? <HomePlansButton/, 'home mounts the eligible CTA')
  const Table = load(table).default
  const pricing = load('lib/checkoutPricing')
  const args = { billing:'monthly',currency:'usd',region:'standard',settlement:'usd',creatorFirst:false,onChoose:()=>{},onBuy:()=>{} }
  for (const [tier, name] of [['starter','Starter'],['basic','Creator'],['pro','Studio']]) {
    const html = renderToStaticMarkup(React.createElement(Table, {...args,selected:tier}))
    const expected = ['starter','basic','pro'].map(t => pricing.formatCheckoutMoney('usd', pricing.getTierPrice(t,'usd','standard')))
    assert.deepEqual(Array.from(html.matchAll(/<strong>([^<]+)<\/strong>/g),m=>m[1]),expected,'prices are the canonical checkout prices')
    assert.equal((html.match(/data-selected="true"/g)||[]).length,1)
    assert.ok(html.includes('Get '+name+'</button>'))
    assert.equal((html.match(/>Select /g)||[]).length,2)
  }
  assert.equal(checkoutTaps('1'),null)
  assert.equal(checkoutTaps('1','on'),1)
  assert.equal(checkoutTaps('3','on'),3)
  for(const value of [null,'0','-1','1.2','infinite','3abc','1000'])assert.equal(checkoutTaps(value,'on'),null)
}
check()
for(const [file,from,to,error] of [
  [home,'!signedIn && buyerCountry ? <HomePlansButton','false && buyerCountry ? <HomePlansButton',/home mounts/],
  [eligibility,'return paisDaListaConfirmado(paisDoRequest(headers))','return paisDoRequest(headers)',/emerging country/],
  [table,'formatCheckoutMoney(currency, readAmount(tier, currency, region))',"'USD 9.99'",/canonical checkout prices/],
]) {
  const source=read(file);assert.ok(source.includes(from))
  assert.throws(()=>check({[file]:source.replace(from,to)}),error)
}
console.log('PASS · switch OFF, visitors by country, three plan selections, canonical prices, telemetry bounds and three rejected mutants')
