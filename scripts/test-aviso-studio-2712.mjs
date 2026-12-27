import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { engineGateMessage, engineDisplayName, decideEngineGate } = load('@/lib/enginePlanGate')
const { STANDARD_FILM_NAME } = load('@/lib/seo/citacoesRotina1711')
const { formatCheckoutMoney, TIER_PRICES } = load('@/lib/checkoutPricing')
for(const k of ['h3','h3max','h3_max_turbo','cinematic_h3','cinematic_h3max','minimax/h3-max','H3-turbo']){
  const text=engineGateMessage(k)
  assert.match(text,/no longer available for new films/)
  assert.match(text,/Standard/)
  assert.ok(text.includes(STANDARD_FILM_NAME))
  assert.doesNotMatch(text,/Studio|\$|upgrade|MiniMax|Kineo 1/i)
}
const copy=engineGateMessage('hollywood')
assert.ok(copy.includes(formatCheckoutMoney('usd',TIER_PRICES.pro.usd)+'/mo'))
assert.ok(copy.includes(STANDARD_FILM_NAME))
assert.match(copy,/Kling 4\.0.*Studio.*Standard/)
assert.doesNotMatch(copy,/MiniMax|Kineo 1|H3/)
assert.equal(engineDisplayName('cinematic_h3max'),'MiniMax H3 Max')
for (const [plan, profileCreatedAt, reason] of [
  ['basic', '2026-12-27T00:00:00Z','grandfathered'],
  ['basic', null, 'studio_required'],
  ['pro', null, 'studio_plan']
]) assert.equal(decideEngineGate({engine:'hollywood',plan,profileCreatedAt}).reason,reason)
const { PLAN_FINDER_ENGINES }=load('@/lib/valorNoCheckout')
assert.equal(PLAN_FINDER_ENGINES.length,2)
assert.equal(PLAN_FINDER_ENGINES[0].key,'seedance')
assert.equal(PLAN_FINDER_ENGINES[0].quality,'cinematic_ai')
assert.equal(PLAN_FINDER_ENGINES[0].label,STANDARD_FILM_NAME)
assert.equal(PLAN_FINDER_ENGINES[1].quality,'cinematic_hollywood')
const { minutesLine,creditsToMinutes }=load('@/lib/credits/creditMinutes')
const { creditCostForDuration }=load('@/lib/credits/engineCost')
for(const regra of ['filme','segundo']) for (const credits of [0,5,10,30,60,100,150,320,2000]) {
  const line=minutesLine(credits,undefined,undefined,regra)
  assert.doesNotMatch(line,/MiniMax|H3|Seedance|Kineo 1/i)
  const prices=creditsToMinutes(credits,undefined,regra)
  assert.deepEqual(Array.from(prices,x=>x.quality),['fast','cinematic_ai','cinematic_hollywood'])
  for(const e of prices) {
    const c=creditCostForDuration(e.quality,true,60,regra)
    assert.equal(e.creditsPerMinute,c)
    assert.equal(e.minutes,Math.floor(credits/c*2)/2)
  }
  assert.equal(line,Array.from(prices).filter(e=>e.quality!=='fast'&&e.minutes>=0.5).map(e=>e.minutes+' min of '+e.label).join(' · '))
}
console.log('Seven retired aliases, historical label, price source and three eligibility cases OK')
