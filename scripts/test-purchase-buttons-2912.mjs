// Offline only. Exercise the page, the authenticated resume route and the actual click handlers.
import assert from 'node:assert/strict'
import test from 'node:test'
import { world, USER, VIDEO, OTHER, CAMPAIGN, read, ts } from './test-support/upsell-filme15-harness-2610.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import runtime from '../docs/studio-na-moldura-1011/runtime.cjs'
const { React, loader, link } = runtime
const origin = 'https://example.invalid'
const tick = () => new Promise(resolve => setImmediate(resolve))
const checkout = { pending: null, error: null, setError(value) { checkout.error = value } }
const memory = new Map()
const localStorage = { setItem:(k,v)=>memory.set(k,v), getItem:k=>memory.get(k) ?? null, removeItem:k=>memory.delete(k) }
const timers = new Map(), visits = []
const window = Object.assign(new EventTarget(), { localStorage, location:{ assign:u=>visits.push(u) },
  setTimeout(fn, ms) { timers.set(ms,fn); return ms }, clearTimeout(ms) { timers.delete(ms) } })
const document = Object.assign(new EventTarget(), { visibilityState:'visible' })
Object.assign(globalThis, { window, document, localStorage, fetch:async()=>{throw Error('unexpected network')} })
function find(node, match) {
  if (Array.isArray(node)) return node.map(child=>find(child,match)).find(Boolean)
  if (node?.props) return match(node.props,node.type) ? node.props : find(node.props.children,match)
}
function screen(name, state = [], extra = {}, props = {}) {
  const effects = [], refs = []
  let slot, ref
  const react = { ...React, useEffect:f=>effects.push(f), useCallback:f=>f, useMemo:f=>f(),
    useRef:current=>refs[ref++] ??= {current},
    useState(initial) {
      const i = slot++
      if (!(i in state)) state[i] = initial
      return [state[i], v=>{ state[i] = typeof v === 'function' ? v(state[i]) : v }]
    } }
  const load = loader({
    react, 'next/link':link, 'next/navigation':{usePathname:()=>'/history',useSearchParams:()=>new URLSearchParams('intent='+state[0]?.intentId+'&cancelled=1')},
    '@/components/Maestro2912':{useMensagem:(_,v)=>v===true,useTelaCoordenada:()=>false},
    '@/lib/analytics':{trackEvent(){},trackClosedEvent(){}}, '@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>checkout,useStalledCheckout:()=>null},
    '@/components/pricing/StudioCheckoutPlanStep1012':{useStudioCheckoutPlanStep:()=>({panel:null})},
    '@/components/InterfaceLanguage':{useInterfaceLanguage:()=> 'en',useUiCopy:()=>s=>s,UiLabel:()=>null},
    '@/lib/credits/regraNaTela2701':{useRegraDaCompra:()=> 'filme'}, '@/lib/growth/useWelcome20Deadline':{useWelcome20OfferLive:()=>false},
    '@/components/growth/useSameFilmQuote':{useSameFilmQuote:()=>({remaining:()=>0, percentOff:0, january:false})}, '@/components/growth/ContinuacaoDoFilme':{useContinuacao:()=>({state:'none'})},
    '@/components/pricing/usePrimeiroMes': { useMetadeDeJaneiro: () => 0, usePlanPercent: regular => () => regular },
    '@/components/useCheckoutResumeFilm':{useCheckoutResumeFilm:()=>null}, '@/lib/growth/checkoutResumeSession':{withCheckoutSession:(_,fn)=>fn()},
    ...extra,
  })
  const component = load(name).default
  function render() {
    slot = ref = effects.length = 0
    const el = component(props)
    return typeof el?.type === 'function' ? el.type(el.props) : el?.props?.children?.type?.name === 'FilmCompleteContent' ? el.props.children.type() : el
  }
  return { render, effects, load }
}
async function saved(overrides) {
  const ctx = world(overrides)
  const order = await ctx.service.createFilmCompleteIntent(ctx.db,USER,VIDEO,'film_ready')
  const row = ctx.tables.events.find(e=>e.id===order.id)
  return { ctx, order, row, service:{...ctx.service,filmCompleteAdmin:()=>ctx.db} }
}
function pricing(service) {
  const load = loader({
    './PricingClient':()=>null, './ConteudoDosPlanos':()=>null, './RegrasDosPlanos':{}, '@/components/pricing/ExtrasDosPlanos':{},
    '@/components/seo/HouseVideoSchema':{}, '@/lib/characters':{characterLimitFor:()=>1}, '@/lib/serverEvents':{},
    '@/lib/credits/regraNaTelaServer2701':{}, '@/lib/siteNovoServer':{isSiteNovoExposedForEmail:()=>false},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:USER,email:'external@example.invalid'}}})}})},
    '@/lib/filmComplete/server':service, 'next/navigation':{redirect:href=>({redirect:href})},
  })
  return async searchParams=>{
    const entry = load('app/pricing/page').default({searchParams}).props.children
    const plans = await entry.type(entry.props)
    return plans?.type?.name === 'PlanosDoFilme' ? plans.type(plans.props) : plans
  }
}
function resume({order,service}) {
  const session = { id:'cs_test_000000000001', mode:'subscription',status:'expired',payment_status:'unpaid',
    amount_total:700,amount_subtotal:900,currency:'usd',expires_at:Math.floor(Date.now()/1000)-1,
    metadata:{supabase_user_id:USER,tier:'basic',billing:'monthly',intent_campaign:CAMPAIGN,...service.filmCompleteCheckoutMetadata(order)} }
  const db = { auth:{getUser:async()=>({data:{user:{id:USER}}})}, from:()=>({
    select(){return this},eq(){return this},gte(){return this},order(){return this},limit:()=>({data:[]}),single:()=>({data:{plan:'free'}}) }) }
  const response = out=>({...out,headers:new Headers(),cookies:{set(){}}})
  const {GET} = createOfflineLoader({env:{STRIPE_SECRET_KEY:'offline',SUPABASE_SERVICE_ROLE_KEY:'offline',NEXT_PUBLIC_SUPABASE_URL:origin},mocks:{
    'next/server':{NextResponse:{json:body=>response({body}),redirect:url=>response({url:new URL(url)})}},
    '@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
    '@/lib/stripe':{stripe:{checkout:{sessions:{retrieve:async()=>session}}}},'@/lib/filmComplete/server':service,
    '@/lib/growth/trialBalanceBridge':{decideTrialFirstDelivery:()=>({eligible:false})}, '@/lib/reverseTrial':{trialUiState:()=>({})},'@/lib/engineLaunch':{},
  }})('app/api/stripe/checkout/resume/route.ts')
  const get = async (path='/api/stripe/checkout/resume')=>{
    const nextUrl = new URL(path,origin)
    return GET({url:nextUrl.href,nextUrl,cookies:{get:k=>k==='kineo_checkout_session'?{value:session.id}:undefined}})
  }
  return {session,get}
}

test('1 View plans passes the saved order to ordinary accounts',async()=>{
  const {order,service} = await saved()
  const page = screen('app/film-complete/page',[{state:'awaiting_payment',intentId:order.id,actor:USER,sourceVideoId:VIDEO}])
  const url = new URL(find(page.render(),p=>p['data-kineo']==='film-volta-planos').href,origin)
  assert.equal(url.searchParams.get('film_complete'),order.id)
  assert.equal((await pricing(service)(Object.fromEntries(url.searchParams))).props.pedidoDoFilme,order.id)
})
test('2 Review plan retains the authenticated session order and cycle',async()=>{
  const data = await saved(), {get} = resume(data)
  const {body} = await get()
  assert.equal(body.destinationKind,'internal_retry')
  const {url} = await get(body.resumeUrl)
  assert.equal(url.searchParams.get('film_complete'),data.order.id)
  assert.equal(url.searchParams.get('tier'),'basic')
  assert.equal(url.searchParams.get('billing'),'monthly')
  assert.equal((await pricing(data.service)(Object.fromEntries(url.searchParams))).props.pedidoDoFilme,data.order.id)
})
test('3 failed save stays next to the film, immediate retry double tap posts once',async()=>{
  const posts = []
  let ok = false
  globalThis.fetch = async()=>({ok,json:async()=>({url:'/api/stripe/checkout?tier=starter'})})
  const card = screen('components/FilmReadyFullVersionUpsell',[],{'@/lib/growth/checkoutSubmit1012':{submitCheckout1012:u=>!!posts.push(u)}},{videoId:VIDEO,actor:USER,umaOferta:true})
  const click = ()=>find(card.render(),p=>'data-cta-primario' in p).onClick({button:0,preventDefault(){}})
  click(); await tick()
  assert.deepEqual(visits,[])
  assert.ok(find(card.render(),p=>p.role==='alert'))
  ok = true
  click(); click(); await tick()
  assert.equal(posts.length,1)
  assert.equal(find(card.render(),p=>p.role==='alert'),undefined)
})
test('4 Update card unlocks on history, visible tab and timeout',async()=>{
  globalThis.fetch = async()=>({ok:true,json:async()=>({url:origin+'/portal'})})
  const card = screen('components/RenewalDeclinedBanner',[true,'past_due',false],{},{hasStripeSubscription:true,plan:'starter'})
  const button = ()=>find(card.render(),(_,type)=>type==='button')
  for(const event of ['pageshow','visibilitychange','timeout']) {
    await button().onClick()
    assert.equal(button().disabled,true)
    const cleanups = card.effects.map(f=>f()).filter(Boolean)
    if(event==='timeout') timers.get(12000)()
    else (event==='pageshow'?window:document).dispatchEvent(new Event(event))
    assert.equal(button().disabled,false,event)
    cleanups.forEach(f=>f())
  }
})

test('1 + 3 real browser form posts once on two taps, retaining the order and credit rule',async()=>{
  const {ctx,order} = await saved()
  const submitted = [], requests = []
  const browser = Object.assign(new EventTarget(), {
    location:new URL('/pricing',origin),setTimeout:()=>1,clearTimeout(){},
  })
  const load = createOfflineLoader({globals:{
    window:browser, AbortController, navigator:{}, document:{
      documentElement:{dataset:{creditRule:'segundo'}},body:{append(){}},
      createElement:tag=>tag==='input'?{}:{append(input){this.input=input},remove(){},submit(){
        submitted.push([this.method,this.action,this.input.name,this.input.value])
      }},
    },
    fetch:async(url,options)=>{requests.push(options.method);return {ok:true}},
  }})
  const {submitCheckout1012} = load('lib/growth/checkoutSubmit1012.ts')
  const {portaPlanCheckout} = ctx.load('lib/growth/portaCheckout2912.ts')
  const href = portaPlanCheckout(order.id,'basic','monthly','en')
  assert.ok(submitCheckout1012(href))
  assert.ok(submitCheckout1012(href))
  await tick()
  assert.deepEqual(requests,['HEAD'])
  assert.deepEqual(submitted,[['post',origin+href+'&cr=segundo','checkout_confirm','1']])
  const code = read('app/api/stripe/checkout/route.ts')
  assert.match(code,/const quote = await checkoutPlanQuote\(req, priorBrazilianCardFailure\)\s+return checkoutReadResponse\(req, quote, reason\)/)
  assert.match(code,/export async function GET\(req: NextRequest\) \{\s+if \(CHECKOUT_POST_IGUAL_1012\) return readConfirmation\(req\)\s+return startCheckout\(req\)\s+\}/)
})

test('3 error and automatic completion notice cover the whole language catalogue',()=>{
  const load = createOfflineLoader()
  const {filmSaveError} = load('lib/growth/filmSaveError.ts')
  const {portaPlanNotice} = load('lib/growth/portaCheckout2912.ts')
  const languages = load('lib/ui/interfaceLanguage.ts').INTERFACE_LANGUAGE_OPTIONS.map(l=>l.code)
  for(const copy of [lang=>filmSaveError[lang],portaPlanNotice]) {
    assert.equal(new Set(languages.map(copy)).size,16)
    assert.ok(languages.every(lang=>copy(lang)?.length>10))
  }
})

test('4 a late portal reply cannot navigate after the timeout',async()=>{
  const start = visits.length
  let finish
  globalThis.fetch = async path=>path==='/api/stripe/portal'
    ? new Promise(resolve=>{finish=resolve}) : {ok:false}
  const card = screen('components/RenewalDeclinedBanner',[true,'past_due',false],{},{hasStripeSubscription:true,plan:'starter'})
  const click = ()=>find(card.render(),(_,type)=>type==='button').onClick()
  const pending = click()
  card.render()
  const dispose = card.effects.map(f=>f()).filter(Boolean)
  document.visibilityState='hidden'
  document.dispatchEvent(new Event('visibilitychange'))
  assert.ok(find(card.render(),(_,type)=>type==='button').disabled)
  timers.get(12000)()
  finish({ok:true,json:async()=>({url:origin+'/late'})})
  await pending
  assert.equal(visits.length,start)
  dispose.forEach(f=>f())
  document.visibilityState='visible'
})

test('11 only acknowledged dismissals clear the local backup',async()=>{
  const offer = {available:true,dismissalKey:'c'.repeat(64),resumeUrl:'/resume',tier:'basic',billing:'monthly',destinationKind:'internal_retry',currency:'usd',planName:'Creator'}
  for(const reply of [null,{ok:false,status:503},{ok:true,json:async()=>({ok:false})},{ok:true,json:async()=>({ok:true})}]) {
    memory.clear()
    globalThis.fetch=async()=>{ if(!reply) throw Error('offline'); return reply }
    const page=screen('components/CheckoutResumeBanner',[offer,'clear',false,0,'/history'])
    find(page.render(),p=>p['aria-label']==='Dismiss checkout reminder').onClick()
    assert.equal(memory.size,1)
    await tick()
    assert.equal(memory.size,reply?.ok && (await reply.json()).ok ? 0 : 1)
  }
})
test('10 Close clears the purchase error and hides the trial line',()=>{
  checkout.error = 'Payment failed'
  const trial = screen('components/TrialDowngradeModal',[true,true],{},{userKey:USER,actor:USER})
  find(trial.render(),p=>p['aria-label']==='Keep creating on the free plan').onClick()
  assert.equal(checkout.error,null)
  assert.equal(trial.render(),null)
})
test('11 failed dismissal survives reload for this purchase only',async()=>{
  const offer = {available:true,resumeUrl:'/api/stripe/checkout/resume?go=1&choice='+'a'.repeat(64),tier:'starter',billing:'monthly',destinationKind:'internal_retry',currency:'usd',planName:'Starter'}
  const banner = value=>screen('components/CheckoutResumeBanner',[value,'clear',false,0,'/history'])
  let current = offer
  globalThis.fetch = async(_,init)=>init.method==='POST'?{ok:false,status:401}:{ok:true,json:async()=>current}
  find(banner(offer).render(),p=>p['aria-label']==='Dismiss checkout reminder').onClick()
  await tick()
  async function reload() {
    const page = banner(null)
    page.render()
    page.effects.find(fn=>String(fn).includes('withCheckoutSession'))()
    await tick()
    return page.render()
  }
  assert.ok(!await reload(),'dismissed purchase came back')
  current = {...offer,resumeUrl:offer.resumeUrl.replace(/a{64}/,'b'.repeat(64))}
  assert.ok(await reload())
})

// Execute the same guard and metadata assignment that the form handler uses.
// A redirect or a rejected request cannot have created a session.
function stripeGuard({service,ctx}) {
  const code = read('app/api/stripe/checkout/route.ts')
  const between = (a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)))
  const source = `async function check(req, tier, billing, intentCampaign) {
    const wantsTrial = false, intro = false, doorFilm = null, checkoutMetadata = {}
    const sessionParams = {metadata:{}, subscription_data:{metadata:{}}}
    ${between('let filmCompleteIntent:', 'const profileLookup =')}
    ${between('if (filmCompleteIntent) {','// #481')}
    ${between('async function checkFilmBeforeIssue(', 'let session: Stripe.Checkout.Session')}
    return sessionParams
  }`
  const scope = {...service,...ctx.load('lib/growth/filmComplete.ts'),user:{id:USER},
    appUrl:origin,NextResponse:{redirect:()=>null},jsonError:()=>null}
  const js = ts.transpileModule(source,{compilerOptions:{target:9}}).outputText
  const fn = new Function(...Object.keys(scope),js+';return check')(...Object.values(scope))
  return href=>{
    const nextUrl = new URL(href,origin), p = nextUrl.searchParams
    return fn({nextUrl},p.get('tier'),p.get('billing'),p.get('intent_campaign'))
  }
}

test('1 + 2 POST destinations attach the order to both receipts and start the same film once',async()=>{
  for (const tier of ['starter','basic']) {
    const data = await saved(), {ctx,order,service} = data
    const {get,session} = resume(data)
    session.metadata.tier = tier
    const {url} = await get((await get()).body.resumeUrl)
    const page = await pricing(service)(Object.fromEntries(url.searchParams))
    assert.equal(page.props.purchaseEntry,tier)
    const {portaPlanCheckout} = ctx.load('lib/growth/portaCheckout2912.ts')
    const destination = portaPlanCheckout(page.props.pedidoDoFilme,tier,'monthly','en')
    const params = await stripeGuard(data)(destination)
    assert.deepEqual(params.metadata,service.filmCompleteCheckoutMetadata(order))
    assert.deepEqual(params.subscription_data.metadata,params.metadata)
    assert.equal(params.success_url,origin+'/film-complete?intent='+order.id+'&session_id={CHECKOUT_SESSION_ID}')
    assert.equal(params.cancel_url,origin+'/film-complete?intent='+order.id+'&cancelled=1')
    ctx.pay()
    ctx.tables.profiles[0].plan = tier
    const paid = {...session,id:'cs_test_paid',status:'complete',payment_status:'paid',metadata:{
      supabase_user_id:USER,tier,billing:'monthly',intent_campaign:CAMPAIGN,...params.metadata}}
    for(let i=0;i<2;i++) await service.settleFilmComplete(ctx.db,paid,origin,ctx.now,ctx.io)
    const jobs = ctx.requests.filter(r=>r.url.endsWith('generate-video-cinematic'))
    assert.equal(jobs.length,1)
    assert.equal(jobs[0].body.generationId,order.generationId)
    assert.equal(jobs[0].body.duration,35)
    assert.equal(await stripeGuard(data)(destination),null)
  }
})

test('1 + 2 reject an unowned row, invalid timestamp, explicit expiry and delivered order',async()=>{
  const data = await saved(), {ctx,row,order,service} = data
  const page = pricing(service), check = stripeGuard(data)
  const href = ctx.load('lib/growth/portaCheckout2912.ts').portaPlanCheckout(order.id,'starter','monthly','en')
  const original = structuredClone(row)
  for(const invalidate of [
    r=>r.user_id=OTHER, r=>r.metadata.state='completed', r=>r.metadata.state='processing',
    r=>r.metadata.created_at='bad',r=>r.metadata.created_at=new Date(Date.now()+86400000).toISOString(),
    r=>r.metadata.expires_at=new Date(Date.now()-1).toISOString(),r=>r.metadata.paid_at=new Date().toISOString(),
  ]) {
    Object.assign(row,structuredClone(original))
    const {get,session} = resume(data)
    session.status='open'; session.url=origin+'/hosted'; session.expires_at+=3600
    const {body}=await get()
    assert.equal((await get(body.resumeUrl)).url.href,session.url)
    invalidate(row)
    assert.equal((await get()).body.available,false)
    assert.equal((await get(body.resumeUrl)).url.pathname,'/account')
    assert.ok((await page({film_complete:order.id})).redirect)
    assert.equal(await check(href),null)
  }
})

test('1 + 2 an order saved long ago can still be paid from the card, the plans and checkout',async()=>{
  const data = await saved(), {ctx,row,order,service} = data
  row.metadata.created_at = new Date(Date.now()-200*86400000).toISOString()
  assert.equal(service.canCheckoutFilm(await service.loadFilmCompleteIntent(ctx.db,USER,order.id),USER),true)
  assert.equal((await pricing(service)({film_complete:order.id})).props?.pedidoDoFilme,order.id)
  const href = ctx.load('lib/growth/portaCheckout2912.ts').portaPlanCheckout(order.id,'starter','monthly','en')
  assert.equal((await stripeGuard(data)(href))?.metadata.film_complete_id,order.id)
  row.metadata.created_at = new Date(Date.now()+60000).toISOString() // another server's clock slightly ahead
  assert.equal(service.canCheckoutFilm(await service.loadFilmCompleteIntent(ctx.db,USER,order.id),USER),true)
})

test('1 + 2 payment arrives in a different tab while preparing the checkout',async()=>{
  const data = await saved(), {ctx,order,service} = data
  const href = ctx.load('lib/growth/portaCheckout2912.ts').portaPlanCheckout(order.id,'starter','monthly','en')
  let reads = 0
  service.loadFilmCompleteIntent = async()=>++reads===1 ? order : {...order,metadata:{...order.metadata,paid_session_id:'cs_paid'}}
  assert.equal(await stripeGuard(data)(href),null)
  assert.equal(reads,2)
})

test('1 + 2 kill owner, expiry and paid mutants independently at pricing, resume and checkout',async()=>{
  const file = 'lib/filmComplete/server.ts'
  const original = read(file)
  for(const [guard,mutation,corrupt] of [
    ['intent.userId !== userId ||','',o=>o.userId=OTHER],
    ['now < Date.parse(text(m.expires_at))','true',o=>o.metadata.expires_at=new Date(Date.now()-1).toISOString()],
    ['m.paid_session_id != null ||','',o=>o.metadata.paid_session_id='cs_already_paid'],
  ]) {
    const changed = original.replace(guard,mutation)
    assert.notEqual(changed,original)
    for(const mutant of [false,true]) {
      const data = await saved(mutant ? {[file]:changed} : {})
      const {ctx,order,service} = data
      // Inject a bad read beyond the database filters to isolate each guard.
      corrupt(order)
      service.loadFilmCompleteIntent = async()=>order
      const plan = await pricing(service)({film_complete:order.id})
      const res = await resume(data).get()
      const dest = ctx.load('lib/growth/portaCheckout2912.ts').portaPlanCheckout(order.id,'basic','monthly','en')
      const purchase = await stripeGuard(data)(dest)
      assert.deepEqual([!!plan.props?.pedidoDoFilme,res.body.available,!!purchase?.metadata.film_complete_id],
        [mutant,mutant,mutant],guard)
    }
  }
})
