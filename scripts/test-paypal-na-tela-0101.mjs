// Only fake HTTP, credentials, clock, Supabase and film generation. Never use a live SDK.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as jsx from 'react/jsx-runtime'

// 4647776df Git blob IDs. Normalize only the platform checkout line endings.
const baseline = {
  'app/api/stripe/webhook/route.ts':'0f2d7675926674a674b9d88d4200eec8f4d5f964',
  'app/api/stripe/checkout/route.ts':'1a40a4c340714a3ffa151ae4a9a774c50928e19b',
  'app/api/stripe/change-plan/route.ts':'91feffa9899e96d4f2a5f7e02241d7dff2bc9c64',
  'app/api/cron/annual-credit-refill/route.ts':'a30d1f885e626628efbe08d55f0d86059ed61e11',
  'lib/billing/annualRefill.ts':'f0b3080d728780a857e984a43911752f413b7b4c',
  'app/api/mercadopago/checkout/route.ts':'eceb4742d8db14589e977704074bc2eaf34cf5f1',
  'app/api/mercadopago/webhook/route.ts':'7ef947e7c11f386b07c4be07c17a8153434bebec',
  'app/api/dodo/checkout/route.ts':'ee092a22ba65fa0ced6de84b6b6408414deb68f0',
  'app/api/dodo/webhook/route.ts':'15f81fe0bd3ea341603c2cfb5f5898f42ea7aedc',
  'lib/payments/grant.ts':'c5e099a1e309c9d6982ce28b972bdca835f8a44c',
}
const blob = s => createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex')
for (const [file,hash] of Object.entries(baseline)) {
  const source=readFileSync(file,'utf8').replace(/\r?\n/g,file.includes('mercadopago')?'\r\n':'\n')
  assert.equal(blob(source),hash,file+' differs from 4647776df')
  if(file==='app/api/stripe/webhook/route.ts') {
    for(const [id,bad] of [[1,'stripe.subscriptions.cancel(id)'],[2,".is('paypal_subscription_id',null)"],[11,".select('paypal_subscription_id')"]])
      assert.notEqual(blob(source+bad),hash,'bloqueio'+id)
  }
}
console.log('4647776df Stripe, renewal, change-plan, Pix, UPI and annual refill match')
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
  const tables={profiles:[account],videos:[],events:[],credit_debits:[],paypal_events:[],paypal_config:[],apple_subscriptions:[],
    affiliates:[{id:'owner',status:'active',commission_rate:0.3,created_at:jan}],affiliate_commissions:[],
    affiliate_referrals:[{id:'ref',affiliate_id:'owner',referred_user_id:user}]}
  const state={subs:[],grantAttempts:0,now:jan,actor,plans:[],requests:[],emails:[],sales:[],films:[],signature:true}
  class Clock extends Date { static now(){return Date.parse(state.now)} }
  const db={auth:{getUser:async()=>({data:{user:state.actor}})},from(table){
    assert.ok(tables[table],table)
    const where=[]
    let op, payload, max=Infinity, sort
    const get=(row,k)=>k.startsWith('metadata->>')?row.metadata?.[k.slice(11)]:row[k]
    const q={
      select(){return q},eq(k,v){where.push(row=>get(row,k)===v);return q},is(k,v){where.push(row=>(get(row,k)??null)===v);return q},
      gte(k,v){where.push(row=>get(row,k)>=v);return q},gt(k,v){where.push(row=>get(row,k)>v);return q},in(k,values){where.push(row=>values.includes(get(row,k)));return q},
      like(k,v){where.push(row=>row[k].startsWith(v.slice(0,-1)));return q},not(k,_,value){where.push(row=>row[k]!==value);return q},
      order(k){sort=k;return q},range(){return q},limit(n){max=n;return q},
      update(v){op='update';payload=v;return q},insert(v){op='insert';payload=v;return q},upsert(v){op='upsert';payload=v;return q},
      single(){return run(true)},maybeSingle(){return run(true)},then(a,b){return run(false).then(a,b)}
    }
    async function run(single){
      if(table==='credit_debits')state.historyReads=(state.historyReads??0)+1
      if(table==='profiles'&&op==='update'&&payload.is_pro===false&&state.duringRefund){
        const apply=state.duringRefund;state.duringRefund=null;apply()
      }
      if(table==='events'&&state.failWrite&&state.failWrite(op,payload)){
        state.failWrite=null
        return {data:null,error:{code:'08006'}}
      }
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
      if(op==='update' && table==='profiles' && payload.is_pro && state.cancelDuringGrant)state.sub.status='CANCELLED'
      return {count:rows.length,data:clone(single?rows[0]??null:rows)}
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
      state.sub={...body,id:'I-'+(state.subs.length+1),create_time:state.now,status:state.pending?'APPROVAL_PENDING':'ACTIVE',links:[{rel:'approve',href:'https://test.invalid/approve'+(state.subs.length||'')}]}
      state.subs.push(state.sub)
      return state.sub
    }
    if(p.includes('/transactions?'))return {transactions:state.sales.filter(s=>Date.parse(s.create_time)<=Date.parse(new URL(path+p).searchParams.get('end_time'))).map(s=>({id:s.id,status:s.state==='partially_refunded'?'PARTIALLY_REFUNDED':'COMPLETED',time:s.create_time})).reverse()}
    if(p.includes('/payments/sale/'))return state.sales.find(s=>p.endsWith('/'+s.id))
    if(p.includes('/subscriptions/') && state.grantAttempts && state.timeoutAfterGrant){
      state.timeoutAfterGrant=false
      throw Error('post-grant timeout')
    }
    if(p.endsWith('/cancel')){state.onCancel?.();if(state.failCancel)throw Error('cancel failed');state.subs.find(s=>p.endsWith('/'+s.id+'/cancel')).status='CANCELLED';return null}
    if(p.includes('/subscriptions/'))return state.subs.find(s=>p.endsWith('/'+s.id)) ?? {}
    throw Error('unexpected mock path '+p)
  }
  const load=createOfflineLoader({
    env:{RESEND_API_KEY:'fake',PAYPAL_CLIENT_ID:'fake',PAYPAL_CLIENT_SECRET:'fake',PAYPAL_WEBHOOK_ID:'fake'},
    globals:{setTimeout,AbortSignal,Date:Clock,Headers,Request,Response,console:process.argv.includes('--debug')?console:{log(){},error(){},warn(){}},
      fetch:async(href,init)=>{
        if(href==='https://api.resend.com/emails'){state.emails.push(JSON.parse(init.body));return Response.json({})}
        const p=new URL(href).pathname+new URL(href).search
        state.requests.push(p)
        const reply=provide(p,init.body?.startsWith('{')?JSON.parse(init.body):null)
        return Response.json(reply)
      }},
    mocks:{'../email/quota':{recordResendResponse:async()=>{}},'next/server':{NextResponse:Reply},'@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/stripe':{stripe:{subscriptions:{list:async()=>({data:state.card?[{status:state.card}]:[]})}}},
      'next/navigation':{},'@/lib/reverseTrial':{REVERSE_TRIAL_ENABLED:false},'@/lib/affiliateLinkOffer':{resolveAffiliateDisplayOffer:async()=>false},
      '@/lib/affiliateAttribution':{normalizeAffiliateClickId:()=>null,attributeAffiliateForUser:async()=>({ok:true})},
      '@/lib/internalAccounts':{contaDaCasaExata:email=>email==='inside@example.invalid'},
      '@/lib/filmComplete/server':{createFilmCompleteIntent:async()=>({id:film}),canCheckoutFilm:()=>true,filmCompleteCheckoutMetadata:()=>({film_complete_id:film})},
      '../filmComplete/server':{settleFilmComplete:async(_,s)=>state.films.push(s.id)},
      react:React,'react/jsx-runtime':jsx},
    source:(file,s)=>{
      if(mutation&&file===mutation[0])s=s.replace(mutation[1],mutation[2]).replace(mutation[3]??'__never__',mutation[4]??'')
      // Render the billing actions from AccountClient with the real server props.
      if(file.endsWith('/account/AccountClient.tsx')){
        const start=s.indexOf("{paypalCancel === 'done' &&")
        return `export default function Actions({paypalSubscription,stripeSubscription,hasPaid,hasStripeCustomer,planTier:tier}){
          const paypalCancel='idle', portalLoading=false, portalError=null, cancelSaveOpen=false, c=x=>x, handlePortal=()=>{}, cancelPayPal=()=>{}
          return <>${s.slice(start,s.indexOf('</section>',start))}</>
        }`
      }
      return s
    },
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
    w.account.video_credits=75 // unexplained change: preserve and review
    assert.equal(await w.hook('CUSTOMER.DISPUTE.CREATED',{disputed_transactions:[{seller_transaction_id:'A'}]}),200)
    assert.equal(await w.hook('PAYMENT.SALE.REVERSED',{id:'A'}),200)
    assert.equal(w.account.video_credits,75)
    assert.equal(w.named('paypal_refund_review').length,1)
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
  async bloqueio1(w){
    await w.checkout();w.sale();await w.send()
    w.account.stripe_subscription_id='sub_keep'
    w.state.sub.status='SUSPENDED'
    const scan=w.load('lib/payments/paypalConflict0101.ts').scanPairs
    await scan(w.db)
    assert.equal(w.named('paypal_stripe_duplicado_0101').length,0)
    w.state.sub.status='ACTIVE'
    await scan(w.db);await scan(w.db)
    const alerts=w.named('paypal_stripe_duplicado_0101')
    assert.equal(alerts.length,1)
    assert.equal(alerts[0].user_id,null)
    assert.ok(!JSON.stringify(alerts).includes('sub_keep'))
    assert.equal(w.account.stripe_subscription_id,'sub_keep')
    assert.equal(w.state.requests.filter(p=>p.endsWith('/cancel')).length,0)
  },
  async bloqueio2(w){
    await w.checkout(); w.sale();await w.send()
    w.account.stripe_subscription_id='sub_keep'
    w.account.plan='pro'
    w.account.video_credits=234
    w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    w.sale('C','9.00','USD','2027-03-02T10:00:00Z')
    assert.equal(await w.send('C'),200)
    assert.equal(w.account.plan,'pro')
    assert.equal(w.account.video_credits,234)
    assert.equal(w.named('paypal_stripe_duplicado_0101').length,1)
    assert.equal(w.account.stripe_subscription_id,'sub_keep')
    assert.equal(w.state.sub.status,'ACTIVE')
  },
  async bloqueio3(w){
    await cases.bloqueio2(w)
    await w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    const alerts=w.named('paypal_stripe_duplicado_0101')
    assert.equal(alerts.length,1)
    assert.equal(alerts[0].metadata.refund_due,true)
    assert.equal(alerts[0].metadata.review,'manual')
  },
  async bloqueio4(w){
    w.state.pending=true
    const tabs=await Promise.all([w.checkout(),w.checkout()])
    assert.deepEqual(tabs,[approve,approve])
    assert.equal(w.state.subs.length,1)
    const change=()=>w.checkout(450,900,'starter','US','&video='+film)
    w.state.failCancel=true
    assert.match(await change(),/pricing/)
    assert.equal(w.state.subs.length,1)
    w.state.failCancel=false
    assert.equal(await change(),approve+'1')
    assert.equal(w.state.subs[0].status,'CANCELLED')
    assert.equal(await change(),approve+'1')
    assert.equal(w.state.subs.length,2)
    // Late approval of the superseded link after the other subscription won.
    for(const sub of w.state.subs)sub.status='ACTIVE'
    Object.assign(w.account,{paypal_subscription_id:'I-2',is_pro:true,video_credits:13})
    const second=w.state.subs[0]
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.ACTIVATED',second),200)
    assert.equal(second.status,'CANCELLED')
    assert.equal(w.state.sub.status,'ACTIVE')
    w.sale()
    assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,13)
    assert.equal(w.named('two_active_subscriptions')[0]?.metadata.refund_due,true)
  },
  async changed(w){
    await w.checkout();w.sale()
    w.state.subs.push({...w.state.sub,id:'NEW'})
    w.account.paypal_subscription_id='NEW'
    assert.equal(await w.send(),200)
    assert.equal(w.state.sub.status,'CANCELLED')
    assert.equal(await w.send('A','repeat'),200)
    assert.equal(w.account.paypal_subscription_id,'NEW')
    assert.equal(w.account.video_credits,0)
    assert.equal(w.named('two_active_subscriptions').length,1)
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.CANCELLED',{id:'I-1'}),200)
    assert.equal(w.account.paypal_subscription_id,'NEW')
  },
  async bloqueio4plan(w){
    w.state.pending=true
    await w.checkout()
    const basic=w.load('lib/checkoutPricing.ts').TIER_PRICES.basic.usd
    assert.equal(await w.checkout(basic/2,basic,'basic'),approve+'1')
    assert.equal(w.state.subs[0].status,'CANCELLED')
    w.state.now='2027-01-02T13:00:01Z'
    assert.equal(await w.checkout(basic/2,basic,'basic'),approve+'2')
    assert.equal(w.state.subs.length,3)
    assert.equal(w.state.subs[1].status,'CANCELLED')
  },
  async bloqueio4expired(w){
    w.state.pending=true
    await w.checkout()
    w.state.now='2027-01-02T13:00:00Z'
    w.state.failCancel=true
    for (const status of ['APPROVAL_PENDING','ACTIVE']){
      w.state.sub.status=status
      const back=new URL(await w.checkout())
      assert.equal(back.pathname,'/pricing')
      assert.match(back.searchParams.get('checkout_error'),/payment is in progress.*card/i)
      assert.equal(w.state.subs.length,1)
    }
  },
  async bloqueio4cron(w){
    await w.checkout()
    w.state.subs.push({...w.state.sub,id:'OTHER'})
    w.account.paypal_subscription_id='OTHER'
    const pending=()=>w.named('two_active_subscriptions')[0]?.metadata.cancel_state
    const attempts=[]
    w.state.onCancel=()=>attempts.push(pending())
    w.state.failCancel=true
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.ACTIVATED',w.state.sub),200)
    const run=()=>w.load('lib/payments/paypalConflict0101.ts').retryCancellations(w.db)
    await run()
    assert.deepEqual(attempts,['pending','pending'])
    assert.equal(pending(),'pending')
    w.account.paypal_subscription_id=null
    w.sale()
    assert.equal(await w.send(),200)
    assert.equal(w.state.grantAttempts,0)
    w.state.failCancel=false
    await run();await run()
    assert.equal(w.state.sub.status,'CANCELLED')
    assert.equal(w.state.subs[1].status,'ACTIVE')
    assert.equal(attempts.length,3)
    assert.equal(pending(),'confirmed')
    assert.equal(w.named('two_active_subscriptions')[0].metadata.refund_due,true)
  },
  async bloqueio7retry(w){
    await w.checkout();w.sale();await w.send()
    w.state.duringRefund=()=>{
      w.tables.credit_debits.push({user_id:user,created_at:feb,amount:50,credit_rule:'segundo'})
      w.tables.events.push({name:'admin_credits_granted',user_id:user,created_at:feb,metadata:{before:10,after:35}})
      w.account.video_credits=35
    }
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.ok(w.state.historyReads>=2)
    assert.equal(w.account.video_credits,25)
    assert.equal(w.named('paypal_refund')[0]?.metadata.removed,10)
  },
  async bloqueio7equal(w){
    await w.checkout();w.sale();await w.send()
    w.state.duringRefund=()=>{
      w.tables.credit_debits.push({user_id:user,created_at:feb,amount:60,credit_rule:'segundo'})
      w.tables.events.push({name:'payment_success',user_id:user,created_at:feb,metadata:{pack:'starter',credits_granted:60}})
    }
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(w.named('paypal_refund_review')[0]?.metadata.reason,'history_changed')
    assert.equal(w.account.video_credits,60)
  },
  async bloqueio10success(w){
    await w.checkout();w.sale()
    w.state.failWrite=(op,p)=>op==='insert'&&p.name==='payment_success'
    assert.equal(await w.send(),500)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('payment_success').length,0)
    w.state.now=feb
    const run=()=>w.load('lib/payments/paypal.ts').reconcilePaypalGrants(w.db)
    await run();await run()
    assert.equal(w.named('payment_success').length,1)
    assert.equal(w.named('payment_success')[0].metadata.snapshot.balance_after,60)
    assert.equal(w.state.grantAttempts,1)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.tables.affiliate_commissions.length,1)
    assert.equal(w.named('alternative_payment_grant')[0].metadata.paypal_check,'closed')
  },
  async bloqueio10cancel(w){
    w.account.video_credits=9
    await w.checkout();w.sale()
    w.state.failWrite=(op,p)=>op==='update'&&p.metadata?.state==='granted'
    assert.equal(await w.send(),500)
    assert.equal(w.account.video_credits,69)
    w.state.sub.status='CANCELLED'
    w.state.now=feb
    const run=()=>w.load('lib/payments/paypal.ts').reconcilePaypalGrants(w.db)
    await run();await run()
    assert.equal(w.account.video_credits,9)
    assert.equal(w.account.is_pro,false)
    assert.equal(w.named('paypal_refund').length,1)
    assert.equal(w.named('payment_success').length,0)
    assert.equal(w.named('paypal_activation_cancelled').length,1)
    assert.equal(w.state.grantAttempts,1)
  },
  async bloqueio10ended(w){
    await w.checkout();w.sale()
    w.state.failWrite=(op,p)=>op==='update'&&p.metadata?.state==='granted'
    assert.equal(await w.send(),500)
    w.state.sub.status='CANCELLED'
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.CANCELLED',{id:'I-1'}),200)
    assert.equal(w.account.paypal_subscription_id,null)
    w.state.now=feb
    await w.load('lib/payments/paypal.ts').reconcilePaypalGrants(w.db)
    assert.equal(w.account.video_credits,0)
    assert.equal(w.named('paypal_refund').length,1)
  },
  async bloqueio10missing(w){
    await w.checkout();w.sale()
    w.state.failWrite=(op,p)=>op==='insert'&&p.name==='payment_success'
    assert.equal(await w.send(),500)
    delete w.named('alternative_payment_grant')[0].metadata.sale.snapshot
    w.state.now=feb
    await w.load('lib/payments/paypal.ts').reconcilePaypalGrants(w.db)
    assert.equal(w.named('paypal_grant_review').length,1)
    assert.equal(w.named('payment_success').length,0)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.state.grantAttempts,1)
  },
  async contaMista11(w){
    await w.checkout();w.sale();await w.send()
    w.account.stripe_customer_id='cus_test'
    for(const [pp,card,showPP,showCard] of [['ACTIVE','canceled',true,false],['ACTIVE','active',true,true],
      ['ACTIVE','past_due',true,true],['CANCELLED','active',false,true],['SUSPENDED','active',false,true]]){
      w.state.sub.status=pp
      w.state.card=card
      const html=renderToStaticMarkup(await w.load('app/(dashboard)/account/page.tsx').default({}))
      assert.equal(html.includes('account-cancel-paypal'),showPP,pp+' '+card)
      assert.equal(html.includes('Manage billing'),showCard,pp+' '+card)
    }
  },
  async bloqueio5(w){
    const recovery=(extra='',country='US')=>w.route('checkout').GET(url('tier=starter&cr=segundo'+extra,country)).then(redirect)
    const mark='&from=card_recovery'
    w.actor.email='external@example.invalid'
    assert.match(await recovery(),/pricing/)
    assert.match(await recovery(mark),/pricing/)
    w.tables.events.push({user_id:user,name:'checkout_payment_failed',path:'/api/stripe/webhook',created_at:'2027-01-02T09:00:00Z',
      metadata:{source:'stripe_webhook',stage:'initial',tier:'starter',payment_method_family:'card'}})
    assert.match(await recovery(),/pricing/)
    assert.match(await recovery(mark,'BR'),/pricing/)
    w.account.is_pro=true
    assert.match(await recovery(mark),/pricing/)
    w.account.is_pro=false
    assert.match(await recovery(mark+'&first=900&full=900'),/pricing/)
    w.state.wrongPlan=true
    assert.match(await recovery(mark),/pricing/)
    w.state.wrongPlan=false
    assert.equal(await recovery(mark),approve)
    assert.equal(w.state.plans[0].billing_cycles[0].pricing_scheme.fixed_price.value,'4.50')
  },
  async bloqueio6(w){
    await w.checkout();w.sale()
    w.state.sales[0].state='partially_refunded'
    assert.equal(await w.send(),200)
    assert.equal(w.named('paypal_refund_review').length,1)
    assert.equal(w.account.video_credits,60)
    w.account.video_credits=1
    w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    assert.equal(w.account.video_credits,60)
  },
  async bloqueio7(w){
    w.account.video_credits=10
    await w.checkout();w.sale();await w.send()
    w.tables.credit_debits.push({user_id:user,created_at:feb,amount:25,credit_rule:'segundo'})
    w.account.video_credits=45
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(w.account.video_credits,10)
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'},'again'),200)
    assert.equal(w.account.video_credits,10)
  },
  async bloqueio7ledger(w){
    await w.checkout();w.sale();await w.send()
    w.tables.credit_debits.push({user_id:user,created_at:feb,amount:20,credit_rule:'segundo'})
    w.tables.events.push({name:'payment_success',user_id:user,created_at:feb,metadata:{checkout_mode:'payment',pack:'topup',credits_granted:25}},
      {name:'admin_credits_granted',user_id:user,created_at:feb,metadata:{before:65,after:80}})
    w.account.video_credits=80
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(w.account.video_credits,40)
    assert.equal(w.named('paypal_refund')[0].metadata.removed,40)
  },
  async bloqueio7extras(w){
    await w.checkout();w.sale();await w.send()
    w.tables.credit_debits.push({user_id:user,created_at:feb,amount:60,credit_rule:'segundo'})
    w.account.video_credits=60 // 45 purchased separately plus a 15 credit gift
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('paypal_refund_review').length,1)
  },
  async bloqueio8(w){
    await w.checkout();w.sale();await w.send()
    const event={disputed_transactions:[{seller_transaction_id:'A'}]}
    assert.equal(await w.hook('CUSTOMER.DISPUTE.CREATED',event),200)
    assert.equal(w.named('paypal_dispute_review').length,1)
    assert.equal(w.account.video_credits,60)
    for(const result of ['SELLER','BUYER']){
      event.dispute_outcome={outcome_code:'RESOLVED_'+result+'_FAVOUR'}
      assert.equal(await w.hook('CUSTOMER.DISPUTE.RESOLVED',event,result),200)
      assert.equal(w.account.video_credits,result==='SELLER'?60:0)
    }
  },
  async bloqueio9(w){
    const n=w.load('lib/checkoutPricing.ts').ANNUAL_PRICES.starter.usd
    assert.match(await w.checkout(n,n,'starter','US','','annual'),/pricing/)
    assert.equal(w.state.requests.length,0)
    assert.equal((await (await w.route('screen').GET(url(''))).json()).prices.starter.annual,undefined)
  },
  async bloqueio10(w){
    w.account.video_credits=8
    w.state.cancelDuringGrant=true
    await w.checkout();w.sale()
    assert.equal(await w.send(),200)
    assert.equal(w.state.grantAttempts,1)
    assert.equal(w.account.video_credits,8)
    assert.equal(w.account.is_pro,false)
    assert.equal(w.account.paypal_subscription_id,null)
    assert.equal(w.named('paypal_activation_cancelled').length,1)
    assert.equal(w.tables.affiliate_commissions.length,0)
  },
  async bloqueio10retry(w){
    w.state.cancelDuringGrant=true
    w.state.timeoutAfterGrant=true
    await w.checkout();w.sale()
    assert.equal(await w.send(),500)
    assert.equal(await w.send(),200)
    assert.equal(w.state.grantAttempts,1)
    assert.equal(w.account.video_credits,0)
    assert.equal(w.account.is_pro,false)
  },
  async ressalva11(w){
    w.account.paypal_subscription_id=''
    w.account.stripe_subscription_id='sub_keep'
    await w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    assert.equal(w.state.requests.length,0)
    assert.equal(w.tables.events.length,0)
  },
  async bloqueio12(w){
    await w.checkout()
    const ref=new URL(await w.back()).searchParams.get('pp')
    assert.ok(ref)
    const receipt=()=>w.route('receipt').GET(url('ref='+ref))
    assert.equal((await (await receipt()).json()).paid,false)
    w.sale();await w.send()
    assert.equal((await (await receipt()).json()).paid,true)
    w.state.actor={id:'other'}
    const response=await receipt()
    assert.equal(response.status,403)
    assert.deepEqual(await response.json(),{paid:false})
    assert.ok(!(await w.back()).includes(user))
  },
  async ressalva16(w){
    const {PayPalButton}=w.load('components/billing/PayPalButton0101.tsx')
    const audience={enabled:true,prices:{starter:{annual:900}}}
    assert.equal(renderToStaticMarkup(React.createElement(PayPalButton,{audience,tier:'starter',billing:'annual',first:900,full:900})),'')
  },
  async lateRefund(w){
    await w.checkout();w.sale();await w.send()
    w.sale('B','9.00','USD',feb);await w.send('B')
    await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'})
    assert.equal(w.account.is_pro,true)
    assert.equal(w.account.video_credits,60)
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
const conflict='lib/payments/paypalConflict0101.ts', approval='lib/payments/paypalApproval0101.ts'
const mutants=[
  ['bloqueio4cron',sale,"if (screen && (await readEvent(db, 'paypal', 'conflict:' + subId))?.metadata.cancel_state)",'if (false)'],
  ['bloqueio10ended',sale,'(!linked && !ended)','!linked'],
  ['bloqueio4expired',approval,"if (typeof old.subscription === 'string')","if (recent && typeof old.subscription === 'string')"],
  ['bloqueio4cron',conflict,"cancel_state: 'pending'","cancel_state: 'confirmed'"],
  ['bloqueio4cron',conflict,'await finishCancellation(db, job.metadata.subscription_ref)','return'],
  ['bloqueio7retry',lifecycle,'attempt < 2','attempt < 0'],
  ['bloqueio7equal',lifecycle,'remove ? await unusedGrant(db, userId, success.metadata) : unused','unused'],
  ['bloqueio10success',sale,'await fulfillPaypalSale(db, sale.paypal_sale_id, ref, true)',"'granted'"],
  ['bloqueio10cancel',pp,'}, {}, saveSnapshot)','})'],
  ['bloqueio10missing',sale,"await insertEvent(db, 'paypal', 'grant-review:'","false && await insertEvent(db, 'paypal', 'grant-review:'"],
  ['contaMista11',conflict,"sub.status === 'ACTIVE' && readPaypalCustomId(sub.custom_id).userId === user","true"],
  ['contaMista11','app/(dashboard)/account/AccountClient.tsx','paypalSubscription && !stripeSubscription ? null','paypalSubscription ? null'],
  ['audience',screen,"mode === 'internal' && contaDaCasaExata(user?.email)","mode === 'internal'"],
  ['audience',screen,"country === 'BR'","false",'ipCountry: country',"ipCountry: 'US'"],
  ...['stripe','dodo','paypal'].map(rail=>['audience',screen,'p.'+rail+'_subscription_id ||','']),
  ['audience',screen,'if (applePurchaseEnabled())','if (false)'],
  ['paid',screen,'history.data.length > 0','false'],
  ['price',screen,"price.first !== Number(q.get('first'))","false"],
  ['closed','app/api/paypal/checkout/route.ts','await api.checkPlan(planId, terms)',''],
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
  ['bloqueio1',conflict,"sub?.status === 'ACTIVE'","true"],
  ['bloqueio2',sale,"if (pair.data.stripe_subscription_id)","if (false)"],
  ['bloqueio3',conflict,"refund_due: true, review: 'manual'","refund_due: false, review: 'manual'"],
  ['bloqueio4',approval,'if (recent && old.fingerprint === fingerprint)','if (true)'],
  ['bloqueio4',approval,"if (typeof old.subscription === 'string')","if (false)"],
  ['bloqueio4',webhook,'await (await import(\'../../../../lib/payments/paypalConflict0101\')).stopSecond','false && await (await import(\'../../../../lib/payments/paypalConflict0101\')).stopSecond'],
  ['changed',conflict,"await paypalFetch(path + '/cancel'","false && await paypalFetch(path + '/cancel'"],
  ['bloqueio5',screen,"if (failure.error || !failure.data?.length)","if (false)"],
  ['bloqueio6',lifecycle,"['COMPLETED', 'PARTIALLY_REFUNDED'].includes(row.status)","row.status === 'COMPLETED'"],
  ['bloqueio7',lifecycle,'after - before - spent','after - before'],
  ['bloqueio7ledger',lifecycle,'extras += amount','extras += 0'],
  ['bloqueio7extras',lifecycle,'certain ? unused.remaining : 0','Number(success.metadata.credits_granted)'],
  ['bloqueio8',lifecycle,"resolved && outcome === 'RESOLVED_BUYER_FAVOUR'","true"],
  ['bloqueio9','app/api/paypal/screen/route.ts',"{ monthly: paypalPlanMinor(tier, 'monthly') }","{ monthly: 900, annual: 900 }"],
  ['bloqueio10',sale,"fresh.status !== 'ACTIVE'","false"],
  ['bloqueio10retry',sale,"if (!sale?.metadata.snapshot ||","if (true ||"],
  ['ressalva11',conflict,"if (!id?.trim() || !row.stripe_subscription_id?.trim()) continue",""],
  ['bloqueio12','app/api/paypal/receipt/route.ts',".eq('id', ref).eq('user_id', user.id)",".eq('id', ref)"],
  ['ressalva16','components/billing/PayPalButton0101.tsx',"billing === 'monthly'","true"],
  ['lateRefund',lifecycle,'if (newer.data.length) return',''],
  ['login','lib/paypalCheckoutIntent.ts','&resumed=1` + extra','&resumed=1`'],
  ['metrics','components/billing/PayPalButton0101.tsx','full === audience.prices?.[tier]?.[billing]','true'],
  ['metrics',screen,'metadata: { country, tier, billing }','metadata: { country, tier, billing, email: true }'],
]
for (const [test,...change] of mutants) {
  assert.ok(readFileSync(change[0],'utf8').includes(change[1]),change[1])
  await assert.rejects(cases[test](world(change)),e=>e.code==='ERR_ASSERTION',test+' survived '+change[1])
}
console.log(mutants.length+' mutations rejected')
