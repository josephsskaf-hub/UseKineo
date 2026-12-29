import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import ts from 'typescript'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const read = path => fs.readFileSync(path,'utf8')
const load = createOfflineLoader()
const gate = load('lib/cinematic/newFilmPolicy.ts')
const omni = load('lib/cinematic/omniPagante35s0612.ts')
const short = load('lib/cinematic/filme15sSemH30212.ts')
const wide = load('lib/cinematic/fatia16sSemH30612.ts')
const src = read('app/api/generate-video-cinematic/route.ts')
const start = src.indexOf('    const requestedFilmAspect =')
const end = src.indexOf('    const upfrontDebit = await ensureCinematicDebit(cost)')
assert.ok(start > 0 && start < end && src.indexOf('if (retiredVideoModel(body.engine)') < start)
assert.match(src, /if \(retiredVideoModel\(body.engine\)/)
const run = new vm.Script(ts.transpile('(async()=>{'+src.slice(start,end)+'return await ensureCinematicDebit(cost)})()', {target:ts.ScriptTarget.ES2022}))
let checked=0
async function check(duration,aspect,ok,extra={}) {
  let debits=0, released=0
  const db={from(){return {select(){return this},eq(){return this},like(){return this},is(){return this},neq(){return this},count:0}}}
  const ctx={
    tempos2912:{fim(){}},
    ...gate,...omni,...short,...wide,...load('lib/durationByEngine.ts'),
    duration,aspectRequested:aspect,body:{engine:'seedance'},wantsKling:false,wantsVeo:false,wantsSora:false,
    user:{id:'test'},generationId:'mock',isServiceJob:false,costQuality:'cinematic_ai',cost:1,
    isPaidUser:true,currentProfile:{has_paid:true},PAID_PLANS:new Set(),currentPlan:'pro',
    isPayingPlan:()=>true,planVal:'pro',trialActive:false,regionFreeFilmAdmitted:false,freeWeeklyAdmitted:false,
    KLING4_TRIAL_LIVE:true,KLING4_TRIAL_MAX_SECONDS:15,kidsPedidoAdmitido:false,
    desenhoInfantil:{ativo:false},estrelaAtiva:false,hd1080SobretaxaDe:()=>0,contaDaCasaExata2511:()=>false,
    cinematicAdmin:db,billingReference:'test',motorDoFilmeGratis2511:async()=>null,vozPedida2511:()=> 'narrador',
    kling4TrialEligible:()=>true,kling4GratisPassaNaTrava:async()=>true,kling4GratisDentroDoTeto:async()=>true,
    retomadaDoGratisSemH3_1012:()=>false,kling4TetoEhRobo:()=>false,
    releaseBirthClaim:async()=>{released++},ensureCinematicDebit:async()=>{debits++;return {status:200}},
    NextResponse:{json:(body,opts)=>({...body,...opts})},...extra,
  }
  const reply=await run.runInNewContext(ctx)
  assert.equal(debits,Number(ok),duration+' '+aspect+' '+Object.keys(extra))
  assert.equal(released,Number(!ok))
  assert.equal(reply.status,ok?200:422)
  if(!ok)assert.equal(reply.charged,false)
  checked++
}
for(const seconds of [15,30,35,45,60]){
  await check(seconds,'9:16',true)
  for(const a of ['1:1','4:5'])for(const home of [true,false])await check(seconds,a,false,{contaDaCasaExata2511:()=>home})
  await check(seconds,'16:9',seconds!==15)
  await check(seconds,'9:16',false,{estrelaAtiva:true})
}
const trial={isPaidUser:false,currentProfile:{has_paid:false},trialActive:true,isPayingPlan:()=>false}
await check(15,'9:16',true,trial)
await check(15,'1:1',false,trial)
await check(15,'9:16',false,{...trial,kling4GratisDentroDoTeto:async()=>false})
await check(15,'9:16',false,{motorDoFilmeGratis2511:async()=>'reserva'})
await check(35,'9:16',true,{desenhoInfantil:{ativo:true}})
await check(60,'9:16',false,{vozPedida2511:()=> 'personagens'})
for(const seconds of [30,35,45,60]) {
  await check(seconds,'9:16',false,trial)
  await check(seconds,'9:16',false,{vozPedida2511:()=> 'personagens'})
}
console.log(checked,'requests through actual pre-debit code, no live credentials')
for(const s of ['h3','H3Max','cinematic_h3max','minimax','minimax/h3/text-to-video','fal-ai/minimax/hailuo-02','minimax/h3-max/recast'])assert.ok(gate.retiredVideoModel(s))
for(const s of ['seedance','kling/v4/text-to-video','google/gemini-omni-flash/image-to-video'])assert.equal(gate.retiredVideoModel(s),false)
for(const seconds of [30,35,45,60]){
  const via=omni.resolverViaMultiBloco0612({casaExata:false,paganteAtivo:true,segundosAlvo:seconds,aspecto:'9:16',ehStandard:true,estrelaAtiva:false,modoVoz:'narrador'})
  for(const idsAceitos of [[],['accepted']]){
    const result=omni.resolverDesfechoDespachoMultiBloco0612({via,despacho:{ok:false,idsAceitos,blocosFalhos:[1],motivo:'failed'}})
    assert.equal(result.acao,'estornar_sem_h3')
    assert.equal(result.caiuNoH3,false)
  }
}
const dispatch=src.slice(src.indexOf('    const submittedScenes = kling4Trial?.job'),src.indexOf('    if (desfechoMultiBloco0612.desfechoEvento'))
assert.ok(dispatch.length)
for(const job of [null,{requestId:'id',model:'kling'}]){
  let sent=0
  const v=await vm.runInNewContext('(async()=>{'+dispatch+'return submittedScenes})()',{
    tempos2912:{aceito(){}},kling4Trial:{job},despachoMultiBloco0612:null,ehStandardMultiBloco0612:true,usedModel:'seedance',SEEDANCE_MODEL:'seedance',submitAllScenes(){sent++},
  })
  assert.equal(sent,0)
  assert.equal(v.ids.length,job?1:0)
}
const network = createOfflineLoader({env:{FAL_KEY:'offline'},mocks:{'@/lib/safety/nudityPolicy':{},'@/lib/rateLimit':{},'@/lib/semConviteDeLetreiro':{}}})
const {submitFalQueueOnce}=network('lib/falQueue.ts')
for(const model of ['minimax/h3-max-turbo/text-to-video','minimax/h3/image-to-video','minimax/h3-max/recast']){
  await assert.rejects(submitFalQueueOnce(model,{}),e=>e.status===410 && !e.ambiguous)
}
assert.doesNotMatch(read('lib/kling4TrialFallback.ts'),/fetch\(/)
assert.match(read('lib/kling4PaidAsyncStatus.ts'),/!marker.fallback_started && retiredVideoModel/)
const studio=load('lib/mcp/studioMcp.ts')
assert.doesNotMatch(JSON.stringify(studio.engineCatalog([])),/minimax|\bh3\b/i)
assert.equal(studio.validateCreateInput({engine:'h3',idea:'test'},[]).ok,false)
assert.equal(studio.validateCreateInput({engine:'seedance',duration:60,aspect:'1:1',idea:'test'},[]).ok,false)
assert.equal(studio.validateCreateInput({engine:'seedance',duration:35,aspect:'9:16',idea:'test'},[]).ok,true)
assert.match(studio.studioEngineLabelDoFilme('seedance','2026-12-14','h3_max_turbo'),/MiniMax/)
assert.doesNotMatch(load('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME,/MiniMax/)
console.log('OK. Model aliases, refund decisions, dispatch, transport, studio and history')

// Failures in a later poll must not start a fresh H3 job either.
let reserveCalls=0
const claim={quality:'cinematic_ai',response:{duration:15,aspect:'9:16',kling4_trial:{
  version:'kling4_trial_2810',engine_used:'kling4',original_request_id:'one',
}},falRequestIds:['one'],authorizedCompletedUrls:[null]}
const adapters=createOfflineLoader({mocks:{
  '@/lib/kling4Trial':{KLING4_T2V_MODEL:'kling/v4/text-to-video',KLING4_I2V_MODEL:'kling/v4/image-to-video'},
  '@/lib/cinematic/claim':{
    RESERVA_SEEDANCE_MODEL:'minimax/h3-max-turbo/text-to-video',
    RESERVA_H3_MODEL:'minimax/h3-max-turbo/image-to-video',
    loadVerifiedCinematicClaim:async()=>({ok:true,claim}),
  },
  '@/lib/kling4PaidQueue':{},'@/lib/kling4PromoCarry':{},'@/lib/serverEvents':{},'@/lib/kling4TrialBudget':{},
  '@/lib/cinematic/reservaComImagem2011':{},
}})
const fallback=adapters('lib/kling4TrialFallback.ts')
const submit=async()=>{reserveCalls++;return 'unexpected'}
for(const reason of ['provider_failed','timeout']){
  const result=await fallback.ensureKling4TrialFallback({claim,reason,submit,submitH3:submit})
  assert.equal(result.noAccepted,true)
  assert.equal(result.pending,false)
}
const paid=adapters('lib/kling4PaidAsyncStatus.ts')
for(const seconds of [15,30,60]){
  const count=seconds/15
  const current={quality:'cinematic_hollywood',falRequestIds:Array(count).fill('id'),falModels:Array(count).fill('kling/v4/text-to-video'),
    authorizedCompletedUrls:Array(count).fill(null),response:{duration:seconds,kling4_paid:{
    version:'kling4_paid_2810',promo:false,seconds,engine_used:'kling4',submitted_at:'2026-12-14T00:00:00Z',
    chunk_scenes:Array(count).fill({prompt:'original',duration:15}),fallback_prompts:Array(count*3).fill('original'),fallback_budget_reserved:true,
  }}}
  for(const [status,expected,minutes] of [['failed','fallback_empty',1],['processing','pending',1],['processing','fallback_empty',25],['done','ready',25]]){
    const advance=await paid.advanceKling4PaidStatus({claim:current,now:Date.parse('2026-12-14T00:00:00Z')+minutes*60000},{poll:async()=>({status,url:status==='done'?'https://example.test/clip.mp4':null}),submit})
    assert.equal(advance.kind,expected)
  }
}
assert.equal(reserveCalls,0)
console.log('Trial and paid polling, no retired reservation')
