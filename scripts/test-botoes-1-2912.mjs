// Real receipt, observer and local tickets with isolated Stripe/Auth/storage boundaries.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const source = path => readFileSync(path, 'utf8')
const origin = 'https://kineo.invalid', actor = 'owner', sessionId = 'cs_live_12345678901234'
const memory = new Map(), tab = { getItem:k=>memory.get(k)??null, setItem:(k,v)=>memory.set(k,v), removeItem:k=>memory.delete(k) }
const account = { video_credits: 0, plan: 'basic', has_paid: true, stripe_subscription_id: 'sub_new' }
let delivered = false, timers = []
let grant=null
const db = { from:table=>table === 'events'?{ select(){
  const filters={}
  return {eq(k,v){filters[k]=v;return this},async maybeSingle(){
    assert.deepEqual(filters, {user_id:actor,name:'recarga_assinante_paid','metadata->>stripe_session_id':sessionId})
    return {data:grant}
  }}
}}:({select:()=>({eq:(key,value)=>({
  maybeSingle:async()=>({data:delivered && table==='stripe_events' && value==='checkout_fulfilled:'+sessionId ? {id:value} : null}),
  single:async()=>({ data:table==='profiles' && value===actor ? account : null }),
})})}) }
const load = createOfflineLoader({
  mocks: { '@supabase/supabase-js':{createClient:()=>db} },
  globals: { window:{location:{origin},sessionStorage:tab},sessionStorage:tab,crypto:{randomUUID},AbortController,
    setTimeout:(fn,ms)=>{timers.push({fn,ms});return fn},clearTimeout:()=>{} },
})
const {checkoutReceipt} = load('lib/growth/checkoutReceipt2912.ts')
const {checkoutForLongFilm,purchasedEditorHref} = load('lib/create/editorAttemptClient.ts')
const q = href => new URL(href, origin).searchParams
const link = '/api/stripe/checkout?tier=basic&billing=monthly'
const old = checkoutForLongFilm(link,actor,'Old title'), next = checkoutForLongFilm(link,actor,'Idea B')
assert.notEqual(old,next)
assert.equal(checkoutForLongFilm(link,null,'Title'),link)
assert.ok(!next.includes('Idea'))
tab.setItem('kineo:film60:v1',JSON.stringify({prompt:'Old title',at:Date.now()}))
const purchase = {id:sessionId, livemode:true, mode:'subscription', subscription:'sub_new', metadata:{supabase_user_id:actor},
  status:'complete',payment_status:'paid',success_url:origin+'/checkout/success?editor_attempt='+q(next).get('editor_attempt')}
const receipt = (patch={}) => checkoutReceipt({...purchase,...patch},sessionId,actor)
assert.equal(await receipt(), null, 'old plan alone cannot unlock')
delivered = true
for (const patch of [{status:'open'},{payment_status:'unpaid'},{livemode:false},{id:'other'},{mode:'setup'},{subscription:'sub_old'},{metadata:{}}]) {
  assert.equal(await receipt(patch),null)
}
assert.equal(await receipt({metadata:{supabase_user_id:'other'}}),'switch')
assert.equal((await receipt({metadata:{kineo_guest:'1'},customer:{metadata:{supabase_user_id:actor}}})).actor,actor)
assert.equal((await receipt({mode:'payment'})).mode,'payment')
const pack={mode:'payment',metadata:{supabase_user_id:actor,pack:'recarga_assinante_1111'}}
assert.equal(await receipt(pack),null)
grant={metadata:{credits:-1}}
assert.equal(await receipt(pack),null)
grant={metadata:{credits:350}}
assert.equal((await receipt(pack)).deposit,350)
const verified = await receipt()
assert.equal(verified.credits,0)
const params = new URLSearchParams({editor_attempt:verified.editor})
assert.equal(purchasedEditorHref(params,'other'),null)
const dest = purchasedEditorHref(params,actor)
assert.equal(load('lib/create/libraryFilmDraft.ts').takeLibraryFilmDraft(actor,q(dest).get('checkout_return')).text,'Idea B')
assert.equal((await receipt({success_url:origin+'/checkout/success'})).editor,'')
const {observeCheckoutPurchase} = load('lib/growth/observeCheckoutPurchase.ts')
for (const [status,expected] of [[401,'login'],[403,'switch'],[200,verified]]) {
  const seen=[]; timers=[]
  let body = { state:'pending',receipt:null }
  const stop = observeCheckoutPurchase({sessionId,targets:()=>({}),storage:()=>tab,onReceipt:r=>seen.push(r),
    fetch:async url=>({status,ok:status===200 && url.includes('receipt=1'),json:async()=>body})})
  await timers[0].fn()
  if(status===200) {
    assert.equal(seen.length,0)
    body={state:'verified',receipt:{...verified,sessionId:'wrong'}}
    await timers[1].fn()
    assert.equal(seen.length,0)
    body={state:'verified',receipt:verified}
    await timers[2].fn()
  }
  stop()
  await timers[3].fn()
  assert.deepEqual(seen,[expected])
}
const policy=load('lib/growth/checkoutCancelledRecovery.ts')
for(const resumeReason of ['already_subscribed','checkout_finished','profile_unavailable','billing_state_unavailable']) {
  assert.equal(policy.decideCheckoutCancelledPrimary({resolved:true,resumeReason}),'account')
}
assert.doesNotMatch(source('components/billing/CompraConfirmada.tsx'), /credits added|Payment received/i,'recarga=paid and a higher balance do not identify the deposit')
const page=source('app/checkout/success/page.tsx')
assert.match(source('app/checkout/cancelled/page.tsx'), /dismissed'[\s\S]*?fetch\('\/api\/stripe\/checkout\/resume\?surface=pricing'/)
assert.doesNotMatch(page,/router.push|FILM60_HANDOFF_KEY|CARD_ENTRY_DRAFT_KEY/)
assert.match(page,/href=\{destination\} replace/)
assert.match(page,/router.replace\(destination\)/)
assert.match(page,/data.actor !== actor/)
assert.match(page,/encodeURIComponent\(returnPath\)/)
assert.match(source('app/checkout/guest/page.tsx'),/trocarContaDoRecibo\(destinationRef.current/)
const path=load('lib/growth/guestCheckout.ts').guestSuccessDestination(new URLSearchParams({session_id:sessionId,redirect:'//other'}))
assert.equal(q(path).get('session_id'),sessionId)
assert.equal(q(path).get('redirect'),null)
assert.equal(load('lib/authRedirect.ts').resolveAuthRedirect(path),path)
console.log('PASS checkout: pending, changed owner, guest, exact session, delayed delivery, zero balance, verified navigation, old title')
