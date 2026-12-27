import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const flagPath = 'lib/siteNovoSalvia0712.ts'
const owner = 'owner-a', parent = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
const other = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'
const epoch = Date.parse('2026-12-07T12:00:00Z')
const account = { id: owner, created_at: new Date(epoch - 3600000).toISOString() }
const profile = { plan:'free', has_paid:false, stripe_customer_id:'customer', stripe_subscription_id:null, paypal_subscription_id:null }
const coupon = {valid:true, percent_off:30, duration:'once'}
const story = {film:{id:parent, owner, title:'Film A', video:'https://example.invalid/a.mp4', poster:null},
  episode:{title:'Episode A',script:'Second line\n“quoted.”'},editorText:'Second line\n“quoted.”',at:epoch}

function world(on, changes = {}) {
  const store = new Map(), reads = []
  let now = epoch
  const sessionStorage = {getItem:k=>store.get(k)??null,setItem:(k,v)=>{ if(changes.storageFull) throw Error('No storage'); store.set(k,v) },removeItem:k=>store.delete(k)}
  const db = {
    auth:{getUser:async()=>{reads.push('auth'); return {data:{user:changes.signedOut ? null : account}}}},
    from(table) {
      assert.equal(table,'profiles')
      const deployed = new Set(['plan','has_paid','is_pro','stripe_customer_id','stripe_subscription_id','paypal_subscription_id','paddle_subscription_id'])
      const query = { select(columns){for (const c of columns.split(',')) assert.ok(deployed.has(c), 'unknown production column: '+c);return query},eq(field, actor){assert.equal(field,'id');assert.equal(actor,owner);return query},
        single:async()=>({data:{...profile,...changes.profile},error:changes.profileError}) }
      return query
    },
  }
  const stripe = {
    customers:{retrieve:async()=>{reads.push('customer');return {id:'customer',metadata:{supabase_user_id:changes.wrongCustomer?'other':owner}}}},
    subscriptions:{list:async()=>({has_more:changes.more??false,data:changes.subs??[]})},
    coupons:{retrieve:async()=>{reads.push('coupon');if(changes.unavailable)throw Error('offline');return changes.coupon??coupon}},
  }
  const load = createOfflineLoader({globals:{ Request, sessionStorage, Date:class extends Date {static now(){return now}} },
    mocks:{'@/lib/supabase/server':{createClient:()=>db}, '@/lib/stripe':{stripe}, 'next/server':{NextResponse:Response}},
    source:(path,src)=>on && path===flagPath ? src.replace('SITE_NOVO_SALVIA_0712 = false','SITE_NOVO_SALVIA_0712 = true') : src})
  return {load,reads,store,db,advance:ms=>{now+=ms}}
}
async function route(w,search='?episode=1') {
  const { GET }=w.load('@/app/api/library/offer-currency/route')
  return GET(new Request('https://example.invalid/api/library/offer-currency'+search,{headers:{'x-vercel-ip-country':'BR'}}))
}
const off=world(false)
assert.equal((await route(off)).status,404); assert.deepEqual(off.reads,[])
assert.equal((await (await route(off,'')).json()).settlement_currency,'brl')
assert.equal((await route(world(true,{signedOut:true}))).status,401)
const w=world(true)
const read=async (changes={})=>(await route(world(true,changes))).json()
const live=await (await route(w)).json()
const terms=w.load('@/lib/offers/continuationCreditModal')
const tariff=w.load('@/lib/checkoutPricing')
const money=w.load('@/lib/settlementCurrency')
const monthly=w.load('@/lib/billing/monthlyFirstMonthOffer')
for(const currency of ['usd','brl']) for(const region of ['standard','value']) {
  const q=await w.load('@/lib/billing/episodeStarterQuote').episodeStarterQuote(w.db,account,currency,region)
  const list=money.planSettlementAmountMinor('starter','monthly',currency,tariff.getTierPrice('starter','usd',region))
  const format=currency==='brl'?money.formatSettlementMoney:tariff.formatCheckoutMoney
  assert.equal(q.regular,format(currency,list));assert.equal(q.promo,format(currency,monthly.monthlyFirstMonthMinor(list)))
  assert.equal(q.firstCredits,tariff.TIER_CREDITS.starter);assert.equal(q.renewalCredits,tariff.TIER_CREDITS.starter)
}
assert.equal(live.actor,owner);assert.equal(live.nowMs,epoch)
assert.equal(live.endsAtMs,w.load('@/lib/billing/annualWelcomeOffer').annualWelcomeEndsAtMs(account.created_at))
for(const changes of [{profile:{has_paid:true}},{profile:{has_paid:null}},{profile:{plan:'basic'}},{profileError:true},
  {profile:{paypal_subscription_id:'paid'}},{wrongCustomer:true},{more:true},{subs:[{status:'active'}]}]) assert.equal(await read(changes),null)
for(const changes of [{unavailable:true},{coupon:{...coupon,duration:'forever'}},{subs:[{status:'canceled',metadata:{[monthly.MONTHLY_FIRST_MONTH_MARKER]:'1'}}]}]) {
  const q=await read(changes);assert.equal(q.promo,null);assert.equal(q.endsAtMs,null)
}
w.advance(live.endsAtMs-epoch);const expired=await (await route(w)).json();assert.equal(expired.promo,null);assert.equal(expired.endsAtMs,null)

const back=w.load('@/lib/offers/episodePaymentReturn')
const old=off.load('@/lib/offers/episodePaymentReturn')
assert.equal(old.episodePaymentParent(parent),null);assert.equal(back.episodePaymentParent('invalid'),null)
const raw=settings=>w.load('@/lib/growth/cardEntryResumeDraft').serializeCardEntryDraft({prompt:story.editorText,quality:'cinematic_ai',
  mode:'cinematic_ai',engine:'seedance',duration:15,scriptMode:'verbatim',voiceMode:'characters',ownerId:owner,at:epoch,...settings})
const a=world(true), b=world(true)
const tabA=a.load('@/lib/offers/episodePaymentReturn'),tabB=b.load('@/lib/offers/episodePaymentReturn')
tabA.saveEpisodePaymentReturn(story,raw({}));tabB.saveEpisodePaymentReturn({...story,film:{...story.film,id:other}},raw({duration:35}))
assert.equal(tabB.readEpisodePaymentReturn(owner,other).draft.duration,35)
assert.equal(tabA.readEpisodePaymentReturn(owner,parent).draft.prompt,story.editorText)
assert.equal(tabA.readEpisodePaymentReturn(owner,parent).draft.engine,'seedance')
const verbatim='  '+story.editorText+'\n\n'
tabA.saveEpisodePaymentReturn({...story,editorText:verbatim,episode:{...story.episode,script:verbatim}},raw({prompt:verbatim}))
assert.equal(tabA.readEpisodePaymentReturn(owner,parent).draft.prompt,verbatim,'keep literal leading spaces and final line breaks')
for(const [actor,id] of [[null,parent],['other',parent],[owner,other]])assert.equal(tabA.readEpisodePaymentReturn(actor,id),null)
a.advance(a.load('@/lib/growth/cardEntryResumeDraft').CARD_ENTRY_DRAFT_TTL_MS+1);assert.equal(tabA.readEpisodePaymentReturn(owner,parent),null)
tabB.saveEpisodePaymentReturn(story,raw({ownerId:'other'}));assert.equal(tabB.readEpisodePaymentReturn(owner,parent),null)
assert.equal(old.readEpisodePaymentReturn(owner,parent),null)
assert.equal(world(true,{storageFull:true}).load('@/lib/offers/episodePaymentReturn').saveEpisodePaymentReturn(story,raw({})),false)

// Execute the actual late subscription URL assignment, including the OFF, ordinary and watermark paths.
const source=fs.readFileSync('app/api/stripe/checkout/route.ts','utf8')
const block=source.slice(source.indexOf('  const episodeParent = episodePaymentParent('),source.indexOf('  if (returnToWatermark) {'))
assert.ok(block.includes('sessionParams.success_url'))
const success='https://example.invalid/checkout/success?amount=regular&session_id={CHECKOUT_SESSION_ID}'
function checkout(enabled,changes={}) {
  const mod=enabled?back:old
  const params={success_url:success,cancel_url:'/cancelled'}
  vm.runInNewContext(block,{...mod,appUrl:'https://example.invalid',sessionParams:params,filmCompleteIntent:null,
    intentCampaign:mod.EPISODE_PAYMENT_CAMPAIGN,tier:'starter',isAnnual:false,req:{nextUrl:new URL(terms.continuationCheckoutHref('/checkout?return=studio','trial_ended',parent),'https://example.invalid')},...changes})
  return params
}
const paid=checkout(true)
assert.equal(paid.success_url,success+'&episode_return='+parent)
assert.equal(paid.cancel_url,'https://example.invalid'+back.episodeStudioHref(parent))
for(const params of [checkout(false),checkout(true,{tier:'pro'}),checkout(true,{isAnnual:true}),checkout(true,{filmCompleteIntent:{}}),
  checkout(true,{intentCampaign:'unrelated'}),checkout(true,{req:{nextUrl:new URL('https://example.invalid/?return=wm&episode_return='+parent)}})])
  assert.equal(params.cancel_url,'/cancelled')
const app=fs.readFileSync('app/checkout/success/page.tsx','utf8')
assert.ok(app.includes('flow && checkoutReady') && app.includes('if (episodeParent) destination = episodeStudioHref(episodeParent)'))
const gen=fs.readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8')
const save=gen.slice(gen.indexOf('function saveStudioDraftNow'),gen.indexOf('\n  }',gen.indexOf('function saveStudioDraftNow'))+4)
assert.ok(save.includes('SITE_NOVO_SALVIA_0712') && !save.includes('visibleEpisodeWall'), 'unrelated draft saves cannot inherit a closed wall')
assert.ok(gen.includes('const saved = saveStudioDraftNow(studioEpisodeWall(upgradeReason) ? visibleEpisodeWall : null)'))
const draftCode=ts.transpileModule(save,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const localStore=new Map()
const storeApi={setItem:(k,v)=>localStore.set(k,v)}
const draftContext={clearEditorCheckout:()=>{},filmDraftFields:()=>({}),PAREDE_EPISODIO_0712:false,SITE_NOVO_SALVIA_0712:true,selected:story,prompt:story.editorText,quality:'cinematic_ai',duration:15,
  mode:'cinematic_ai',aiEngine:'seedance',voiceMode:'characters',scriptMode:'verbatim',resumedStyle:()=>undefined,
  sessionStorage:storeApi,CARD_ENTRY_DRAFT_KEY:'generic',Date,visibleEpisodeWall:story,
  serializeCardEntryDraft:w.load('@/lib/growth/cardEntryResumeDraft').serializeCardEntryDraft,saveEpisodePaymentReturn:tabB.saveEpisodePaymentReturn}
const saveInEditor=(args,ctx={})=>vm.runInNewContext(draftCode+'\nsaveStudioDraftNow('+args+')',{...draftContext,...ctx})
assert.equal(saveInEditor('selected'),true)
assert.equal(JSON.parse(localStore.get('generic')).ownerId,owner)
assert.equal(saveInEditor('',{prompt:'Unrelated idea'}),true)
assert.equal(JSON.parse(localStore.get('generic')).prompt,'Unrelated idea')
assert.equal(JSON.parse(localStore.get('generic')).ownerId,undefined)
assert.equal(saveInEditor('selected',{sessionStorage:{setItem(){throw Error('full')}}}),false)
const resume=gen.slice(gen.indexOf('const wallV1ResumeRanRef'),gen.indexOf('const [wallV1PackSyncing'))
assert.ok(resume.includes('readEpisodePaymentReturn(initialUserId, parent)') && resume.includes('setResumeAguardandoClique(true)'))
assert.doesNotMatch(resume,/handleGenerate\s*\(/)

assert.equal(fs.existsSync('components/offers/SageEpisodePayment.tsx'), false, 'parallel SageEpisodePayment must stay discarded')
const component=fs.readFileSync('components/offers/ContinuationCreditModal.tsx','utf8')
const ast=ts.createSourceFile('c.tsx',component,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
const fn=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='ContinuationCreditModal')
const js=ts.transpileModule(fn.getText().replace('export default ',''),{compilerOptions:{jsx:ts.JsxEmit.React}}).outputText
for (const [on,reason,expected] of [[false,'trial_ended','legacy'],[true,'trial_ended','studio'],[true,'credits','legacy']]) {
  const { studioEpisodeWall } = (on ? w : off).load('@/lib/offers/continuationEpisodeChoice')
  const context={studioEpisodeWall,StudioEpisodePayment:'studio',LegacyEpisodePayment:'legacy',Object,React:{createElement:type=>type},props:{choice:story,reason}}
  assert.equal(vm.runInNewContext(js+'\nContinuationCreditModal(props)',context),expected)
}

// 4 fixes from MAPA section 3 + A/B tweaks
const pricingStyle = fs.readFileSync('components/siteNovo/pricingStyle.ts','utf8')
assert.ok(pricingStyle.includes('/posters/site-novo-0712/dinner-still-warm-table.webp'), 'Pricing 1920 uses native candle table frame')
const homeStyle = fs.readFileSync('components/siteNovo/homeStyle.ts','utf8')
assert.ok(!homeStyle.includes('padding:160px 48px 34px'), 'Home foreground removes rigid 160px top padding')
const filmStyle = fs.readFileSync('components/siteNovo/filmEditionStyle.ts','utf8')
assert.ok(filmStyle.includes('.done-result-preview { grid-column: 1; grid-row: 1 / span 3; height: auto;'), '1920 result preview closes empty vertical void')
const studioSrc = fs.readFileSync('app/(dashboard)/studio/StudioClient.tsx','utf8')
assert.ok(studioSrc.includes('<KineoBoltText>{engineIcon}</KineoBoltText>'), 'Studio selector badge must follow engineIcon (never H3T beside Standard)')

const wallFile='components/offers/StudioEpisodePayment.tsx'
const wallSrc=fs.readFileSync(wallFile,'utf8')
assert.ok(wallSrc.includes("promo ? 'Due today, up to' : 'Due today'"), 'Due today, up to must show ONLY inside active promo window')
const runtime=await import('react/jsx-runtime')
const wallLoader=createOfflineLoader({
  source:(f,raw)=>f===wallFile?ts.transpileModule(raw,{fileName:wallFile,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText:f===flagPath?raw.replace('SITE_NOVO_SALVIA_0712 = false','SITE_NOVO_SALVIA_0712 = true'):raw,
  mocks:{react:React,'react/jsx-runtime':{...runtime},'./EpisodeFilmPreview':{__esModule:true,default:()=>null},'./studioEpisodePayment.css':{},'./ConversionDialog':{__esModule:true,default:({children,edition})=>React.createElement('div',{'data-edition':String(Boolean(edition))},children),panel:{},ConversionPayButton:({children,...p})=>React.createElement('button',p,children)}},
})
const Wall=wallLoader('@/'+wallFile).default
const wallHtml=renderToStaticMarkup(React.createElement(Wall,{choice:story,reason:'trial_ended',error:null,loading:false,onPay(){},onClose(){}}))
assert.match(wallHtml,/data-edition="true"/,'StudioEpisodePayment renders inside Luz de set edition dialog when SITE_NOVO_SALVIA_0712 is ON')

console.log('Sálvia · cotação privada OFF/ON, USD/BRL, primeiro mês, expiração, atribuição, duas abas, retorno e 4 correções de C.')

const quoteFile = 'lib/billing/episodeStarterQuote.ts'
const quoteSource = fs.readFileSync(quoteFile,'utf8')
assert.ok(quoteSource.includes('plan,has_paid,'))
const badQuery = createOfflineLoader({source:(file,src)=>file===quoteFile?src.replace('plan,has_paid,','dodo_subscription_id,has_paid,'):src})
await assert.rejects(()=>badQuery('@/'+quoteFile).episodeStarterQuote(w.db,account,'usd','standard'),/unknown production column/)
console.log('Mutante morto · coluna ausente da cotação')
