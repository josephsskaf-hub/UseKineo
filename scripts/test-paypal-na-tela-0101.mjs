// Only fake HTTP, credentials, clock, Supabase and film generation. Never use a live SDK.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as jsx from 'react/jsx-runtime'

const user = '00000000-0000-4000-8000-000000000001', film = '00000000-0000-4000-8000-000000000002'
const jan = '2027-01-02T10:00:00Z', feb = '2027-02-02T10:00:00Z'
const clone = structuredClone
const path = 'https://www.usekineo.com'
const url = (query, country='US') => ({ nextUrl:new URL(path+'/?'+query), cookies:{get(){}}, headers:new Headers({
  'x-vercel-ip-country':country, origin:path, 'x-kineo-action':'cancel-paypal','sec-fetch-site':'same-origin',
}) })
const redirect = r => r.headers.get('location')
class Reply extends Response {
  static redirect(location) { return Object.assign(new Reply(null,{status:307,headers:{location}}),{cookies:{set(){},delete(){}}}) }
}
function world(mutation) {
  const actor={id:user,email:'inside@example.invalid',created_at:'2026-10-01T00:00:00Z'}
  const account={id:user,email:actor.email,plan:'free',has_paid:false,is_pro:false,video_credits:0,credit_rule:'segundo',
    paypal_subscription_id:null,affiliate_id:'owner'}
  const tables={profiles:[account],events:[],paypal_events:[],paypal_config:[],apple_subscriptions:[],
    affiliates:[{id:'owner',status:'active',commission_rate:0.3,created_at:jan}],affiliate_commissions:[],
    affiliate_referrals:[{id:'ref',affiliate_id:'owner',referred_user_id:user}]}
  const state={grantAttempts:0,now:jan,actor,plans:[],requests:[],emails:[],sales:[],films:[],signature:true}
  class Clock extends Date { static now(){return Date.parse(state.now)} }
  const db={auth:{getUser:async()=>({data:{user:state.actor}})},from(table){
    assert.ok(tables[table],table)
    const where=[]
    let op, payload, max=Infinity, sort
    const get=(row,k)=>k.startsWith('metadata->>')?row.metadata?.[k.slice(11)]:row[k]
    const q={
      select(){return q},eq(k,v){where.push(row=>get(row,k)===v);return q},is(k,v){where.push(row=>(get(row,k)??null)===v);return q},
      gt(k,v){where.push(row=>get(row,k)>v);return q},in(k,values){where.push(row=>values.includes(get(row,k)));return q},
      like(k,v){where.push(row=>row[k].startsWith(v.slice(0,-1)));return q},not(k,_,value){where.push(row=>row[k]!==value);return q},
      order(k){sort=k;return q},range(){return q},limit(n){max=n;return q},
      update(v){op='update';payload=v;return q},insert(v){op='insert';payload=v;return q},upsert(v){op='upsert';payload=v;return q},
      single(){return run(true)},maybeSingle(){return run(true)},then(a,b){return run(false).then(a,b)}
    }
    async function run(single){
      let rows=tables[table].filter(row=>where.every(fn=>fn(row)))
      if(sort)rows.sort((a,b)=>String(get(b,sort)).localeCompare(String(get(a,sort))))
      rows=rows.slice(0,max)
      if(op==='insert'||op==='upsert'){
        if(payload.id&&tables[table].some(row=>row.id===payload.id))return {error:{code:'23505'}}
        const row={id:'test'+tables[table].length,...clone(payload)}
        tables[table].push(row);rows=[row]
      }
      if(op==='update'&&table==='profiles'&&payload.is_pro===true)state.grantAttempts++
      if(op==='update')for(const row of rows)Object.assign(row,clone(payload))
      return {data:clone(single?rows[0]??null:rows)}
    }
    return q
  }}
  function provide(p,body) {
    if(p==='/v1/oauth2/token')return {access_token:'fake'}
    if(p.includes('verify-webhook-signature'))return {verification_status:state.signature?'SUCCESS':'FAILURE'}
    if(p.endsWith('/products'))return {id:'prod'}
    if(p.endsWith('/plans')){
      if(state.planFailure)throw Error()
      const plan={...body,id:'P'+state.plans.length}
      state.plans.push(plan)
      return plan
    }
    if(p.includes('/plans/')){
      const plan=clone(state.plans.find(x=>p.endsWith('/'+x.id)))
      if(state.wrongPlan)plan.billing_cycles.shift()
      return plan
    }
    if(p.endsWith('/subscriptions')){
      state.sub={...body,id:'I-1',create_time:jan,status:'ACTIVE',links:[{rel:'approve',href:'https://test.invalid/approve'}]}
      return state.sub
    }
    if(p.includes('/transactions?'))return {transactions:state.sales.filter(s=>Date.parse(s.create_time)<=Date.parse(new URL(path+p).searchParams.get('end_time'))).map(s=>({id:s.id,status:'COMPLETED',time:s.create_time})).reverse()}
    if(p.includes('/payments/sale/'))return state.sales.find(s=>p.endsWith('/'+s.id))
    if(p.endsWith('/cancel')){state.sub.status='CANCELLED';return null}
    if(p.endsWith('/I-1'))return state.sub
    throw Error('unexpected mock path '+p)
  }
  const load=createOfflineLoader({
    env:{RESEND_API_KEY:'fake',PAYPAL_CLIENT_ID:'fake',PAYPAL_CLIENT_SECRET:'fake',PAYPAL_WEBHOOK_ID:'fake'},
    globals:{AbortSignal,Date:Clock,Headers,Request,Response,console:process.argv.includes('--debug')?console:{log(){},error(){},warn(){}},
      fetch:async(href,init)=>{
        if(href==='https://api.resend.com/emails'){state.emails.push(JSON.parse(init.body));return Response.json({})}
        const p=new URL(href).pathname+new URL(href).search
        state.requests.push(p)
        const reply=provide(p,init.body?.startsWith('{')?JSON.parse(init.body):null)
        return Response.json(reply)
      }},
    mocks:{'../email/quota':{recordResendResponse:async()=>{}},'next/server':{NextResponse:Reply},'@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/stripe':{stripe:{subscriptions:{list:async()=>({data:[]})}}},'@/lib/affiliateLinkOffer':{resolveAffiliateDisplayOffer:async()=>false},
      '@/lib/affiliateAttribution':{normalizeAffiliateClickId:()=>null,attributeAffiliateForUser:async()=>({ok:true})},
      '@/lib/internalAccounts':{contaDaCasaExata:email=>email==='inside@example.invalid'},
      '@/lib/filmComplete/server':{createFilmCompleteIntent:async()=>({id:film}),canCheckoutFilm:()=>true,filmCompleteCheckoutMetadata:()=>({film_complete_id:film})},
      '../filmComplete/server':{settleFilmComplete:async(_,s)=>state.films.push(s.id)},
      react:React,'react/jsx-runtime':jsx},
    source:(file,s)=>mutation&&file===mutation[0]?s.replace(mutation[1],mutation[2]).replace(mutation[3]??'__never__',mutation[4]??''):s,
  })
  const route=x=>load('app/api/paypal/'+x+'/route.ts')
  const screen=load('lib/payments/paypalScreen0101.ts')
  const checkout=async(first=450,full=900,tier='starter',country='US',extra='',billing='monthly')=>
    redirect(await route('checkout').GET(url('tier='+tier+'&billing='+billing+'&cr=segundo&screen=0101&first='+first+'&full='+full+extra,country)))
  const hook=async(event_type,resource,id=event_type+resource.id)=>{
    if(event_type==='PAYMENT.SALE.REFUNDED')state.sales.find(s=>s.id===resource.sale_id).state=resource.partial?'partially_refunded':'refunded'
    const headers=new Headers()
    for(const k of ['auth-algo','cert-url','transmission-id','transmission-sig','transmission-time'])headers.set('paypal-'+k,'fixture')
    return (await route('webhook').POST({headers,text:async()=>JSON.stringify({event_type,resource,id})})).status
  }
  function sale(id='A',total='4.50',currency='USD',create_time=jan){
    state.sales.push({id,amount:{total,currency},state:'completed',billing_agreement_id:'I-1',create_time})
  }
  return {db,load,route,state,tables,account,screen,actor,checkout,hook,sale,send:(id='A',event)=>hook('PAYMENT.SALE.COMPLETED',{id},event),
    named:name=>tables.events.filter(e=>e.name===name),back:async()=>redirect(await route('return').GET(url('flow=sub&screen=0101&subscription_id=I-1')))}
}
const approve='https://test.invalid/approve'
const cases={
  async january(w){
    assert.equal(await w.checkout(),approve)
    assert.deepEqual(w.state.plans[0].billing_cycles.map(c=>[c.tenure_type,c.sequence,c.total_cycles,c.frequency.interval_unit,c.pricing_scheme.fixed_price.value]),
      [['TRIAL',1,1,'MONTH','4.50'],['REGULAR',2,0,'MONTH','9.00']])
    assert.ok(w.tables.paypal_config.some(x=>x.key.includes('first450_grant60')))
    assert.match(w.state.sub.application_context.cancel_url,/pricing\?paypal=cancelled/)
  },
  async price(w){
    assert.notEqual(await w.checkout(900),approve)
    w.state.now='2027-02-01T05:00:00Z'
    assert.notEqual(await w.checkout(),approve)
    assert.equal(await w.checkout(900),approve)
    assert.equal(w.state.plans[0].billing_cycles.length,1)
  },
  async closed(w){
    w.state.wrongPlan=true
    assert.notEqual(await w.checkout(),approve)
    assert.ok(!w.state.sub)
    w.state.wrongPlan=false
    w.tables.paypal_config.length=0
    w.state.planFailure=true
    assert.notEqual(await w.checkout(),approve)
    assert.ok(!w.state.sub)
  },
  async audience(w){
    const lookup=(mode,country='US',actor=w.actor)=>w.screen.paypalAudience(url('',country),w.db,actor,mode)
    assert.equal(w.screen.PAYPAL_NA_TELA_0101,'internal')
    assert.equal(await lookup('off'),null)
    assert.equal(await lookup('internal','US',null),null)
    assert.equal(await lookup('internal','US',{email:'outside@example.invalid'}),null)
    assert.ok(await lookup('public','US',null))
    assert.equal(await lookup('public','BR'),null)
    assert.notEqual(await w.checkout(450,900,'starter','BR'),approve)
    assert.notEqual(await w.checkout(450,900,'business'),approve)
    for(const k of ['stripe','paypal','dodo','paddle']){
      w.account[k+'_subscription_id']='X'
      assert.equal(await lookup('public'),null)
      w.account[k+'_subscription_id']=null
    }
    w.tables.apple_subscriptions.push({user_id:user,status:'active',expires_at:feb})
    assert.equal(await lookup('public'),null)
  },
  async paid(w){
    for(const rail of ['stripe','dodo','paypal','apple']){
      w.tables.events.splice(0,Infinity,{name:'payment_success',user_id:user,metadata:{rail}})
      assert.notEqual(await w.checkout(),approve)
    }
    w.account.has_paid=true
    assert.notEqual(await w.checkout(),approve)
    assert.equal(await w.checkout(900),approve)
  },
  async login(w){
    w.state.actor=null
    const login=new URL(await w.checkout(450,900,'starter','US','&video='+film+'&bad=x'))
    assert.equal(login.pathname,'/login')
    const saved=login.searchParams.get('redirect')
    assert.ok(saved.endsWith('&video='+film)&&saved.includes('&resumed=1')&&!saved.includes('bad'))
    w.state.actor=w.actor
    assert.equal(redirect(await w.route('checkout').GET(url(saved.split('?')[1]))),approve)
    assert.match(await w.back(),/film-complete\?intent=/)
    w.sale()
    assert.equal(await w.send(),200)
    assert.deepEqual(w.state.films,['paypal:sale:A'])
  },
  async money(w){
    assert.equal(await w.checkout(),approve)
    assert.match(await w.back(),/checkout\/success\?provider=paypal/)
    assert.equal(w.account.video_credits,0)
    w.sale()
    assert.equal(await w.send(),200)
    assert.equal(await w.send(),200)
    assert.equal(await w.send('A','other'),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('payment_success').length,1)
    assert.equal(w.named('alternative_payment_grant').length,1)
    assert.equal(w.named('payment_success')[0].metadata.rail,'paypal')
    assert.equal(w.tables.affiliate_commissions[0].commission_amount,135)
    assert.equal(w.tables.affiliate_commissions.length,1)
    w.account.video_credits=13
    w.state.sub.billing_info={last_payment:{time:jan},last_failed_payment:{time:feb}}
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.PAYMENT.FAILED',{id:'I-1'}),200)
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.PAYMENT.FAILED',{id:'I-1'},'again'),200)
    assert.equal(w.named('subscription_access_held_during_dunning').length,1)
    assert.equal(w.state.emails.length,1)
    assert.match(w.state.emails[0].text,/PayPal/)
    assert.equal(w.account.video_credits,13)
    w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('subscription_invoice_paid').length,1)
    assert.equal(w.tables.affiliate_commissions[1].type,'recurring')
    assert.equal(w.tables.affiliate_commissions[1].commission_amount,270)
    w.account.video_credits=6
    assert.equal(await w.send('A','late'),200)
    assert.equal(w.account.video_credits,6)
  },
  async order(w){
    await w.checkout()
    w.sale();w.sale('B','4.50','USD',feb)
    w.state.sales[1].amount.total='9.00'
    assert.equal(await w.send('B'),500)
    assert.equal(w.account.video_credits,0)
    w.state.sales[1].amount.total='4.50'
    assert.equal(await w.send(),200)
    assert.equal(await w.send('B'),500)
    w.state.sales[1].amount.total='9.00'
    assert.equal(await w.send('B'),200)
    assert.equal(w.named('payment_success').length,1)
  },
  async badReturn(w){
    await w.checkout()
    w.state.sub.plan_id='wrong'
    assert.match(await w.back(),/pricing\?paypal=unconfirmed/)
    assert.equal(w.account.video_credits,0)
    assert.equal(w.named('payment_success').length,0)
  },
  async concurrent(w){
    await w.checkout(); w.sale()
    const statuses=await Promise.all([w.send('A','one'),w.send('A','two')])
    assert.ok(statuses.includes(200))
    assert.equal(w.state.grantAttempts,1)
    assert.equal(await w.send('A','two'),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('payment_success').length,1)
    assert.equal(w.tables.affiliate_commissions.length,1)
  },
  async invalid(w){
    await w.checkout();w.sale()
    w.state.signature=false
    assert.equal(await w.send(),401)
    w.state.signature=true
    const a=w.state.sales[0].amount
    a.currency='EUR'
    assert.equal(await w.send(),500)
    a.currency='USD';a.total='9.00'
    assert.equal(await w.send(),500)
    a.total='4.50';w.state.sub.plan_id='OTHER'
    assert.equal(await w.send(),500)
    assert.equal(w.account.video_credits,0)
  },
  async cancel(w){
    await w.checkout();w.sale();await w.send()
    const cancel=()=>w.route('cancel').POST(url(''))
    const saved=w.state.sub.custom_id
    w.state.sub.custom_id='someone-else'
    assert.equal((await cancel()).status,409)
    w.state.sub.custom_id=saved
    assert.equal((await cancel()).status,200)
    assert.equal(w.state.sub.status,'CANCELLED')
    assert.equal(w.account.is_pro,false)
    assert.equal(w.account.paypal_subscription_id,null)
    assert.equal(w.named('subscription_ended').length,1)
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(w.account.video_credits,0)
    assert.equal(w.tables.affiliate_commissions[0].status,'void')
  },
  async dispute(w){
    await w.checkout();w.sale();await w.send()
    w.account.video_credits=75
    assert.equal(await w.hook('CUSTOMER.DISPUTE.CREATED',{disputed_transactions:[{seller_transaction_id:'A'}]}),200)
    assert.equal(await w.hook('PAYMENT.SALE.REVERSED',{id:'A'}),200)
    assert.equal(w.account.video_credits,15)
    assert.equal(w.account.is_pro,false)
    assert.equal(w.named('paypal_refund').length,1)
  },
  async before(w){
    await w.checkout();w.sale()
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    w.state.sales[0].state='completed' // stale approval after the refund
    assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,0)
  },
  async partial(w){
    await w.checkout();w.sale();await w.send()
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A',partial:true}),200)
    assert.equal(w.named('paypal_refund_review').length,1)
    assert.equal(w.account.video_credits,60)
  },
  async changed(w){
    await w.checkout();w.sale()
    w.account.paypal_subscription_id='NEW'
    assert.equal(await w.send(),500)
    assert.equal(w.account.paypal_subscription_id,'NEW')
    assert.equal(w.account.video_credits,0)
    w.state.sub.status='CANCELLED'
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.CANCELLED',{id:'I-1'}),200)
    assert.equal(w.account.paypal_subscription_id,'NEW')
    const stopped=[]
    const stripe={subscriptions:{retrieve:async id=>({id,status:'active'}),cancel:async id=>stopped.push(id)}}
    assert.equal(await w.load('lib/payments/stopDuplicateStripe0101.ts').stopDuplicateStripe(w.db,stripe,user,'newStripe','session'),true)
    assert.deepEqual(stopped,['newStripe'])
  },
  async lateRefund(w){
    await w.checkout();w.sale();await w.send()
    w.sale('B','9.00','USD',feb);await w.send('B')
    await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'})
    assert.equal(w.account.is_pro,true)
    assert.equal(w.account.video_credits,60)
  },
  async annual(w){
    const n=w.load('lib/checkoutPricing.ts').ANNUAL_PRICES.starter.usd
    assert.notEqual(await w.checkout(n-1,n-1,'starter','US','','annual'),approve)
    assert.equal(await w.checkout(n,n,'starter','US','','annual'),approve)
    w.sale('A',(n/100).toFixed(2))
    assert.equal(await w.send(),200)
    const refill=()=>w.load('lib/payments/paypalAnnual0101.ts').paypalAnnual(w.db,Date.parse(feb),true,5)
    w.account.video_credits=5
    assert.equal((await refill()).grants,1)
    assert.equal(w.account.video_credits,60)
    w.account.video_credits=2
    await refill()
    assert.equal(w.account.video_credits,2)
  },
  async metrics(w){
    const route=w.route('screen')
    for(const name of ['paypal_button_shown','paypal_button_clicked']){
      await route.POST({...url(''),json:async()=>({name,tier:'starter',billing:'monthly',email:'fake'})})
    }
    await w.checkout();await w.back()
    for(const name of ['paypal_button_shown','paypal_button_clicked','paypal_checkout_started','paypal_returned']){
      const [e]=w.named(name)
      assert.equal(e.user_id,null)
      assert.deepEqual(e.metadata,{country:'US',tier:'starter',billing:'monthly'})
    }
    const {PayPalButton}=w.load('components/billing/PayPalButton0101.tsx')
    const audience=await (await route.GET(url(''))).json()
    const render=props=>renderToStaticMarkup(React.createElement(PayPalButton,{audience,tier:'starter',billing:'monthly',first:450,full:900,...props}))
    assert.match(render({}),/or pay with PayPal/)
    assert.equal(render({audience:null}),'')
    assert.equal(render({billing:'annual',first:900,full:900}),'')
    assert.equal(render({full:899}),'')
  },
}
for(const [name,run] of Object.entries(cases)){await run(world());console.log(name,'OK')}
for(const [tier,grant] of [['basic',150],['pro',320]]){
  const w=world(), n=w.load('lib/checkoutPricing.ts').TIER_PRICES[tier].usd
  assert.equal(await w.checkout(n/2,n,tier),approve)
  w.sale('A',(n/200).toFixed(2));assert.equal(await w.send(),200)
  assert.equal(w.account.video_credits,grant)
  w.account.video_credits=0;w.sale('B',(n/100).toFixed(2),'USD',feb)
  assert.equal(await w.send('B'),200);assert.equal(w.account.video_credits,grant)
}

const screen='lib/payments/paypalScreen0101.ts', pp='lib/paypal.ts', webhook='app/api/paypal/webhook/route.ts',
  lifecycle='lib/payments/paypalSubscription0101.ts', sale='lib/payments/paypal.ts'
const mutants=[
  ['audience',screen,"mode === 'internal' && contaDaCasaExata(user?.email)","mode === 'internal'"],
  ['audience',screen,"country === 'BR'","false",'ipCountry: country',"ipCountry: 'US'"],
  ...['stripe','dodo','paypal'].map(rail=>['audience',screen,'p.'+rail+'_subscription_id ||','']),
  ['audience',screen,'if (applePurchaseEnabled())','if (false)'],
  ['paid',screen,'history.data.length > 0','false'],
  ['price',screen,"price.first !== Number(q.get('first'))","false"],
  ['closed','app/api/paypal/checkout/route.ts','if (terms && api) await api.checkPlan(planId, terms)',''],
  ['january',pp,"tenure_type: 'TRIAL', sequence: 1, total_cycles: 1","tenure_type: 'TRIAL', sequence: 1, total_cycles: 2"],
  ['january','lib/paypalCatalog.ts','_first${first}','_first900'],
  ['money',pp,'(profile.video_credits ?? 0) + credits','(profile.video_credits ?? 0) + 40'],
  ['badReturn','app/api/paypal/return/route.ts','order.metadata.planId !== sub.plan_id','false'],
  ['concurrent','lib/payments/alternative.ts',"if (!acquired) throw paymentError('grant_concurrent_retry')",''],
  ['invalid',webhook,'if (!await verifyPaypalWebhook(req.headers, rawBody))','if (false)'],
  ['invalid',sale,"sale.amount?.currency !== 'USD'","false"],
  ['invalid',sale,'valorPagoUsdMinor !== expected','false'],
  ['order',lifecycle,'if (renewal) {','if (false) {'],
  ['order',lifecycle,'renewal ? terms.full : terms.first','terms.first'],
  ['money','lib/payments/alternative.ts','const key = `grant:${paymentId}`','const key = `grant:${eventId}`'],
  ['money',lifecycle,'calculateAffiliateCommission(gross, rate)','calculateAffiliateCommission(gross, 1)'],
  ['money',webhook,"case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':","case 'IGNORED':"],
  ['partial',lifecycle,"sale.state === 'partially_refunded'","false"],
  ['before',lifecycle,"await reversePayment(db, 'paypal', id, eventId)",''],
  ['cancel','app/api/paypal/cancel/route.ts','readPaypalCustomId(subscription?.custom_id).userId !== user.id','false'],
  ['cancel',lifecycle,"status: 'void'","status: 'pending'"],
  ['dispute',lifecycle,'p.video_credits - credits','p.video_credits'],
  ['lateRefund',lifecycle,'if (newer.data.length) return',''],
  ['changed','lib/payments/stopDuplicateStripe0101.ts','await stripe.subscriptions.cancel(id, { prorate: false, invoice_now: false })','return true'],
  ['annual','lib/payments/paypalAnnual0101.ts','if (grants >= cap) break','if (true) break'],
  ['login','lib/paypalCheckoutIntent.ts','&resumed=1` + extra','&resumed=1`'],
  ['metrics','components/billing/PayPalButton0101.tsx','full === audience.prices?.[tier]?.[billing]','true'],
  ['metrics',screen,'metadata: { country, tier, billing }','metadata: { country, tier, billing, email: true }'],
]
for (const [test,...change] of mutants) {
  assert.ok(readFileSync(change[0],'utf8').includes(change[1]),change[1])
  await assert.rejects(cases[test](world(change)),e=>e.code==='ERR_ASSERTION',test+' survived '+change[1])
}
console.log(mutants.length+' mutations rejected')
