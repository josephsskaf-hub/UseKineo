// Offline. Run with --base to exercise the original handlers at ec728ec11.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { CAMPAIGN, USER, VIDEO, read, ts, world } from './test-support/upsell-filme15-harness-2610.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const stripe = 'app/api/stripe/checkout/route.ts'
const gate = 'lib/growth/checkoutGatePlan0312.ts'
const card = 'app/api/film-complete/checkout/route.ts'
const client = 'lib/growth/openFilmCheckout2312.ts'
const plans = 'app/pricing/page.tsx'
const result = 'app/film-complete/page.tsx'
const origin = 'https://example.invalid'
const baseline = process.argv.includes('--base')
const files = Object.fromEntries([stripe, card, client, plans, result, gate].map(path => [path,
  baseline ? execFileSync('git', ['show', 'ec728ec11:' + path], {encoding:'utf8'}).replaceAll('\r','') : read(path)]))
const pure = createOfflineLoader()
const setup = pure('lib/growth/checkoutSetupFailureReturn.ts')
const order = world().service.filmCompleteId(USER, VIDEO)
const between = (source, start, end) => {
  const i = source.indexOf(start), j = source.indexOf(end, i)
  assert.ok(i >= 0 && j > i, start)
  return source.slice(i,j)
}
function execute(source, scope) {
  const js = ts.transpileModule(source, {compilerOptions:{module:1, target:9, jsx:4}}).outputText
  return new Function(...Object.keys(scope), js + ';return run')(...Object.values(scope))
}

// Execute the actual error redirect and checkout-retry parser, including the
// second exception handler outside the Stripe session builder.
async function sessionError(f) {
  const code = f[stripe]
  const helper = code.includes('function filmCheckoutReturn(')
    ? between(code, 'function filmCheckoutReturn(', 'async function buildAndRedirect(') : ''
  const handler = between(code, 'async function redirectError(msg: string)', 'async function jsonError(')
  const outer = code.slice(code.lastIndexOf('const appUrl = req.nextUrl.origin'),code.lastIndexOf('\n  }'))
  const run = execute(`${helper}
    async function run(req, unexpected) {
      const appUrl = req.nextUrl.origin
      ${handler}
      if (unexpected) { ${outer} }
      return redirectError("Payment session failed: PRIVATE_TEXT")
    }`, {
    ...setup,...pure('lib/growth/filmComplete.ts'), NextResponse:{redirect:u=>new URL(u)},
    recordCheckoutEvent:async()=>{},failureUserId:USER,failureContext:{},checkoutFailureReason:()=>'',browserSessionId:null,
    intentCampaignParam:'&intent_campaign='+CAMPAIGN,destination:'/api/stripe/checkout?topic=PRIVATE_TEXT',
  })
  for (const tier of ['basic','starter']) for (const unexpected of [false,true]) {
    const href = pure('lib/growth/portaCheckout2912.ts').portaPlanCheckout(order,tier,'monthly','en')
    const to = await run({nextUrl:new URL(href+'&topic=PRIVATE_TEXT',origin)},unexpected)
    assert.equal(to.pathname,'/pricing')
    assert.equal(to.searchParams.get('film_complete'),order)
    assert.equal(to.searchParams.get('tier'),tier)
    assert.equal(to.searchParams.get('billing'),'monthly')
    assert.equal(to.searchParams.get('intent_campaign'),CAMPAIGN)
    assert.ok(to.searchParams.get('checkout_error'))
    assert.doesNotMatch(to.href,/PRIVATE_TEXT/)
    assert.equal(setup.readCheckoutSetupFailureFromSearch(to.search)?.destination,href)
  }
}

async function expiredLogin(f) {
  const ctx = world(f[card] === read(card) ? {} : {[card]:f[card]})
  const { GET } = ctx.load(card)
  ctx.user = null
  const href = '/api/film-complete/checkout?v='+VIDEO+'&surface=film_ready&door=2912&ui_lang=en&plan=creator'
  const headers = {accept:'text/html','sec-fetch-mode':'navigate'}
  const auth = await GET(ctx.request(origin+href+'&topic=PRIVATE_TEXT&respond=json',undefined,headers))
  assert.equal(auth.status,401)
  const {url} = await auth.json()
  assert.equal(new URL(url,origin).pathname,'/login')
  assert.doesNotMatch(url,/PRIVATE_TEXT|respond/)
  const back = new URL(new URL(url,origin).searchParams.get('redirect'),origin)
  assert.equal(back.pathname,'/api/film-complete/checkout')
  const plain = await GET(ctx.request(origin+href))
  assert.equal(plain.status,307)
  assert.equal(plain.headers.get('location'),origin+url)
  const visits = []
  const {openFilmCheckout} = createOfflineLoader({
    source:(path,s)=>path===client?f[client]:s,
    mocks:{'@/lib/growth/checkoutSubmit1012':{submitCheckout1012:()=>assert.fail('unexpected payment')}},
    globals:{AbortController, window:{location:{assign:u=>visits.push(u)},setTimeout:()=>1,clearTimeout(){}},
      fetch:path=>GET(ctx.request(origin+path))},
  })(client)
  await openFilmCheckout(href)
  assert.deepEqual(visits,[url])
  ctx.user = {id:USER}
  const resumed = await GET(ctx.request(back.href))
  const checkout = new URL(resumed.headers.get('location'))
  assert.equal(checkout.pathname,'/api/stripe/checkout')
  assert.equal(checkout.searchParams.get('tier'),'basic')
  assert.equal(checkout.searchParams.get('film_complete'),order)
  ctx.tables.events.find(r=>r.id===order).metadata.paid_session_id = 'cs_paid'
  const paid = await GET(ctx.request(back.href))
  assert.equal(paid.headers.get('location'),origin+'/film-complete?intent='+order)
}

async function filmGate(f) {
  const ctx = world(), {GET} = ctx.load(card)
  const load = createOfflineLoader({globals:{Headers,Response,crypto,btoa},source:(path,s)=>path===gate?f[path]:s})
  const {checkoutReadResponse} = load('lib/growth/checkoutRead1012.ts')
  for (const query of ['v='+VIDEO+'&surface=email','intent='+order]) {
    const response = await GET(ctx.request(origin+'/api/film-complete/checkout?'+query))
    const url = response.headers.get('location')
    assert.equal(new URL(url).searchParams.get('film_complete'),order)
    const html = async logged => checkoutReadResponse({method:'GET',url,cookies:{get:name=>logged && name.startsWith('sb-') ? {value:'fixture'} : undefined}}).text()
    const page = await html(true)
    assert.equal(page,await html(false))
    assert.doesNotMatch(page,/New to Kineo|created after payment/)
    assert.match(page,/<form [^>]*method="post"/)
    assert.match(page,/name="checkout_confirm" value="1"/)
    assert.doesNotMatch(page,/\.submit\(/)
  }
}
async function reread(f) {
  const ctx = world()
  const saved = await ctx.service.createFilmCompleteIntent(ctx.db,USER,VIDEO,'film_ready')
  const service = {...ctx.service,filmCompleteAdmin:()=>ctx.db}
  const redirect = href=>href
  const run = execute(between(f[plans],'async function PlanosDoFilme(', 'async function ViewerPlanEntry(')
    .replace('PlanosDoFilme(', 'run('), {redirect, cloneElement:(_,props)=>props,require:name=>name==='next/navigation'?{redirect}:service})
  const page = ()=>run({userId:USER,pedido:order,pagina:{}})
  assert.equal((await page()).pedidoDoFilme,order)
  service.loadFilmCompleteIntent = async()=>({...saved,metadata:{...saved.metadata,paid_session_id:'cs_paid'}})
  assert.equal(await page(),'/film-complete?intent='+order)
  for (const load of [async()=>null,async()=>{throw Error('read unavailable')}]) {
    service.loadFilmCompleteIntent=load
    assert.equal(await page(),'/film-complete?intent='+order+'&cancelled=1')
  }
}

function statusPage(f) {
  const code = between(f[result], 'const rawIntent =', 'const language =')
  const saved = between(f[result], 'const saved =', 'const creating =')
  const run = execute(`function run(params, state) { ${code} ${saved} return saved }`,{UUID:pure('lib/growth/filmComplete.ts').FILM_COMPLETE_UUID})
  for (const suffix of ['', '&cancelled=1', '&session_id=invalid']) {
    const query = new URLSearchParams('intent='+order+suffix)
    assert.equal(run(query,'awaiting_payment'),true)
    assert.equal(run(query,'processing'),false)
  }
  assert.equal(run(new URLSearchParams('intent='+order+'&session_id=cs_test_success'),'awaiting_payment'),false)
}

// A currency mismatch triggers a second creation. Payment may have arrived
// from a different tab while Stripe was repairing the customer.
async function paidDuringRepair(f) {
  const code = f[stripe]
  const helper = code.includes('async function checkFilmBeforeIssue(')
    ? between(code,'async function checkFilmBeforeIssue(', 'if (filmCompleteIntent) {') : ''
  const retry = between(code,'// Recompute from the final Customer', '} catch (retryErr)')
  let issued = 0
  const run = execute(`async function run() {
    ${helper}
    let session
    ${retry}
    return session
  }`,{ user:{id:USER}, filmCompleteIntent:{id:order},newCustomer:{id:'customer'},
    NextResponse:{redirect:href=>href},appUrl:origin,filmCompleteAdmin:()=>({}),
    loadFilmCompleteIntent:async()=>({metadata:{paid_session_id:'cs_paid'}}),
    canCheckoutFilm:world().service.canCheckoutFilm,createCheckoutSessionFor:async()=>++issued })
  const href = await run()
  assert.equal(issued,0)
  assert.equal(href,origin+'/film-complete?intent='+order)
}
async function delayedWebhook(f) {
  const ctx = world(), {db,service} = ctx
  const saved = await service.createFilmCompleteIntent(db,USER,VIDEO,'film_ready')
  const timers = new Map(), history = [], visits = []
  const fetch = async path => {
    visits.push(path)
    const row = await service.loadFilmCompleteIntent(db,USER,saved.id)
    const status = path.endsWith('/start') ? await service.startFilmComplete(db,row,origin,ctx.io) : await service.filmCompleteStatus(db,row)
    return Response.json(status)
  }
  const effect = between(f[result],'useEffect(() => {\n    setStatus(null)', 'const currentStatus =')
  const run = execute(`function run(intentId, cancelled, retry){ ${effect} }`,{
    useEffect:fn=>fn(), setStatus:value=>history.push(value?.state), setNeedsLogin:()=>{},setNetworkError:()=>{},
    STATES:new Set(['awaiting_payment','starting','processing','waiting_entitlement']),fetch,
    setTimeout:(fn,ms)=>{ timers.set(ms,fn); return ms },clearTimeout:ms=>timers.delete(ms),
  })
  run(saved.id,false,0)
  const flush = ()=>new Promise(resolve=>setImmediate(resolve))
  await flush()
  assert.equal(history.at(-1),'awaiting_payment')
  assert.equal(visits.length,1,'wait for the webhook without posting a start')
  assert.equal(ctx.requests.length,0)
  const receipt = {id:'cs_test_success',mode:'subscription',payment_status:'paid',amount_total:900,metadata:{
    ...service.filmCompleteCheckoutMetadata(saved),supabase_user_id:USER,tier:'starter',billing:'monthly',intent_campaign:CAMPAIGN}}
  ctx.pay()
  await service.settleFilmComplete(db,receipt,origin,ctx.now,ctx.io)
  assert.ok(timers.has(3000))
  timers.get(3000)()
  await flush()
  assert.ok(['processing','starting'].includes(history.at(-1)))
  assert.equal(ctx.requests.filter(r=>r.url.endsWith('/api/generate-video-cinematic')).length,1)
}
for (const check of [sessionError,expiredLogin,filmGate,reread,statusPage,paidDuringRepair,delayedWebhook]) test(check.name,()=>check(files))

if (!baseline) for (const [path,from,to,check] of [
  [stripe,'film_complete: id','film_complete: ""',sessionError],
  [stripe,"tier, billing: 'monthly', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: id","tier: 'starter', billing: 'monthly', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: id",sessionError],
  [stripe,"tier, billing: 'monthly', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: id","tier, billing: 'annual', intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: id",sessionError],
  [gate,"query.has('film_complete')",'false',filmGate],
  [card,'const direct = req.', 'const direct = !navigation && req.',expiredLogin],
  [card,'status: 401','status: 200',expiredLogin],
  [client,'response.status === 401','response.status === 403',expiredLogin],
  [plans,'&cancelled=1','',reread],
  [stripe,'if (!canCheckoutFilm(current, owner))','if (false)',paidDuringRepair],
]) test('mutant: '+path+' '+to, async()=>{
  const changed = files[path].replace(from,to)
  assert.notEqual(changed,files[path])
  await assert.rejects(async()=>check({...files,[path]:changed}),{name:'AssertionError'})
})
