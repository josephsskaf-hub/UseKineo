import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import * as jsx from 'react/jsx-runtime'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { world, USER, VIDEO, OTHER, CAMPAIGN, read } from './test-support/upsell-filme15-harness-2610.mjs'

const route = 'app/api/stripe/checkout/resume/route.ts'
const banner = 'components/CheckoutResumeBanner.tsx'
const proof = 'lib/growth/checkoutResumeFilm.ts'
const hook = 'components/useCheckoutResumeFilm.ts'
const card = 'components/RenewalDeclinedBanner.tsx'
const notice = 'app/go/[token]/HandoffNotice.tsx'
const origin = 'https://example.invalid'
const base = process.argv.includes('--base')
const old = new Map()
if (base) for (const file of [route,banner,proof,hook,card,notice]) {
  old.set(file,execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'}))
}
const source = edits => (file, text) => old.get(file) ?? edits?.[file] ?? text
const tick = () => new Promise(resolve=>setImmediate(resolve))

// Real order validation, simulated Stripe, profile and session cookies.
async function checkout(tier, expired, edits) {
  const ctx = world()
  const order = await ctx.service.createFilmCompleteIntent(ctx.db,USER,VIDEO,'film_ready')
  const session = { id:'cs_test_000000000001', mode:'subscription', status:expired?'expired':'open', payment_status:'unpaid',
    amount_total:900, amount_subtotal:900, currency:'usd', url:origin+'/hosted', expires_at:Math.floor(Date.now()/1000)+(expired?-1:300),
    metadata:{supabase_user_id:USER,tier,billing:'monthly',intent_campaign:CAMPAIGN,...ctx.service.filmCompleteCheckoutMetadata(order)} }
  const db = { auth:{getUser:async()=>({data:{user:{id:USER}}})}, from:()=>({
    select(){return this},eq(){return this},gte(){return this},order(){return this},limit:()=>({data:[]}),single:()=>({data:{plan:'free'}}) }) }
  const response = out=>({...out,headers:new Headers(),cookies:{set(){}}})
  const {GET} = createOfflineLoader({source:source(edits),env:{STRIPE_SECRET_KEY:'offline',SUPABASE_SERVICE_ROLE_KEY:'offline',NEXT_PUBLIC_SUPABASE_URL:origin},mocks:{
    'next/server':{NextResponse:{json:body=>response({body}),redirect:url=>response({url:new URL(url)})}},
    '@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
    '@/lib/stripe':{stripe:{checkout:{sessions:{retrieve:async()=>session}}}},
    '@/lib/filmComplete/server':{...ctx.service,filmCompleteAdmin:()=>ctx.db},
    '@/lib/growth/trialBalanceBridge':{decideTrialFirstDelivery:()=>({eligible:false})}, '@/lib/reverseTrial':{trialUiState:()=>({})},'@/lib/engineLaunch':{},
  }})(route)
  const get = async (path='/api/stripe/checkout/resume')=>{
    const nextUrl = new URL(path,origin)
    return GET({url:nextUrl.href,nextUrl,cookies:{get:k=>k==='kineo_checkout_session'?{value:session.id}:undefined}})
  }
  return {session,order,get,row:ctx.tables.events.find(e=>e.id===order.id)}
}

function find(node, match) {
  if (Array.isArray(node)) return node.map(child=>find(child,match)).find(Boolean)
  if (node?.props) return match(node.props,node.type) ? node.props : find(node.props.children,match)
}
function screen(file, state, globals, edits) {
  const effects = [], refs = []
  let slot, ref
  const react = {
    useEffect:f=>effects.push(f), useRef:current=>refs[ref++] ??= {current},
    useState(initial) {
      const i = slot++
      if (!(i in state)) state[i] = initial
      return [state[i], v=>{ state[i] = typeof v === 'function' ? v(state[i]) : v }]
    },
  }
  const component = createOfflineLoader({source:source(edits), globals:{AbortController,...globals},mocks:{
    react,'react/jsx-runtime':jsx,'next/link':'a','next/navigation':{usePathname:()=>'/history'},
    '@/components/Maestro2912':{useMensagem:(_,v)=>v===true,useTelaCoordenada:()=>false},
    '@/lib/analytics':{trackEvent(){},trackClosedEvent(){}}, '@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>({pending:null}),useStalledCheckout:()=>null},
    './CheckoutResumeBanner.module.css':{},'./checkout/CheckoutTerms':{__esModule:true,default:'div',CheckoutText:'span'},'@/lib/growth/checkoutResumeSession':{},
    '@/lib/billing/renewalFailedEmail':{},'@/lib/billing/starterRescue':{},'@/components/siteNovo/palette':{},
  }})(file)
  return {effects,render(props) {
    slot = ref = effects.length = 0
    return (component.default ?? component.HandoffNotice)(props)
  }}
}

async function compare(edits, tier='starter', expired=false) {
  const {order,get} = await checkout(tier,expired,edits)
  const {body} = await get()
  assert.equal(body.available,true)
  const el = screen(banner,[body,'clear',null,false,0,'/history'],{},edits).render()
  const link = find(el,p=>p['aria-label']===(tier==='starter'?'Compare plans':'See smaller subscription plans'))
  const target = new URL(link.href,origin)
  assert.equal(target.searchParams.get('film_complete'),order.id,'comparison lost the order')
  assert.equal(target.searchParams.get('tier'),tier)
  assert.equal(target.searchParams.get('billing'),'monthly')
  assert.equal(target.hash,'#plans')
  assert.equal(target.pathname,'/pricing')
  assert.ok(!decodeURIComponent(link.href).includes(order.prompt))
  assert.equal(body.filmComplete.sourceVideoId,VIDEO)
  assert.ok(!JSON.stringify(body).includes(order.prompt))
}

async function closed(edits) {
  const {get,row,session} = await checkout('basic',false,edits)
  const {body} = await get()
  assert.equal(body.available,true)
  assert.equal(body.directUrl,null,'stalled checkout would bypass validation')
  assert.equal((await get(body.resumeUrl)).url.href,session.url)
  row.metadata.paid_session_id='cs_already_paid'
  assert.equal((await get()).body.available,false,'paid order offered again')
  assert.equal((await get(body.resumeUrl)).url.pathname,'/account','paid order reopened by older link')
}

async function preview(edits) {
  const offer = {available:true,resumeUrl:'/resume',tier:'starter',billing:'monthly',planName:'Starter',
    destinationKind:'open_session',currency:'usd',filmComplete:{id:USER,sourceVideoId:VIDEO}}
  const selected = {id:VIDEO,status:'completed',title:'The order',video_url:origin+'/ordered',created_at:'2026-12-25'}
  const other = {...selected,id:OTHER,title:'Wrong film',video_url:origin+'/other',created_at:'2026-12-29'}
  for (const videos of [[other,selected],[other]]) {
    const state=[offer,'clear',null,true,0,'/history']
    const page=screen(banner,state,{fetch:async path=>{
      assert.equal(path,'/api/videos')
      return {ok:true,json:async()=>({videos})}
    }},edits)
    page.render()
    const cleanup=page.effects[0]()
    await tick()
    const result=page.render()
    assert.equal(find(result,(_,tag)=>tag==='video')?.src,videos.includes(selected)?selected.video_url:undefined,'wrong order preview')
    assert.ok(!find(result,p=>typeof p.children==='string' && /next episode|latest film/.test(p.children)))
    for (const filmComplete of [undefined,{id:OTHER,sourceVideoId:OTHER}]) {
      state[0]={...offer,filmComplete}
      assert.equal(find(page.render(),(_,tag)=>tag==='video'),undefined,'previous preview leaked on order change')
    }
    cleanup?.()
  }
}

test('Compare plans / See smaller plans carry the checked order for open and expired sessions',async()=>{
  for (const tier of ['starter','basic']) for (const expired of [false,true]) await compare({},tier,expired)
})
test('A paid order stays closed on the banner, old link and stalled checkout',()=>closed())
test('The banner shows the ordered film or none, never the newest or previous one',()=>preview())
test('Update card shows a retryable timeout, browser restore stays silent',async()=>{
  for(const event of ['timeout','pageshow']) {
    const window = new EventTarget(), document = new EventTarget()
    let timeout,finish,signal
    window.setTimeout=(fn,ms)=>{assert.equal(ms,12000);timeout=fn}
    window.clearTimeout=()=>{}
    const page=screen(card,[true,'past_due',false],{window,document,fetch:(path,opts)=>{
      assert.equal(path,'/api/stripe/portal')
      signal=opts.signal
      return new Promise(resolve=>{finish=resolve})
    }})
    const render=()=>page.render({hasStripeSubscription:true,plan:'starter'})
    const button=()=>find(render(),(_,tag)=>tag==='button')
    const request=button().onClick()
    assert.equal(button().disabled,true)
    const cleanup=page.effects[0]()
    if (event==='timeout') timeout()
    else window.dispatchEvent(new Event('pageshow'))
    assert.equal(signal.aborted,true)
    assert.equal(button().disabled,false)
    assert.equal(Boolean(find(render(),p=>p.role==='alert')),event==='timeout','billing timeout must be visible')
    finish({ok:false,json:async()=>null})
    await request
    cleanup()
  }
})
test('Open the editor retries after interruption or browser return without putting the script in the URL',()=>{
  for(const reason of ['wait','pageshow','visibilitychange']) {
    const visits=[], storage=new Map()
    let now=1_800_000_000_000
    const window=Object.assign(new EventTarget(),{location:{replace:path=>visits.push(path)}})
    const document=Object.assign(new EventTarget(),{visibilityState:'visible'})
    const page=screen(notice,[],{window,document,Date:class extends Date {static now(){return now}},crypto:globalThis.crypto,
      sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}})
    const text='Unpublished script with an unexpected ending.'
    const el=page.render({token:'example',bot:true,owner:null,source:'assistant_link',campaign:'kineo_assistant_link',
      openedAt:now,draft:{text,duration:15,aspect:'9:16',engine:'seedance',language:'en',verbatim:true}})
    const submit=()=>find(el,(_,tag)=>tag==='form').onSubmit({preventDefault(){}})
    const cleanup=page.effects[0]()
    submit();submit()
    assert.equal(visits.length,1)
    if (reason==='wait') now+=4100
    else if (reason==='pageshow') window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}))
    else document.dispatchEvent(new Event('visibilitychange'))
    submit()
    assert.equal(visits.length,2,'interrupted editor navigation stayed locked')
    const url=new URL(visits[1],origin)
    assert.equal(url.pathname,'/create/film')
    assert.ok(!decodeURIComponent(url.href.replaceAll('+',' ')).includes(text))
    assert.ok([...storage].some(([key,value])=>key.endsWith(url.searchParams.get('draft')) && JSON.parse(value).draft.text===text))
    cleanup?.()
  }
})

if (!base) for (const [file,from,to,run,why] of [
  [banner,'film_complete: filmComplete.id',"film_complete: ''",compare,/comparison lost/],
  [route,'review || resolution.filmComplete ?','review ?',closed,/bypass validation/],
  [route,'!canCheckoutFilm(order, userId)','false',closed,/paid order offered again/],
  [proof,'row.id !== sourceVideoId','false',preview,/wrong order preview/],
  [hook,'proof.id === sourceVideoId','true',preview,/previous preview leaked/],
]) test('Mutant rejected: '+from,async()=>{
  const code=read(file)
  assert.ok(code.includes(from))
  await assert.rejects(run({[file]:code.replace(from,to)}),e=>e instanceof assert.AssertionError && why.test(e.message))
})
