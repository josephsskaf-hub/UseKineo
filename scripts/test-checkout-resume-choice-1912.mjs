// Run both GETs against the actual handler. Only transport, identity and
// eligibility are simulated. No SDK, network, database or real account.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origin = 'https://example.invalid'
const route = '/api/stripe/checkout/resume'
const owner = 'offline'
const key = 'offline-checkout-film-fixture'.repeat(2)
let now = 1810000000, account = owner, subscribed = false
let session, cookie, fallback, older
let recent = [], recentFailure = false, historyTail = false
let subscription = null
let linked = null
let auditSeconds = 0
const ownEvent = sid => {
  const hex = createHash('sha256').update('checkout_started:' + sid).digest('hex').slice(0,32)
  return {id:[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-'), sid}
}
const response = data => {
  const writes=[]
  return {...data,headers:new Headers(),writes,cookies:{set(...args){writes.push(args)}}}
}
const db = {
  auth:{getUser:async()=>({data:{user: account ? {id:account} : null}})},
  from(table) {
    if (table==='events') {
      const filters = {}
      return {
        select(s){assert.equal(s,'id,sid:metadata->>stripe_session_id');return this},
        eq(k,v){filters[k]=v;return this},
        gte(k,v){assert.equal(k,'created_at');assert.ok(Date.parse(v)<now*1000);return this},
        order(k,{ascending}){assert.equal(k,'created_at');assert.equal(ascending,false);return this},
        limit(n){
          assert.equal(filters.user_id,account)
          assert.equal(filters.path,'/api/stripe/checkout')
          assert.equal(filters.name,'checkout_started')
          assert(n<=6)
          now+=auditSeconds
          return recentFailure ? {data:null,error:{code:'offline'}} : {data:recent.slice(0,n),error:null}
        },
      }
    }
    assert.ok(['profiles','checkout_abandoned'].includes(table))
    return {
      select(){return this},eq(){return this},not(){return this},order(){return this},limit(){return this},
      single:async()=>({data:{is_pro:subscribed,plan:'free',stripe_subscription_id:linked}}),
      maybeSingle:async()=>({data:{stripe_session_id:fallback}}),
    }
  },
}
const load = createOfflineLoader({
  globals:{Date:class extends Date {static now(){return now*1000}}},
  env:{STRIPE_SECRET_KEY:'offline',SUPABASE_SERVICE_ROLE_KEY:key,NEXT_PUBLIC_SUPABASE_URL:origin},
  mocks:{
    'next/server':{NextResponse:{json:body=>response({body}),redirect:url=>response({url:new URL(url)})}},
    '@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
    '@/lib/stripe':{stripe:{
      customers:{retrieve:async id=>({id,metadata:{supabase_user_id:id==='cus_test_unverified'?'other':owner}})},
      subscriptions:{
        list:async()=>({data:[],has_more:historyTail}),
        retrieve:async id=>{
          if (subscription?.id !== id) throw {code:'resource_missing'}
          return subscription
        }
      },
      checkout:{sessions:{retrieve:async id=>{
      if (id === older?.id) return older
      if (id === 'cs_test_000000000091') throw {code:'offline'}
      if (session.unavailable) throw {code:'offline'}
      if (id !== session.id) throw {code:'resource_missing'}
      return session
    }}}}},
    '@/lib/growth/trialBalanceBridge':{decideTrialFirstDelivery:()=>({eligible:false})},
    '@/lib/reverseTrial':{trialUiState:()=>({})},'@/lib/engineLaunch':{SEEDANCE_15S_PUBLIC:true},
  },
})
const { GET } = load('app/api/stripe/checkout/resume/route.ts')
const { matchesPricingSelection } = load('lib/checkoutResumeSurface.ts')
const { metadadosDoCheckout0712 } = load('lib/copiaLimpa0712.ts')
const { loader, React, renderToStaticMarkup, link } = createRequire(import.meta.url)('../docs/studio-na-moldura-1011/runtime.cjs')
// Feed the authenticated response to the actual card components. Effects
// stay off. No analytics, navigation, pending delivery or film requests.
function card(name,offer,search='') {
  const states=name==='PricingSavedCheckout'?[offer,true,0]:[offer,'clear',false,0,'/history']
  const react={...React,useState:()=>[states.shift(),()=>{}],useRef:current=>({current}),useEffect(){}}
  const read=loader({
    react,'@/components/Maestro2912':{useMensagem:(_,s)=>s===true,useTelaCoordenada:()=>false},'next/link':link,'next/navigation':{useSearchParams:()=>new URLSearchParams(search),usePathname:()=>'/history'},
    '@/lib/analytics':{},'@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>({pending:null}),useStalledCheckout:()=>null},
    '@/components/InterfaceLanguage':{useUiCopy:()=>s=>s},
    '@/components/useCheckoutResumeFilm':{useCheckoutResumeFilm:()=>null},'@/lib/growth/checkoutResumeSession':{},
  })
  return renderToStaticMarkup(read('components/'+name).default({}))
}
function reset(expired = false) {
  subscription=null
  linked=null
  recent=[]; recentFailure=false; historyTail=false
  account=owner
  subscribed=false
  fallback=null
  older=null
  cookie='cs_test_000000000001'
  session={id:cookie,mode:'subscription',status:expired?'expired':'open',
    expires_at:now+(expired?-1:3600),url:expired?null:origin+'/hosted',
    amount_total:1234,amount_subtotal:1234,currency:'usd',
    metadata:{supabase_user_id:owner,tier:'starter',billing:'monthly',intent_campaign:'test_1912'},
    cancel_url:origin+'/checkout/cancelled',success_url:origin+'/checkout/success'}
}
async function get(path) {
  const nextUrl=new URL(path,origin)
  const r=await GET({url:nextUrl.href,nextUrl,cookies:{get:k=>k==='kineo_checkout_session'?{value:cookie}:undefined}})
  assert.match(r.headers.get('Cache-Control'),/no-store/)
  return r
}
async function shown(surface='') {
  const {body}=await get(route+surface)
  assert.equal(body.available,true)
  assert.match(body.resumeUrl,/^\/api\/stripe\/checkout\/resume\?go=1&choice=[a-f0-9]{64}$/)
  assert.ok(!body.resumeUrl.includes(session.id))
  return body
}
async function blocked(path) {
  const {url}=await get(path)
  assert.equal(url.pathname,'/pricing')
  assert.equal(url.searchParams.get('checkout_resume'),'unavailable')
}
async function billingOnly(path) {
  const {url}=await get(path)
  assert.equal(url.href,origin+'/account?tab=billing'+(subscribed?'':'&checkout=verify'),
    'a completed or unverifiable checkout must not ask for payment again')
}
reset()
const a=await shown('?surface=pricing')
assert.equal(a.requiresMatchingChoice,true)
assert.equal((await shown()).resumeUrl,a.resumeUrl)
assert.equal((await get(a.resumeUrl)).url.href,session.url)
assert.equal(a.firstChargeAmount,session.amount_total)
for (const mutate of [
  ()=>{session.metadata.annual_offer='welcome'},()=>{session.metadata.monthly_first_month_3h='1'},
  ()=>{session.amount_total=995},()=>{session.total_details={amount_discount:1}},
  ()=>{session.metadata.public_promo_source='auto'},()=>{session.metadata.intent_campaign='earlier'},
  ()=>{session.metadata.mrr_campaign='earlier'},()=>{session.cancel_url+='?intent_campaign=earlier'},
  ()=>{session.success_url+='?editor_attempt=earlier'},()=>{session.metadata.intro='1'},
]) {
  reset()
  delete session.metadata.intent_campaign
  assert.equal((await shown()).requiresMatchingChoice,false)
  mutate()
  const special=await shown()
  assert.equal(special.requiresMatchingChoice,true)
  assert.equal((await get(special.resumeUrl)).url.href,session.url)
}
assert.equal(matchesPricingSelection('tier=starter&billing=monthly',a),true)
for(const q of ['tier=basic','tier=starter&tier=starter','billing=annual','intent_campaign=other','promo=other',
  'return=wm','editor_attempt=other','m1_attempt=other','checkout_resume=review','checkout_resume=unavailable']) {
  assert.equal(matchesPricingSelection(q,a),false,q)
}
await blocked(route+'?go=1')
await blocked(a.resumeUrl+'&choice=other')
for(const change of [
  ()=>{cookie=session.id='cs_test_000000000002'},
  ()=>{fallback=session.id='cs_test_000000000003'},
  ()=>{session.metadata.tier='basic'},()=>{session.metadata.billing='annual'},
  ()=>{session.metadata.intent_campaign='changed'},()=>{session.success_url+='?editor_attempt=other'},
  ()=>{session.cancel_url+='?m1_attempt=other'},()=>{session.amount_total++},()=>{session.amount_subtotal++},
  ()=>{session.currency='brl'},()=>{session.url+='/changed'},()=>{session.status='complete'},
  ()=>{session.metadata.supabase_user_id=account='other'},()=>{account='other'},()=>{subscribed=true},
  ()=>{session.status='expired';session.expires_at=now-1;session.url=null},
]) {
  reset()
  change()
  if(session.status==='complete'||subscribed) await billingOnly(a.resumeUrl)
  else await blocked(a.resumeUrl)
}
reset()
account=null
assert.equal((await get(a.resumeUrl)).url.searchParams.get('redirect'),a.resumeUrl)
reset()
session.expires_at=now
assert.equal((await get(route)).body.available,false)

// Exact, still-hosted recovery remains available without re-creating a session.
reset(true)
session.after_expiration={recovery:{enabled:true,url:origin+'/hosted-recovery',expires_at:now+30}}
const live=await shown()
assert.equal(live.destinationKind,'stripe_recovery')
assert.equal((await get(live.resumeUrl)).url.href,live.directUrl)
now+=30
await blocked(live.resumeUrl)

for(const tier of ['starter','basic','pro']) for(const billing of ['monthly','annual']) {
  for(const conditions of [{},{intro:'1'},{annual_offer:'welcome'},{monthly_first_month_3h:'1'},{},{},{}].entries()){
    const [variant, metadata]=conditions
    reset(true)
    Object.assign(session.metadata,{tier,billing},metadata)
    if(variant===4) session.amount_total=617
    if(variant===5) session.cancel_url+='?promo=STALE'
    if(variant===6) {
      session.metadata.intent_campaign='library_episode2_upgrade'
      session.success_url+='?m1_attempt=00000000-0000-4000-8000-000000000001'
    }
    if(variant>0&&variant<6) session.after_expiration={recovery:{enabled:true,url:origin+'/unused',expires_at:now+30}}
    const b=await shown()
    assert.equal(b.destinationKind,'internal_retry')
    for (const field of ['directUrl','firstChargeAmount','renewalAmount']) assert.equal(b[field],null)
    const {url}=await get(b.resumeUrl)
    assert.equal(url.pathname,'/pricing')
    assert.equal(url.searchParams.get('tier'),tier)
    assert.equal(url.searchParams.get('billing'),billing)
    assert.equal(url.searchParams.get('intent_campaign'),session.metadata.intent_campaign)
    assert.equal(matchesPricingSelection(url.search,b),false)
    for (const field of ['promo','intro','recovery','m1_attempt']) assert.equal(url.searchParams.has(field),false)
  }
}
reset(true)
const video='00000000-0000-4000-8000-000000000011',render='00000000-0000-4000-8000-000000000012'
Object.assign(session.metadata,{checkout_origin:'post_video_clean_export'},metadadosDoCheckout0712(key,owner,video,render))
const film=await shown()
assert.equal(film.reviewFilm,true)
const restored=(await get(film.resumeUrl)).url
assert.equal(restored.pathname,'/studio/film-ready')
assert.equal(restored.searchParams.get('v'),video)
assert.ok(!restored.href.includes(render) && !restored.href.includes(session.metadata.clean_copy_sig))
session.metadata.clean_copy_render_id=video
await blocked(film.resumeUrl)
const unverified=await shown()
assert.equal(unverified.reviewFilm,false)
assert.equal((await get(unverified.resumeUrl)).url.pathname,'/pricing')
const id='00000000-0000-4000-8000-000000000097'
const pair=()=>{
  reset(true)
  session.success_url=origin+'/checkout/success?success=true&session_id={CHECKOUT_SESSION_ID}&editor_attempt='+id
  session.cancel_url=origin+'/checkout/cancelled?tier=starter&billing=monthly&editor_attempt='+id
}
pair()
const editor=await shown()
assert.ok(!JSON.stringify(editor).includes(id))
const pricing=(await get(editor.resumeUrl)).url
assert.equal(pricing.pathname,'/pricing')
assert.equal(pricing.searchParams.get('editor_attempt'),id)
assert.equal(pricing.searchParams.get('checkout_resume'),'review')
for(const name of ['PricingSavedCheckout','CheckoutResumeBanner']) {
  const restored=card(name,a)
  assert.match(restored,/First charge/)
  assert.ok(restored.includes(a.resumeUrl.replace('&','&amp;')))
  const review=card(name,editor)
  assert.match(review,/Review plan/)
  if(name==='CheckoutResumeBanner')assert.match(review,/Compare plans/)
  assert.doesNotMatch(review,/First charge|Continue to payment|Resume checkout|\$/)
  assert.match(card(name,film),/Watch film/)
}
const {pricingBillingHandoff}=load('lib/growth/pricingPlanChoiceAttribution.ts')
for (const billing of ['monthly','annual']) for (const offer of [a,editor]) {
  const html=card('CheckoutResumeBanner',{...offer,billing})
  const match=html.match(/href="(\/pricing\?[^"]+#plans)"/)
  assert.ok(match)
  const compare=new URL(match[1].replaceAll('&amp;','&'),origin)
  assert.equal(compare.searchParams.get('intent_campaign'),'checkout_resume_smaller_v1')
  assert.deepEqual([...compare.searchParams.keys()].sort(),['billing','intent_campaign'])
  assert.equal(compare.searchParams.get('billing'),billing)
  assert.equal(pricingBillingHandoff(Object.fromEntries(compare.searchParams)).initialBilling,billing)
  assert.equal(card('PricingSavedCheckout',offer,compare.search),'')
}
for (const fields of [{tier:'autopilot',billing:'annual'},{billing:'other'},{billing:undefined}]) {
  assert.ok(card('CheckoutResumeBanner',{...a,...fields}).includes('billing=monthly#plans'))
}
for (const promo of ['FIRST50','COMEBACK50']) {
  assert.equal(pricingBillingHandoff({billing:'annual',promo}).initialBilling,'monthly')
}
assert.equal(card('PricingSavedCheckout',editor,pricing.search),'')
assert.equal(card('PricingSavedCheckout',a,'tier=basic'),'')
for (const change of [
  ()=>{session.success_url+='&editor_attempt='+id},
  ()=>{session.cancel_url=session.cancel_url.replace(id,video)},
  ()=>{session.cancel_url=session.cancel_url.replace('monthly','annual')},
  ()=>{session.success_url=session.success_url.replace(origin,'https://other.invalid')},
  ()=>{session.cancel_url+='&m1_attempt='+video},
  ()=>{session.cancel_url+='&return=wm'},
  ()=>{session.success_url+='&episode_review='+video},
  ()=>{session.metadata.intent_campaign='library_episode2_upgrade'},
  ()=>{session.success_url=null},
]) {
  pair()
  change()
  const rejected=await shown()
  assert.equal((await get(rejected.resumeUrl)).url.searchParams.has('editor_attempt'),false)
}
console.log('Saved checkout choice, cross-tab races, terms and signed film review passed offline')

// Exercise the actual fetch + restore effects. No live Stripe, session,
// browser or telemetry. Other banner effects have their own offline suite.
async function restoredCard(name, state, tab=false) {
  reset()
  const saved = { window:globalThis.window, fetch:globalThis.fetch, document:globalThis.document, performance:globalThis.performance }
  const closeRace=state==='closed_during_restore'||state==='different_after_close'
  let elapsed = 0
  const visibility=new Set()
  const timers=new Map()
  const events=[], listeners=new Set(), slots=[], effects=new Map()
  let index, probes=0
  try {
    globalThis.performance={now:()=>elapsed}
    globalThis.window={
      setTimeout(fn,ms){assert(ms>0 && ms<=2147483647);timers.set(fn,ms);return fn},
      clearTimeout(fn){timers.delete(fn)},
      addEventListener(k,listener){assert.equal(k,'pageshow');listeners.add(listener)},
      removeEventListener(k,listener){assert.equal(k,'pageshow');listeners.delete(listener)},
    }
    globalThis.document={
      visibilityState:'visible',
      addEventListener(k,listener){assert.equal(k,'visibilitychange');visibility.add(listener)},
      removeEventListener(k,listener){assert.equal(k,'visibilitychange');visibility.delete(listener)},
    }
    const transition=value=>{
      globalThis.document.visibilityState=value
      for(const f of visibility)f()
    }
    globalThis.fetch=async(path,opts)=>{
      if (closeRace && opts.method==='POST') {
        assert.equal(path,route)
        throw Error('dismiss post unavailable')
      }
      assert.equal(opts.method,'GET')
      assert.equal(opts.cache,'no-store')
      assert.equal(path,route+(name==='PricingSavedCheckout'?'?surface=pricing':''))
      ++probes
      if (state==='failed' && probes===2) throw Error('offline')
      const result=await get(path)
      if (state==='late') {
        result.body.quoteLifetimeMs=2000
        elapsed=3000
      }
      if (state==='long_recovery') result.body.quoteLifetimeMs=30*86400000
      return {ok:true,json:async()=>result.body}
    }
    const react={...React,
      useRef(v){return slots[index++]??={current:v}},
      useState(v){
        const i=index++
        if(!(i in slots))slots[i]=v
        return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value}]
      },
      useEffect(f,deps){
        const i=index++
        if(!/pricing_saved_checkout_viewed|checkout_resume_banner_viewed|onSavedCheckoutRestore|fetch\('\/api\/stripe\/checkout\/resume/.test(String(f)))return
        const prev=effects.get(i)
        if(prev && deps.every((v,k)=>Object.is(v,prev.deps[k])))return
        prev?.stop?.()
        effects.set(i,{deps,stop:f()})
      },
    }
    const read=loader({
      react,'@/components/Maestro2912':{useMensagem:(_,s)=>s===true,useTelaCoordenada:()=>false},'next/link':link,'next/navigation':{useSearchParams:()=>new URLSearchParams(),usePathname:()=>'/history'},
      '@/lib/analytics':{trackEvent:async k=>events.push(k)},
      '@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>({pending:null}),useStalledCheckout:()=>null},
      '@/components/InterfaceLanguage':{useUiCopy:()=>s=>s},
      '@/components/useCheckoutResumeFilm':{useCheckoutResumeFilm:()=>null},
      '@/lib/growth/checkoutResumeSession':{withCheckoutSession:(_,run)=>run()},
    })
    const Component=read('components/'+name).default
    const render=()=>{index=0;return Component({})}
    const settle=async()=>{await new Promise(done=>setImmediate(done));render()}
    const show=persisted=>{for(const f of listeners)f({persisted})}
    render()
    await settle()
    if (state==='late'||state==='long_recovery') {
      assert.equal(timers.size,0)
      if (state==='late') {
        assert.equal(slots[0],null)
        assert.equal(events.length,0)
      } else assert.equal(slots[0].destinationKind,'open_session')
      for(const {stop} of effects.values())stop?.()
      return
    }
    assert.equal(slots[0]?.destinationKind,'open_session')
    const original=slots[0].resumeUrl
    if (name==='CheckoutResumeBanner') { slots[1]='clear'; render() }
    if (closeRace) {
      slots[1]='clear'
      const view=render()
      const close=React.Children.toArray(view.props.children).find(c=>c.props?.['aria-label']==='Dismiss checkout reminder')
      assert(close)
      if (state==='different_after_close') session.metadata.billing='annual'
      show(true)
      render()
      close.props.onClick()
      await settle()
      assert.equal(probes,2)
      if (state==='different_after_close') {
        assert.equal(slots[0]?.billing,'annual')
        assert.notEqual(slots[0].resumeUrl,original)
      } else assert.equal(slots[0],null)
      assert.equal(events.filter(k=>k==='checkout_resume_banner_dismissed').length,1)
      assert(!events.some(k=>k.endsWith('_clicked')))
      for(const {stop} of effects.values())stop?.()
      assert.equal(timers.size,0)
      return
    }
    show(false)
    transition('visible')
    if(tab)transition('hidden')
    assert.equal(probes,1)
    if(state==='completed'){
      fallback='cs_test_000000000082'
      older={...session,id:fallback,metadata:{...session.metadata,billing:'annual'}}
      session.status='complete'
      session.payment_status='paid'
      session.url=null
    }
    if(state==='expired'||state==='auto-expired'){session.status='expired';session.expires_at=now-1;session.url=null}
    if(state==='subscribed')subscribed=true
    if(state==='other')account='somebody-else'
    if(state==='dismissed'){slots[0]=null;render()}
    if(state==='auto-expired'){
      assert.equal(timers.size,1,'one expiration check on the mounted card')
      const [[fire,ms]]=timers
      assert.equal(ms,3600000)
      fire()
      if(tab){
        assert.equal(slots[0]?.resumeUrl,original,'no network work while hidden')
        assert.equal(probes,1)
        transition('visible')
      }
      show(true) // Racing restores must not start two lookups.
    }
    else if(tab){transition('visible');transition('visible')}
    else {show(true);show(true)}
    assert.equal(slots[0],null)
    render()
    await settle()
    assert.equal(probes,state==='dismissed'?1:2)
    if(state==='expired'||state==='auto-expired'){
      assert.equal(slots[0]?.destinationKind,'internal_retry')
      assert.equal(timers.size,0,'a plan review is not a live quote')
      assert.equal(slots[0]?.firstChargeAmount,null)
      assert.notEqual(slots[0].resumeUrl,original)
      await blocked(original)
    }else if(state==='same'){
      assert.equal(slots[0]?.resumeUrl,original)
      assert.equal(events.filter(k=>k.endsWith('_viewed')).length,1)
    }else assert.equal(slots[0],null)
    assert(!events.some(k=>k.endsWith('_clicked')))
    for(const {stop} of effects.values())stop?.()
    assert.equal(listeners.size,0)
    assert.equal(visibility.size,0)
    assert.equal(timers.size,0)
  } finally {
    if(saved.document===undefined)delete globalThis.document
    else globalThis.document=saved.document
    if(saved.window===undefined)delete globalThis.window
    else globalThis.window=saved.window
    globalThis.fetch=saved.fetch
    globalThis.performance=saved.performance
  }
}
for(const name of ['PricingSavedCheckout','CheckoutResumeBanner']){
  for(const state of ['same','expired','subscribed','other','failed','dismissed','completed','auto-expired']){
    for(const tab of [true,false])await restoredCard(name,state,tab)
  }
}
console.log('32 offline tab, expiration and cache restoration cases passed.')
for(const name of ['PricingSavedCheckout','CheckoutResumeBanner']) {
  for(const state of ['late','long_recovery'])await restoredCard(name,state)
}
for(const state of ['closed_during_restore','different_after_close'])await restoredCard('CheckoutResumeBanner',state)
reset()
session.expires_at=now+2
const imminent=await shown()
assert.equal(imminent.quoteLifetimeMs,2000)
const earlierTime=now
try {
  auditSeconds=3
  await blocked(imminent.resumeUrl)
  now=earlierTime
  assert.equal((await get(route)).body.available,false)
} finally { auditSeconds=0; now=earlierTime }
console.log('8 delayed lookup, dismissal and long timer cases passed offline.')

// An expired annual checkout may still be the most recent abandoned row.
// A valid monthly session in this tab must win and its old annual CTA fail.
reset()
session.metadata.billing='annual'
const annualChoice=await shown()
const abandonedAnnual=session.id
reset()
cookie=session.id='cs_test_000000000055'
session.url=origin+'/hosted-monthly'
const monthlyChoice=await shown()
assert.notEqual(monthlyChoice.resumeUrl,annualChoice.resumeUrl)
fallback=abandonedAnnual
await blocked(annualChoice.resumeUrl)
const kept=await shown()
assert.equal(kept.billing,'monthly')
assert.equal(kept.resumeUrl,monthlyChoice.resumeUrl)
assert.equal((await get(monthlyChoice.resumeUrl)).url.href,session.url)
session.status='expired';session.expires_at=now-1;session.url=null
await blocked(monthlyChoice.resumeUrl)
const ended=await shown()
const next=(await get(ended.resumeUrl)).url
assert.equal(next.pathname,'/pricing')
assert.equal(next.searchParams.get('billing'),'monthly')
assert.equal(next.searchParams.get('tier'),'starter')
assert.equal(next.searchParams.get('checkout_resume'),'review')
console.log('Annual to monthly, older abandoned session and expired monthly review passed.')

// Two tabs, same owner. The latest cookie has finished at Stripe, but
// neither the profile nor the list of abandoned attempts has caught up.
for (const expired of [true,false]) {
  for(const payment_status of ['paid','unpaid','no_payment_required']) {
    reset(expired)
    session.metadata.billing='annual'
    const earlier=await shown()
    const annual=session
    reset()
    cookie=session.id='cs_test_000000000076'
    fallback=annual.id
    older=annual
    const monthly=await shown()
    session.status='complete'
    session.payment_status=payment_status
    session.url=null
    for (const surface of ['', '?surface=pricing','?surface=exit_question']) {
      const result=await get(route+surface)
      assert.equal(result.body.available,false,'offered an older checkout after completion')
      assert.equal(result.writes.length,0,'do not forget a completed checkout on refresh')
    }
    await billingOnly(earlier.resumeUrl)
    await billingOnly(monthly.resumeUrl)
  }
}
for (const state of ['unavailable','customer_unverified']) {
  reset(true)
  const old=await shown()
  older=session
  fallback=older.id
  cookie='cs_test_000000000077'
  session={...older,id:cookie,status:'open',url:origin+'/new',expires_at:now+3600}
  if (state==='unavailable') session.unavailable=true
  else session.customer='cus_test_unverified'
  const result=await get(route)
  assert.equal(result.body.available,false)
  assert.equal(result.writes.length,0)
  await billingOnly(old.resumeUrl)
}
// A missing session or a cookie belonging to a different account must
// not be able to suppress the actual owner's recoverable attempt.
for (const status of ['missing','foreign']) {
  reset(true)
  const old=await shown()
  older=session
  fallback=older.id
  cookie='cs_test_000000000077'
  session={...older,id:status==='missing'?'cs_test_000000000088':cookie,
    status:'complete',metadata:{...older.metadata,supabase_user_id:'other'}}
  assert.equal((await shown()).resumeUrl,old.resumeUrl)
}
console.log('Delayed webhook, stale link and valid fallback checks passed offline.')

// The latest monthly attempt happened on a different device. A browser
// cookie alone cannot identify it, and the profile still lists the old payer.
for(const device of ['abandoned','old_cookie']){
  for(const payment_status of ['paid','unpaid','no_payment_required']){
    reset(device==='abandoned')
    session.metadata.billing='annual'
    session.customer='cus_old'
    fallback=session.id
    if(device==='abandoned')cookie=undefined
    const original=await shown()
    older={...session,id:'cs_test_000000000095',customer:'cus_new',status:'complete',
      metadata:{...session.metadata,billing:'monthly'},url:null,payment_status}
    recent=[ownEvent(older.id),ownEvent(session.id)]
    assert.equal((await get(route+'?surface=pricing')).body.available,false,'missed recent completed checkout on another device')
    await billingOnly(original.resumeUrl)
  }
}
for(const state of ['expired','foreign','one_time','untrusted','repeated','missing','same','unconfirmed','partial','unavailable','open','overflow']){
  reset(true)
  fallback=session.id
  cookie=undefined
  session.customer='cus_old'
  const original=await shown()
  older={...session,id:'cs_test_000000000092',status:'complete'}
  recent=[ownEvent(older.id)]
  if(state==='expired') older.status='expired'
  if(state==='foreign') older.metadata={...older.metadata,supabase_user_id:'another'}
  if(state==='one_time') older.mode='payment'
  if(state==='untrusted') recent[0].id='not-minted-by-server'
  if(state==='repeated') recent=[ownEvent(session.id),ownEvent(session.id)]
  if(state==='missing') older=null
  if(state==='same') recent=[ownEvent(session.id)]
  if(state==='unconfirmed') recentFailure=true
  if(state==='partial') historyTail=true
  if(state==='unavailable') {older=null;session.unavailable=false;recent=[ownEvent('cs_test_000000000091')]}
  if(state==='open') older.status='open'
  if(state==='overflow') recent=Array.from({length:6},(_,i)=>ownEvent('cs_test_00000000008'+i))
  const block=['unconfirmed','partial','open','unavailable','overflow'].includes(state)
  assert.equal((await get(route)).body.available,!block,state)
  if(block) await billingOnly(original.resumeUrl)
  else assert.equal((await shown()).resumeUrl,original.resumeUrl)
}
for (const expired of [true,false]) for (const delta of [-1,0,1]) {
  reset(expired)
  session.created=now-30
  const original=await shown()
  older={...session,id:'cs_test_000000000092',status:'open',url:origin+'/other',expires_at:now+3600,created:session.created+delta}
  recent=[ownEvent(older.id),ownEvent(session.id)]
  assert.equal((await get(route)).body.available,!expired && delta<0,'resumed a checkout in the wrong order')
  if(expired||delta>=0) await billingOnly(original.resumeUrl)
  else assert.equal((await get(original.resumeUrl)).url.href,session.url)
}
console.log('24 cross-device, ordering and partial-history cases passed offline.')

// A previous purchase can have ended. Verify both Stripe customer and owner,
// not just the presence of a historical checkout or its initial payment.
for(const status of ['active','trialing','unpaid','incomplete','past_due','paused','canceled','incomplete_expired',
  'missing','wrong_owner','wrong_customer']) {
  reset()
  const current = await shown()
  older = {...session, id:'cs_test_000000000097', customer:'cus_previous', status:'complete',
    subscription:'sub_previous', payment_status:'paid', url:null}
  recent = [ownEvent(session.id),ownEvent(older.id)]
  if(status!=='missing') subscription = {id:older.subscription,
    customer:status==='wrong_customer'?'cus_unknown':older.customer,
    status:status.startsWith('wrong_')?'canceled':status,
    metadata:{supabase_user_id:status==='wrong_owner'?'different':owner}}
  if (status==='canceled'||status==='incomplete_expired') {
    assert.equal((await shown()).resumeUrl,current.resumeUrl)
    assert.equal((await get(current.resumeUrl)).url.href, session.url)
  } else {
    assert.equal((await get(route)).body.available,false)
    await billingOnly(current.resumeUrl)
  }
}
console.log('11 completed-session status, account and customer history checks passed offline.')

// A provider subscription may already exist while the app still displays a
// free account. The old tab must offer verification rather than an upgrade.
for (const status of ['active','trialing','incomplete','past_due','paused','unpaid','canceled','incomplete_expired']) {
  reset()
  const current = await shown()
  linked='sub_pending'
  subscription={id:linked,status,metadata:{supabase_user_id:owner}}
  if (status==='canceled' || status==='incomplete_expired') {
    assert.equal((await get(current.resumeUrl)).url.href,session.url)
  } else {
    assert.equal((await get(route)).body.available,false)
    await billingOnly(current.resumeUrl)
  }
}
console.log('8 linked-subscription and profile synchronization checks passed offline.')
