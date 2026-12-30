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
async function server(order, cookie, preview=false, owner=userId) {
  const route = studio + (preview ? 'previa' : 'create') + '/page.tsx'
  const mocks = Object.fromEntries([...fs.readFileSync(route,'utf8').matchAll(/from '([^']+)'/g)].map(([,k])=>[k,{}]))
  for (const name of ['react']) delete mocks[name]
  const db = {auth:{getUser:async()=>({data:{user:{id:owner,email:'user@example.test'}}})},from(){return this},select(){return this},eq(){return this},maybeSingle(){return {data:{}}}}
  const pure = loader()
  const load = loader({...mocks,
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
  })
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
  const review = point === 'review', paid = !['free','cartoon'].includes(point)
  const props = await server(o,cookie,false,point==='account'?'u2':userId)
  assert.equal(props.returning,true)
  let session = new Map(review ? o.review : point==='empty'?o.memory:point==='seen'?o.seen:o.sent)
  const key = 'kineo:film-request:'+o.id
  const data = JSON.parse(session.get(key))
  if (!paid) Object.assign(data.resume,{duration:15,...(point==='cartoon'?{voice:'characters',look:'animated3d'}:{})})
  if (point==='kling') data.resume.duration=15
  session.set(key,JSON.stringify(data))
  const storage = { *[Symbol.iterator]() {
    localStorage.setItem('kineo_active_render_v1:u1',JSON.stringify({userId,stage:'rendering',renderId:'foreign-cut',startedAt:now-2000,quality:'cinematic_ai',duration:60}))
    yield* session
  } }
  const age = point==='late'?3600000:point==='5s'?5000:['scenes','kling'].includes(point)?120000:point==='1s'?239000:1200000
  now = (data.resume?.started ?? o.at)+age
  let answer = ['5s','scenes','network','kling','cartoon'].includes(point)?{state:'rendering',starting:point==='5s',slow:point==='kling'}
    : ['cut','1s'].includes(point)?{state:'none',render_id:'cut'}
    : point==='missing'?{state:'none',missing:true}
    : ['failed','refused'].includes(point)?{state:'failed',motivo:point==='refused'?'conteudo':undefined}
    : {...result,duration:paid?60:15}
  tick = poll = null
  let probes=0
  const seen=[]
  const response = (path,body,url) => {
    seen.push(url)
    if (path===active) {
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
      assert.equal(screen(t),'script')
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
    } else if (['missing','empty','account'].includes(point)) {
      assert.deepEqual(t.idas,['/create/film?checkout_return='+o.id])
      if(point!=='missing') assert.equal(probes,0)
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
    }
    // The ready screen asks for this film's own next chapters, once, exactly like someone who never left. Neither is a charge.
    const once=t.pedidos.filter(([p,b])=>b && ['/api/season','/api/film-complete/preview'].includes(p))
    assert.ok(once.every(([,b])=>(typeof b==='string'?JSON.parse(b):b).videoId===video),'only this film')
    assert.ok(['/api/season','/api/film-complete/preview'].every(p=>once.filter(x=>x[0]===p).length<=1),'asked once')
    const writes=t.pedidos.filter(([p,b])=>(b && !['/api/film-preview/covers','/api/track-signup-source','/api/season','/api/film-complete/preview'].includes(p)) || /generate-|analyze-|stripe|charge|^\/api\/compose$|prewarm|render-jobs|visual-cues/.test(p))
    assert.deepEqual(writes,[],'no writing, generation or checkout')
    assert.ok(!seen.some(u=>u.includes('foreign-cut')))
    if(!mutant) console.log('PASS',point,cookie?'cookie':'expired','writes',writes.length)
  } finally { await close(t) }
}
async function routeProof(o, mutant) {
  const claim = [], correct = { id:video, user_id:userId, render_id:'cut', video_url:movie, status:'completed' }
  let birth=null
  const tables={events:claim,videos:[{...correct,user_id:'other',video_url:'/private.mp4'},{...correct,render_id:'new',video_url:'/latest.mp4'},correct]}
  const db={from(name){
    let rows=tables[name]
    return {select(){return this},eq(k,v){rows=rows.filter(x=>x[k]===v);return this},maybeSingle(){return {data:rows[0]}}}
  }}
  const load=createOfflineLoader({
    env:{NEXT_PUBLIC_SUPABASE_URL:origin,SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    mocks:{'next/server':{NextResponse:{json:body=>body}},'@/lib/supabase/server':{createClient:()=>({auth:{getUser:()=>({data:{user:{id:userId}}})}})},
      '@supabase/supabase-js':{createClient:()=>db},'@/lib/cinematic/claim':{loadVerifiedCinematicClaim:()=>({ok:true,claim:birth}), CINEMATIC_DELIVERABLE_REFUND_REASONS:new Set()},
      '@/lib/cinematic/qualityRejection':{},'@/lib/cinematic/sceneRetry':{}},
    source:(file,s)=>file==='app/api/compose/active/route.ts'&&mutant?s.replace(mutant,''):s,
  })
  const c=load('lib/composeClaim')
  const id=c.composeClaimId(userId,o.g), signed={userId,generationId:o.g,claimId:id,status:'done',renderId:'cut',quality:'cinematic_ai',cost:1}
  claim.push({id,user_id:userId,name:c.COMPOSE_CLAIM_EVENT,path:c.COMPOSE_CLAIM_PATH,session_id:o.g,
    metadata:{generation_id:o.g,status:'done',render_id:'cut',quality:signed.quality,cost:1,authority:c.signComposeClaim('fixture',signed)}})
  const get=g=>load('app/api/compose/active/route').GET({url:origin+active+'?generationId='+g})
  assert.equal((await get(o.g)).video_url,movie,'owned exact film')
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
  await routeProof(o)
  await assert.rejects(routeProof(o,/(?<=duration'\))\.eq\('user_id', userId\)(?=\.eq\('render_id', renderId\))/),/owned exact film/)
  await assert.rejects(reload(o,'done',false,['latest film','lib/create/resumeSubmittedFilm2912.ts',
    "read('/api/compose/active?generationId=' + encodeURIComponent(id))","read('/api/compose/active')"]),/probe by generation/)
  await assert.rejects(reload(o,'network',false,['network exit',GERADOR,'const job = await submittedFilm(id, initialUserId)',
    "const job = await submittedFilm(id, initialUserId); if (!job) { window.location.replace('/create/film'); return }"]),/stay through a network interruption/)
  console.log('PASS signed generation; killed 3/3 mutants: owner, latest, network')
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
  for (const cookie of [true,false]) for (const point of ['review','5s','scenes','cut','1s','done','seen','failed','refused','network','empty','missing','account','free','cartoon','kling','noSeason']) await reload(o,point,cookie)
} catch(e) { process.stderr.write(e.stack+'\n'); process.exitCode=1 }
finally { Date.now=normal; globalThis.setTimeout=later }
process.exit(process.exitCode??0)

