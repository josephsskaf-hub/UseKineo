// Offline navigation contract. No SDK, network, real session or customer.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origin = 'https://kineo.invalid'
const values = new Map()
let now = 123456789
const tab = { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem:k=>values.delete(k),
  get length(){return values.size}, key:i=>Array.from(values.keys())[i] }
const load = createOfflineLoader({globals:{URL,URLSearchParams,window:{location:{origin},sessionStorage:tab},sessionStorage:tab,
  crypto:{randomUUID},Date:class extends Date {static now(){return now}}}})
const {editorPlansHref, editorCheckoutLink, purchasedEditorHref, refreshCartoonRetry} = load('lib/create/editorAttemptClient.ts')
const {linkEditorAttempt,editorParam} = load('lib/create/editorAttempt.ts')
const {rememberEditorCheckout} = load('lib/create/editorCheckoutReturn1112.ts')
const {saveCartoonReturn} = load('lib/kidsCartoon/cartoonReturnDraft.ts')
const {leaveFilmForLibrary,takeLibraryFilmDraft} = load('lib/create/libraryFilmDraft.ts')
const params = href => new URL(href,origin).searchParams
const owner='local-owner', wrong='another-owner'
const data = { character:'fynn', idea:'A red box', ideaId:null, language:'es', duration:35,
  script:'Synthetic script', caption:'Fynn', captions:false, stage:'review' }
const success = origin+'/checkout/success?success=true&session_id={CHECKOUT_SESSION_ID}'
const cancel = origin+'/checkout/cancelled?tier=basic&billing=monthly&intent_campaign=cartoon_series'
const checkout='/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=cartoon_series&promo=DEMO'
const source = (surface, draft) => {
  if(surface==='film') assert.ok(leaveFilmForLibrary(owner, {text:'Synthetic film',duration:35,language:'fr',aspect:'16:9',verbatim:true,engine:'seedance',dialogue:null},draft))
  if(surface==='cartoon') assert.equal(saveCartoonReturn(draft,owner,data),true)
  rememberEditorCheckout(surface,draft)
  return surface==='cartoon'?'/pricing?from=cartoon&draft='+draft:editorPlansHref('/pricing?from=menu#plans',owner,surface,draft)
}
let cases=0
for (const a of ['film','cartoon','clip']) for (const b of ['film','cartoon','clip']) {
  const draft=randomUUID(),next=randomUUID()
  const plans=source(a,draft)
  const u=editorCheckoutLink(checkout,owner,params(plans))
  const id=params(u).get(editorParam)
  assert.ok(id && id!==draft)
  assert.equal(params(u).get('promo'),'DEMO')
  assert.equal(params(u).get('intent_campaign'),'cartoon_series')
  assert.equal(editorCheckoutLink(checkout,wrong,params(plans)),checkout)
  const pair={success_url:success,cancel_url:cancel}
  linkEditorAttempt(params(u),'basic','monthly',origin,pair)
  assert.equal(pair.success_url,success+'&'+editorParam+'='+id)
  assert.equal(pair.cancel_url,cancel+'&'+editorParam+'='+id)
  assert.ok(![owner,draft,data.script].some(s=>JSON.stringify(pair).includes(s)))
  const nextHref=editorCheckoutLink(checkout,owner,params(source(b,next)))
  assert.notEqual(params(nextHref).get(editorParam),id)
  assert.equal(editorCheckoutLink(checkout,owner,params(plans)),u)
  for (const url of Object.values(pair)){
    const q=params(url)
    const href=purchasedEditorHref(q,owner)
    assert.ok(href?.startsWith('/create/'+a+'?') && href.includes(draft) && !href.includes(next))
    assert.equal(purchasedEditorHref(q,wrong),null)
    assert.equal(purchasedEditorHref(q,null),null)
    assert.equal(purchasedEditorHref(params(success),owner),null)
    for (const key of [editorParam,'m1_attempt','episode_return','pack','trial','clean_copy_video']){
      assert.equal(purchasedEditorHref(params(url+'&'+key+'='+id),owner),null)
    }
    for (const delta of [-1,45*60000]){
      now+=delta
      assert.equal(purchasedEditorHref(q,owner),null)
      now-=delta
    }
    cases++
  }
  for(const extra of ['&m1_attempt='+id,'&return=wm','&editor_attempt='+id,'&trial=1','&pack=credits','&film_complete=1']){
    const neg={success_url:success,cancel_url:cancel}
    linkEditorAttempt(params(u+extra),'basic','monthly',origin,neg)
    assert.deepEqual(neg,{success_url:success,cancel_url:cancel})
    assert.equal(editorCheckoutLink(checkout+extra,owner,params(plans)),checkout+extra)
  }
  for(const altered of [{cancel_url:cancel.replace('basic','pro')},{cancel_url:origin+'/studio/film-ready?draft=1'},
    {success_url:success+'&clean_copy_video='+draft},{success_url:success.replace('kineo.invalid','alternate.invalid')}]){
    const neg={success_url:success,cancel_url:cancel,...altered}
    const snapshot={...neg}
    linkEditorAttempt(params(u),'basic','monthly',origin,neg)
    assert.deepEqual(neg,snapshot)
  }
  assert.equal(editorCheckoutLink(checkout,owner,new URLSearchParams()),checkout)
  values.clear()
  assert.equal(purchasedEditorHref(params(pair.success_url),owner),null)
}
for (const surface of ['film','cartoon','clip']) {
  const draft=randomUUID(), plans=params(source(surface,draft))
  const ticket=editorCheckoutLink(checkout,owner,plans)
  now+=44*60000
  assert.equal(editorCheckoutLink(checkout,owner,plans),ticket)
  now+=2*60000
  assert.ok(purchasedEditorHref(params(ticket),owner)?.includes(draft))
  now+=43*60000
  assert.equal(purchasedEditorHref(params(ticket),owner),null)
  values.clear()
}
{
  const draft=randomUUID(),plans=params(source('film',draft))
  const link=editorCheckoutLink(checkout,owner,plans)
  assert.ok(purchasedEditorHref(params(link),owner))
  assert.equal(takeLibraryFilmDraft(owner,draft)?.text,'Synthetic film')
  assert.equal(purchasedEditorHref(params(link),owner),null,'Back has already consumed this receipt')
  assert.equal(editorCheckoutLink(checkout,owner,plans),checkout)
}
// A second checkout click may refresh only the matching, live tab ticket.
// Neither viewing the receipt nor retrying checkout may rewrite a user's draft.
for(const age of [0,100]){
  values.clear()
  const draft=randomUUID(), plans=params(source('cartoon',draft))
  now+=age*60000
  const link=editorCheckoutLink(checkout,owner,plans)
  const q=params(link)
  assert.ok(q.has(editorParam))
  const savedNow=()=>[...values].filter(([k])=>k.startsWith('kineo:cartoon:return:'))
  const original=savedNow()
  assert.equal(original.length,1)
  const snapshot=[...values]
  now+=10*60000
  refreshCartoonRetry(link,wrong)
  refreshCartoonRetry(link+'&'+editorParam+'='+q.get(editorParam),owner)
  assert.deepEqual([...values],snapshot)
  refreshCartoonRetry(link,owner)
  assert.deepEqual(savedNow(),original)
  const expiry=Math.min(120-age,55)
  now+=(expiry-10)*60000-1
  assert.ok(purchasedEditorHref(q,owner)?.includes(draft))
  now++
  assert.equal(purchasedEditorHref(q,owner),null)
  refreshCartoonRetry(link,owner)
  assert.equal(purchasedEditorHref(q,owner),null)
  assert.deepEqual(savedNow(),original)
}
const read = file=>readFileSync(file,'utf8')
const route=read('app/api/stripe/checkout/route.ts')
assert.ok(route.indexOf('linkEditorAttempt(req.')>route.indexOf('linkEpisodeAttempt(req.'))
assert.ok(route.indexOf('linkEditorAttempt(req.')<route.indexOf('const checkoutSignature ='))
for(const f of ['app/checkout/success/page.tsx','components/kidsCartoon/CartoonCheckoutBack.tsx']){
  assert.match(read(f),/purchasedEditorHref\(/)
  assert.doesNotMatch(read(f),/editorCheckoutHref\(\)/)
}
console.log(cases+' successful and cancelled A/B return pairs validated with account, expiry and mixed-flow controls')
