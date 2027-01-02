import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as jsx from 'react/jsx-runtime'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const policyFile = 'lib/growth/ofertaMesmoFilme0712.ts'
const componentFile = 'components/growth/SameFilmDownloadOffer.tsx'
const cardFile = 'components/growth/DownloadUpsell.tsx'
const generatorFile = 'app/(dashboard)/generate/GenerateClient.tsx'
const serverFile = 'app/(dashboard)/studio/create/page.tsx'
const downloadFile = 'lib/videoDownload.ts'
const checkoutFile = 'lib/checkoutTelemetry.ts'
const files = Object.fromEntries([policyFile, componentFile, cardFile, generatorFile, serverFile, downloadFile, checkoutFile].map(path => [path, read(path)]))
const cache = new Map()
function load(code, name, imports, globals = {}) {
  if (!cache.has(code)) cache.set(code, ts.transpileModule(code, { fileName: name, compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText)
  const exports = {}
  vm.runInNewContext(cache.get(code), { exports, URLSearchParams, AbortController, ...globals,
    require(id) { assert.ok(Object.hasOwn(imports, id), 'Unexpected test dependency: ' + id); return imports[id] },
  }, { filename: name })
  return exports
}
const fromProduct = createOfflineLoader()
const { INTERNAL_EXACT_EMAILS, contaDaCasaExata } = fromProduct('lib/internalAccounts.ts')
const { paisDaListaConfirmado } = fromProduct('lib/freeFilmPolicy.ts')
const releaseDeclaration = "export const OFERTA_MESMO_FILME_0712: SameFilmRelease = 'public'"
const canonical = fromProduct('lib/checkoutPricing.ts')
const billing = fromProduct('lib/billing/monthlyFirstMonthOffer.ts')
const fakePrice = { ...canonical, INDIVIDUAL_PLAN_NAMES: { starter:'Test plan' }, TIER_CREDITS:{ starter:73 },
  MONTHLY_REFUND_DAYS:11, getTierPrice:()=>1349, formatCheckoutMoney:()=> 'USD-fixture' }
const film='00000000-0000-4000-8000-000000000021'
const actor='fixture-owner'

function expression(src, name) {
  const found=src.match(new RegExp('  const '+name+' = ([\\s\\S]+?)\\n  (?:const |//)'))
  assert.ok(found, 'Missing product expression: '+name)
  return found[1]
}
function rules(s){
  const start=s[checkoutFile].indexOf('type LaunchProduct = ')
  const end=s[checkoutFile].indexOf('function formatProbeMoney',start)
  assert(start>=0&&end>start)
  const decision = s[checkoutFile].match(/const product = ([^\n]+)\n\s*launchProductRef\.current = product/)?.[1]
  assert.ok(decision, 'Mounted checkout recovery decision')
  const recovery = load(s[checkoutFile].slice(start,end)+'\nexport function recovery(surface, url) { return '+decision+' }',checkoutFile,{}).recovery
  const purchaseUrl='/api/stripe/checkout?tier=starter&billing=monthly&return=wm&video_id='+film
  assert.equal(recovery('same_film_download',purchaseUrl).eligible,false,'Film-specific return cannot resume an unrelated subscription')
  assert.equal(recovery('done_screen',purchaseUrl).eligible,true,'Existing subscriptions keep recovery even with a film parameter')
  const policy=load(s[policyFile],policyFile,{'@/lib/checkoutPricing':fakePrice, '@/lib/billing/planTerms':fromProduct('lib/billing/planTerms.ts'),
    '@/lib/credits/regraDoCredito2701':{creditosDoPlano:tier=>fakePrice.TIER_CREDITS[tier]}, // KINEO-CREDITO-POR-SEGUNDO-2612
    '@/lib/billing/monthlyFirstMonthOffer':billing, '@/lib/billing/annualWelcomeOffer':fromProduct('lib/billing/annualWelcomeOffer.ts'),
    '@/lib/settlementCurrency':fromProduct('lib/settlementCurrency.ts')})
  for(const mode of ['off','internal','public'])for(const internal of [false,true]){
    assert.equal(policy.sameFilmReleased(internal,mode),mode==='public'||(mode==='internal'&&internal),'Release audience')
  }
  const server=s[serverFile].match(/\.\.\.\((sameFilmReleased\([^\n]+?) \? \{ sameFilmOfferEnabled: true \} : \{\}\)/)
  assert.ok(server,'Server gate mounted')
  for (const [email, country, expected, reason] of [
    [INTERNAL_EXACT_EMAILS[0], 'US', true, 'Public release admits a house account'],
    ['customer@fixture.invalid', 'US', true, 'Public release admits an external account'],
    ['customer@fixture.invalid', 'IN', false, 'A country outside the eligible list cannot enable the offer'],
    ['customer@fixture.invalid', null, false, 'Public release requires a confirmed country'],
    [INTERNAL_EXACT_EMAILS[0], 'XX', false, 'Unknown country cannot enable the offer'],
  ]) {
    const enabled = vm.runInNewContext(server[1], {
      user: { email }, contaDaCasaExata, sameFilmReleased: policy.sameFilmReleased,
      headers: () => country, paisDoRequest: h => h, paisDaListaConfirmado,
    })
    assert.equal(Boolean(enabled), expected, reason)
  }
  assert.equal(policy.OFERTA_MESMO_FILME_0712, 'public', 'Public release setting')
  for(const mode of ['off','internal','public'])for(const email of ['house','external'])for(const country of ['US',null]){
    const enabled=vm.runInNewContext(server[1],{user:{email},contaDaCasaExata:mail=>mail==='house',sameFilmReleased:b=>policy.sameFilmReleased(b,mode),headers:()=>country,paisDoRequest:h=>h,paisDaListaConfirmado:c=>c==='US'?c:null})
    assert.equal(!!enabled,!!country&&(mode==='public'||mode==='internal'&&email==='house'),'Trusted server gate')
  }
  const base={sameFilmOfferEnabled:true,episodeActor:actor,initialUserId:actor,phase:'done',publicVideoId:film,finalVideoUrl:'file',serverWatermark:true,wmUnlocking:false,activationAccountStatus:'free',notPaidProven:true,hasPaid:false,planTier:'free'}
  const eligible=state=>vm.runInNewContext(expression(s[generatorFile],'sameFilmEligible'),{...base,...state})
  assert.equal(eligible({}),true)
  for(const delta of [{sameFilmOfferEnabled:false},{episodeActor:'other'},{episodeActor:null},{phase:'rendering'},{publicVideoId:null},{finalVideoUrl:null},{serverWatermark:false},{serverWatermark:null},{wmUnlocking:true},{activationAccountStatus:'loading'},{notPaidProven:false},{hasPaid:true},{planTier:'starter'}])assert.ok(!eligible(delta),'Download eligibility')
  for (const [click, expected] of [[null, false], [{key:'another-film'}, false], [{key:film}, true]]) {
    const requested = vm.runInNewContext(expression(s[generatorFile], 'sameFilmRequested'), {
      sameFilmEligible: true, publicVideoId: film, downloadUpsellClick: click,
    })
    assert.equal(requested, expected, 'Offer requires a download click on this film')
  }
  const current={sameFilmRequested:true,publicVideoId:film,downloadedShowcaseVideoId:film,watermarkedDownloadConfirmed:true,downloadDelivered:true}
  assert(vm.runInNewContext(expression(s[generatorFile],'sameFilmDownloaded'),current))
  for(const delta of [{sameFilmRequested:false},{downloadDelivered:false},{downloadedShowcaseVideoId:'old'},{watermarkedDownloadConfirmed:false}])assert(!vm.runInNewContext(expression(s[generatorFile],'sameFilmDownloaded'),{...current,...delta}),'Successful same-film download')
  const readySlot = s[generatorFile].match(/\{(showReadyOffer[^\n{}]+) && \(\s*<div className="done-ready-offer"/)?.[1]
  assert.ok(readySlot, 'Single offer in the ready slot has a mounted condition')
  for (const sameFilmRequested of [false, true]) {
    for (const readyPlansBelowPlayer of [false, true]) {
      assert.equal(vm.runInNewContext(readySlot, { showReadyOffer: true, sameFilmRequested, readyPlansBelowPlayer }),
        !sameFilmRequested && !readyPlansBelowPlayer, 'Single offer in the ready slot')
    }
  }
  assert.match(s[generatorFile],/anchor === 'top' && sameFilmDownloaded && publicVideoId/,'Single top mount')
  assert.match(s[generatorFile],/priorOffer && delivered && exportType === 'watermarked'[\s\S]{0,130}SAME_FILM_EVENTS.download/,'Subsequent marked download event')
  assert.match(s[generatorFile],/\.\.\.\(sameFilmEligible \? \{ stayOnPage: true \} : \{\}\)/,'Download stays on the page')
  assert.match(s[downloadFile],/showManual\('blob_failed'\)\s*if \(opts.stayOnPage\) return 'unavailable'[\s\S]*?window\.open/,'No popup on failed transfer')
  assert.match(s[downloadFile],/setAttribute\('target', stayOnPage \? '_self' : '_blank'\)/,'Manual retry target')
  for(const [lang,plan,cancel,refund] of [['en','Get Test plan','Cancel anytime','full refund'],['de','Test plan wählen','kündbar','Erstattung'],['fr','Choisir Test plan','Résiliable','remboursement'],['es','Elegir Test plan','Cancela','reembolso']]){
    const text=policy.sameFilmCopy(lang,'standard','usd')
    assert.equal(text.button,plan,'Canonical plan name')
    assert.ok(text.sub.includes('USD-fixture')&&text.sub.includes('73')&&text.sub.includes(cancel),'Canonical price and cancellation')
    assert.ok(text.guarantee.includes(refund)&&text.guarantee.includes('11'),'Local guarantee')
    assert.ok(!policy.sameFilmCopy(lang,'standard',null).sub.includes('USD-fixture'),'Unconfirmed currency')
  }
  return policy
}

const noOp=()=>{}
async function mount(s,policy,answer,{code=200,variant='en',deadline=null,placement,fallback,library=false,reveal=false,timeline,slow=false}={}){
  let index=0,observer=null
  let now=0
  const refValue={},state=[],effects=[],calls=[],events=[],checkout=[]
  const hooks={
    useState(initial){const key=index++;if(!(key in state))state[key]=initial;return [state[key],v=>{state[key]=typeof v==='function'?v(state[key]):v}]},
    useRef(initial){const key=index++;return state[key]??=( {current:initial} )},
    useEffect(fn,deps){const key=index++;if(state[key]&&state[key].deps.every((d,i)=>Object.is(d,deps[i])))return;state[key]?.cleanup?.();state[key]={deps};effects.push(()=>{state[key].cleanup=fn()})},
  }
  const launch={pending:null,error:null,launch:(key,url,meta)=>{checkout.push({key,url,meta});return true}}
  const event=(name,meta)=>{events.push({name,meta});return Promise.resolve(true)}
  const doc={visibilityState:'visible',addEventListener:noOp,removeEventListener:noOp}
  const imports={'react':hooks,'react/jsx-runtime':jsx,'@/components/growth/DownloadUpsell':{DownloadUpsellCard:()=>null},
    '@/lib/analytics':{trackEvent:event},'@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>launch},
    './useSameFilmQuote':{useSameFilmQuote:()=>({ready:true,currency:'usd',region:'standard',deadline,percentOff:30,january:false,remaining:()=>Math.max(0,(deadline??0)-now)})},
    '@/lib/checkoutPricing':canonical,'@/lib/growth/ofertaMesmoFilme0712':policy, '@/lib/credits/regraNaTela2701': { useRegraDaConta: () => 'filme', useRegraDaCompra: () => 'filme' }, // KINEO-CREDITO-POR-SEGUNDO-2612
    '@/lib/growth/telaPronta2212':fromProduct('lib/growth/telaPronta2212.ts'),'@/lib/growth/voltaEpisodio2212':{savePaidEpisode:()=>{}}}
  const globals={document:doc,performance:{now:()=>now},IntersectionObserver:class{constructor(cb){observer=cb}observe(){}disconnect(){}unobserve(){}},
    fetch:async(url,opts)=>{calls.push({url,opts});if(slow&&calls.length===1)return new Promise(()=>{});assert(opts.credentials==='same-origin'&&opts.cache==='no-store');return url.includes('/library/offer-currency')?{ok:true,json:async()=>({settlement_currency:'usd'})}:{ok:code===200,json:async()=>answer}}}
  if(timeline) globals.window={
    setTimeout(fn,ms){timeline.timers.set(ms,fn);return ms},
    clearTimeout(id){timeline.timers.delete(id)},
  }
  const {SameFilmDownloadOffer,VerifiedCleanCopy}=load(s[componentFile],componentFile,imports,globals)
  if(reveal){
    const page='app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx'
    const {default:FilmReadyReveal}=load(read(page),page,{
      '@/components/video/Take2':createOfflineLoader({mocks:{react:React,'react/jsx-runtime':jsx}})('components/video/Take2.tsx'),
      ...imports,react:React,'@/components/Maestro2912':{useMensagem:(_,ok)=>ok},
      '@/components/InterfaceLanguage':{useInterfaceLanguage:()=>'en'},
      '@/components/growth/SameFilmDownloadOffer':{SameFilmDownloadOffer},
      '@/components/premiere/Premiere':{PremiereResult:({downloadHref,downloadLabel,children})=>
        jsx.jsxs('section',{children:[jsx.jsx('a',{href:downloadHref,children:downloadLabel}),children]})},
      '@/components/billing/QualityRefundNotice2712':{default:()=>null},
      './film-retry.css':{},'@/components/growth/continuacao.css':{},'@/components/library/FilmDirections':{},
      '@/components/growth/ProximosEpisodios2512':{},'@/lib/growth/umaSuperficie0912':{},
      '@/lib/growth/resultVideoValueSample':{},'@/components/FilmReadyFullVersionUpsell':{},
      '@/components/growth/SecondFilm0101':{},'@/lib/growth/filmReturn0101':{},
      '@/components/premiere/FilmDeliveryPlanOffer':{},'@/lib/growth/filmeProntoAviso0912':{},
    })
    imports['@/components/growth/DownloadUpsell'].DownloadUpsellCard=cardComponent(s)
    const render=()=>{
      index=0
      return renderToStaticMarkup(jsx.jsx(FilmReadyReveal,{actor,retryOwner:actor,oferta:'none',
        film:{id:film,url:'/free.mp4',title:'Film',seconds:15}}))
    }
    assert.doesNotMatch(render(),/data-same-film-offer/)
    for(const effect of effects.splice(0)) effect()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(calls[0].url,'/api/compose/clean-copy?video_id='+film)
    if(timeline) timeline.refresh=async next=>{
      answer=next
      render()
      for(const effect of effects.splice(0)) effect()
      await new Promise(resolve=>setImmediate(resolve))
      return render()
    }
    return render()
  }
  const impression={current:null}
  const paint=()=>{index=0;const el=library?VerifiedCleanCopy({actor,film,children:'Clean copy'}):SameFilmDownloadOffer({actor,film,language:variant,campaign:'organic',impression,placement,fallback});if(el?.props?.impressionRef)el.props.impressionRef.current=refValue;for(const e of effects.splice(0))e();return el}
  const pending=paint()
  if(library) assert.equal(renderToStaticMarkup(pending),'Clean copy','Existing library card stays visible while checking')
  else assert.equal(pending,null,'No purchase before server reply')
  if(slow){
    timeline.timers.get(6000)()
    const error=paint()
    assert.match(renderToStaticMarkup(error),/<button/)
    error.props.children.find(child=>child?.type==='button').props.onClick()
    paint()
  }
  await new Promise(r=>setImmediate(r))
  const el=paint()
  return {el,calls,checkout,events,impression,observer,doc,advance:ms=>{now+=ms}}
}
async function exercise(s) {
  const p=rules(s)
  const original = { surface:'done_screen_top', videoId:film, thisFilm:true, pending:false,
    onBuy:noOp, onBuyOneTime:noOp, onDismiss:noOp, lang:'es',
    copy:{title:'Previous title', eyebrow:'Free download',button:'Monthly',sub:'Monthly terms',oneTimeButton:'One time',oneTimeSub:'One time terms',dismiss:'Close'} }
  for (const live of [true,false]) {
    const html = renderCard(s,original,live)
    assert.ok(html.includes('Previous title') && html.includes('Legacy guarantee es'), 'Original card guarantee in interface language')
    assert.equal(html.includes('data-download-upsell-cta="one_time"'),live,'Original one-time gate')
    assert.ok(!html.includes('data-same-film-offer'))
  }
  for(const status of ['stored','reexport']){
    const m=await mount(s,p,{video_id:film,status,checkout_ready:true})
    assert.equal(m.calls.filter(c=>c.url==='/api/compose/clean-copy?video_id='+film).length,1,'Reads bound film')
    assert(m.el?.props?.sameFilm,'Existing DownloadUpsellCard')
    assert.equal(m.el.props.showReexportNotice,status==='reexport','Truthful audio notice')
    assert.equal(m.events.length,0,'No impression on mount')
    m.observer([{isIntersecting:false,intersectionRatio:0}]);assert.equal(m.events.length,0,'Offscreen')
    m.doc.visibilityState='hidden';m.observer([{isIntersecting:true,intersectionRatio:1}]);assert.equal(m.events.length,0,'Hidden tab')
    m.doc.visibilityState='visible';m.observer([{isIntersecting:true,intersectionRatio:1}]);assert.equal(m.events[0].name,p.SAME_FILM_EVENTS.seen,'Visible impression')
    assert.equal(m.impression.current.film,film)
    m.observer([{isIntersecting:true,intersectionRatio:1}]);assert.equal(m.events.length,1,'One impression per visible film')
    m.el.props.onPlans();assert.equal(m.checkout.length,0);assert.equal(m.el.props.plansHref,'/pricing?intent_campaign=organic#plans');assert.equal(m.events.at(-1).name,p.SAME_FILM_EVENTS.plans)
    m.el.props.onBuy();assert.equal(m.checkout.length,1,'Direct monthly checkout')
    const url=new URL(m.checkout[0].url,'https://fixture.invalid')
    assert.equal(url.pathname,'/api/stripe/checkout');assert.equal(url.searchParams.get('tier'),'starter');assert.equal(url.searchParams.get('return'),'wm')
    assert.equal(url.searchParams.get('billing'),'monthly','Monthly interval')
    assert.equal(url.searchParams.get('video_id'),film,'Bound checkout film')
    assert.equal(url.searchParams.get('intent_campaign'),'organic');assert.equal(m.events.at(-1).name,p.SAME_FILM_EVENTS.plan)
    assert(m.events.every(e=>e.meta.video_id===film&&e.meta.clean_copy===status))
    assert(m.events.every(e=>e.meta.offer==='regular_monthly'&&e.meta.offer_version===p.sameFilmPriceMetadata(false).offer_version),'Regular price attribution')
    const html=renderCard(s,m.el.props)
    assert.equal((html.match(/<button/g)||[]).length,1,'Single buy button')
    assert.ok(html.includes('See all plans'));assert.equal(html.includes('Narration, music and timing may change.'),status==='reexport','Rendered audio notice')
  }
  const active=await mount(s,p,{video_id:film,status:'stored',checkout_ready:true},{deadline:900})
  assert.match(renderCard(s,active.el.props),/role="timer"/,'Countdown rendered in the offer')
  active.observer([{isIntersecting:true,intersectionRatio:1}])
  active.el.props.onPlans()
  assert(active.events.every(e=>e.meta.offer===billing.MONTHLY_FIRST_MONTH_MARKER&&e.meta.offer_version===p.sameFilmPriceMetadata(true).offer_version),'Active price attribution')
  active.advance(900);active.el.props.onBuy()
  assert.equal(active.checkout.length,0,'Expired confirmation cannot open a full-price checkout')
  assert.equal(active.events.filter(e=>e.name===p.SAME_FILM_EVENTS.plan).length,0,'No phantom checkout click')
  active.el.props.onPlans()
  assert.equal(active.events.at(-1).meta.offer,'regular_monthly','Price at the instant of the click')
  for(const [body,code] of [[{video_id:film,status:'unavailable',checkout_ready:true},200],[{video_id:'wrong',status:'stored',checkout_ready:true},200],[{video_id:film,status:'stored',checkout_ready:true},503],[{video_id:film,status:'unknown',checkout_ready:true},200],[{video_id:film,status:'stored'},200],[{video_id:film,status:'reexport',checkout_ready:false},200],[{},200]]){
    const m=await mount(s,p,body,{code})
    assert(!m.el?.props?.sameFilm&&!m.events.length&&!m.checkout.length,'Unconfirmed file has no checkout')
  }
  for(const placement of ['ready','download','checkout_return','library']){
    const opts={placement,library:placement==='library'}
    const missing={video_id:film,status:'unavailable',checkout_ready:false}
    const hidden=await mount(s,p,missing,opts)
    assert.equal(hidden.el,null,placement+' hides a confirmed unavailable copy')
    assert.deepEqual(hidden.events,[])
    const error=await mount(s,p,missing,{...opts,code:503})
    assert.match(renderToStaticMarkup(error.el),opts.library?/Clean copy/:/<button/)
    if(opts.library){
      const ok=await mount(s,p,{video_id:film,status:'stored',checkout_ready:true},opts)
      assert.equal(renderToStaticMarkup(ok.el),'Clean copy')
    }else{
      const fallback=React.createElement('a',{href:'/pricing'},'Compare plans')
      const ordinary=await mount(s,p,missing,{...opts,fallback})
      assert.equal(renderToStaticMarkup(ordinary.el),'<a href="/pricing">Compare plans</a>')
    }
  }
}
function cardComponent(s,passLive=true) {
  const deps={'react':React,'react/jsx-runtime':jsx,'@/lib/checkoutTelemetry':{},'@/lib/analytics':{},
    '@/components/pricing/StudioCheckoutPlanStep1012':{useStudioCheckoutPlanStep:()=>({open:(_tier,_terms,buy)=>buy(),panel:null})},
    '@/lib/offers/avulsoUnico3110':{FILM_PASS_LIVE:passLive},'@/lib/growth/firstFilmGuarantee':{firstFilmGuarantee:lang=>'Legacy guarantee '+lang},
    '@/lib/growth/downloadUpsell':{},'@/lib/growth/deliveryOfferAnalytics':{},'@/lib/growth/deliveryOfferEvents':{},'@/lib/downloadNosso':{}}
  const {DownloadUpsellCard}=load(s[cardFile],cardFile,deps)
  return DownloadUpsellCard
}
function renderCard(s,props,passLive=true) {
  return renderToStaticMarkup(React.createElement(cardComponent(s,passLive),props))
}
await exercise(files)
const restored=await mount(files,rules(files),{video_id:film,status:'stored',checkout_ready:true},{slow:true,timeline:{timers:new Map()}})
assert.equal(restored.calls.length,2)
assert.equal(restored.el.props.sameFilm,true)
const fallback=await mount(files,rules(files),{},{code:503,fallback:'Compare plans'})
assert.equal(fallback.el,'Compare plans')
// Real signed archive and GET, with the mirror still pending.
{
  let clock = Date.parse('2027-01-01T21:00:00Z')
  const born = clock, render='30000000-0000-4000-8000-000000000003'
  const events=[]
  const db={from(table){
    let rows=table==='videos'?[{id:film,user_id:actor,render_id:render}]:events
    return {
      select(){return this},order(){return this},
      eq(k,v){rows=rows.filter(r=>r[k]===v);return this},
      maybeSingle(){return {data:rows[0]}},limit(n){return {data:rows.slice(0,n)}},
      insert(row){events.push({...row,created_at:new Date(born).toISOString()});return {}},
    }
  }}
  const api=createOfflineLoader({
    env:{SUPABASE_SERVICE_ROLE_KEY:'test',NEXT_PUBLIC_SUPABASE_URL:'https://db.invalid'},
    globals:{Date:class extends Date{static now(){return clock}}},
    mocks:{'@/lib/compose':{},'@/lib/posResposta':{depoisDaResposta:()=>true},
      'next/server':{NextResponse:Response},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:actor}}})}})}},
  })
  await api('lib/fonteLimpa0101.ts').archiveFilm(db,actor,render,{elements:[
    {type:'video',source:'https://v.fal.media/shot.mp4'},{type:'text',track:9,text:'usekineo.com/free'},
  ]})
  assert.equal(events[0].metadata.pending,true)
  const timeline={timers:new Map()}
  for(const seconds of [40,1740,1800,1860]){
    clock=born+seconds*1000
    const response=await api('app/api/compose/clean-copy/route.ts').GET({nextUrl:new URL('https://local.invalid/?video_id='+film)})
    const answer=await response.json(), eligible=seconds<1800
    assert.equal(answer.status,eligible?'reexport':'unavailable')
    assert.equal(answer.checkout_ready,eligible)
    if(eligible) assert.equal(answer.recheck_ms,1800000-seconds*1000)
    if(seconds===1800) timeline.timers.get(1760000)()
    const html=seconds===40?await mount(files,rules(files),answer,{reveal:true,timeline}):await timeline.refresh(answer)
    assert.equal(html.includes('data-same-film-offer'),eligible)
    assert.match(html,/href="\/free.mp4">Download/)
    if(!eligible) assert.doesNotMatch(html,/watermark|role="alert"|retry<|checkout\?/i)
  }
}
for(const status of ['unavailable','stored','reexport']){
  const html=await mount(files,rules(files),{video_id:film,status,checkout_ready:status!=='unavailable'},{reveal:true})
  assert.match(html,/href="\/free.mp4">Download/)
  assert.equal(html.includes('data-same-film-offer'),status!=='unavailable')
  if(status==='unavailable') assert.doesNotMatch(html,/watermark|role="alert"|retry<|checkout\?/i)
}
const mutants=[
 [cardFile,'offer.copy.guarantee : firstFilmGuarantee(lang)',"offer.copy.guarantee : ''",/Original card guarantee/],
 [checkoutFile,"surface === 'same_film_download' ? NOT_RESCUABLE : checkoutProductFromLaunchUrl(url)","checkoutProductFromLaunchUrl(url)",/Film-specific return/],
 [policyFile,releaseDeclaration,releaseDeclaration.replace("'public'", "'off'"),/Public release admits a house account/],
 [policyFile,releaseDeclaration,releaseDeclaration.replace("'public'", "'internal'"),/Public release admits an external account/],
 [serverFile,'&& paisDaListaConfirmado(paisDoRequest(headers())) ? { sameFilmOfferEnabled','? { sameFilmOfferEnabled',/country outside the eligible list/],
 [generatorFile,'sameFilmEligible && downloadUpsellClick?.key === publicVideoId','sameFilmEligible && Boolean(publicVideoId)',/requires a download click on this film/],
 [generatorFile,"activationAccountStatus === 'free' && notPaidProven && !hasPaid && planTier === 'free'\n  const sameFilmRequested", "activationAccountStatus === 'free' && notPaidProven && planTier === 'free'\n  const sameFilmRequested",/Download eligibility/],
 [policyFile,"mode === 'internal' && internal","mode === 'internal'",/Release audience/],
 [generatorFile,'serverWatermark === true && !wmUnlocking','serverWatermark !== false && !wmUnlocking',/Download eligibility/],
 [generatorFile,'const sameFilmDownloaded = sameFilmRequested && watermarkedDownloadConfirmed','const sameFilmDownloaded = sameFilmRequested',/Successful same-film download/],
 [generatorFile,'{showReadyOffer && !sameFilmRequested && !readyPlansBelowPlayer && (','{showReadyOffer && !readyPlansBelowPlayer && (',/Single offer/],
 [generatorFile,'{showReadyOffer && !sameFilmRequested && !readyPlansBelowPlayer && (','{showReadyOffer && !sameFilmRequested && (',/Single offer/],
 [componentFile,"result?.video_id !== film || ","",/Unconfirmed file has no checkout/],
 [componentFile,"if (!response.ok) throw","if (false) throw",/Unconfirmed file has no checkout/],
 [componentFile,"result.checkout_ready === true ? result.status : 'unavailable'","result.status",/Unconfirmed file has no checkout/],
 [componentFile,"showReexportNotice={status === 'reexport'}","showReexportNotice={true}",/Truthful audio notice/],
 [componentFile,"return: 'wm', video_id: film","return: 'wm'",/Bound checkout film/],
 [componentFile,'!entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)','false',/Offscreen/],
 [downloadFile,"if (opts.stayOnPage) return 'unavailable'","if (false) return 'unavailable'",/No popup/],
 [policyFile,"INDIVIDUAL_PLAN_NAMES.starter","'Starter'",/Canonical plan name/],
 [componentFile,'sameFilmPriceMetadata(quote.remaining() > 0)','sameFilmPriceMetadata(msLeft > 0)',/Price at the instant/],
 [componentFile,'if (text.welcome && quote.remaining() <= 0) return','',/Expired confirmation/],
 [cardFile,'{offer?.copy.welcome &&','{false &&',/Countdown rendered/],
]
for(const [file,old,replacement,why] of mutants){
  assert.equal(files[file].split(old).length,2,'Mutant target: '+old)
  await assert.rejects(()=>exercise({...files,[file]:files[file].replace(old,replacement)}),why)
}
console.log('PASS · gate OFF/internal/public, estados de entrega, quatro idiomas, cotação, impressão visível, CTA, atribuição e download · '+mutants.length+' mutantes.')

