// Execute actual route statements with safe in-memory dependencies. Financial
// HMAC/ledger/races are exercised separately by test-quality-rejection.
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const src=fs.readFileSync('app/api/compose/route.ts','utf8')
const ast=ts.createSourceFile('route.ts',src,99,true)
const load=createOfflineLoader(), timeline=load('@/lib/cinematic/timelineContract')
let checks=0
const eq=(a,b)=>{assert.deepEqual(a===undefined?undefined:JSON.parse(JSON.stringify(a)),b);checks++}
function find(test){let result;function visit(n){if(!result&&test(n))result=n;ts.forEachChild(n,visit)}visit(ast);assert.ok(result);return result}
function evaluate(code,scope){const box={exports:{}};vm.runInNewContext(ts.transpileModule(code,{compilerOptions:{module:1,target:9}}).outputText,{exports:box.exports,withdrawPreview:undefined/* sem trecho enviado, nada a retirar */,composeCtx:{stage:''}/* KINEO-COMPOSE-FALHA-COM-NOME-2026-09-22 */,...scope},{timeout:3000});return box.exports}
const json=(body,init={})=>new Response(JSON.stringify(body),{status:init.status??200,headers:{'Content-Type':'application/json'}})
const next={json}
const reasonList=['cinematic_timeline_too_short','scene_speech_exceeds_footage','cinematic_scene_metadata_invalid','cinematic_dialogue_unverified','cinematic_speech_missing','cinematic_voice_unavailable','cinematic_narration_unverified','requested_voice_unavailable']
const responseInitializer=find(n=>ts.isVariableDeclaration(n)&&n.name.getText(ast)==='qualityFailureResponse').initializer.getText(ast)
const rejectDecl=find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='rejectBeforeProviderSubmission').getText(ast)
for(const qualityCode of reasonList){
  for(const settled of [true,false]){
    const calls=[]
    const eventos=[] // KINEO-OMNI-ETAPA1-2026-10-13: a recusa antes do fornecedor grava compose_failed (dublê que registra)
    const context={logComposeEvent:async(...a)=>{eventos.push(a)},composeCtx:{stage:'fixture_stage'},quality:'cinematic_hollywood',NextResponse:next,cinematicUpstreamDebited:true,composeAdmin:{},serviceRoleKey:'FIXTURE_ONLY',authenticatedUserId:'fixture',generationId:'fixture-generation',ownsSubmissionClaim:true,composeProviderAttempted:false,
      rejectCinematicQuality:async args=>{calls.push(args);return {refunded:settled,refundConfirmed:settled,claimReleased:settled,retryable:false,outcome:settled?'quality_rejected_refunded':'quality_rejection_support_pending'}},
      releaseGenerationClaim:async()=>{throw Error('Paid quality rejection must not DELETE the mutex')}}
    const module=evaluate(`const qualityFailureResponse=${responseInitializer}; export ${rejectDecl}`,context)
    const result=await module.rejectBeforeProviderSubmission(json({error:'Safe quality failure',code:qualityCode},{status:422}))
    const body=await result.json()
    eq(result.status,422);eq(body.qualityCheckFailed,true);eq(body.refunded,settled);eq(body.refundConfirmed,settled)
    eq(body.claimReleased,settled);eq(body.retryable,false);eq(body.generationId,'fixture-generation')
    eq(calls.length,1);eq(calls[0].ownsComposeClaim,true);eq(calls[0].composeProviderAttempted,false)
    eq(eventos.length,1);eq(eventos[0][0],'compose_failed');eq(eventos[0][3].stage,'fixture_stage');eq(eventos[0][3].message,'Safe quality failure') // KINEO-OMNI-ETAPA1-2026-10-13
  }
}
// Existing non-quality failures retain their old pre-submit release policy.
let released=0
const ordinary=evaluate(`const qualityFailureResponse=${responseInitializer}; export ${rejectDecl}`,{logComposeEvent:async()=>{},composeCtx:{stage:'fixture_stage'},quality:'cinematic_hollywood',authenticatedUserId:'fixture' /* KINEO-OMNI-ETAPA1-2026-10-13 */,NextResponse:next,cinematicUpstreamDebited:false,generationId:'fixture-generation',ownsSubmissionClaim:false,
  releaseGenerationClaim:async()=>released++,rejectCinematicQuality:async()=>{throw Error('Unexpected financial unwind')}})
eq((await ordinary.rejectBeforeProviderSubmission(json({error:'Bad URL'},{status:400}))).status,400);eq(released,1)
const noDebit=await (await ordinary.rejectBeforeProviderSubmission(json({error:'Clone unavailable',code:'requested_voice_unavailable'},{status:422}))).json()
eq(noDebit.noDebit,true);eq(noDebit.refunded,false)

// A terminal birth must never fall back into the old 409 polling loop.
const birthGuard=find(n=>ts.isIfStatement(n)&&n.expression.getText(ast)==="cinematicBirthClaim.status !== 'settled'").getText(ast)
for(const verified of [null,{refunded:true,refundConfirmed:true,claimReleased:true,retryable:false,reason:'cinematic_timeline_too_short'}]){
  const module=evaluate(`const qualityFailureResponse=${responseInitializer}; export async function run(){${birthGuard} return null}`,{NextResponse:next,generationId:'fixture-generation',cinematicBirthClaim:{status:'released'},composeAdmin:{},serviceRoleKey:'FIXTURE_ONLY',authenticatedUserId:'fixture',readVerifiedQualityRejection:async()=>verified})
  const response=await module.run(),body=await response.json()
  eq(response.status,422);eq(body.pending,undefined);eq(body.retryable,false);eq(body.refundConfirmed,!!verified)
}

// An early caller must not turn partial URL authorization into a quality
// failure/refund while an accepted Fal job remains in flight.
const terminalGuard=find(n=>ts.isIfStatement(n)&&n.expression.getText(ast)==='cinematicBirthClaim && !cinematicJobsAreTerminal(cinematicBirthClaim)')
for(const terminal of [true,false]){
  let passed=0
  const module=evaluate(`export async function run(){${terminalGuard.getText(ast)} reachedPaidWork();return null}`,{NextResponse:next,cinematicBirthClaim:{},cinematicJobsAreTerminal:()=>terminal,reachedPaidWork:()=>passed++})
  const response=await module.run()
  eq(response?.status??200,terminal?200:409);eq(passed,terminal?1:0)
  if(response){const body=await response.json();eq(body.pending,true);eq(body.qualityCheckFailed,undefined);eq(body.refunded,undefined)}
}
// Code ordering is a supplement to executing the guard, not its substitute.
eq(terminalGuard.pos<src.indexOf('async function rejectBeforeProviderSubmission'),true)

// Execute the actual retry-hold branch used by compose replays. A paid retry
// may be recent, unresolved or tampered; none authorizes a second submission.
const retryReplay=find(n=>ts.isIfStatement(n)&&n.expression.getText(ast)==='metadata.scene_retry')
// KINEO-CENA-CLASSICA-2026-09-28 — re-ancorado: o ramo ganhou a régua do hold CLÁSSICO (lib/classicSceneRetry, real aqui),
// que o compose desfaz. A intenção deste bloco não muda e fica mais estrita: hold sem modelo clássico assinado (vazio OU
// hollywood) nunca é apagado pelo compose (releaseSceneRetryMutex/writeServerEvent lançam se chamados) nem vira 2ª submissão.
// KINEO-JUIZ-ESTADOS-3010 — a retomada agora grava o relato do juiz (PASS/BEST_FAIL/UNVERIFIED) no claim
const stillScope={relatoStillNoClaim:load('@/lib/cinematic/criticoStill').relatoStillNoClaim,stillDecisionReports:[],stillDecisionExtras:[]}
const classicScope={classicSceneRetryHoldResolvable:load('@/lib/classicSceneRetry').classicSceneRetryHoldResolvable,claimId:'fixture-claim',
  releaseSceneRetryMutex:async()=>{throw Error('Non-classic hold must never be released by compose')},writeServerEvent:async()=>{throw Error('Non-classic hold must never be cleared')},...stillScope}
for(const marker of [{},{model:'minimax/h3/text-to-video'}])
for(const phase of ['submitting','ambiguous','retarget_failed','release_unconfirmed']){
  for(const age of [30_000,180_000]){
    let fallthrough=0
    const hold={generationId:'fixture-generation',phase,startedAt:new Date(Date.now()-age).toISOString(),refunded:false,refundConfirmed:false,claimReleased:false,retryable:false}
    const module=evaluate(`export async function run(){${retryReplay.getText(ast)} fallThrough();return null}`,{
      NextResponse:next,metadata:{scene_retry:marker},composeAdmin:{},serviceRoleKey:'FIXTURE_ONLY',authenticatedUserId:'fixture',generationId:'fixture-generation',
      readVerifiedSceneRetryHold:async()=>hold,unavailableClaimResponse:()=>json({error:'Unavailable'},{status:503}),fallThrough:()=>fallthrough++,...classicScope,
    })
    const response=await module.run(),body=await response.json()
    const pending=phase==='submitting'&&age<120_000
    eq(response.status,pending?409:422);eq(fallthrough,0)
    eq(body.pending===true,pending);eq(body.sceneRetryPending===true,!pending)
    eq(body.refunded===true,false);eq(body.retryable===true,false)
    if(!pending){eq(body.supportPending,true);eq(body.claimReleased,false)}
  }
}
const invalidRetry=evaluate(`export async function run(){${retryReplay.getText(ast)} throw Error('Unsafe retry fallthrough')}`,{
  NextResponse:next,metadata:{scene_retry:{}},composeAdmin:{},serviceRoleKey:'FIXTURE_ONLY',authenticatedUserId:'fixture',generationId:'fixture-generation',
  readVerifiedSceneRetryHold:async()=>null,unavailableClaimResponse:()=>json({error:'Unavailable'},{status:503}),...stillScope,
})
eq((await invalidRetry.run()).status,503)
eq(retryReplay.pos<terminalGuard.pos,true)

// Interleaving: compose's preflight saw old terminal scenes; retry completes
// a retarget and releases its mutex before compose's INSERT wins. Re-read the
// signed birth under the acquired lock, never buy speech/render from old URLs.
const acquireDecl=find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='claimGenerationSubmission').getText(ast)
const releaseDecl=find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='releaseGenerationClaim').getText(ast)
for(const state of ['same','retargeted','in_flight','released','read_failed','read_threw','missing']){
  const order=[],filters=[]
  let saved=null
  const fresh=state==='read_failed'?{ok:false}: {ok:true,claim:state==='missing'?null:{authority:state==='retargeted'?'new-signature':'old-signature',status:state==='released'?'released':'settled'}}
  const db={from(){return {insert:async row=>{saved=row;order.push('insert');return {error:null}},delete(){order.push('delete');return {eq(k,v){filters.push([k,v]);return this},select(){return this},async maybeSingle(){return {data:{id:'fixture-claim'},error:null}}}}}}}
  const module=evaluate(`let ownsSubmissionClaim=false,submissionClaimIsCreditHold=false,submissionAuthority='';export ${releaseDecl};export ${acquireDecl}`,{
    composeAdmin:db,claimId:'fixture-claim',authenticatedUserId:'fixture',generationId:'fixture-generation',serviceRoleKey:'FIXTURE_ONLY',
    quality:'cinematic_h3',duration:60,body:{},voiceoverScript:'',episodeNarrationForMemory:()=>'',submissionOwner:'unique-owner',
    COMPOSE_CLAIM_EVENT:'compose_submission_claim',COMPOSE_CLAIM_PATH:'/api/compose',signComposeClaim:()=> 'compose-signature',NextResponse:next,console:{error(){}},
    cinematicBirthClaim:{authority:'old-signature'},loadVerifiedCinematicClaim:async()=>{order.push('read');if(state==='read_threw')throw Error('Fixture read failure');return fresh},cinematicJobsAreTerminal:()=>state!=='in_flight',
  })
  const result=await module.claimGenerationSubmission(45,false)
  eq(result.kind,state==='same'?'acquired':'unavailable')
  eq(order,state==='same'?['insert','read']:['insert','read','delete'])
  eq(saved.metadata.submission_owner,'unique-owner')
  if(state!=='same'){
    eq(result.response.status,409)
    eq(filters.some(([k,v])=>k==='metadata->>submission_owner'&&v==='unique-owner'),true)
    eq(filters.some(([k,v])=>k==='metadata->>authority'&&v==='compose-signature'),true)
  }
}

// Execute the real duration-adjustment statements, not a copied trim function:
// narration must not invent extra footage via support loop or final-frame hold.
const advanced=find(n=>ts.isIfStatement(n)&&n.expression.getText(ast).includes("quality === 'cinematic_hollywood'")&&n.thenStatement.getText(ast).includes('const rawEngines'))
const statements=advanced.thenStatement.statements
const fromLoop=statements.findIndex(n=>ts.isForOfStatement(n)&&n.initializer.getText(ast)==='const m')
// KINEO-FALA-CABE-2026-09-15: the bound constant is declared right before the first loop; the slice starts there.
const fromBound=statements.findIndex(n=>ts.isVariableStatement(n)&&n.getText(ast).startsWith('const FALA_CABE_'))
const from=fromBound>=0&&fromBound<fromLoop?fromBound:fromLoop
const to=statements.findIndex(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>d.name.getText(ast)==='narrationBlocks'))
assert.ok(from>=0&&to>from)
const adjustments=statements.slice(from,to).map(n=>n.getText(ast)).join('\n')
// KINEO-FALA-CABE-2026-09-15: the first statement is now the bounded re-synthesis pass (≤ ×1,10, 0,4 s breath). With no pinned
// voice it is inert; with a pinned voice a small overrun is re-synthesized (same text) and a large one still hits 422.
// Either way NO clip may grow past its own footage (the hollywood builder loops the clip — no final-frame hold exists).
const falaCabe=(calls)=>({hollywoodPinnedVoice:{personaId:'character:male:elderly',voice:'onyx',defaultSpeed:0.94},explicitSpeed:null,user:{id:'fixture'},
  synthesizeHostSpeech:async({speed})=>{calls.push(speed);return {length:1,dur:Math.round((calls.baseDur*0.94/speed)*1000)/1000}},
  estimateMp3DurationSeconds:b=>b.dur,transcribeTTSWithTimestamps:async()=>[],verifyObservedSpeech:()=>({ok:false}),uploadVoiceoverToSupabase:async()=>'https://voz/fixture.mp3'})
for(const pinned of [false,true]){
  for(const sceneIdx of [0,5]){
    for(const dur of [3,10.5,12]){
      const clips=Array.from({length:6},()=>({engine:'support',seconds:10}))
      const calls=[];calls.baseDur=dur
      const module=evaluate(`export async function run(){${adjustments};return null}`,{...timeline,NextResponse:next,console:{log(){},warn(){}},quality:'cinematic_omni',language:'en'/* KINEO-VOZ-NATIVA-HOLLYWOOD-0211: a re-síntese recebe a língua do filme */,duration:60,generationId:'fixture-generation',secondsOf:timeline.cinematicSceneSeconds,
        hollywoodClips:clips,originalFootageSeconds:clips.map(timeline.cinematicSceneSeconds),measured:[{sceneIdx,dur,text:'fixture narration'}],rejectBeforeProviderSubmission:async r=>r,logComposeRefusal:async()=>{},authenticatedUserId:'fixture',/* KINEO-FALA-ATRAVESSA-O-CORTE-2026-09-25: a recusa grava evento */
        hollywoodPinnedVoice:null,...(pinned?falaCabe(calls):{})})
      const result=await module.run()
      eq(clips.every(c=>c.seconds<=10),true)
      eq(clips.reduce((s,c)=>s+c.seconds,0),60)
      // 12 s over a 10 s clip = ×1,24 → beyond the ×1,10 bound: honest 422, voice or not. 10.5 s = ×1,09 with the 0,4 s
      // breath: rescued ONLY with a pinned voice (one re-synthesis, ≤ 0,94 × 1,10), never by inventing footage.
      const rescued=pinned&&dur===10.5
      eq(result?.status??200,dur>10&&!rescued?422:200)
      eq(calls.length,rescued?1:0)
      if(rescued)eq(calls[0]>0.94&&calls[0]<=0.94*1.1,true)
      if(result)eq((await result.json()).reason,'scene_speech_exceeds_footage')
    }
    // an overrun inside the bound (9.7 s + 0.4 > 10 → ×1,01): with a pinned voice the scene is re-synthesized once at
    // 0,94 × 1,01 and the film proceeds; without a voice the clip stays at its footage and the film proceeds too.
    const clips=Array.from({length:6},()=>({engine:'support',seconds:10}))
    const calls=[];calls.baseDur=9.7
    const module=evaluate(`export async function run(){${adjustments};return null}`,{...timeline,NextResponse:next,console:{log(){},warn(){}},quality:'cinematic_omni',language:'en'/* KINEO-VOZ-NATIVA-HOLLYWOOD-0211: a re-síntese recebe a língua do filme */,duration:60,generationId:'fixture-generation',secondsOf:timeline.cinematicSceneSeconds,
      hollywoodClips:clips,originalFootageSeconds:clips.map(timeline.cinematicSceneSeconds),measured:[{sceneIdx,dur:9.7,text:'fixture narration'}],rejectBeforeProviderSubmission:async r=>r,logComposeRefusal:async()=>{},authenticatedUserId:'fixture',/* KINEO-FALA-ATRAVESSA-O-CORTE-2026-09-25: a recusa grava evento */
      hollywoodPinnedVoice:null,...(pinned?falaCabe(calls):{})})
    const result=await module.run()
    eq(result?.status??200,200)
    eq(clips.every(c=>c.seconds<=10),true)
    eq(clips.reduce((s,c)=>s+c.seconds,0),60)
    eq(calls.length,pinned?1:0)
    if(pinned)eq(calls[0]>0.94&&calls[0]<=0.94*1.1,true)
  }
}
// Execute the actual publication closure: neither the browser nor an old
// salvage response may supply proof that an unbound POST did not exist.
const generationSource=fs.readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const generationAst=ts.createSourceFile('generation.ts',generationSource,99,true)
let publishNode
function findPublisher(node){if(ts.isVariableDeclaration(node)&&node.name.getText(generationAst)==='publishCinematicResponse')publishNode=node.initializer;ts.forEachChild(node,findPublisher)}
findPublisher(generationAst);assert.ok(publishNode)
// KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01 — reancorado: o publicador ganhou a linha que assina a sobretaxa da estrela
// (só com estrela). O contexto da execução recebe estrelaAtiva/estrelaSobretaxaDe/duracaoCobrada e as duas posições são provadas.
// KINEO-QUALIDADE-REGRESSOES-2910 (a): o publicador passou a sanear/copiar o snapshot.
// Injeta o leitor REAL e prova publicação/cache/claim com e sem identidade herdada.
const { readFilmQualitySnapshot } = load('@/lib/filmComplete/qualityInheritance')
for(const contaDaCasaNoEnsaio2412 of [null,'autorizada@example.org'])
for(const snapshotMode of ['none', 'current', 'resume'])
for(const estrelaAtiva of [false,true])
for(const uncertain of [true,false]){
  const snapshot = readFilmQualitySnapshot({ version: 'film_quality_2910_v1', sourceGenerationId: 'fixture-source', characters: [], missing: ['characters'] })
  const qualitySnapshot = snapshotMode === 'current' ? snapshot : null
  const cached=[],signed=[]
  const elencoTravaRelato = snapshotMode === 'current'
    ? { estilo: 'animated3d', cenas: [{ cena: 1, nomes: ['Nori'], referencia: 'ok' }] }
    : null
  const module=evaluate(`export const publish=${publishNode.getText(generationAst)}`,{
    contaDaCasaNoEnsaio2412,
    elencoTravaRelato,qualitySnapshot,readFilmQualitySnapshot,
    estrelaAtiva,estrelaSobretaxaDe:(s)=>(s===15?6:0),duracaoCobrada:15,hd1080Decisao:{ok:true,ligado:false},
    regraDoCredito:'filme',carimboDaRegra:load('@/lib/credits/regraDoCredito2701').carimboDaRegra, // KINEO-CREDITO-POR-SEGUNDO-2612
    tela2812:null, // sem tela de título no pedido: a resposta de sempre
    personagemRelatoFinal:null, // reancorado KINEO-META95-PERSONAGEM-2010 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"]: o publicador ganhou a linha da folha de personagem (só com o relato; null = resposta de sempre)
    cinematicSubmissionUncertain:uncertain,cinematicSubmissionCache:{set:(k,v)=>cached.push(v)},cacheKey:'fixture-cache',
    claimFingerprint:'fixture-fingerprint',cost:25,claimQuality:'cinematic_ai',claimEngine:'fixture-engine',
    cinematicAdmin:{},serviceRoleKey:'fixture',user:{id:'fixture-user'},generationId:'fixture-generation',
    completeCinematicClaim:async value=>{signed.push(value);return {ok:true,claim:{}}},
    settleDebitAndRespond:async (_,response)=>json(response),NextResponse:next,...stillScope, // KINEO-JUIZ-ESTADOS-3010
  })
  const response=await module.publish({submission_uncertain:!uncertain,...(snapshotMode === 'resume' ? { quality_snapshot: snapshot } : {})},['fixture-request',null],['fixture-model','fixture-model'])
  const published = await response.json()
  eq(published.submission_uncertain,uncertain)
  for (const value of [published, cached[0].response, signed[0].response]) {
    eq(Object.hasOwn(value,'como_cliente'),!!contaDaCasaNoEnsaio2412)
    eq(value.como_cliente,contaDaCasaNoEnsaio2412 ? true : undefined)
  }
  for (const value of [published, cached[0].response, signed[0].response]) eq(value.quality_snapshot, snapshotMode === 'none' ? undefined : JSON.parse(JSON.stringify(snapshot)))
  for (const value of [published, cached[0].response, signed[0].response]) eq(value.elenco_trava, elencoTravaRelato ?? undefined)
  eq(cached[0].response.submission_uncertain,uncertain);eq(signed[0].response.submission_uncertain,uncertain)
  eq(signed[0].response.estrela_sobretaxa_cr,estrelaAtiva?6:undefined);eq(cached[0].response.estrela_sobretaxa_cr,estrelaAtiva?6:undefined)
  eq(Object.prototype.hasOwnProperty.call(signed[0].response,'estrela_sobretaxa_cr'),estrelaAtiva)
}
console.log(`${checks} route-integration checks passed; actual failure/replay/footage/publication statements; no network, no refund, no provider.`)
