// Real page, local receipt, editor and active route. Only the clock and I/O are simulated.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'
import { pessoa, tela, GERADOR, FILMES, ANALISE, ESCRITOR, CLIQUE, IDEIA, PRONTO } from './test-support/pessoa-na-tela-2712.mjs'

const studio = 'app/(dashboard)/studio/', client = studio + 'create/PedidoLocal.tsx'
const active = '/api/compose/active', origin = 'https://offline.invalid', userId = 'u1'
const video = '11111111-2222-4333-8444-555555555555', movie = '/light.mp4', image = origin + '/light.webp'
const draft = { text: IDEIA, duration: 60, engine: 'seedance', language: 'en', verbatim: false, aspect: '9:16', dialogue: null }
const script = '[Pexels: A lighthouse keeper opens a letter]\nThe letter was dated tomorrow. Elias read it twice.\n\n[Pexels: Wet ink on yellow paper]\nThe ink was still wet.\n\n[Pexels: The dark lamp room at dusk]\nIt told him not to light the lamp tonight.'
const plan = { title: 'The letter', summary: 'A keeper and a letter', niche: 'mystery', scenePlan: ['a','b'], hook: PRONTO, voiceover_script: PRONTO, scenes: [{ voiceover: PRONTO }], hashtags: ['#lighthouse'] }
const normal = Date.now, later = globalThis.setTimeout
let now = normal(), tick, poll
Date.now = () => now
globalThis.setTimeout = (fn, ms, ...args) => {
  if (fn.name === 'check' && ms === 5000) { tick = fn; return 0 }
  if (['poll','fire'].includes(fn.name)) { poll = fn; return 0 }
  return later(fn, ms, ...args)
}
const page = t => t.acha((_, tag) => tag === 'main')[0]
const screen = t => page(t)?.props['data-fluxo-a-filme']
const close = async t => { t.fala(); await t.aba.desmontar() }
const q = url => new URL(url, origin).searchParams
const result = { state:'completed', title:'The letter', video_url:movie, video_id:video, render_id:'cut', duration:60, quality_mode:'cinematic_ai', owner_id:userId }
const free = { credits:0, plan:'free', hasPaid:false, isStarter:false, isCreator:false, isStudio:false, entitlementsResolved:true,
  entitlementTier:'free', filmsDelivered:1, trialActive:false, seedance15:true, kineo1:false }
const ready = t => {
  assert.equal(screen(t), 'ready', 'same ready screen')
  assert.ok(t.acha((p, tag) => tag === 'video' && p.src === movie).length, 'exact player')
  assert.match(t.texto(page(t)), /download/i)
}
function order() {
  const memory = new Map()
  const storage = {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
  Object.assign(globalThis,{sessionStorage:storage,document:{},window:{sessionStorage:storage,location:new URL('/create/film',origin)}})
  const load = loader()
  const destination = load('lib/growth/studioSimples').pedidoDoStudioSimples({motor:'seedance',texto:IDEIA,duracao:60,formato:'9:16',lingua:'en',palavraPorPalavra:false,campanha:'create_film',publicFilm:true})
  const url = load('lib/create/pedidoNaAba2912').sendFilmRequest(userId, draft, destination)
  const id = q(url).get('pedido')
  memory.set(CLIQUE, JSON.stringify({ t:now, prompt:IDEIA }))
  return {memory, id, url, at:now, cookie:document.cookie.split(';')[0].split('=')[1]}
}
async function server(order, cookie, preview=false, owner=userId, overrides={}) {
  const route = studio + (preview ? 'previa' : 'create') + '/page.tsx'
  const mocks = Object.fromEntries([...fs.readFileSync(route,'utf8').matchAll(/from '([^']+)'/g)].map(([,k])=>[k,{}]))
  for (const name of ['react']) delete mocks[name]
  const db = {auth:{getUser:async()=>({data:{user:{id:owner,email:'user@example.test'}}})},from(){return this},select(){return this},eq(){return this},maybeSingle(){return {data:{}}}}
  const pure = loader()
  const load = loader({...mocks,
    '@/lib/cinematic/terminaSemAba3112':pure('lib/cinematic/terminaSemAba3112'),
    '@/lib/espera3112':pure('lib/espera3112'),
    '@/lib/cinematic/classicDryRun':{isDryRunAccount:()=>false},
    '@/lib/navigation/studioEntry':pure('lib/navigation/studioEntry'),
    '@/lib/create/homeFilmSignupReceipt':pure('lib/create/homeFilmSignupReceipt'),
    '@/lib/create/pedidoNaAba2912':pure('lib/create/pedidoNaAba2912'),
    'next/navigation': { redirect(url){ throw Error('redirect '+url) } },
    'next/headers': { cookies:()=>({get:k=>cookie && k.endsWith(order.id)?{value:order.cookie}:undefined}),headers:()=>({}) },
    '@/lib/supabase/server':{createClient:()=>db}, '@/lib/cinematic/filmLook2511Server':{selectedFilmLook:()=>undefined},
    '@/lib/cinematic/filmVoice2511':{voiceModeFields:()=>({})}, '@/lib/viralTopics':{getViralTopicById:()=>null},
    '@/lib/scenePreview':{PREVIA_CENAS_PUBLIC:true,previaEligible:()=>true,shouldRouteGenerateToPreview:()=>true},
    '@/lib/trialPedido':{trialPedidoVisivel:()=>false}, '@/lib/proximoEpisodioLink':{origemDoEpisodioNaPagina:()=>null},
    '@/lib/entrega/refusalNoticeServer':{lerAvisoDeRecusa:()=>null}, '@/lib/serverEvents':{writeServerEvent:()=>true},
    '@/lib/freeFilmPolicy':{paisDaListaConfirmado:()=>false,paisDoRequest:()=>null},
    '@/lib/internalAccounts':{contaDaCasaExata:()=>false}, '@/lib/growth/ofertaMesmoFilme0712':{sameFilmReleased:()=>false},
    '@/lib/telaDoFim2812':{telaLigada2812:()=>false}, '@/lib/cinematic/bichoFala2412':{bichoFalaLigado2412:()=>false},
    '@/lib/create/access':{fluxoAVisivel:()=>true}, '@/lib/engineLaunchAccess':{resolveKineo1Flag:async()=>null,seedance15sVisible:()=>true},
    './PedidoLocal':()=>null, './ScenePreviewClient':()=>null,
  },overrides)
  const el = await load(route).default({searchParams:{studio:'1',pedido:order.id}})
  return preview ? el.props : el.props.children.props
}
async function rehearsal() {
  for (const maint of ['0','1']) {
    const t = await tela(pessoa(150), GERADOR, {initialUserId:userId,fluxoA:true,seedance15:true},
      '/studio/create?maint='+maint, p=>p==='/api/first-film'?[{eligible:true,capReached:false}]:null)
    try {
      await t.assenta()
      assert.equal(t.de('/api/first-film').length,maint==='0'?1:0)
      assert.equal(t.aba.log.events.some(([name])=>name==='first_film_locked_shown'),maint==='0')
      assert.equal(t.de(FILMES).length,0)
    } finally { await close(t) }
  }
  console.log('PASS first-film eligibility in normal Studio, no lock in rehearsal')
}
async function dispatch(o) {
  const t = await tela(pessoa(150),client,{id:o.id,initialUserId:userId,fluxoA:true,seedance15:true},o.url,(p,b)=>{
    if (p===ESCRITOR) return [{script,language:'en'}]
    if (p===ANALISE) return [plan]
    if (p===active) return [{state:'none'}]
    if (p==='/api/generate-broll-plan') return [{globalStyle:'film',scenes:[{sceneNumber:1,brollPrompt:'light',shotType:'wide'}]}]
    if (p===FILMES) return new Promise(()=>{})
  },null,o.memory)

  globalThis.requestAnimationFrame = window.requestAnimationFrame
  try {
    await t.ate(()=>t.botao(/create my/i),'script')
    assert.equal(t.de(ESCRITOR).length,1)
    o.url = location.pathname + location.search
    assert.equal(q(o.url).has('autoanalyze'),false)
    o.review = [...t.aba.log.sessao]
    await t.clica(t.botao(/create my/i))
    await t.ate(()=>t.de(FILMES).length,'dispatch')
    o.g = t.de(FILMES)[0].generationId
    assert.equal(t.de(FILMES)[0].studio_order, o.id)
    o.sent = [...t.aba.log.sessao]
    const {saveFilmIdeas}=t.aba.m('lib/create/pedidoNaAba2912')
    const ideas = {video,list:[{title:'The keeper returns',prompt:'The keeper climbs the tower.',angle:'The keeper'}]}
    saveFilmIdeas('other',o.id,o.g,ideas)
    saveFilmIdeas(userId,o.id,'other-generation',ideas)
    assert.equal(JSON.parse(t.sessao.getItem('kineo:film-request:'+o.id)).resume.ideas,undefined)
    saveFilmIdeas(userId,o.id,o.g,ideas)
    o.seen = [...t.aba.log.sessao]
    assert.equal(JSON.parse(t.sessao.getItem('kineo:film-request:'+o.id)).resume.generation,o.g)
  } finally { await close(t) }
}
async function reload(o, point, cookie, mutant) {
  const review = point === 'review' || point === 'edited', paid = !['free','cartoon'].includes(point)
  const props = await server(o,cookie,false,point==='account'?'u2':userId)
  assert.equal(props.returning,true)
  let session = new Map(review ? o.review : point==='empty'?o.memory:point==='seen'?o.seen:o.sent)
  const key = 'kineo:film-request:'+o.id
  const data = JSON.parse(session.get(key))
  if (!paid) Object.assign(data.resume,{duration:15,...(point==='cartoon'?{voice:'characters',look:'animated3d'}:{})})
  if (point==='kling') data.resume.duration=15
  session.set(key,JSON.stringify(data))
  if (point.startsWith('safari')) session.clear()
  if (point==='edited') {
    const pointer='kineo:submitted:'+o.id
    session.set(pointer,new Map(o.sent).get(pointer))
  }
  const storage = { *[Symbol.iterator]() {
    localStorage.setItem('kineo_active_render_v1:u1',JSON.stringify({userId,stage:'rendering',renderId:'foreign-cut',startedAt:now-2000,quality:'cinematic_ai',duration:60}))
    yield* session
  } }
  const age = point==='late'?3600000:point==='5s'?5000:['scenes','kling'].includes(point)?120000:point==='1s'?239000:1200000
  now = (data.resume?.started ?? o.at)+age
  let answer = ['5s','scenes','network','kling','cartoon'].includes(point)?{state:'rendering',starting:point==='5s',slow:point==='kling'}
    : ['cut','1s','safariScenes'].includes(point)?{state:'rendering',assembling:true}
    : point==='legacy'?{state:'none',render_id:'cut'}
    : point==='removed'?{state:'removed'}
    : point==='missing'?{state:'none',missing:true}
    : ['failed','refused','edited'].includes(point)?{state:'failed',motivo:point==='refused'?'conteudo':undefined}
    : {...result,duration:paid?60:15}
  tick = poll = null
  let probes=0
  const seen=[]
  const response = (path,body,url) => {
    seen.push(url)
    if (path===active) {
      if (q(url).get('pedido')===o.id) {
        return [{...answer,owner_id:userId,pedido:point==='safariOther'?video:o.id,
          generation_id:o.g,resume:{...data.resume,id:o.id}}]
      }
      if (q(url).get('renderId')==='cut') return [result]
      if (q(url).get('generationId')!==o.g) return [{...result,video_url:'/other.mp4',generation_id:'other-id'}]
      if (++probes===1 && point==='network') throw Error('offline')
      return [{...answer,generation_id:o.g}]
    }
    if (path==='/api/season' && point==='noSeason') return [{season:null}]
    if (path==='/api/season' && q(url).get('videoId')===video) return [{season:{fromVideoId:video,language:'en',
      episodes:[2,3,4].map(n=>({n,title:'Beacon '+n,seed:'A new letter from the lighthouse '+n}))}}]
    if (path==='/api/film-complete/preview') return [{state:'ready',scenes:['Storm','Fog','Daylight']}]
    if (path==='/api/compose/status/cut') return [{phase:'done',video_id:video,final_video_url:movie,quality_mode:'cinematic_ai'}]
    if (path==='/api/film-preview/first' && q(url).get('g')===o.g) return [{fotos:[{cena:1,url:image}],historia:point==='cartoon'?undefined:{geracao:o.g,inicio:now-age,url:'/story.mp3',duracao:60,palavras:[],cenas:[0]}}]
    if (path==='/api/film-preview/covers') return [{capas:[{url:image,nitida:true}]}]
    if (!paid && path.endsWith('/credits')) return [free]
    if (!paid && path==='/api/me/plan') return [{plan:'free'}]
  }
  const t=await tela(pessoa(150),client,props,o.url,response,mutant,storage)

  try {
    await t.assenta()
    if (review) {
      assert.equal(screen(t),'script','edited review wins')
      assert.equal(probes,0)
      assert.ok(t.botao(/create my/i),'review restored')
      if (cookie) {
        await t.clica(t.botao(/letter was dated/i),'open scene')
        await t.aba.escrever(p=>!!p['data-film-scene-speech'],'My edited words.','speech')
        await t.aba.escrever(p=>!!p['data-film-scene-visual'],'A red boat at dawn','visual')
        o.review = [...t.aba.log.sessao]
      } else {
        assert.ok(t.acha(p=>p.value==='My edited words.').length)
        assert.ok(t.acha(p=>p.value==='A red boat at dawn').length)
      }
    } else if (['missing','empty','account','removed','legacy','safariOther'].includes(point)) {
      assert.ok(!seen.some(u=>u.includes('/api/compose/status/')),'never poll a removed cut')
      assert.deepEqual(t.idas,['/create/film?checkout_return='+o.id])
      if(!['missing','removed','legacy'].includes(point)) assert.equal(probes,0)
    } else if (['failed','refused'].includes(point)) {
      assert.equal(screen(t),'failed',t.texto(page(t)).slice(0,120))
      await t.clica(t.botao(/edit|change/i),'return to idea')
      assert.match(t.idas.at(-1) ?? '', /^\/create\/film/)
    } else {
      assert.deepEqual(t.idas,[],'stay through a network interruption')
      assert.ok(probes,'probe by generation')
      if (point==='network') {
        assert.equal(screen(t),'filming')
        await tick(); await t.assenta()
        assert.ok(probes>=2)
      }
      if (answer.state!=='completed') {
        assert.equal(screen(t),'filming',point)
        assert.match(t.texto(page(t)),age>=600000?/taking longer/:age===239000?/2–7 min left/:age===120000?/3–8 min left/:/5–10 min left/)
        if (point!=='5s') {
          await t.ate(()=>seen.some(u=>u.startsWith('/api/film-preview/covers')),'pictures checked '+seen.join(' '))
          assert.ok(t.acha(p=>p.src===image || JSON.stringify(p.style??{}).includes(image)).length,'own picture')
          if (point!=='cartoon') assert.ok(t.acha(p=>p.src==='/story.mp3').length,'narration')
        }
        answer=result
        if(point==='1s') now+=1000
        await (poll ?? tick)()
        await t.assenta(12)
      }
      ready(t)
      const shelf=t.acha(p=>p['data-legacy-block']==='sugestoes')[0]
      if (point==='noSeason') assert.equal(shelf,undefined)
      else assert.match(t.texto(shelf),point==='seen'?/The keeper returns/:/Beacon 2/,'same film shelf '+point)
      if (point==='noSeason') assert.equal(t.acha(p=>p.className==='kd-options').length,0,'no unrelated suggestions')
      else assert.ok(t.acha(p=>p['data-episodio-pronto']).length>=3,'saved suggestions')
      if (point==='free') assert.ok(t.acha(p=>p['data-kineo']==='film15-full-version-upsell').length,'rest of film')
      if (point==='done') {
        await t.clica(t.botao(/start something new/i))
        for (const k of [key,'kineo:submitted:'+o.id,'kineo:film-library-return:v1:checkout:'+o.id]) {
          assert.ok(!t.sessao.getItem(k),'forget order '+k)
        }
        assert.equal(location.pathname+location.search,'/create/film','clean URL')
      }
    }
    // The ready screen asks for this film's own next chapters, once, exactly like someone who never left. Neither is a charge.
    const once=t.pedidos.filter(([p,b])=>b && ['/api/season','/api/film-complete/preview'].includes(p))
    assert.ok(once.every(([,b])=>(typeof b==='string'?JSON.parse(b):b).videoId===video),'only this film')
    assert.ok(['/api/season','/api/film-complete/preview'].every(p=>once.filter(x=>x[0]===p).length<=1),'asked once')
    const writes=t.pedidos.filter(([p,b])=>(b && !['/api/film-preview/covers','/api/track-signup-source','/api/season','/api/film-complete/preview'].includes(p)) || /generate-|analyze-|stripe|charge|^\/api\/compose$|prewarm|render-jobs|visual-cues/.test(p))
    // A restored review is on screen again: the script may be read once while the person decides. Nothing is written or charged.
    const early=['review','edited'].includes(point)?writes.filter(([p])=>p===ANALISE):[]
    assert.ok(early.length<=1,'one early reading of the restored script')
    assert.deepEqual(writes.filter(x=>!early.includes(x)),[],'no writing, generation or checkout')
    assert.ok(!seen.some(u=>u.includes('foreign-cut')))
    if(!mutant) console.log('PASS',point,cookie?'cookie':'expired','writes',writes.length)
  } finally { await close(t) }
}
function localProof(o, overrides={}) {
  const memory=new Map(o.sent)
  const storage=new Proxy({
    getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),
  },{ownKeys:()=>[...memory.keys()],getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})})
  Object.assign(globalThis,{sessionStorage:storage,document:{},window:{sessionStorage:storage,location:new URL(o.url,origin)}})
  const api=loader({},overrides)('lib/create/pedidoNaAba2912')
  const key='kineo:submitted:'+o.id, full='kineo:film-request:'+o.id
  const submitted=JSON.parse(memory.get(full)).resume
  const review=JSON.parse(new Map(o.review).get(full)).resume
  api.saveFilmReturn(userId,o.id,{...review,script:'My next script.'})
  assert.equal(memory.has(key),false,'review supersedes pointer')
  assert.equal(api.readFilmRequest(userId,o.id).resume.script,'My next script.')
  const replacement={...submitted,started:now,generation:'new-generation',reducedFrom:'60'}
  api.saveFilmReturn(userId,o.id,replacement)
  assert.equal(api.readFilmRequest(userId,o.id).resume.generation,replacement.generation,'new submission')
  assert.equal(api.submittedRequest(userId,o.id)?.reducedFrom,'60','keep reduction')
  const stale={...replacement,owner:userId,id:o.id,started:now-86400001}
  storage.setItem(key,JSON.stringify(stale))
  assert.equal(api.submittedRequest(userId,o.id),undefined,'expired on read')
  assert.ok(!memory.has(key))
  storage.setItem(key,JSON.stringify(stale))
  storage.setItem(full,JSON.stringify({at:now-86400001}))
  api.sendFilmRequest(userId,draft,'/studio/create?prompt=Another+idea')
  assert.ok(!memory.has(key) && !memory.has(full),'prune on send')
}
async function signedOrder(o,mutate=false) {
  let row
  const db={from(){return this},insert(x){row=x;return this},select(){return this},eq(){return this},maybeSingle(){return {data:row}}}
  const load=createOfflineLoader({source:(file,src)=>mutate&&file==='lib/cinematic/claim.ts'?
    src.replace('...(input.studioOrder ? [input.studioOrder] : []),',''):src})
  const api=load('lib/cinematic/claim')
  const args={db,userId,secret:'fixture',generationId:o.g,quality:'cinematic_ai',engine:'seedance',creditCost:15,
    fingerprint:'a'.repeat(64),studioOrder:{id:o.id,language:'en',duration:15,voice:'characters',scriptMode:'ai',reducedFrom:'60'}}
  const result=await api.acquireCinematicClaim(args)
  assert.equal(result.kind,'acquired',result.error)
  assert.equal((await api.loadVerifiedCinematicClaim(args)).claim.studioOrder.id,o.id)
  row.metadata.studio_order={...row.metadata.studio_order,id:video}
  assert.equal((await api.loadVerifiedCinematicClaim(args)).ok,false,'order bound by signature')
}
async function directStatus(mutant=false, idade=1801000, espera=404) {
  const path='app/api/compose/status/[renderId]/route.ts'
  const db={auth:{getUser:()=>({data:{user:{id:userId}}})},from(){return this},select(){return this},
    eq(){return this},or(){return this},limit(){return {data:[]}},maybeSingle(){return {data:null}}}
  const load=createOfflineLoader({
    env:{NEXT_PUBLIC_SUPABASE_URL:origin,SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    mocks:{
      'next/server':{NextResponse:{json:(body,init)=>({body,status:init?.status??200})}},
      '@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db},
      '@/lib/credits/renderIntent':{getRenderIntent:()=>({userId,quality:'cinematic_ai',duration:60,cost:15})},
      '@/lib/cinematic/claim':{loadSettledCinematicClaimForRender:()=>({ok:true,claim:{status:'settled'},
        composeDoneAt:idade===null?undefined:new Date(normal()-idade).toISOString()})},
      '@/lib/compose':{pollCreatomateRender:()=>({status:'rendering'})},
    },
    source:(file,src)=>file===path && mutant?src.replace('resumeRequested && prepaid.claim','false && prepaid.claim'):src,
  })
  const res=await load(path).GET({nextUrl:new URL('/api/compose/status/cut?resume=1',origin),headers:new Headers()},{params:{renderId:'cut'}})
  assert.equal(res.status===404,espera===404,espera===404?'reject deleted render':'slow final cut keeps its answer '+res.status)
}
async function routeProof(o, mutant) {
  const ago=ms=>new Date(Date.now()-ms).toISOString()
  const claim = [], correct = { id:video, user_id:userId, render_id:'cut', video_url:movie, status:'completed',created_at:ago(10000) }
  let birth=null
  const tables={events:claim,videos:[{...correct,user_id:'other',video_url:'/private.mp4'},{...correct,render_id:'new',video_url:'/latest.mp4'},correct]}
  const db={from(name){
    let rows=tables[name]
    return {select(){return this},eq(k,v){
      rows=rows.filter(x=>(k==='metadata->studio_order->>id'?x.metadata?.studio_order?.id:x[k])===v)
      return this
    },or(filter){
      if (filter==='published_via.is.null,published_via.neq.quarantine') rows=rows.filter(x=>x.published_via!=='quarantine')
      return this
    },in(k,v){assert.equal(k,'metadata->>status');rows=rows.filter(x=>v.includes(x.metadata.status));return this},
    limit(n){return {data:rows.slice(0,n)}},maybeSingle(){return {data:rows[0]}}}
  }}
  const load=createOfflineLoader({
    globals:{Date},
    env:{NEXT_PUBLIC_SUPABASE_URL:origin,SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    mocks:{'next/server':{NextResponse:{json:body=>body}},'@/lib/supabase/server':{createClient:()=>({auth:{getUser:()=>({data:{user:{id:userId}}})}})},
      '@supabase/supabase-js':{createClient:()=>db},'@/lib/cinematic/claim':{loadVerifiedCinematicClaim:()=>({ok:true,claim:birth}),
        verifyCinematicClaimRow:({row})=>({ok:!row.invalid,claim:birth}), CINEMATIC_CLAIM_EVENT:'birth', CINEMATIC_CLAIM_PATH:'start', CINEMATIC_DELIVERABLE_REFUND_REASONS:new Set()},
      '@/lib/cinematic/qualityRejection':{},'@/lib/cinematic/sceneRetry':{}},
    source:(file,s)=>mutant && file===mutant[0]?s.replace(mutant[1],mutant[2]):s,
  })
  const c=load('lib/composeClaim')
  const id=c.composeClaimId(userId,o.g), signed={userId,generationId:o.g,claimId:id,status:'done',renderId:'cut',quality:'cinematic_ai',cost:1}
  claim.push({id,user_id:userId,name:c.COMPOSE_CLAIM_EVENT,path:c.COMPOSE_CLAIM_PATH,session_id:o.g,
    metadata:{generation_id:o.g,status:'done',render_id:'cut',quality:signed.quality,cost:1,authority:c.signComposeClaim('fixture',signed)}})
  const get=g=>load('app/api/compose/active/route').GET({url:origin+active+'?generationId='+g})
  assert.equal((await get(o.g)).video_url,movie,'owned exact film')
  const safari=()=>load('app/api/compose/active/route').GET({url:origin+active+'?pedido='+o.id})
  const event={name:'birth',path:'start',user_id:userId,session_id:o.g,metadata:{status:'settled',studio_order:{id:o.id}}}
  claim.push(event)
  birth={status:'settled',userId,generationId:o.g,engine:'seedance',startedAt:ago(1200000),studioOrder:{id:o.id,duration:60}}
  assert.equal((await safari()).resume.generation,o.g,'signed order')
  event.invalid=true
  assert.equal((await safari()).missing,true,'invalid order signature')
  event.invalid=false
  birth.studioOrder.id=video
  assert.equal((await safari()).missing,true,'no unproven link')
  birth.studioOrder.id=o.id
  claim.push({...event,session_id:'other-generation'})
  assert.equal((await safari()).missing,true,'ambiguous order')
  claim.pop()
  correct.created_at=ago(1800001)
  assert.equal((await safari()).missing,true,'old delivery')
  tables.videos.pop()
  const meta=claim[0].metadata
  assert.equal((await get(o.g)).state,'removed','missing timestamp')
  meta.completed_at=ago(119000)
  assert.equal((await get(o.g)).assembling,true,'wait for row')
  meta.completed_at=ago(-700)
  assert.equal((await get(o.g)).state,'rendering','clock ahead by a moment')
  meta.completed_at=ago(480000)
  assert.equal((await get(o.g)).state,'rendering','slow final cut is still coming')
  meta.completed_at=ago(1801000)
  assert.equal((await get(o.g)).state,'removed','deleted after grace')
  tables.videos.push({...correct,published_via:'quarantine'})
  assert.equal((await get(o.g)).state,'removed','quarantine')
  meta.completed_at=ago(1000)
  assert.equal((await get(o.g)).state,'removed','quarantine during grace')
  const cut=claim.shift()
  assert.equal((await safari()).state,'rendering','recent filming')
  claim.unshift(cut)
  birth=null
  assert.equal((await get('no-such-order')).missing,true)
  birth={status:'pending',falModels:[]}
  assert.equal((await get('starting-order')).starting,true)
  birth={status:'settled',falModels:['kling']}
  assert.equal((await get('filming-order')).slow,true)
  birth={status:'released',creditCost:0,response:{motivo:'conteudo'}}
  assert.equal((await get('refused-order')).motivo,'conteudo')
  claim[0].metadata.render_id='new'
  assert.equal((await get(o.g)).degraded,true)
}
async function previewProof(o){
  const path=studio+'previa/ScenePreviewClient.tsx',url='/studio/previa?pedido='+o.id
  const open=async (cookie,session)=>tela(pessoa(150),path,await server(o,cookie,true),url,
    (p,b)=>p==='/api/scene-preview'?[b?{script:PRONTO,scenes:[],language:'en',previewId:video}:{left:1,last:{script:'Other movie'}}]:null,null,session)
  const a=await open(true,o.memory)
  await a.clica(a.botao(/See free preview/))
  const saved=[...a.aba.log.sessao]
  await close(a)
  const b=await open(false,saved)
  try{
    assert.equal(b.texto(b.acha((_,tag)=>tag==='pre')[0]),PRONTO)
    assert.ok(b.de('/api/scene-preview').every(x=>!x))
    assert.deepEqual(b.idas,[])
  }finally{await close(b)}
}
async function mutants(o){
  const local='lib/create/pedidoNaAba2912.ts',page=studio+'create/page.tsx'
  const change=(path,from,to)=>({[path]:fs.readFileSync(path,'utf8').replace(from,to)})
  localProof(o)
  for(const [from,to,reason] of [
    ['if (previous?.owner === owner)','if (false)',/review supersedes pointer/],
    ['reducedFrom: resume.reducedFrom','reducedFrom: undefined',/keep reduction/],
    ['Date.now() - item.started > day','false',/expired on read/],
    ['Date.now() - time > day','false',/prune on send/],
    ['saveRequest(owner, id, { resume })',"if (resume.kind === 'review') saveRequest(owner, id, { resume })",/new submission/],
  ]) assert.throws(()=>localProof(o,change(local,from,to)),reason)
  const malformed=async overrides=>assert.rejects(server({...o,id:'inventado-123'},false,false,userId,overrides),/^Error: redirect \/create\/film$/)
  await malformed()
  await assert.rejects(malformed(change(page,'rawId !== undefined && !id','false')),/Missing expected rejection/)
  await signedOrder(o)
  await assert.rejects(signedOrder(o,true),/order bound by signature/)
  await directStatus()
  await directStatus(false,480000,200)
  await directStatus(false,null,200)
  await assert.rejects(directStatus(true),/reject deleted render/)
  console.log('PASS replacement, edited review, reducedFrom, expiry, pruning, UUID and signed binding mutants')
  await routeProof(o)
  const route='app/api/compose/active/route.ts'
  for(const [file,from,to,reason] of [
    [route,/\.eq\('user_id', userId\)(?=\.eq\('render_id', renderId\))/,'',/owned exact film/],
    [route,'if (!data && awaitingVideoRow(completedAt))','if (!data)',/missing timestamp/],
    ['lib/create/filmReturnTiming3012.ts','age <= 1_800_000','age <= 5_400_000',/deleted after grace/],
    ['lib/create/filmReturnTiming3012.ts','age <= 1_800_000','age <= 120_000',/slow final cut/],
    ['lib/create/filmReturnTiming3012.ts','CLOCK_SKEW_MS = 60_000','CLOCK_SKEW_MS = 0',/clock ahead/],
    [route,/\.or\('published_via.is.null,published_via.neq.quarantine'\)|data\?\.published_via === 'quarantine' \|\| /g,'',/quarantine/],
    [route,'if (hidden.data) return','if (false) return',/quarantine during grace/],
    [route,'if (!verified.ok) return absent()','',/invalid order signature/],
    [route,'film.studioOrder?.id !== order || ','',/no unproven link/],
    [route,'rows.data?.length !== 1','!rows.data?.length',/ambiguous order/],
    ['lib/create/filmReturnTiming3012.ts','age < 30 * 60_000','age < 60 * 60_000',/old delivery/],
  ]) await assert.rejects(routeProof(o,[file,from,to]),reason)
  await assert.rejects(reload(o,'done',false,['reset',GERADOR,'forgetFilmOrder(initialUserId, requestId)','void 0']),/forget order/)
  await assert.rejects(reload(o,'legacy',false,['old cut','lib/create/resumeSubmittedFilm2912.ts',
    "source === 'reload' && d.state === 'none' && d.render_id","false"]),/never poll a removed cut|checkout_return/)
  await assert.rejects(reload(o,'done',false,['latest film','lib/create/resumeSubmittedFilm2912.ts',
    "read('/api/compose/active?generationId=' + encodeURIComponent(id))","read('/api/compose/active')"]),/probe by generation/)
  await assert.rejects(reload(o,'network',false,['network exit',GERADOR,'const job = await submittedFilm(id, initialUserId)',
    "const job = await submittedFilm(id, initialUserId); if (!job) { window.location.replace('/create/film'); return }"]),/stay through a network interruption/)
  console.log('PASS owner, deletion, grace, quarantine, order proof, ambiguity, age, reset, polling, latest, network mutants')
}
try {
  await rehearsal()
  const o=order()
  await dispatch(o)
  await mutants(o)
  await previewProof(o)
  console.log('PASS preview, expired cookie')
  const second=order()
  await dispatch(second)
  assert.notEqual(o.g,second.g)
  assert.notEqual(o.id,second.id)
  o.sent.push(...second.sent.filter(([key])=>key.endsWith(second.id)))
  await reload(second,'done',false)
  await reload(second,'late',false)
  for(const point of ['removed','legacy','safariScenes','safariReady','safariOther']) await reload(o,point,false)
  for (const cookie of [true,false]) for (const point of ['review','5s','scenes','cut','1s','done','seen','failed','refused','network','empty','missing','account','free','cartoon','kling','noSeason']) await reload(o,point,cookie)
  await reload(o,'edited',false)
  await assert.rejects(reload(o,'edited',false,['stale pointer',client,'saved?.resume ?? pointer','pointer ?? saved?.resume']),/edited review wins/)
  console.log('PASS edited review over previous refusal mutant')
} catch(e) { process.stderr.write(e.stack+'\n'); process.exitCode=1 }
finally { Date.now=normal; globalThis.setTimeout=later }
process.exit(process.exitCode??0)

