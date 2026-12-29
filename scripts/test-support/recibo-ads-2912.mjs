// Run the real page, observer, receipt verification route, timer and dispatch.
// No provider is loaded. Only the synthetic Stripe session can supply the amount.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkout, sessionId } from './recibo-na-tela-2912.mjs'

const paid = { plan:'basic', credits:87, hasPaid:true, entitlementsResolved:true }
const pending = { ...paid, stripe:{payment_status:'unpaid'} }
const notDelivered = { ...paid, entitlementsResolved:false }
const flags = 'lib/produtosVisiveis.ts'
const flagSource = readFileSync(flags, 'utf8')
const showAds = { [flags]: flagSource.replace('const ADS_VISIVEL = false','const ADS_VISIVEL = true') }
const ad = p => p['data-kineo'] === 'checkout-success-studio-ads'
const proceed = p => p['data-kineo'] === 'checkout-continue'
const retry = p => p.children === 'Check again'
const state = page => page.main().props['data-state']
const events = (page,key) => page.tab.log.events.filter(([name])=>name===key).map(([,m])=>m)

async function receipt(profiles, inspect, options = {}, query = '') {
  const page = await checkout('success',query,profiles,[],{},options)
  try {
    await page.advance(0)
    assert.equal(page.requests[0],'/api/stripe/checkout/verify?session_id='+sessionId+'&receipt=1')
    await inspect(page)
    assert.deepEqual(page.tab.log.pushes,[])
  } finally { await page.stop() }
}

export async function provaRelogio() {
  await receipt([pending],async page=>{
    await page.advance(14999)
    assert.equal(state(page),'pending')
    assert.equal(page.tab.achar(retry).length,0)
    await page.advance(1)
    assert.equal(state(page),'delayed')
    assert.deepEqual(page.replaces,[])
    assert.equal(page.tab.achar(proceed).length,0)
    await page.tab.clicar(retry)
    assert.equal(page.requests.at(-1),'reload')
  })
  await receipt([pending,pending,pending,pending,paid], async page=>{
    await page.advance(19999)
    assert.equal(state(page),'delayed')
    assert.deepEqual(page.replaces,[])
    await page.advance(1)
    assert.equal(state(page),'ready')
    assert.match(page.text(),/Opening in 15s/)
    assert.equal(page.tab.achar(retry).length,0)
    const next=page.tab.um(proceed).props
    assert.equal(next['data-replace'],true)
    assert.match(next.href,/^\/create\/film\?/)
    await page.advance(14999)
    assert.deepEqual(page.replaces,[])
    await page.advance(1)
    assert.deepEqual(page.replaces,[next.href])
  })
  // Simulate the dormant Studio Ads flag without changing the public product.
  // The network reply at 5 s precedes the fifth tick on this fake clock.
  const early = sources => receipt([pending,pending,paid], async page=>{
    await page.advance(4999)
    assert.equal(page.tab.achar(ad).length,0)
    await page.advance(1)
    assert.equal(page.tab.achar(ad).length,1)
    assert.match(page.text(),/Opening in 26s/,'keep the remaining 11 s and add 15 only once')
    await page.advance(25999)
    assert.deepEqual(page.replaces,[])
    await page.advance(1)
    assert.deepEqual(page.replaces,[page.tab.um(proceed).props.href])
  },{sources})
  await early(showAds)
  const file='app/checkout/success/page.tsx'
  const source=readFileSync(file,'utf8')
  const reset=source.replace('setCountdown(c => c <= 0 ? 15 : c)','setCountdown(15)')
  assert.notEqual(reset,source)
  await assert.rejects(early({...showAds,[file]:reset}),/keep the remaining/)
  console.log('PASS mounted receipt: pending, retry click, late confirmation, added time, replace')
  return true
}

export async function provaOferta() {
  for(const [profile,query,visible,ready] of [
    [paid,'pack=starter',true,true],
    [{...paid,mode:'payment'},'tier=basic',false,true],
    [notDelivered,'success=true',false,false],
    [pending,'success=true',false,false],
    [{...paid,stripe:{metadata:{supabase_user_id:'other'}}},'tier=basic',false,false],
  ]) await receipt([profile],async page=>{
    assert.equal(state(page)==='ready',ready)
    assert.equal(page.tab.achar(ad).length,Number(visible))
    const views = events(page,'checkout_success_entitlement_ready')
    assert.deepEqual(views.map(v=>v.ads_block),ready?[visible]:[])
    const link=p=>p.href?.startsWith('/ads/new')
    assert.equal(page.tab.achar(link).length,Number(visible))
    if(visible) {
      assert.match(page.tab.um(link).props.href,/utm_source=checkout_success/)
      await page.tab.clicar(link)
      assert.deepEqual(events(page,'checkout_success_ads_clicked').map(v=>v.plan),[paid.plan])
    }
    if(ready && profile.mode==='payment') {
      assert.match(page.text(),/Your balance.*87/)
      assert.doesNotMatch(page.text(),/Your plan is active/)
    } else if(ready) {
      assert.match(page.text(),/Your plan is active.*Creator.*87/)
    } else {
      assert.match(page.text(),/Confirming your payment/)
      assert.doesNotMatch(page.text(),/Your plan is active|Your balance|87/)
    }
  },{sources:showAds},query)
  await receipt([paid],async page=>{
    assert.equal(page.tab.achar(ad).length,0,'Ads stays hidden with the current flag')
  })
  console.log('PASS mounted receipt: verified subscription vs. one-time pack, owner, impression and click')
}

export async function provaPixels(sources={}) {
  const google=[], microsoft=[]
  const sdk={gtag:(...args)=>google.push(args),uetq:{push:(...args)=>microsoft.push(args)}}
  const storage=new Map()
  const options={sources,sdk,storage}
  const noConversion=()=>{
    assert.deepEqual(google,[],'Google received an unverified conversion')
    assert.deepEqual(microsoft,[],'Microsoft received an unverified conversion')
  }
  // Even a purchase-shaped payload must be ignored if the server didn't verify it.
  await receipt([paid],async page=>{
    assert.equal(state(page),'pending')
    noConversion()
  },{...options,alter:r=>({state:'pending',purchase:r.purchase,receipt:null})})
  await receipt([paid],async page=>{
    assert.equal(state(page),'pending')
    noConversion()
  },{...options,alter:r=>({...r,receipt:null,purchase:{...r.purchase,sessionId:sessionId+'other'}})})
  await receipt([{...paid,stripe:{metadata:{supabase_user_id:'other'}}}],async page=>{
    assert.notEqual(state(page),'ready')
    noConversion()
  },options)
  const amount=1234
  const verified={...paid,stripe:{amount_total:amount,currency:'brl'}}
  await receipt([pending,verified],async page=>{
    assert.equal(state(page),'pending')
    noConversion()
    await page.advance(2000)
    assert.equal(state(page),'ready')
    await page.advance(10000)
    assert.deepEqual(google,[['event','conversion',{send_to:'AW-18156258081/NL4bCKXEwa4cEKGGytFD',value:amount/100,currency:'BRL',transaction_id:sessionId}]])
    assert.deepEqual(microsoft,[['event','kineo_subscribed',{event_category:'checkout',event_label:'subscription',revenue_value:amount/100,currency:'BRL'}]])
  }, options, 'amount=999999&currency=usd')
  await receipt([verified],async page=>{
    assert.equal(state(page),'ready')
    assert.equal(google.length,1,'no duplicate on remount')
    assert.equal(microsoft.length,1)
  },options)
  google.length=0; microsoft.length=0
  await receipt([{...verified,mode:'payment'}],async page=>{
    assert.equal(state(page),'ready')
    assert.equal(google.length,1)
    assert.deepEqual(microsoft,[],'a one-time purchase is not a subscription')
  },{sdk,sources})
  console.log('PASS mounted receipt: Google Ads and UET, value, currency, session, duplicates and one-time pack')
  return []
}
