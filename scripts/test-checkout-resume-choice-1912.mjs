// Run both GETs against the actual handler. Only transport, identity and
// eligibility are simulated. No SDK, network, database or real account.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origin = 'https://example.invalid'
const route = '/api/stripe/checkout/resume'
const owner = 'offline'
const key = 'offline-checkout-film-fixture'.repeat(2)
let now = 1810000000, account = owner, subscribed = false
let session, cookie, fallback
const response = data => ({...data,headers:new Headers(),cookies:{set(){}}})
const db = {
  auth:{getUser:async()=>({data:{user: account ? {id:account} : null}})},
  from(table) {
    assert.ok(['profiles','checkout_abandoned'].includes(table))
    return {
      select(){return this},eq(){return this},not(){return this},order(){return this},limit(){return this},
      single:async()=>({data:{is_pro:subscribed,plan:'free'}}),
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
    '@/lib/stripe':{stripe:{checkout:{sessions:{retrieve:async id=>{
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
  const states=[offer,'clear',false]
  const react={...React,useState:()=>[states.shift(),()=>{}],useRef:current=>({current}),useEffect(){}}
  const read=loader({
    react,'next/link':link,'next/navigation':{useSearchParams:()=>new URLSearchParams(search),usePathname:()=>'/history'},
    '@/lib/analytics':{},'@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>({pending:null}),useStalledCheckout:()=>null},
    '@/components/InterfaceLanguage':{useUiCopy:()=>s=>s},
    '@/components/useCheckoutResumeFilm':{useCheckoutResumeFilm:()=>null},'@/lib/growth/checkoutResumeSession':{},
  })
  return renderToStaticMarkup(read('components/'+name).default({}))
}
function reset(expired = false) {
  account=owner
  subscribed=false
  fallback=null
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
  await blocked(a.resumeUrl)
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
  assert.match(review,/See plans/)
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
