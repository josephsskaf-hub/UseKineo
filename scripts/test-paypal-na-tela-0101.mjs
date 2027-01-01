// Only fake HTTP, credentials, clock, Supabase and film generation. Never use a live SDK.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { rpcDaRegra } from './test-support/regra-no-banco-2612.mjs'
import { offlineModules } from './gpt24h-offline-support.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as jsx from 'react/jsx-runtime'

// 7feb1b52d Git blob IDs. Normalize only the platform checkout line endings.
const baseline = {
  'app/api/apple/notifications/route.ts':'4fd9e93647d9f2edd538a865516521cb398a640e',
  'app/api/apple/transactions/route.ts':'c962797047547de2996fb2494ebd15b0e17f3c8a',
  'app/api/cron/apple-annual-refill/route.ts':'a73e3e68d33d0a0d6048f078056d5c6a231a26ad',
  'lib/payments/apple/apply.ts':'e4647aabfa33fc233e7489872b0fad5993a516fa',
  'lib/payments/apple/catalog.ts':'e596ba3e66ba388023c53b8840d2f62a3136ea6d',
  'lib/payments/apple/chave.ts':'d0cca189e5bf8bd4c388a8d292b7c06c898e9915',
  'lib/payments/apple/contaDeTeste.ts':'42f6893700ffb1c064e62b65aad6e40e9d76315b',
  'lib/payments/apple/evento.ts':'9009db49c158f034068e827d5c63ae1dd7aff5fc',
  'lib/payments/apple/server.ts':'1980ecc3c30e759308ac757cdc461983198c45ce',
  'lib/payments/apple/telaDoApp.ts':'0303a84ddcfd2ef9ff7696656967c2b389188277',
  'lib/payments/apple/verify.ts':'1e0d1f934149ba3eff828a54e4581c1a336a42d2',
  'lib/payments/apple/viva.ts':'88cb89fc1bdc8160a7a00b83b174a44a5012db50',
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
  let source=readFileSync(file,'utf8').replace(/\r?\n/g,file.includes('mercadopago')?'\r\n':'\n')
  // Exclude only the paid-period guard exercised below from the original checkout fingerprint.
  if(file==='app/api/stripe/checkout/route.ts')source=source
    .replace("import { paidPlanMessage } from '@/lib/billing/paypalPaidPeriod0101'\n",'')
    .replace(/  if \(paidPayPalPeriod && profile.plan === tier[^]*?\n  }\n/,'')
    .replace('has_paid, plan_expires_at\')',"has_paid')")
    .replace(/  \/\/ Ending renewal leaves[^\n]+\n  const paidPayPalPeriod = [^\n]+\n/,'')
    .replace(/    if \(paidPayPalPeriod && !grantsAccess\) \{\n      delete repair.plan\n      delete repair.is_pro\n    \}\n/,'')
    .replaceAll(' && !paidPayPalPeriod)',')')
  // Keep the original Dodo fingerprint outside the subscription guard.
  if(file==='app/api/dodo/checkout/route.ts')source=source
    .replace(/async function paypalConflict\([\s\S]*?\n}\n\n/,'')
    .replace(/  if \(tier\) \{\n    const \{ data, error \} = await supabase.from\('profiles'\).select\('paypal_subscription_id, plan_expires_at'\)[\s\S]*?\n  }\n/,'')
    .replace("select('signup_country, paypal_subscription_id, plan_expires_at')","select('signup_country')")
    .replace('if (profileError || !profile)','if (profileError)')
    .replace('  const conflict = await paypalConflict(profile, true)\n  if (conflict) return conflict\n','')
  assert.equal(blob(source),hash,file+' differs from 7feb1b52d')
  if(file==='app/api/stripe/webhook/route.ts') {
    for(const [id,bad] of [[1,'stripe.subscriptions.cancel(id)'],[2,".is('paypal_subscription_id',null)"],[11,".select('paypal_subscription_id')"]])
      assert.notEqual(blob(source+bad),hash,'bloqueio'+id)
  }
}
console.log('7feb1b52d Stripe and Dodo outside checkout guards, renewal, change-plan, Pix, Apple and annual refill match')
const user = '00000000-0000-4000-8000-000000000001', film = '00000000-0000-4000-8000-000000000002'
const jan = '2027-01-02T10:00:00Z', feb = '2027-02-02T10:00:00Z'
const clone = structuredClone
const path = 'https://www.usekineo.com'
const url = (query, country='US') => ({ nextUrl:new URL(path+'/?'+query), cookies:{get(){}}, headers:new Headers({
  'x-vercel-ip-country':country, origin:path, 'x-kineo-action':'cancel-paypal','sec-fetch-site':'same-origin',
}) })
const redirect = r => r.headers.get('location')
class Reply extends Response {
  static redirect(location,status=307) { return Object.assign(new Reply(null,{status:status.status??status,headers:{location}}),{cookies:{set(){},delete(){}}}) }
}
function world(mutation) {
  const actor={id:user,email:'inside@example.invalid',created_at:'2026-10-01T00:00:00Z'}
  const account={id:user,email:actor.email,plan:'free',has_paid:false,is_pro:false,video_credits:0,credit_rule:'segundo',
    paypal_subscription_id:null,stripe_subscription_id:null,affiliate_id:'owner'}
  const tables={profiles:[account],videos:[],events:[],credit_debits:[],paypal_events:[],paypal_config:[],apple_subscriptions:[],
    affiliates:[{id:'owner',status:'active',commission_rate:0.3,created_at:jan}],affiliate_commissions:[],
    affiliate_referrals:[{id:'ref',affiliate_id:'owner',referred_user_id:user}]}
  const state={alerts:[],subs:[],grantAttempts:0,now:jan,actor,plans:[],requests:[],emails:[],sales:[],films:[],signature:true}
  class Clock extends Date { static now(){return Date.parse(state.now)} }
  const db={auth:{getUser:async()=>({data:{user:state.actor}})},from(table){
    assert.ok(tables[table],table)
    const where=[]
    let op, payload, max=Infinity, sort
    const get=(row,k)=>k.startsWith('metadata->>')?row.metadata?.[k.slice(11)]:row[k]
    const q={
      select(){return q},eq(k,v){where.push(row=>get(row,k)===v);return q},is(k,v){where.push(row=>(get(row,k)??null)===v);return q},
      lt(k,v){where.push(row=>get(row,k)<v);return q},gte(k,v){where.push(row=>get(row,k)>=v);return q},gt(k,v){where.push(row=>get(row,k)>v);return q},in(k,values){where.push(row=>values.includes(get(row,k)));return q},
      like(k,v){where.push(row=>row[k].startsWith(v.slice(0,-1)));return q},not(k,_,value){where.push(row=>row[k]!==value);return q},
      order(k,opts){sort=[k,opts?.ascending===false?-1:1];return q},range(){return q},limit(n){max=n;return q},
      update(v){op='update';payload=v;return q},insert(v){op='insert';payload=v;return q},upsert(v){op='upsert';payload=v;return q},
      single(){return run(true)},maybeSingle(){return run(true)},then(a,b){return run(false).then(a,b)}
    }
    async function run(single){
      if(table==='profiles'&&op==='update'&&state.beforeUpdate){
        const fn=state.beforeUpdate;state.beforeUpdate=null;fn()
      }
      if(table==='events'&&op==='update'&&state.beforeEventUpdate){
        const fn=state.beforeEventUpdate;state.beforeEventUpdate=null;fn()
      }
      if(table==='events'&&state.failWrite&&state.failWrite(op,payload)){
        state.failWrite=null
        return {data:null,error:{code:'08006'}}
      }
      let rows=tables[table].filter(row=>where.every(fn=>fn(row)))
      if(sort)rows.sort((a,b)=>sort[1]*String(get(a,sort[0])).localeCompare(String(get(b,sort[0]))))
      rows=rows.slice(0,max)
      if(op==='insert'||op==='upsert'){
        if(payload.id&&tables[table].some(row=>row.id===payload.id))return {error:{code:'23505'}}
        const row={id:'test'+tables[table].length,created_at:state.now,...clone(payload)}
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
    if(p==='/checkouts')return {session_id:'dodo',checkout_url:'https://test.invalid/dodo'}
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
    if(p.includes('/payments/sale/')){
      state.atLookup?.(clone(tables.events.filter(e=>e.name==='paypal_review')))
      if(state.failSale)throw Error('sale unavailable')
      return state.sales.find(s=>p.endsWith('/'+s.id))
    }
    if(p.includes('/subscriptions/') && state.grantAttempts && state.timeoutAfterGrant){
      state.timeoutAfterGrant=false
      throw Error('post-grant timeout')
    }
    if(p.endsWith('/cancel')){state.onCancel?.();if(state.failCancel)throw Error('cancel failed');state.subs.find(s=>p.endsWith('/'+s.id+'/cancel')).status='CANCELLED';return null}
    if(p.includes('/subscriptions/'))return state.subs.find(s=>p.endsWith('/'+s.id)) ?? {}
    throw Error('unexpected mock path '+p)
  }
  const load=createOfflineLoader({
    env:{DODO_MODE:'live',DODO_PRODUCT_STARTER:'fake',INDIA_PRICE_TEST_LIVE:'on',
      DODO_PRODUCT_IN_STARTER:'fake_s',DODO_PRODUCT_IN_CREATOR:'fake_c',DODO_PRODUCT_IN_STUDIO:'fake_p',DODO_API_KEY:'fake',DODO_API_KEY_TEST:'fake',NEXT_PUBLIC_SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock',RESEND_API_KEY:'fake',PAYPAL_CLIENT_ID:'fake',PAYPAL_CLIENT_SECRET:'fake',PAYPAL_WEBHOOK_ID:'fake'},
    globals:{setTimeout,clearTimeout,AbortSignal,Date:Clock,Headers,Request,Response,console:process.argv.includes('--debug')?console:{log(){},error(){},warn(){}},
      fetch:async(href,init)=>{
        if(href==='https://api.resend.com/emails'){state.emails.push(JSON.parse(init.body));return Response.json({})}
        const p=new URL(href).pathname+new URL(href).search
        state.requests.push(p)
        const reply=provide(p,init.body?.startsWith('{')?JSON.parse(init.body):null)
        return Response.json(reply)
      }},
    mocks:{
      '@/lib/supplier/notify':{notifyFounder:async(subject,text)=>{state.alerts.push({subject,text});return {delivered:!state.failAlert,email:state.failAlert?'failed':'sent'}}},
      '@/lib/dfyFilms3':{},'@/lib/growth/dfyServiceFacts':{DFY_SERVICE_FACT:{url:path}},'@/lib/growth/dfyOffer':{},
      '@/lib/growth/dfySession':{},'@/lib/growth/dfyBrief':{},'@/lib/ads/offer':{},
      '@/app/api/admin/_shared/db':{serviceClient:()=>db},
      '../_shared/db':{serviceClient:()=>db,isAdminEmail:()=>state.admin===true},
      '../email/quota':{recordResendResponse:async()=>{}},'next/server':{NextResponse:Reply},'@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/stripe':{stripe:{subscriptions:{list:async()=>({data:state.card?[{status:state.card}]:[]})}}},
      'next/navigation':{},'@/lib/reverseTrial':{REVERSE_TRIAL_ENABLED:false},'@/lib/affiliateLinkOffer':{resolveAffiliateDisplayOffer:async()=>false},
      '@/lib/affiliateAttribution':{normalizeAffiliateClickId:()=>null,attributeAffiliateForUser:async()=>({ok:true})},
      '@/lib/internalAccounts':{contaDaCasaExata:email=>email==='inside@example.invalid'},
      '@/lib/filmComplete/server':{createFilmCompleteIntent:async()=>({id:film}),canCheckoutFilm:()=>true,filmCompleteCheckoutMetadata:()=>({film_complete_id:film})},
      '../filmComplete/server':{settleFilmComplete:async(_,s)=>state.films.push(s.id)},
      react:React,'react/jsx-runtime':jsx},
    source:(file,s)=>{
      // Each case sets its own mode. The mode that ships is checked at the end.
      if(file==='lib/payments/paypalScreen0101.ts')s=s.replace("PAYPAL_NA_TELA_0101: Mode = 'public'","PAYPAL_NA_TELA_0101: Mode = 'internal'")
      if(mutation&&file===mutation[0])s=s.replace(mutation[1],mutation[2]).replace(mutation[3]??'__never__',mutation[4]??'')
      if(file==='app/api/stripe/checkout/route.ts'){
        const block=s.slice(s.indexOf('  const originalCustomerId = profile.stripe_customer_id'),s.indexOf('  // KINEO-RECOVERY-2026-07-15',s.indexOf('  const originalCustomerId = profile.stripe_customer_id')))
        return `import { paypalFetch } from '@/lib/paypal'
          import { stripeSubscriptionKeepsAccess } from '@/lib/billing/subscriptionAccess'
          export default async function audit(profile,user,supabase,status){
            const tier='basic',isGet=true,redirectError=x=>x,stripe={subscriptions:{retrieve:async id=>({id,status})}}
            ${block}
            return 'open'
          }`
      }
      if(file==='app/admin/paying/page.tsx')return `import { serviceClient } from '@/app/api/admin/_shared/db'
        const CARD={}
        export default ${s.slice(s.indexOf('async function PayPalReviews'),s.indexOf('export default async function AdminPayingPage'))}`
      // Render the billing actions from AccountClient with the real server props.
      if(file.endsWith('/account/AccountClient.tsx')){
        const start=s.indexOf("{(paypalOff || paypalCancel === 'done') &&")
        return `import { PayPalRefundTerms } from '@/components/billing/PayPalButton0101'
        export default function Actions({paypalSubscription,paypalOff,stripeSubscription,hasPaid,hasStripeCustomer,planTier:tier}){
          const paypalCancel='idle', portalLoading=false, portalError=null, cancelSaveOpen=false, c=x=>x, handlePortal=()=>{}, cancelPayPal=()=>{}
          return <>${s.slice(start,s.indexOf('</section>',start))}</>
        }`
      }
      if(file==='app/checkout/success/page.tsx'){
        const start=s.indexOf('{current?.paypalMonthly &&')
        return `import { PayPalRefundTerms } from '@/components/billing/PayPalButton0101'
          export default function Receipt({current}){const Link='a';return <>${s.slice(start,s.indexOf('{destination ? <Link',start))}</>}`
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
  return {mutation,db,load,route,state,tables,account,screen,actor,checkout,hook,sale,send:(id='A',event)=>hook('PAYMENT.SALE.COMPLETED',{id},event),
    named:name=>tables.events.filter(e=>e.name===name),back:async()=>redirect(await route('return').GET(url('flow=sub&screen=0101&subscription_id=I-1')))}
}
const approve='https://test.invalid/approve'
const dodoRoute='app/api/dodo/checkout/route.ts', successPage='app/checkout/success/page.tsx'
async function expiredReceipt(language,query,mutation){
  const page=readFileSync(successPage,'utf8')
  const fontes=mutation?{[successPage]:page.replace(mutation[1],mutation[2])}:{}
  const tab=abrir({caminho:'/checkout/success',comoNoNavegador:true,fontes})
  const requests=[]
  window.location.search='?'+query
  window.fetch=async url=>{requests.push(url);return new Response(null,{status:401})}
  tab.m('components/InterfaceLanguage').useInterfaceLanguage=()=>language
  try{
    await tab.montar(React.createElement(tab.m(successPage).default))
    await new Promise(resolve=>setTimeout(resolve,5))
    await tab.assentar()
    assert.equal(requests.length,1)
    assert.ok(requests[0].startsWith(query.includes('session_id=')?'/api/stripe/checkout/verify?':'/api/paypal/receipt?'))
    return tab.texto(tab.um(p=>p.className==='vp-ideia','receipt guidance'))
  }finally{await tab.desmontar()}
}
// Reuse the signed-in checkout and webhook fixtures without running the guest scenarios.
const stripeRoute='app/api/stripe/checkout/route.ts', resumeRoute='app/api/stripe/checkout/resume/route.ts'
const fixtureUrl=new URL('./test-compra-sem-login-2026-10-06.mjs',import.meta.url)
const fixture=readFileSync(fixtureUrl,'utf8').split("if (process.argv.includes('--episodio-1212'))")[0]
  .replace('id: nodeCrypto.randomUUID(), email, created_at: createdAt',"id: '00000000-0000-4000-8000-000000000001', email, created_at: createdAt")
  .replace('import.meta.url',JSON.stringify(fixtureUrl.href))
  .replace('./test-support/regra-no-banco-2612.mjs',new URL('./test-support/regra-no-banco-2612.mjs',fixtureUrl).href)
  .replace("throw new Error('PayPal fora do escopo deste guardião')","return {status:'CANCELLED'}")
  .replace('console: quietConsole, fetch: fakeFetch','console: quietConsole, fetch: fakeFetch, Date: class extends Date { static now(){return Date.parse("2027-01-02T10:00:00Z")} }')
  .replace("r.headerMap.set('location', String(url))","r.headers.set('location', String(url));r.headerMap.set('location', String(url))")
  + '\nsources.clear();export {makeEnv,newBrowser,creates,deliver,checkoutGet,fakeReq,ORIGIN}'
const stripeFixtures=await import('data:text/javascript;base64,'+Buffer.from(fixture).toString('base64'))
function cardWorld({plan='starter',until=feb,mutation,mode='release'}={}){
  const {makeEnv,newBrowser,creates,deliver,checkoutGet,fakeReq,ORIGIN}=stripeFixtures
  const transforms=mutation?{[mutation[0]]:[{label:mutation[1],apply:s=>s.replace(mutation[1],mutation[2])}]}:{}
  const env=makeEnv({checkoutPostMode:mode,transforms})
  env.stripe.products={search:async()=>({data:[{id:'prod_1'}]}),retrieve:async id=>({id,active:true})}
  const actor=env.db.seedUser({email:'buyer@example.invalid',createdAt:'2026-01-01T00:00:00Z',profile:{
    plan,is_pro:true,has_paid:true,credit_rule:'segundo',video_credits:17,
    stripe_customer_id:'cus_old',paypal_subscription_id:'I-1',plan_expires_at:until,
  }})
  env.stripe.customerStore.set('cus_old',{id:'cus_old',object:'customer',email:actor.email,metadata:{supabase_user_id:actor.id}})
  const browser=newBrowser({kineo_guest_checkout:'n'.repeat(43)})
  browser.userId=actor.id
  env.state.browser=browser
  const open=async (query,method='POST')=>{
    if(method==='GET')return checkoutGet(env,browser,query)
    const url=ORIGIN+'/api/stripe/checkout?'+query
    const req=new Request(url,{method,headers:{origin:ORIGIN,referer:ORIGIN+'/pricing','content-type':'application/x-www-form-urlencoded','x-vercel-ip-country':'US'},body:'checkout_confirm=1'})
    return env.checkout.POST(Object.assign(req,{nextUrl:new URL(url),cookies:fakeReq(url,{cookies:browser.cookies}).cookies}))
  }
  const resume=(id,go='')=>env.world.load(resumeRoute).GET(fakeReq(ORIGIN+'/api/stripe/checkout/resume'+go,{cookies:{kineo_checkout_session:id}}))
  const send=async(type,object)=>assert.equal((await deliver(env,type,object)).res.status,200,JSON.stringify(env.logs).slice(-450))
  return {env,open,resume,send,account:env.db.profile(actor.id),attempts:()=>creates(env).length}
}
const paidText=name=>'Your '+name+' plan is paid until February 2, 2027. You can subscribe again after that day.'
const reason=r=>redirect(r) && new URL(redirect(r)).searchParams.get('checkout_error')
const cases={
  async v9Screen(w){
    await w.checkout();w.sale();await w.send()
    const read=()=>w.load('lib/billing/paypalPaidPeriod0101.ts').paidPayPalPlan(w.account,user)
    assert.equal(await read(),null)
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    const paidPayPal=await read()
    assert.equal(paidPayPal.message,paidText('Starter'))
    const pricing='app/pricing/PricingClient.tsx'
    const replacements=w.mutation?{[w.mutation[0]]:readFileSync(w.mutation[0],'utf8').replace(w.mutation[1],w.mutation[2])}:{}
    const Page=offlineModules({replacements})(pricing).default
    for(const initialBilling of ['monthly','annual']){
      const show=paid=>renderToStaticMarkup(React.createElement(Page,{initialBilling,paidPayPal:paid,contaAberta:true}))
      const before=show(),after=show(paidPayPal)
      const card=(html,tier)=>html.match(new RegExp('<article [^>]*data-tier="'+tier+'"[^]*?</article>'))?.[0]
      const starter=card(after,'starter')
      assert.ok(starter?.includes(paidText('Starter')))
      assert.doesNotMatch(starter,/class="pc-botao"|checkout_confirm/)
      for(const tier of ['basic','pro']){
        assert.match(card(after,tier),/class="pc-botao"/)
        assert.equal(card(after,tier),card(before,tier))
      }
    }
    w.state.now=feb
    assert.equal(await read(),null)
  },
  async v9WithoutPayPal(){
    const current=readFileSync(stripeRoute,'utf8').replaceAll('\r\n','\n')
    const prior=current.replace("import { paidPlanMessage } from '@/lib/billing/paypalPaidPeriod0101'\n",'')
      .replace(/  if \(paidPayPalPeriod && profile.plan === tier[^]*?\n  }\n/,'')
    assert.equal(blob(prior),'8d0791c0c6f21733a4202a2ad28bb83ebaf7fd58')
    for(const billing of ['monthly','annual']){
      const request=async mutation=>{
        const {open,account,env,attempts}=cardWorld({mutation})
        Object.assign(account,{plan:'free',is_pro:false,paypal_subscription_id:null})
        await open('tier=starter&billing='+billing+'&cr=segundo')
        assert.equal(attempts(),1)
        return JSON.stringify(env.stripe.calls.find(c=>c.op==='checkout.sessions.create'))
      }
      assert.equal(await request(),await request([stripeRoute,current,prior]))
    }
  },
  async v9Same(w){
    for(const [plan,name] of [['starter','Starter'],['basic','Creator'],['pro','Studio']]){
      const {open,attempts,account}=cardWorld({plan,mutation:w.mutation})
      const before=clone(account)
      for(const billing of ['monthly','annual']){
        const q='tier='+plan+'&billing='+billing+'&cr=segundo'
        for(const req of [[q],[q,'GET'],[q+'&resumed=1'],[q+'&resumed=1','GET']]){
          const r=await open(...req)
          assert.equal(attempts(),0,'same plan created a session')
          assert.equal(reason(r),paidText(name))
        }
      }
      assert.deepEqual(account,before)
    }
    const direct=cardWorld({mode:'off'})
    assert.equal(reason(await direct.open('tier=starter&cr=segundo','GET')),paidText('Starter'))
    assert.equal(direct.attempts(),0)
  },
  async v9Upgrade(){
    for(const billing of ['monthly','annual'])for(const first of [true,false]){
      const {env,open,send,account,attempts}=cardWorld()
      const r=await open('tier=basic&billing='+billing+'&cr=segundo')
      assert.equal(attempts(),1,String(redirect(r))+' '+JSON.stringify(env.logs).slice(-400))
      const [s]=env.stripe.sessionStore.values()
      assert.equal(s.metadata.tier,'basic')
      assert.equal(s.metadata.billing,billing)
      assert.equal(s.customer,'cus_old')
      const paid=env.stripe.pay(s.id,{email:'buyer@example.invalid'})
      const update=()=>send('customer.subscription.updated',env.stripe.subscriptionStore.get(paid.subscription))
      const complete=()=>send('checkout.session.completed',paid)
      if(first){
        await update()
        assert.deepEqual([account.plan,account.stripe_subscription_id,account.video_credits],['starter',paid.subscription,17])
      }
      await complete()
      assert.deepEqual([account.plan,account.video_credits],['basic',167])
      await update();await complete()
      assert.deepEqual([account.plan,account.video_credits,account.stripe_subscription_id],['basic',167,paid.subscription])
    }
  },
  async v9Expired(){
    for(const billing of ['monthly','annual']){
      const {open,attempts}=cardWorld({until:jan})
      const r=await open('tier=starter&billing='+billing+'&cr=segundo')
      assert.equal(attempts(),1,String(redirect(r)))
    }
  },
  async v9Resume(w){
    const {env,open,account,resume}=cardWorld({until:jan,mutation:w.mutation})
    await open('tier=starter&billing=monthly&cr=segundo')
    const [s]=env.stripe.sessionStore.values()
    Object.assign(s,{amount_subtotal:s.amount_total,expires_at:Date.parse(feb)/1000,created:Date.parse(jan)/1000})
    Object.assign(account,{plan:'basic',is_pro:true,paypal_subscription_id:'I-1',plan_expires_at:feb})
    const offer=await (await resume(s.id)).json()
    assert.equal(offer.available,true)
    const go=new URL(offer.resumeUrl,path).search
    assert.equal(redirect(await resume(s.id,go)),s.url)
    account.plan='starter'
    assert.equal((await (await resume(s.id)).json()).error,paidText('Starter'))
    assert.equal(reason(await resume(s.id,go)),paidText('Starter'))
  },

  async v8Dodo(w){
    const dodo=w.load(dodoRoute)
    const open=method=>dodo[method]({...url('tier=starter&cr=segundo','IN'),
      json:async()=>({tier:'starter'})})
    const attempts=()=>w.state.requests.filter(p=>p==='/checkouts').length
    await w.checkout();w.sale();assert.equal(await w.send(),200)
    const before=clone(w.account)
    // An active subscription can outlive the last recorded payment date.
    w.state.now=feb
    for(const method of ['GET','POST']){
      const result=await open(method)
      assert.equal(result.status,409)
      assert.match(method==='GET'?await result.text():(await result.json()).error,/PayPal/)
    }
    assert.equal((await dodo.GET(url('tier=starter','IN'))).status,409)
    assert.deepEqual(w.account,before)
    w.state.now=jan
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    assert.equal((await open('POST')).status,409)
    assert.equal((await open('GET')).status,409)
    assert.equal(attempts(),0)
    assert.equal(w.account.video_credits,60)
    w.state.now=feb
    assert.equal((await open('POST')).status,200)
    assert.equal(attempts(),1)
  },
  async v8India(w){
    w.state.now='2026-12-15T12:00:00Z'
    const open=()=>w.load(dodoRoute).GET(url('tier=starter&price=india','IN'))
    Object.assign(w.account,{signup_country:'IN',paypal_subscription_id:'I-1',plan_expires_at:null})
    w.state.subs.push({id:'I-1',status:'ACTIVE'})
    assert.equal((await open()).status,409)
    w.state.subs[0].status='CANCELLED';w.account.plan_expires_at=jan
    assert.equal((await open()).status,409)
    assert.equal(w.state.requests.includes('/checkouts'),false)
    w.account.paypal_subscription_id=null;w.account.plan_expires_at=null
    assert.equal(redirect(await open()),'https://test.invalid/dodo')
  },
  async v8PayPal(w){
    w.account.dodo_subscription_id='dodo_active'
    assert.equal((await (await w.route('screen').GET(url(''))).json()).enabled,false)
    assert.match(await w.checkout(),/pricing/)
    assert.match(redirect(await w.route('checkout').GET(url('tier=starter&billing=monthly&cr=segundo'))),/pricing/)
    assert.equal(w.state.requests.length,0)
    w.account.dodo_subscription_id=null
    assert.equal(await w.checkout(),approve)
  },
  async v8Card(w){
    const card='session_id=cs_live_0123456789ABC'
    for(const [lang,text] of [['pt','Entre com o e-mail usado na compra.'],['es','Inicia sesión con el correo de la compra.']]){
      assert.equal(await expiredReceipt(lang,card,w.mutation),text)
      assert.equal(await expiredReceipt(lang,card+'&provider=paypal',w.mutation),text)
    }
    for(const key of ['via','provider'])
      assert.equal(await expiredReceipt('pt',key+'=paypal&pp='+film,w.mutation),'Please sign in again to view your receipt.')
  },
  async v7Local(w){
    const dodo=w.load('lib/dodo.ts')
    assert.equal(dodo.localMethodFor('IN'),'upi')
    dodo.METODO_LOCAL_POR_PAIS.ZZ='upi'
    for(const country of ['IN','ZZ']){
      for(const mode of ['internal','public']){
        w.screen.PAYPAL_NA_TELA_0101=mode
        assert.equal((await (await w.route('screen').GET(url('',country))).json()).enabled,false)
        assert.equal(await w.screen.paypalAudience(url('',country),w.db,null,mode),null)
        assert.match(await w.checkout(450,900,'starter',country),/pricing/)
        for(const suffix of ['','&from=card_recovery']){
          const req=url('tier=starter&billing=monthly&cr=segundo'+suffix,country)
          assert.match(redirect(await w.route('checkout').POST(req)),/pricing/)
        }
        assert.match(redirect(await w.route('return').GET(url('flow=sub&subscription_id=I-1',country))),/pricing/)
        assert.equal(w.state.requests.length,0)
      }
    }
  },
  async v7Casa(w){
    w.account.stripe_subscription_id='old_test'
    w.state.actor.app_metadata={provider:'azure'}
    for(const [mode,actor] of [['public',w.actor],['public',{...w.actor,email:'outside@example.invalid'}],['internal',{...w.actor,email:'outside@example.invalid'}]]){
      w.screen.PAYPAL_NA_TELA_0101=mode;w.state.actor=actor
      assert.equal(await w.screen.paypalAudience(url(''),w.db,actor,mode),null)
      assert.notEqual(await w.checkout(),approve)
    }
    w.state.actor=w.actor
    for(const [field,invalid] of [['is_pro',true],['plan','starter'],['has_paid',true]]){
      const saved=w.account[field];w.account[field]=invalid
      assert.equal(await w.screen.paypalAudience(url('','BR'),w.db,w.actor),null)
      w.account[field]=saved
    }
    assert.equal((await (await w.route('screen').GET(url('','BR'))).json()).usdFirst?.starter,450)
    assert.equal(await w.checkout(450,900,'starter','BR'),approve)
    w.sale()
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.ACTIVATED',w.state.sub),200)
    assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.account.stripe_subscription_id,'old_test')
    assert.equal(w.account.paypal_subscription_id,'I-1')
    const sweep=()=>w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    await sweep()
    assert.equal(w.state.alerts.length,0)
    assert.match(redirect(await w.route('return').GET(url('flow=sub&subscription_id=I-1','BR'))),/checkout\/success/)
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    w.state.now=feb;await sweep()
    assert.equal(w.account.stripe_subscription_id,'old_test')
    assert.equal(w.account.plan,'free')
    assert.equal(w.account.video_credits,60)
  },
  async v7Mudou(w){
    w.account.stripe_subscription_id='old_test'
    assert.equal(await w.checkout(),approve)
    w.sale()
    w.account.stripe_subscription_id='new_card'
    await w.send()
    assert.equal(w.state.grantAttempts,0)
    assert.equal(w.account.stripe_subscription_id,'new_card')
    assert.equal(w.named('paypal_review')[0].metadata.reason,'two_subscriptions')
  },
  async v7Ponto13(w){
    await w.checkout();w.sale();await w.send()
    const audit=w.load('app/api/stripe/checkout/route.ts').default
    const open=status=>audit(clone(w.account),w.actor,w.db,status)
    assert.notEqual(await open(),'open')
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    const before=clone(w.account)
    assert.equal(await open(),'open')
    assert.deepEqual(w.account,before)
    w.account.stripe_subscription_id='old'
    assert.notEqual(await open('incomplete'),'open')
    assert.deepEqual(w.account,{...before,stripe_subscription_id:'old'})
    assert.equal(await open('canceled'),'open')
    assert.deepEqual(w.account,before)
    const marks=[],rpc=rpcDaRegra(()=>w.tables.profiles,()=>w.tables.events,()=>marks)
    const pay=()=>rpc('grant_purchase_2612',{p_user:user,p_seen:w.account,p_rule:'segundo',p_session:'card',p_subscription:'sub_new',
      p_customer:'cus_new',p_plan:'basic',p_credits:150,p_tokens:0})
    assert.equal((await pay()).data.state,'granted')
    assert.equal((await pay()).data.state,'already')
    w.state.now=feb;await w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    assert.equal(w.account.stripe_subscription_id,'sub_new')
    assert.equal(w.account.plan_expires_at,null)
    assert.equal(w.account.paypal_subscription_id,null)
    assert.equal(w.account.plan,'basic')
    assert.equal(w.account.video_credits,210)
  },
  async v7Ponto12(w){
    await w.checkout();w.sale();await w.send()
    const ref=new URL(await w.back()).searchParams.get('pp')
    w.state.now=feb;w.sale('B','9.00','USD',feb);await w.send('B')
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    const current=await (await w.route('receipt').GET(url('ref='+ref))).json()
    assert.equal(current.paypalMonthly?.activeUntil,'2027-03-02T10:00:00.000Z')
    const html=renderToStaticMarkup(React.createElement(w.load('app/checkout/success/page.tsx').default,{current}))
    assert.match(html,/Active until March 2, 2027\. It won&#x27;t renew\./)
    assert.doesNotMatch(html,/Renews/)
  },
  async v7Ponto11(w){
    await w.checkout();w.sale();await w.send()
    const q=new URL(await w.back()).searchParams
    const ref=q.get('pp')
    for(const [actor,id,status,action] of [[null,ref,401,'login'],[w.actor,film,404,'missing'],[w.actor,'invalid',404,'missing'],[{id:'other'},ref,403,'switch']]){
      w.state.actor=actor;q.set('pp',id)
      const receipt=await w.route('receipt').GET(url('ref='+id))
      assert.equal(receipt.status,status)
      assert.deepEqual(await receipt.json(),{paid:false})
      const result=await new Promise(resolve=>{
        const done=x=>{clearTimeout(timer);stop();resolve(x)}
        const timer=setTimeout(()=>done('timeout'),300)
        const stop=w.load('lib/growth/confirmaPelaConta2912.ts').confirmaPelaConta({q,actor:user,fetch:async()=>receipt,
          onSwitch:()=>done('switch'),onLogin:()=>done('login'),onMissing:()=>done('missing'),onReceipt:()=>done('paid')})
      })
      assert.equal(result,action)
    }
  },
  async v7Ponto10(w){
    await w.checkout();w.sale();w.account.paypal_subscription_id='OTHER'
    w.state.failAlert=true;await w.send()
    assert.equal(w.state.alerts.length,1)
    w.state.failAlert=false
    const retry=()=>w.load('lib/payments/paypalConflict0101.ts').reminders(w.db)
    await Promise.all([retry(),retry()])
    await retry()
    assert.equal(w.state.alerts.length,2)
    assert.equal(w.named('paypal_review')[0].metadata.state,'pending')
  },
  async v7Ponto9(w){
    await w.checkout();w.sale();w.account.paypal_subscription_id='OTHER'
    await w.send();w.state.admin=true
    const row=w.named('paypal_review')[0]
    const html=renderToStaticMarkup(await w.load('app/admin/paying/page.tsx').default())
    const version=row.metadata.changed_at
    assert.ok(html.includes('name="reason" value="two_subscriptions"')&&html.includes('name="version" value="'+version+'"'))
    const submit=(reason,time)=>w.load('app/api/admin/payment-rails/route.ts').POST(new Request(path+'/api/admin/payment-rails',
      {method:'POST',headers:{origin:path},body:new URLSearchParams({review:row.id,reason,version:time})}))
    w.state.now='2027-01-02T10:00:01Z'
    await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'})
    const stale=await submit('two_subscriptions',version)
    assert.equal(stale.status,409)
    assert.match(await stale.text(),/refund/)
    assert.equal((await submit('refund',version)).status,409)
    assert.equal((await submit('two_subscriptions',row.metadata.changed_at)).status,409)
    w.state.beforeEventUpdate=()=>{row.metadata.changed_at=feb}
    assert.equal((await submit('refund',row.metadata.changed_at)).status,409)
    assert.equal(row.metadata.state,'pending')
    assert.equal((await submit('refund',feb)).status,303)
  },
  async v6aConsulta(w){
    await w.checkout();w.sale()
    let first
    w.state.atLookup=rows=>{first??=rows}
    w.state.failSale=true
    assert.equal(await w.send(),500)
    assert.equal(first?.length,1)
    assert.equal(first[0].user_id,null)
    assert.deepEqual(first[0].metadata,{payment_id:'sale:A',reason:'verify_sale',state:'pending',provider:'paypal',source:'paypal_webhook'})
    assert.equal(await w.send('A','retry'),500)
    assert.equal(w.named('paypal_review').length,1)
    const queue=w.load('lib/payments/paypalConflict0101.ts')
    await queue.reminders(w.db)
    assert.equal(w.state.alerts.length,0)
    for(const day of [3,4]){
      w.state.now='2027-01-0'+day+'T10:00:00Z'
      await queue.reminders(w.db);await queue.reminders(w.db)
      assert.equal(w.state.alerts.length,day-2)
    }
    assert.match(w.state.alerts[0].text,/sale:A/)
    w.state.failSale=false
    assert.equal(await w.send(),200)
    assert.equal(w.state.grantAttempts,1)
    assert.equal(w.named('paypal_review')[0].metadata.state,'resolved')
    w.state.now=feb;await queue.reminders(w.db)
    assert.equal(w.state.alerts.length,2)
  },
  async v6a2Anual(w){
    for(const extra of ['','&screen=0101','&from=card_recovery','&resumed=1']){
      for(const method of ['GET','POST']){
        const result=await w.route('checkout')[method](url('tier=starter&billing=annual&cr=segundo'+extra))
        const back=new URL(redirect(result))
        assert.equal(back.pathname,'/pricing')
        assert.match(back.searchParams.get('checkout_error')??'',/monthly plans only/)
      }
    }
    assert.equal(w.state.requests.length,0)
    assert.equal(w.state.plans.length,0)
  },
  async v6bDodo(w){
    await w.checkout();w.sale();await w.send()
    Object.assign(w.account,{dodo_subscription_id:'dodo_live',is_pro:true,plan:'pro',video_credits:82})
    const before=clone(w.account)
    const queue=w.load('lib/payments/paypalConflict0101.ts')
    await queue.scanPairs(w.db);await queue.scanPairs(w.db)
    assert.equal(w.named('paypal_dodo_duplicado_0101').length,1)
    assert.equal(w.named('paypal_review').length,1)
    const [row]=w.named('paypal_review')
    assert.equal(row.metadata.reason,'two_subscriptions')
    assert.equal(row.metadata.state,'pending')
    assert.equal(row.metadata.other,'dodo_live')
    assert.equal(row.metadata.delivered,true)
    assert.equal(await w.send('A','retry'),200)
    assert.equal(w.state.alerts.length,1)
    assert.deepEqual(w.account,before)
    assert.equal(w.state.sub.status,'ACTIVE')
    w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    assert.equal(w.named('paypal_review')[1].metadata.other,'dodo_live')
    assert.equal(w.state.grantAttempts,1)
    assert.deepEqual(w.account,before)
  },
  async v6bDodoPrimeiro(w){
    await w.checkout();w.sale();w.account.dodo_subscription_id='dodo_live'
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.ACTIVATED',w.state.sub),200)
    assert.equal(w.state.alerts.length,1)
    assert.equal(await w.send(),200)
    assert.equal(w.state.alerts.length,1)
    assert.equal(w.state.grantAttempts,0)
    assert.equal(w.state.sub.status,'ACTIVE')
  },
  ...Object.fromEntries(['stripe','dodo','apple','race'].map(rail=>['v6e_'+rail,async w=>{
    await w.checkout();w.sale();await w.send()
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    assert.equal(w.state.alerts.length,0)
    Object.assign(w.account,{is_pro:true,plan:'pro',video_credits:123,cinematic_tokens:7})
    if(rail==='apple')w.tables.apple_subscriptions.push({user_id:user,status:'active',expires_at:'2027-03-01T00:00:00Z'})
    else if(rail==='race')w.state.beforeUpdate=()=>{w.account.dodo_subscription_id='new'}
    else w.account[rail+'_subscription_id']='new'
    w.state.now=feb
    const sweep=()=>w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    if(rail==='race')await assert.rejects(sweep(),/queue_incomplete/)
    await sweep()
    assert.equal(w.account.paypal_subscription_id,null)
    assert.equal(w.account.plan,'pro')
    assert.equal(w.account.is_pro,true)
    assert.equal(w.account.video_credits,123)
    assert.equal(w.account.cinematic_tokens,7)
    assert.equal(w.state.alerts.length,0)
  }])),
  async v6Brasil(w){
    const screen=async()=> (await w.route('screen').GET(url('','BR'))).json()
    const buy=()=>w.checkout(450,900,'starter','BR','&currency=usd')
    for(const [mode,house] of [['off',true],['public',true],['public',false],['internal',false]]){
      w.screen.PAYPAL_NA_TELA_0101=mode
      w.state.actor=house?w.actor:{...w.actor,email:'outside@example.invalid'}
      assert.equal((await screen()).enabled,false)
      assert.notEqual(await buy(),approve)
      assert.match(redirect(await w.route('return').GET(url('flow=sub&subscription_id=I-1','BR'))),/pricing/)
      assert.equal(w.state.requests.length,0)
    }
    w.state.actor=w.actor
    w.screen.PAYPAL_NA_TELA_0101='internal'
    w.tables.events.push({user_id:user,name:'checkout_payment_failed',metadata:{currency:'usd',card_country:'BR'}})
    const audience=await screen()
    assert.equal(audience.enabled,true)
    assert.equal(audience.usdFirst?.starter,450)
    assert.equal(audience.prices.starter.monthly,900)
    const {PayPalButton}=w.load('components/billing/PayPalButton0101.tsx')
    const render=billing=>renderToStaticMarkup(React.createElement(PayPalButton,{audience,tier:'starter',billing,first:2495,full:4990}))
    assert.match(render('monthly'),/USD 4.50 today, then USD 9.00\/month/)
    assert.equal(render('annual'),'')
    assert.notEqual(await w.checkout(2495,4990,'starter','BR'),approve)
    assert.notEqual(await w.checkout(900,900,'starter','BR'),approve)
    assert.notEqual(redirect(await w.route('checkout').GET(url('tier=starter&billing=monthly&cr=segundo','BR'))),approve)
    assert.equal(await buy(),approve)
    const amounts=w.state.plans[0].billing_cycles.map(c=>c.pricing_scheme.fixed_price)
    assert.deepEqual(amounts.map(x=>[x.currency_code,x.value]),[['USD','4.50'],['USD','9.00']])
    w.sale();assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,60)
    assert.equal((await screen()).enabled,false)
    const ref=new URL(await w.back()).searchParams.get('pp')
    const receipt=async()=> (await w.route('receipt').GET(url('ref='+ref+'&currency=brl&amount=1','BR'))).json()
    assert.deepEqual(await receipt(),{paid:true,paypalMonthly:{first:450,full:900}})
    const paid=w.named('payment_success')[0].metadata
    paid.currency='brl'
    assert.equal((await receipt()).paid,false)
    paid.currency='usd';paid.amount_total=900
    assert.equal((await receipt()).paid,false)
  },
  async v6Texto(w){
    await w.checkout();w.sale();await w.send()
    const account=async()=>renderToStaticMarkup(await w.load('app/(dashboard)/account/page.tsx').default({}))
    const terms=/support@usekineo.com.*within 7 days of your first monthly payment/
    assert.match(await account(),/PayPal renews monthly until you cancel/)
    assert.match(await account(),terms)
    const q=new URL(await w.back()).searchParams
    const current=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{stop();reject(Error('receipt timeout'))},1000)
      const stop=w.load('lib/growth/confirmaPelaConta2912.ts').confirmaPelaConta({q,actor:user,
        fetch:async p=>p==='/api/credits'?Response.json({credits:60,entitlementsResolved:true,hasPaid:true,plan:'starter'}):
          w.route('receipt').GET(url(p.split('?')[1])),
        onReceipt:r=>{clearTimeout(timer);stop();resolve(r)}})
    })
    const Receipt=w.load('app/checkout/success/page.tsx').default
    const html=renderToStaticMarkup(React.createElement(Receipt,{current}))
    assert.match(html,/Paid USD 4.50 with PayPal.*USD 9.00\/month.*account\?tab=billing/)
    assert.match(html,terms)
    assert.equal((await w.route('cancel').POST(url(''))).status,200)
    assert.match(await account(),/renewal is off.*paid period/)
    assert.doesNotMatch(await account(),/renews monthly|account-cancel-paypal/)
    assert.match(await account(),terms)
  },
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
    w.state.actor={...w.actor,email:'outside@example.invalid'}
    assert.notEqual(await w.checkout(450,900,'starter','BR'),approve)
    w.state.actor=w.actor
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
    assert.equal(await w.send('B'),200)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('subscription_invoice_paid').length,1)
    assert.equal(w.named('payment_success')[0]?.metadata.payment_id,'sale:A')
    assert.equal(await w.send(),200)
    assert.equal(await w.send('B','again'),200)
    assert.equal(w.state.grantAttempts,2)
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
    assert.equal(w.named('paypal_review').length,0)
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
    assert.equal(w.account.is_pro,true)
    assert.equal(w.account.plan_expires_at,new Date(feb).toISOString())
    assert.equal(w.named('subscription_ended').length,1)
    w.state.now=feb
    await w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    assert.equal(w.account.is_pro,false)
    assert.equal(w.account.video_credits,60)
  },
  async before(w){
    await w.checkout();w.sale()
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    w.state.sales[0].state='completed' // stale approval after the refund
    assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,0)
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
  async bloqueio9(w){
    const n=w.load('lib/checkoutPricing.ts').ANNUAL_PRICES.starter.usd
    assert.match(await w.checkout(n,n,'starter','US','','annual'),/pricing/)
    assert.equal(w.state.requests.length,0)
    assert.equal((await (await w.route('screen').GET(url(''))).json()).prices.starter.annual,undefined)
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
  async v6Capture(w){
    w.account.video_credits=90
    const amount={value:'4.99',currency_code:'USD'}
    assert.equal(await w.hook('PAYMENT.CAPTURE.REFUNDED',{id:'R',amount,supplementary_data:{related_ids:{capture_id:'C'}}}),200)
    assert.equal(await w.hook('PAYMENT.CAPTURE.REVERSED',{id:'C',amount}),200)
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.named('paypal_review')[0].metadata.payment_id,'capture:C')
    assert.equal(w.state.alerts.length,1)
    assert.equal(w.account.video_credits,90)
  },
  async ponto1estorno7(w){
    await w.checkout();w.sale();await w.send()
    w.account.video_credits=85
    const original=clone(w.account)
    w.state.beforeUpdate=()=>assert.fail('refund changed profile')
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'}),200)
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A'},'again'),200)
    assert.equal(w.account.video_credits,85)
    assert.deepEqual(w.account,original)
    assert.equal(w.state.sub.status,'ACTIVE')
    assert.ok(!w.state.requests.some(p=>p.endsWith('/cancel')))
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.named('paypal_review')[0].metadata.state,'pending')
    const [e]=w.named('paypal_refund')
    assert.equal(e.metadata.payment_id,'sale:A')
    assert.equal(e.metadata.amount.total,'4.50')
    assert.equal(e.metadata.credits_granted,60)
    assert.equal(e.metadata.balance,85)
    assert.equal(w.named('paypal_refund').length,1)
    assert.equal(w.state.alerts.length,1)
  },
  async ponto1parcial6disputa8(w){
    await w.checkout();w.sale()
    w.state.sales[0].state='partially_refunded'
    assert.equal(await w.send(),200)
    assert.equal(await w.hook('PAYMENT.SALE.REFUNDED',{sale_id:'A',partial:true}),200)
    for(const type of ['CREATED','RESOLVED']){
      assert.equal(await w.hook('CUSTOMER.DISPUTE.'+type,{disputed_transactions:[{seller_transaction_id:'A'}],
        dispute_outcome:{outcome_code:'RESOLVED_BUYER_FAVOUR'}}),200)
    }
    assert.equal(w.state.alerts.length,1)
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.named('paypal_review')[0].metadata.reason,'dispute_resolved')
    assert.equal(w.named('paypal_review')[0].metadata.outcome,'RESOLVED_BUYER_FAVOUR')
    assert.ok(w.named('paypal_review')[0].metadata.reasons.includes('partial'))
    assert.equal(w.state.sub.status,'ACTIVE')
    assert.equal(w.account.video_credits,60)
    assert.equal(w.named('alternative_payment_reversed').length,0)
    w.account.video_credits=1;w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    assert.equal(w.account.video_credits,60)
  },
  async ponto2corrida4(w){
    await w.checkout();w.sale()
    w.state.subs.push({...w.state.sub,id:'A',status:'CANCELLED'})
    w.account.paypal_subscription_id='A'
    const replies=await Promise.all([w.send('A','one'),w.send('A','two')])
    assert.deepEqual(replies,[200,200])
    w.account.paypal_subscription_id=null
    await w.send('A','later')
    assert.equal(w.state.grantAttempts,0)
    assert.equal(w.state.sub.status,'ACTIVE')
    assert.equal(w.state.requests.some(p=>p.endsWith('/cancel')),false)
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.named('paypal_review')[0].metadata.payment_id,'sale:A')
    assert.equal(w.named('paypal_review')[0].metadata.other,'A')
    assert.equal(w.state.alerts.length,1)
  },
  async ponto2ativacao(w){
    await w.checkout();w.sale();w.account.paypal_subscription_id='OTHER'
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.ACTIVATED',w.state.sub),200)
    assert.equal(w.named('paypal_review').length,1)
    await w.send()
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.state.alerts.length,1)
    assert.equal(w.state.grantAttempts,0)
    assert.equal(w.state.sub.status,'ACTIVE')
  },
  async ponto2semVinculo(w){
    await w.checkout();w.sale()
    delete w.state.sales[0].billing_agreement_id
    assert.equal(await w.send(),200)
    assert.equal(w.account.video_credits,0)
    assert.equal(w.named('paypal_review')[0]?.metadata.reason,'unlinked_sale')
    assert.equal(w.state.alerts.length,1)
  },
  async ponto2stripe(w){
    await w.checkout();w.sale();await w.send()
    Object.assign(w.account,{stripe_subscription_id:'sub_keep',plan:'pro',video_credits:234})
    w.sale('B','9.00','USD',feb)
    assert.equal(await w.send('B'),200)
    assert.equal(w.account.video_credits,234)
    assert.equal(w.account.plan,'pro')
    assert.equal(w.account.stripe_subscription_id,'sub_keep')
    assert.equal(w.state.sub.status,'ACTIVE')
    assert.equal(w.named('paypal_review').find(e=>e.metadata.state==='pending')?.metadata.payment_id,'sale:B')
  },
  async ponto3cancelou10(w){
    await w.checkout();w.sale()
    w.state.sub.status='CANCELLED'
    assert.equal(await w.hook('BILLING.SUBSCRIPTION.CANCELLED',{id:'I-1'}),200)
    assert.equal(await w.send(),200)
    assert.equal(await w.send('A','again'),200)
    assert.equal(w.state.grantAttempts,1)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.account.is_pro,true)
    w.state.now=feb
    await w.load('lib/payments/paypalConflict0101.ts').scanPairs(w.db)
    assert.equal(w.account.is_pro,false)
    assert.equal(w.account.video_credits,60)
  },
  async ponto3durante10(w){
    await w.checkout();w.sale();w.state.cancelDuringGrant=true
    assert.equal(await w.send(),200)
    assert.equal(w.named('subscription_ended').length,1)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.account.is_pro,true)
  },
  async ponto3queda10(w){
    await w.checkout();w.sale()
    w.state.failWrite=(op,p)=>op==='update'&&p.metadata?.state==='granted'
    assert.equal(await w.send(),500)
    assert.equal(w.state.grantAttempts,1)
    w.tables.events=w.tables.events.filter(e=>e.name!=='paypal_review') // process exited before notification
    w.state.now=feb
    const queue=w.load('lib/payments/paypalConflict0101.ts')
    await queue.interruptedGrants(w.db)
    await queue.interruptedGrants(w.db)
    assert.equal(w.named('paypal_review').length,1)
    assert.equal(w.account.video_credits,60)
    assert.equal(w.state.grantAttempts,1)
  },
  async ponto4fila(w){
    const queue=w.load('lib/payments/paypalConflict0101.ts')
    const alerts=w.load('lib/founderAlert.ts')
    const notify=alerts.alertFounderOnce
    alerts.alertFounderOnce=async arg=>{if(!arg.text.includes('last-sale'))throw Error('bad row');return notify(arg)}
    for(let i=0;i<101;i++)w.tables.events.push({id:String(i).padStart(5,'0'),name:'paypal_review',
      metadata:{state:'pending',payment_id:i===100?'last-sale':'bad'}})
    await assert.rejects(queue.reminders(w.db),/queue_incomplete/)
    assert.equal(w.state.alerts.length,1)
    assert.match(w.state.alerts[0].text,/last-sale/)
  },
  async ponto5chave(w){
    const recovery=()=>w.route('checkout').GET(url('tier=starter&cr=segundo&from=card_recovery')).then(redirect)
    assert.match(await recovery(),/pricing/)
    w.tables.events.push({user_id:user,name:'checkout_payment_failed',path:'/api/stripe/webhook',created_at:'2027-01-02T09:00:00Z',
      metadata:{source:'stripe_webhook',stage:'initial',tier:'starter',payment_method_family:'card'}})
    w.actor.email='outside@example.invalid'
    for(const mode of ['off','internal']){
      w.screen.PAYPAL_NA_TELA_0101=mode
      assert.match(await recovery(),/pricing/)
      assert.match(redirect(await w.route('checkout').GET(url('tier=starter&cr=segundo'))),/pricing/)
      assert.match(await w.checkout(),/pricing/)
    }
    assert.equal(w.state.requests.length,0)
    w.screen.PAYPAL_NA_TELA_0101='public'
    assert.equal(await recovery(),approve)
    assert.equal(w.state.plans[0].billing_cycles[0].pricing_scheme.fixed_price.value,'4.50')
  },
  async ponto6legado(w){
    const link='tier=starter&cr=segundo&billing=monthly'
    w.state.actor=null
    const saved=new URL(redirect(await w.route('checkout').GET(url(link)))).searchParams.get('redirect')
    w.state.actor=w.actor
    assert.equal(redirect(await w.route('checkout').GET(url(saved.split('?')[1]))),approve)
    assert.ok(!w.state.sub.custom_id.endsWith('|0101'))
    assert.equal(w.state.plans[0].billing_cycles[0].frequency.interval_unit,'MONTH')
  },
  async ponto7aviso(w){
    await w.checkout();w.sale();w.account.paypal_subscription_id='OTHER'
    await w.send()
    const queue=w.load('lib/payments/paypalConflict0101.ts')
    await queue.reminders(w.db)
    assert.equal(w.state.alerts.length,1)
    assert.equal(w.state.alerts[0].subject,'PayPal payment needs review')
    assert.match(w.state.alerts[0].text,/sale:A/)
    w.state.now='2027-01-03T12:00:00Z'
    await queue.reminders(w.db)
    assert.equal(w.state.alerts.length,2)
    const admin=w.load('app/api/admin/payment-rails/route.ts')
    const id=w.named('paypal_review')[0].id
    const render=async()=>renderToStaticMarkup(await w.load('app/admin/paying/page.tsx').default())
    const html=await render()
    assert.ok(html.includes(id)&&html.includes('Mark resolved')&&html.includes('action="/api/admin/payment-rails"'))
    const resolve=(origin=path)=>admin.POST(new Request(path+'/api/admin/payment-rails',
      {method:'POST',headers:{origin},body:new URLSearchParams({review:id,reason:w.named('paypal_review')[0].metadata.reason,version:w.named('paypal_review')[0].metadata.changed_at})}))
    assert.equal((await resolve()).status,403)
    w.state.admin=true
    assert.equal((await resolve('https://example.invalid')).status,403)
    assert.equal((await resolve()).status,303)
    w.state.now=feb; await queue.reminders(w.db);await w.send('A','repeat')
    assert.equal(w.state.alerts.length,2)
    assert.equal(w.named('paypal_review')[0].metadata.state,'resolved')
    assert.equal(await render(),'')
    assert.equal(w.state.grantAttempts,0)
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
{
  // What ships: outside buyers see it where no local method exists, and the whole purchase works for them.
  assert.match(readFileSync('lib/payments/paypalScreen0101.ts','utf8'),/PAYPAL_NA_TELA_0101: Mode = 'public'/)
  const w=world();w.screen.PAYPAL_NA_TELA_0101='public'
  w.state.actor={...w.actor,email:'outside@example.invalid'}
  for(const country of ['US','GB','DE','AU'])assert.ok(await w.screen.paypalAudience(url('',country),w.db,w.state.actor),country)
  for(const country of ['BR','IN'])assert.equal(await w.screen.paypalAudience(url('',country),w.db,w.state.actor),null,country)
  assert.equal(await w.checkout(450,900,'starter'),approve)
  w.sale('A','4.50');assert.equal(await w.send(),200);assert.equal(await w.send(),200)
  assert.equal(w.account.video_credits,60);assert.equal(w.account.plan,'starter')
  console.log('shipped mode OK')
}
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
  ['v9Screen','app/pricing/PricingClient.tsx','paidPayPal?.tier === tier','false'],
  ['v9Same',stripeRoute,'paidPayPalPeriod && profile.plan === tier','false && profile.plan === tier'],
  ['v9Same','lib/billing/checkoutPlanQuote.ts','if (paid) return paid.message','if (false) return paid.message'],
  ['v9Resume',resumeRoute,'resolution?.tier === paid.tier','false'],
  ['v8Dodo',dodoRoute,'await paypalConflict(data, isGet)','null'],
  ['v8Dodo',dodoRoute,"!(Date.parse(profile.plan_expires_at ?? '') > Date.now())",'true'],
  ['v8Dodo',dodoRoute,"sub.status === 'CANCELLED'","true"],
  ['v8India',dodoRoute,'await paypalConflict(profile, true)','null'],
  ['v8PayPal',screen,'p.dodo_subscription_id ||',''],
  ['v8Card',successPage,'paypalReceipt && (access', '(access'],
  ['v8Card',successPage,"!receiptParams.has('session_id')","true"],
  ['v8Card',successPage,"receiptParams.get('via') === 'paypal'","false"],
  ['v7Local',screen,"!localMethodFor(country)","true"],
  ['v7Local',screen,"return country !== 'IN' && !localMethodFor(country)","return true"],
  ['v7Local','app/api/paypal/return/route.ts','if (country) {','if (false) {'],
  ['v7Casa',screen,"(p.stripe_subscription_id && !internal)","p.stripe_subscription_id"],
  ['v7Casa',pp,"stripe_subscription_id: expectedStripe","stripe_subscription_id: null"],
  ['v7Casa',webhook,"stripe !== terms.metadata.stripeAtCheckout","true"],
  ['v7Mudou',sale,"pair.data.stripe_subscription_id !== stripeAtCheckout","false"],
  ['v7Ponto13','app/api/stripe/checkout/route.ts','if (hadLinkedProvider && !paidPayPalPeriod)','if (hadLinkedProvider)'],
  ['v7Ponto13','app/api/stripe/checkout/route.ts','delete repair.plan',''],
  ['v7Ponto12','app/api/paypal/receipt/route.ts',"'ended:' + id","'wrong:' + id"],
  ['v7Ponto12','app/checkout/success/page.tsx','{current.paypalMonthly.activeUntil','{false'],
  ['v7Ponto11','app/api/paypal/receipt/route.ts','reply(false, 401)','reply(false, 403)'],
  ['v7Ponto11','lib/growth/confirmaPelaConta2912.ts','proof.status === 404','false'],
  ['v7Ponto10','lib/founderAlert.ts',"['failed', 'timeout']","['timeout']"],
  ['v7Ponto10','lib/founderAlert.ts',"['failed', 'timeout']","['failed', 'timeout', 'sent']"],
  ['v7Ponto9','app/api/admin/payment-rails/route.ts',"reason !== data.metadata.reason","false",".eq('metadata->>reason', reason)",""],
  ['v7Ponto9','app/api/admin/payment-rails/route.ts',"update.eq('metadata->>changed_at', version)","update"],
  ['v7Ponto9','app/admin/paying/page.tsx','name="version"','name="old"'],
  ['v6Capture',webhook,".reviewSale(db, payment, eventId, 'refund', resource)",".reviewSale(db, 'lost', eventId, 'refund', resource)"],
  ['v6aConsulta',sale,"'paypal_review', null","'lost', null"],
  ['v6aConsulta',sale,"if (outcome === 'granted')","if (false)"],
  ['v6a2Anual','app/api/paypal/checkout/route.ts',"value => value !== 'monthly'","() => false"],
  ['v6bDodo',conflict,"|| row.dodo_subscription_id?.trim()",""],
  ['v6bDodo',sale,"pair.data.dodo_subscription_id ||",""],
  ['v6bDodoPrimeiro',webhook,"link.data?.dodo_subscription_id ||",""],
  ['v6e_apple',sale,"other = apple.data.some","other = false && apple.data.some"],
  ['v6e_stripe',sale,"!!(card || dodo)","!!dodo"],
  ['v6e_dodo',sale,"!!(card || dodo)","!!card"],
  ['v6e_race',sale,"query.is('dodo_subscription_id', null)","query"],
  ['v6Brasil',screen,"if (country === 'BR') return mode === 'internal' && contaDaCasaExata(email)","if (country === 'BR') return true"],
  ['v6Brasil',screen,"searchParams.set('currency', 'usd')",""],
  ['v6Brasil','app/api/paypal/receipt/route.ts',"payment.currency !== 'usd'","false"],
  ['v6Brasil','app/api/paypal/receipt/route.ts',"payment.amount_total !== first","false"],
  ['v6Texto','components/billing/PayPalButton0101.tsx','{MONTHLY_REFUND_DAYS} days','14 days'],
  ['v6Texto','app/checkout/success/page.tsx','current.paypalMonthly.full','current.paypalMonthly.first'],
  ['v6Texto','app/(dashboard)/account/page.tsx',"sub.status === 'CANCELLED'","false"],
  ['ponto2ativacao',webhook,"case 'BILLING.SUBSCRIPTION.ACTIVATED':","case 'IGNORED':"],
  ['ponto3queda10',conflict,"'applying', 'granted'","'granted'"],
  ['ponto1estorno7',lifecycle,"await reviewSale(db, id, eventId, 'refund', sale)","await paypalFetch('/v1/billing/subscriptions/'+sale.billing_agreement_id+'/cancel')"],
  ['ponto1estorno7',lifecycle,"await reviewSale(db, id, eventId, 'refund', sale)","await db.from('profiles').update({video_credits:0})"],
  ['ponto1estorno7',lifecycle,"await reviewSale(db, id, eventId, 'refund', sale)",""],
  ['ponto1parcial6disputa8',webhook,"case 'CUSTOMER.DISPUTE.RESOLVED':","case 'IGNORED':"],
  ['ponto1parcial6disputa8',lifecycle,"sale.state === 'partially_refunded'","false"],
  ['ponto2corrida4',sale,"if (other) {","if (false) {"],
  ['ponto2corrida4',sale,"if (prior?.metadata.reason === 'two_subscriptions' ||","if (false &&"],
  ['ponto2semVinculo',sale,"'unlinked_sale'","'ignored'"],
  ['ponto2stripe',sale,"const other = (pair.data.stripe_subscription_id !== stripeAtCheckout && pair.data.stripe_subscription_id) ||","const other ="],
  ['ponto3cancelou10',sale,"'ACTIVE', 'CANCELLED', 'EXPIRED'","'ACTIVE', 'EXPIRED'"],
  ['ponto3durante10',sale,"sub.status !== 'ACTIVE' || cycle","sub.status !== 'ACTIVE'"],
  ['ponto4fila',conflict,'if (data.length < 50) break','break'],
  ['ponto5chave',screen,'user, PAYPAL_NA_TELA_0101)',"user, 'public')"],
  ['ponto6legado','app/api/paypal/checkout/route.ts','if (legacy) {','if (false) {'],
  ['ponto7aviso',conflict,'new Date(Date.now()).toISOString().slice(0, 10)',"'same'"],
  ['ponto7aviso','app/api/admin/payment-rails/route.ts','!user || !isAdminEmail(user.email)','!user'],
  ['bloqueio4expired',approval,"if (typeof old.subscription === 'string')","if (recent && typeof old.subscription === 'string')"],
  ['contaMista11','app/(dashboard)/account/page.tsx',"sub.status === 'ACTIVE' && readPaypalCustomId(sub.custom_id).userId === user","true"],
  ['contaMista11','app/(dashboard)/account/AccountClient.tsx','stripeSubscription === false ? null','paypalSubscription ? null'],
  ['audience',screen,"mode === 'internal' && contaDaCasaExata(user?.email)","mode === 'internal'"],
  ['audience',screen,"!paypalCountryAllowed(country, user?.email, mode)","false",'ipCountry: country',"ipCountry: 'US'"],
  ['audience',screen,'(p.stripe_subscription_id && !internal) ||',''],
  ...['dodo','paypal'].map(rail=>['audience',screen,'p.'+rail+'_subscription_id ||','']),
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
  ['before',lifecycle,"await reversePayment(db, 'paypal', id, eventId)",''],
  ['cancel','app/api/paypal/cancel/route.ts','readPaypalCustomId(subscription?.custom_id).userId !== user.id','false'],
  ['bloqueio4',approval,'if (recent && old.fingerprint === fingerprint)','if (true)'],
  ['bloqueio9','app/api/paypal/screen/route.ts',"{ monthly: paypalPlanMinor(tier, 'monthly') }","{ monthly: 900, annual: 900 }"],
  ['ressalva11',conflict,"if (!id?.trim()) return",""],
  ['bloqueio12','app/api/paypal/receipt/route.ts',"row.data.user_id !== user.id","false"],
  ['ressalva16','components/billing/PayPalButton0101.tsx',"billing === 'monthly'","true"],
  ['login','lib/paypalCheckoutIntent.ts','&resumed=1` + extra','&resumed=1`'],
  ['metrics','components/billing/PayPalButton0101.tsx','full === audience.prices?.[tier]?.[billing]','true'],
  ['metrics',screen,'metadata: { country, tier, billing }','metadata: { country, tier, billing, email: true }'],
]
for (const [test,...change] of mutants) {
  assert.ok(readFileSync(change[0],'utf8').includes(change[1]),change[1])
  await assert.rejects(cases[test](world(change)),e=>e.code==='ERR_ASSERTION',test+' survived '+change[1])
}
console.log(mutants.length+' mutations rejected')
