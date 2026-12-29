// Oferta do limite. A prévia do assinante é separada do checkout de uma primeira venda.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'

const read = f => readFileSync(f, 'utf8')
const policy = 'lib/growth/limitPurchaseFit.ts'
const before = execFileSync('git', ['show', '3be4f8a2ff1fc17237d0a05f6a77d90c2d6ff9b2:' + policy], { encoding:'utf8' })
function load(file, source, cache = new Map()) {
  if (cache.has(file)) return cache.get(file)
  const exports = {}
  cache.set(file, exports)
  const js = ts.transpileModule(source ?? read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022 }
  }).outputText
  new Function('exports','require',js)(exports, id => {
    assert.match(id,/^(?:@\/lib\/|\.\/)/)
    return load((id.startsWith('@/') ? id.slice(2) : posix.join(posix.dirname(file),id)) + '.ts', undefined, cache)
  })
  return exports
}
const previous = load(policy,before)
const now = load(policy)
const upgrade = load('lib/billing/subscriberUpgrade.ts')
const prices = load('lib/checkoutPricing.ts').TIER_PRICES
const planPrices = Object.fromEntries(['starter','basic','pro'].map(t=>[t,prices[t].usd]))
for (const [plan,next] of [['starter','basic'],['basic','pro'],['pro',null]]) {
  const data = {balance:0,requiredCredits:15,isSubscriber:true,plan}
  const bad = previous.calculateLimitPurchaseFit(data)
  assert.ok(bad.fittingPlanIds.includes(plan) || plan==='starter')
  if (plan==='basic') assert.deepEqual(bad.recommended,{type:'plan',id:'basic'})
  for (const regra of ['filme','segundo']) {
    const fit = now.calculateLimitPurchaseFit({...data,regra})
    assert.deepEqual(fit.fittingPlanIds,[])
    assert.equal(fit.recommended,null)
    assert.equal(now.limitPurchaseFitTelemetry(fit).recommendation_id,'none')
    assert.equal(now.limitPurchaseChoiceFits(fit,{type:'plan',id:plan}),false)
  }
  const state = {subscribed:true,tier:plan,status:'active'}
  const preview = credit => upgrade.subscriberUpgradeOffer({state,creditsToday:credit,pricesMinor:planPrices,topupAllowed:false})
  const result = preview(7)
  if (next) {
    assert.deepEqual(result,{kind:'switch',from:plan,to:next,creditsToday:7,priceMinor:prices[next].usd,topup:false})
    assert.equal(preview(0).kind,'already_given')
  } else assert.equal(result.kind,'none')
  assert.equal(preview(null).kind,'none')
  assert.equal(upgrade.subscriberUpgradeOffer({state:{...state,status:'past_due'},creditsToday:7,pricesMinor:planPrices,topupAllowed:false}).kind,'none')
}
for (const requiredCredits of [15,65,150,400]) {
  const free = {balance:0,requiredCredits,isSubscriber:false,plan:'free'}
  assert.deepEqual(now.calculateLimitPurchaseFit(free),previous.calculateLimitPurchaseFit(free))
}
const ui = read('app/(dashboard)/generate/GenerateClient.tsx')
assert.doesNotMatch(ui, /<UpgradeModal\b|<ConversionUpgrade\b|generate_upgrade_modal/)
assert.ok(ui.includes("withIntentCampaign('/pricing')") && ui.includes('editorPlansHref(destino'))
const pricing = read('app/pricing/PricingClient.tsx')
assert.ok(pricing.includes('atual={planSwitch.subscribed && planSwitch.tier === p.tier}'))
assert.match(pricing, /if \(planSwitch\.subscribed && \(tier === 'starter'[^}]*handleSwitchPlan\([^}]*return/)
assert.ok(pricing.includes('if (planSwitch.tier === tier) return') && pricing.includes('await confirmAndSwitchPlan({'))
const nudge = read('components/billing/SubscriberUpgradeNudge.tsx')
assert.ok(nudge.includes('visible || recarga !== null'))
assert.ok(nudge.includes('price: recarga.price, credits: recarga.credits'))
assert.ok(nudge.includes("formatCheckoutMoney('usd', offer.priceMinor)"))
assert.ok(nudge.includes('pro: TIER_PRICES.pro.usd'))
assert.ok(read('app/api/billing/recarga-assinante/route.ts').includes('price: usdWholeLabel(RECARGA_ASSINANTE_1111.usdMinor)'))
console.log('Prova anterior reproduzida, sem recompra do próprio plano e com ofertas e preços do servidor.')
