import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const policyFile = 'lib/growth/ofertaMesmoFilme0712.ts'
const quoteFile = 'lib/billing/sameFilmStarterQuote0712.ts'
const hookFile = 'components/growth/useSameFilmQuote.ts'
const releaseSetting = /^(export const OFERTA_MESMO_FILME_0712: SameFilmRelease = )'(?:off|internal|public)'$/m
const product = createOfflineLoader()
const houseEmail = product('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const externalEmail = 'customer@fixture.invalid'
const monthly = product('lib/billing/monthlyFirstMonthOffer.ts')
const annual = product('lib/billing/annualWelcomeOffer.ts')
const tariff = product('lib/checkoutPricing.ts')
const settlement = product('lib/settlementCurrency.ts')
const now = Date.parse('2026-12-07T17:00:00Z')
const owner = 'demo-owner'
const path = '/api/offers/annual-welcome'
const scoped = path + '?surface=same_film_download'
const initial = { plan:'free', has_paid:false, stripe_customer_id:null, stripe_subscription_id:null, paypal_subscription_id:null }
const accepted = { valid:true, percent_off:monthly.MONTHLY_FIRST_MONTH_PERCENT_OFF, duration:'once' }

function loader(config, mutant, extra = {}) {
  return createOfflineLoader({ ...extra, source(file, src) {
    if (file === policyFile && config !== undefined) {
      assert.match(src, releaseSetting, 'Release override target')
      src = src.replace(releaseSetting, `$1'${config}'`)
    }
    if (mutant?.file === file) {
      assert.equal(src.split(mutant.from).length, 2, 'Unique mutation target ' + mutant.from)
      src = src.replace(mutant.from, mutant.to)
    }
    return src
  }})
}

async function readQuote(settings = {}, mutant) {
  const reads = []
  const user = settings.guest ? null : { id:owner, email:settings.email ?? houseEmail,
    created_at:new Date(settings.created ?? now - 1000).toISOString() }
  const db = {auth:{getUser:async()=>({data:{user}})},from(table) {
    assert.equal(table, 'profiles')
    return {select(fields) { return {eq(key, value) {
      assert.equal(key,'id'); assert.equal(value,owner)
      return {single:async()=>{reads.push(fields);return {data:{...initial,...settings.profile},error:settings.profileError??null}}}
    }}}}
  }}
  const stripe = {
    coupons:{retrieve:async id=>{reads.push('coupon');assert.equal(id,monthly.MONTHLY_FIRST_MONTH_COUPON_ID); if(settings.fail) throw Error('offline error');return settings.coupon??accepted}},
    customers:{retrieve:async id=>{reads.push('customer');return {id,metadata:{supabase_user_id:settings.customerOwner??owner}}}},
    subscriptions:{list:async params=>{reads.push('subscriptions');assert.equal(params.customer,settings.profile.stripe_customer_id);return {data:settings.subs??[],has_more:settings.more??false}}},
  }
  const load=loader(settings.mode,mutant,{globals:{Date:class extends Date {static now(){return now}}},
    mocks:{'@/lib/supabase/server':{createClient:()=>db},'@/lib/stripe':{stripe},'next/server':{NextResponse:{json:(body,opts)=>({body,opts})}}}})
  const result=await load('app/api/offers/annual-welcome/route.ts').GET(new Request('https://fixture.invalid'+(settings.url??scoped)))
  assert.equal(result.opts.headers['Cache-Control'],'private, no-store')
  return {body:result.body,reads, direct:()=>load(quoteFile).sameFilmStarterQuote(db,user,true)}
}

async function verifyServer(mutant) {
  const active=await readQuote({},mutant)
  assert.equal(active.body.starterQuote?.eligible,true,'Eligible at authenticated checkout')
  assert.equal(active.body.starterQuote?.actor,owner,'Quote belongs to authenticated owner')
  assert.deepEqual(active.reads.filter(x=>x==='coupon'),['coupon'])
  const generic=await readQuote({url:path},mutant)
  for(const settings of [{mode:'off'},{mode:'off',email:externalEmail},{mode:'internal',email:externalEmail},{url:path+'?surface=other'}]){
    const result=await readQuote(settings,mutant)
    assert.equal(JSON.stringify(result.body),JSON.stringify(generic.body),'Legacy API unchanged')
    assert.deepEqual(result.reads,['has_paid','stripe_customer_id'],'Only the common monthly eligibility reads when disabled')
    assert.deepEqual(result.reads,generic.reads)
  }
  const guest=await readQuote({guest:true},mutant)
  assert.equal(guest.body.starterQuote,undefined)
  const externalQuote = await readQuote({email:externalEmail}, mutant)
  assert.equal(externalQuote.body.starterQuote?.eligible, true, 'Public quote reaches an external account by default')
  assert.equal(externalQuote.body.starterQuote.actor, owner, 'External quote belongs to the authenticated owner')
  assert.equal(externalQuote.body.monthlyEndsAtMs, active.body.monthlyEndsAtMs, 'Public quote uses the same server deadline')
  const internalQuote = await readQuote({mode:'internal'}, mutant)
  assert.equal(internalQuote.body.starterQuote?.eligible, true, 'Internal mode keeps the house quote')
  const deadline=active.body.monthlyEndsAtMs
  const duration=deadline - Date.parse(new Date(now-1000).toISOString())
  assert.equal((await readQuote({created:now-duration+1},mutant)).body.starterQuote.eligible,true,'Last millisecond')
  const expired=await readQuote({created:now-duration},mutant)
  assert.equal(expired.body.starterQuote.eligible,false,'At exact expiration')
  assert(!expired.reads.includes('coupon'),'No polling Stripe outside eligibility')
  const linked={stripe_customer_id:'cus_demo'}
  const old={status:'canceled',metadata:{}}
  assert.equal((await readQuote({profile:linked,subs:[old]},mutant)).body.starterQuote.eligible,true,'Unused account')
  const used = await readQuote({profile:linked,subs:[{...old,metadata:{[monthly.MONTHLY_FIRST_MONTH_MARKER]:'1'}}]},mutant)
  assert.equal(used.body.monthlyEndsAtMs,null,'Prior use closes the common window')
  assert.equal((await used.direct()).eligible,false,'Usage already recorded')
  for(const [name,settings] of [
    ['Usage already recorded',{profile:linked,subs:[{...old,metadata:{[monthly.MONTHLY_FIRST_MONTH_MARKER]:'1'}}]}],
    ['Cannot establish ownership',{profile:linked,customerOwner:'another'}],
    ['Unavailable history',{profile:linked,more:true}], ['Active subscription',{profile:linked,subs:[{...old,status:'active'}]}],
    ['Coupon unavailable',{coupon:{...accepted,valid:false}}], ['Coupon read failure',{fail:true}],
    ['Paying account',{profile:{has_paid:true}}],['Unknown paid state',{profile:{has_paid:null}}],
    ['Other plan',{profile:{plan:'basic'}}],['Missing profile',{profileError:{message:'unavailable'}}],
  ]) assert.equal((await readQuote(settings,mutant)).body.starterQuote?.eligible,false,name)
  return active.body
}

// The discount is what the server answered for this account. In January 2027 it is another one: scripts/test-janeiro-50-3012.mjs.
const first = { percentOff: monthly.monthlyFirstMonthPercentAt(now), january: false }
assert.equal(first.percentOff, 30)
function checkCopy(mutant) {
  const policy=loader('off',mutant)(policyFile)
  for(const currency of ['usd','brl']){
    const region=tariff.resolvePriceRegion(currency==='usd'?'US':'BR')
    const amount=settlement.planSettlementAmountMinor('starter','monthly',currency,tariff.getTierPrice('starter','usd',region))
    const money=n=>currency==='brl'?settlement.formatSettlementMoney('brl',n):tariff.formatCheckoutMoney('usd',n)
    for(const lang of ['en','de','fr','es']){
      const within=policy.sameFilmCopy(lang,region,currency,1,'filme',first)
      const regular=policy.sameFilmCopy(lang,region,currency,0,'filme',first)
      assert(within.sub.includes(money(monthly.monthlyFirstMonthMinor(amount,first.percentOff))),'First invoice amount')
      if(lang==='en') {
        assert.equal(within.priceLine,`Starter plan, monthly · ${money(monthly.monthlyFirstMonthMinor(amount,first.percentOff))} today, then ${money(amount)}/month`,'Recurring amount and percentage')
        assert.equal(within.welcome.terms,first.percentOff+'% off your first month.','Recurring amount and percentage')
      } else assert(within.welcome.terms.includes(money(amount))&&within.welcome.terms.includes(String(first.percentOff)),'Recurring amount and percentage')
      assert.equal(policy.sameFilmCopy(lang,region,currency,5000).welcome,undefined,'No percentage from the server, no offer')
      assert.equal(within.welcome.clock,annual.annualOfferClock(1000),'Clock remains nonzero while sellable')
      assert.equal(regular.welcome,undefined,'No promotional copy after expiry')
      assert(regular.sub.includes(money(amount)),'Regular monthly charge after expiry')
      assert.equal(regular.button,within.button);assert.equal(regular.guarantee,within.guarantee)
      assert.equal(policy.sameFilmCopy(lang,region,null,5000,'filme',first).welcome,undefined,'Currency not confirmed')
    }
  }
}

// Run the actual hook through mount, visibility change, remount, stale response, timeout boundary and account switch.
function browserClock(welcome, mutant) {
  let time=30, actor=owner, index=0, currency='usd', payload=welcome, next=0
  const timers=new Map(),slots=[],effects=[],calls=[],listeners=new Map()
  const events={addEventListener:(name,fn)=>(listeners.get(name)??listeners.set(name,new Set()).get(name)).add(fn),removeEventListener:(name,fn)=>{listeners.get(name)?.delete(fn)}}
  const doc={...events,visibilityState:'visible'}
  const hooks={
    useState(initial){const key=index++; if(!(key in slots))slots[key]=initial;return [slots[key],v=>{slots[key]=typeof v==='function'?v(slots[key]):v}]},
    useEffect(fn,deps){const key=index++,old=slots[key];if(old&&deps.every((v,i)=>Object.is(v,old.deps[i])))return;old?.cleanup?.();slots[key]={deps};effects.push(()=>{slots[key].cleanup=fn()})},
  }
  const schedule=(fn,delay)=>{const id=++next;timers.set(id,{at:time+delay,fn});return id}
  const load=loader('public',mutant,{mocks:{react:hooks},globals:{
    document:doc,window:events,performance:{now:()=>time},Date:class extends Date{constructor(...a){super(...(a.length?a:[1e12+time]))}static now(){return 1e12+time}},AbortController,
    setTimeout:schedule,clearTimeout:id=>timers.delete(id),setInterval:()=>++next,clearInterval(){},
    fetch:async(url,opts)=>{assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');calls.push(url)
      const response=url===scoped?payload:{settlement_currency:currency,region:'standard'}
      return {ok:true,json:async()=>response}}
  }})
  const {useSameFilmQuote}=load(hookFile)
  const render=()=>{index=0;const value=useSameFilmQuote(actor);for(const fn of effects.splice(0))fn();return value}
  return {render,calls,done:async()=>{await new Promise(r=>setImmediate(r));return render()},
    refresh(value){payload=value;for(const fn of [...(listeners.get('pageshow')??[])])fn()},setActor(value){actor=value},setCurrency(value){currency=value},
    advance(ms){time+=ms;for(const [id,timer] of [...timers])if(timer.at<=time){timers.delete(id);timer.fn()}},
  }
}

async function checkClock(server,mutant) {
  const initial={...server,offer:null,endsAtMs:null,monthlyEndsAtMs:server.nowMs+2100}
  const clock=browserClock(initial,mutant)
  assert.equal(clock.render().ready,false)
  let quote=await clock.done()
  assert.equal(quote.remaining(),2100,'Monthly server clock')
  assert.deepEqual([quote.percentOff,quote.january],[30,false],'The usual percentage when the server names none')
  clock.advance(600);quote=clock.render();assert.equal(quote.remaining(),1500)
  clock.refresh(initial); quote=await clock.done()
  assert.equal(quote.remaining(),1500,'Reload cannot extend the same deadline')
  const tab=browserClock({...initial,nowMs:initial.nowMs+600},mutant)
  tab.render();assert.equal((await tab.done()).remaining(),1500,'Second tab uses the same server expiry')
  const count=clock.calls.length
  clock.advance(1500);quote=clock.render()
  assert.equal(quote.remaining(),0,'Expired in place without request')
  assert.equal(clock.calls.length,count,'Tick is local, time source is server')
  const switched=browserClock(initial,mutant);switched.render();await switched.done()
  switched.setActor('another')
  assert.equal(switched.render().ready,false,'No cached quote for a new owner')
  assert.equal((await switched.done()).remaining(),0,'Reject other owner on read')
  for (const data of [{...initial,starterQuote:{actor:owner,eligible:false}},{...initial,monthlyOffer:null},{...initial,monthlyEndsAtMs:null}]){
    const world=browserClock(data,mutant);world.render();assert.equal((await world.done()).remaining(),0,'No invoice without positive monthly quote')
  }
  const unknown=browserClock(initial,mutant);unknown.setCurrency(null);unknown.render()
  assert.equal((await unknown.done()).deadline,null,'No clock without confirmed currency')
}

const active=await verifyServer();checkCopy();await checkClock(active)
const mutants=[
  [quoteFile,'monthlyFirstMonthUsedBy(subs.data)','false',verifyServer,/Usage already recorded/],
  [quoteFile,'customer.metadata?.supabase_user_id !== user.id','false',verifyServer,/Cannot establish ownership/],
  [quoteFile,'monthlyFirstMonthCouponAccepts(coupon, MONTHLY_FIRST_MONTH_PERCENT_OFF)','true',verifyServer,/Coupon unavailable/],
  [policyFile,'starterTerms(money(monthlyFirstMonthMinor(full, first.percentOff))','starterTerms(money(full)',checkCopy,/First invoice amount/],
  [policyFile,'first.percentOff + \'% off your first month.\'','money(full)',checkCopy,/Recurring amount and percentage/],
  [policyFile,'if (msLeft > 0 && ','if (msLeft >= 0 && ',checkCopy,/No promotional copy after expiry/],
  [hookFile,'monthlyFirstMonthAnswer(welcome)','monthlyFirstMonthAnswer({ ...welcome, monthlyEndsAtMs: welcome?.endsAtMs })',m=>checkClock(active,m),/Monthly server clock/],
  [hookFile,'Math.min(earliestDeadline, started + serverWindow.endsAtMs - serverWindow.nowMs)','started + serverWindow.endsAtMs - serverWindow.nowMs',m=>checkClock(active,m),/Reload cannot extend/],
  [hookFile,'welcome?.starterQuote?.actor === actor','true',m=>checkClock(active,m),/Reject other owner/],
  [hookFile,'lastRead?.actor === actor ? lastRead : null','lastRead',m=>checkClock(active,m),/No cached quote/],
]
for(const [file,from,to,test,reason] of mutants)await assert.rejects(async()=>test({file,from,to}),reason)
console.log('PASS · consulta autenticada, OFF idêntico, uso anterior, cupom, tarifa e relógio mensal, recarga, abas, troca de conta e vencimento; '+mutants.length+' mutantes.')
