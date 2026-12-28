// Synthetic requests only. No provider, account, network, database or evaluator.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const read = file => readFileSync(file,'utf8').replace(/\r/g,'')
const route = read('app/api/generate-video-cinematic/route.ts')
const writer = load('lib/cinematic/iaEstruturaSemRecusa1112.ts')
const {parseVideoQualityFailure, shortNarrationExit} = load('lib/cinematic/qualityFailureUi.ts')
const fixture = [
  '[Pexels: dragon at the lake] Fynn arrives at the quiet lake with a little chest and a key.',
  '[Pexels: lake] A crowd gathers near the boat to see what Fynn will discover.',
  '[Pexels: stones] The children count the stones while the sun moves across the lake.',
  '[Pexels: feather] Fynn carefully lifts the heavy lid and finds a soft golden feather.',
  '[Pexels: bird] The little bird takes the feather home and sings a happy song.',
].join('\n')
const block = route.slice(route.indexOf('    { // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n'),route.indexOf('    } // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112\n')+5)
assert.ok(block.includes('fitWriter'))
function readBlock(args, code) {
  const js = ts.transpileModule('async function execute('+args+'){'+code+'}', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  return new Function(js+'\nreturn execute')()
}
const condense = readBlock('ctx','const {body,planScenes,faladoPedido2511,promptDoPedido,duration,parseUserScript,condensarRoteiroDaIa1112,cabeNasGuardasCurtas1112,IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO,IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO}=ctx; const narrationLanguage={language:"en"}, user={id:"synthetic"}, writeServerEvent=async e=>ctx.events.push(e);let prompt=ctx.input;\n'+block+'\nreturn prompt')
const options = { ...writer, parseUserScript:load('lib/scriptParser.ts').parseUserScript, input:fixture, body:{engine:'seedance',script_mode:'ai'}, duration:15, planScenes:[], faladoPedido2511:false, promptDoPedido:'A dragon helps a bird.', events:[] }
const fit = await condense(options)
assert.ok(fit.includes('Fynn arrives') && fit.endsWith('sings a happy song.'))
assert.ok(options.events[0].metadata.words_after >=36 && options.events[0].metadata.words_after <=38)
assert.equal(await condense({...options,body:{...options.body,script_mode:'verbatim'}}),fixture)
for (const seconds of [30,35,45,60]) assert.equal(await condense({...options,duration:seconds}),fixture)
const prior = writer.condensarRoteiroDaIa1112({scriptMode:'ai',roteiro:fixture,language:'en',cabe:t=>writer.cabeNasGuardasCurtas1112({roteiro:t,language:'en',seconds:15,engine:'seedance'})})
assert.equal(await condense({...options,planScenes:[{}]}),prior.roteiro)
assert.equal(await condense({...options,promptDoPedido:fixture}),prior.roteiro)
assert.equal(await condense({...options,faladoPedido2511:true}),prior.roteiro)
assert.ok(prior.palavrasDepois > options.events[0].metadata.words_after)

const speechStart=route.indexOf('      if (!aberta2212) { if (porta0212 && verbatim) return fala }')
const speechEnd=route.indexOf('      const encaixe = await encaixarFalaNoKling4({',speechStart)
assert.ok(speechStart>0 && speechEnd>speechStart)
// KINEO-FALA-LONGA-GRATIS-2212 — nosso2212 = script written by OUR writer for this account, proven on the server, first free film only.
// FALA-QUE-CABE-2712 — aberta2212 = a free film: the second free film no longer takes the paid shortcut. falaForte2712 = the same speech, a little faster, before refusing.
const preserve=readBlock('fala,porta0212,verbatim,verbatimDoCliente2011,nosso2212,aberta2212=false,falaForte2712=x=>x',route.slice(speechStart,speechEnd))
assert.equal(await preserve('approved',false,true,true,false),'approved')
assert.equal(await preserve('approved',true,true,false,false),'approved')
assert.equal(await preserve('approved',true,true,true,true),'approved')
assert.equal(await preserve('second free film',true,true,false,false,true),undefined)
assert.equal(await preserve('second free film, own words',true,true,true,false,true),'second free film, own words')
assert.equal(await preserve('adaptable',false,false,false,false),undefined)
// A labelled script (HOOK, [Pexels]) sent in AI mode is not the customer's literal text: it stays adaptable.
assert.equal(await preserve('ai',false,true,false,false),undefined)
assert.equal(await preserve('ours',false,true,true,true),undefined)
// Approved narration in the Cartoon editor never reaches that exception, even with a proven script.
assert.ok(route.includes('cartoon: desenhoInfantil.ativo, literal: verbatimDoCliente2011 })'))
assert.equal(load('lib/cinematic/falaLongaGratis2212.ts').falaDoGratis2212({candidato:true,porta:null,personagens:false,cartoon:true,literal:true}),false)
const section = route.slice(route.indexOf('    // A measured overrun'),route.indexOf('    // Use the very same section boundaries'))
assert.ok(section.includes('narration_over_short_clip'))
const guard = readBlock('ctx','const {activeBirthClaim,cost,duration,ehStandardMultiBloco0612,kling4Fala,kling4Trial,despachoMultiBloco0612,despachoFalaLongaAssinante0712,submittedScenes,kling4Posts,generationId,releaseBirthClaim}=ctx;const ctxDespacho=()=>ctx.summary, NextResponse={json:(data,meta)=>({data,...meta})};\n'+section)
const generationId='synthetic_1712'
const releases=[]
const request={duration:15,activeBirthClaim:{debitConfirmed:true},cost:10,ehStandardMultiBloco0612:true,kling4Fala:{reason:'narration_over_kling4_15s',seconds:20,maxSeconds:15.5,cabe:false},
  submittedScenes:{ids:[]},kling4Posts:0,generationId,releaseBirthClaim:async r=>{releases.push(r);return true},summary:{totalPosts:0}}
for (const override of [{cost:0},{activeBirthClaim:null},{duration:30},{duration:35},{duration:45},{duration:60},{ehStandardMultiBloco0612:false},{kling4Fala:null},{kling4Fala:{...request.kling4Fala,cabe:true}},
    {kling4Fala:{...request.kling4Fala,seconds:null}},{kling4Trial:{job:{}}},{despachoMultiBloco0612:{}},{despachoFalaLongaAssinante0712:{}},
    {summary:{totalPosts:1}},{summary:{totalPosts:0,balanceExhausted:true}},{kling4Posts:1},{submittedScenes:{ids:['accepted']}}]) {
  assert.equal(await guard({...request,...override}),undefined)
}
assert.equal(releases.length,0)
const response=await guard(request)
assert.equal(response.status,422)
assert.deepEqual(releases,['narration_over_short_clip'])
const failure=parseVideoQualityFailure(response.data,generationId)
for(const lang of ['en','es','fr','de','it','pt']) assert.ok(shortNarrationExit(failure,lang).title.includes('15'))
const uncertain=await guard({...request,releaseBirthClaim:async()=>false})
assert.equal(uncertain.status,503)
assert.equal(shortNarrationExit(parseVideoQualityFailure(uncertain.data,generationId),'en'),null)
assert.equal(shortNarrationExit(parseVideoQualityFailure(response.data,'different_attempt'),'en'),null)
// KINEO-FALA-LONGA-GRATIS-2212 — an overrun no longer counts as an engine failure, but its stills are paid: it keeps its own caps, per 15 min and per day (executed in test-fala-longa-gratis-2212).
assert.ok(route.includes('const falaLonga2212 = await falaLongaTrancada2212(cinematicAdmin, user.id, recentClaims, now)') && route.includes('if (recentRefundedFailures >= 2 || falaLonga2212) {'))
const cartoon=read('components/kidsCartoon/KidsCartoonTemplate.tsx')
const start=cartoon.indexOf("      if (!res.ok && data.reason === 'narration_over_short_clip')")
const stop=cartoon.indexOf('      if (!res.ok) { fail(msg',start)
assert.ok(start>0 && stop>start)
// The balance is read again through one shared notice: this exit sends it, by itself or inside the real fail(), and the editor listens to it.
const failStart=cartoon.indexOf('  function fail(message: string, reason: string, plans = false) {'), failStop=cartoon.indexOf('\n  }\n',failStart)+5
assert.ok(failStart>0 && failStop>failStart)
assert.ok(cartoon.includes('const onCredits = () => readBalance()') && cartoon.includes("window.addEventListener('creditsChanged', onCredits)"))
const handoff=readBlock('res,ctx','const {generationId,shortNarrationExit,parseVideoQualityFailure}=ctx, data=res.data,ui="en",alive={current:true},character="",language="en",duration=15,setNeedPlans=()=>{},setError=msg=>ctx.message=msg,setStage=stage=>ctx.stage=stage,trackEvent=(name,meta)=>ctx.failure=meta.reason,translate=s=>s,window={dispatchEvent:event=>{if(event.type==="creditsChanged")ctx.checked++}};\n'+cartoon.slice(failStart,failStop)+cartoon.slice(start,stop))
for(const [r,id,confirmed] of [[response,generationId,true],[uncertain,generationId,false],[response,'different_attempt',false],[{...response,status:503},generationId,false]]) {
  const ctx={generationId:id,shortNarrationExit,parseVideoQualityFailure,checked:0}
  await handoff({...r,ok:false},ctx)
  assert.equal(ctx.checked,1)
  assert.equal(ctx.stage,confirmed?'review':'failed')
  assert.equal(ctx.failure,confirmed?undefined:'narration_settlement_unconfirmed')
  assert.equal(!!ctx.message?.includes('credits were returned'),confirmed)
}
console.log('PASS writer speech budget',prior.palavrasDepois,'->',options.events[0].metadata.words_after,'| confirmed, pending, partial & wrong session')

const {alignEditorBeats,cartoonMedium,cartoonShotPolicy,alignLongCartoonBeat} = load('lib/cinematic/cartoonShotContinuity.ts')
const {aplicarOmni15Nota95_0812:direct}=load('lib/cinematic/omni15Nota95_0812.ts')
const {montarBlocosOmni0612:blocks}=load('lib/cinematic/omniMultiBloco0612.ts')
const shot='The fox opens the red box.'
for (const spoken of ['The fox closes the red box.', 'A raposa fecha a caixa vermelha.', 'La zorra cierra la caja roja.', 'Le renard ferme la boîte rouge.', 'Der Fuchs schließt die rote Kiste.']) {
  const lines=['The fox waits.', 'The fox smiles.', spoken]
  const prompt=['15-second vertical 9:16 film, 3 shots with hard cuts.', '0-5 s (shot 1, hard cut): The fox waits.',
    '5-10 s (shot 2, hard cut): The fox smiles.', '10-15 s (shot 3, hard cut): Photoreal film. '+shot].join('\n')
  const text=lines.join(' ')
  const opts={casaExata:false,look:'animated3d',manualShots:false,plannerShots:cartoonShotPolicy(text,text,false,[]),falas:lines}
  assert.match(direct(prompt,opts), /3D animated film\. The fox closes the red box/)
  assert.ok(direct(prompt,{...opts,manualShots:true}).includes('Photoreal film. '+shot))
  assert.ok(direct(prompt,{...opts,look:'photoreal'}).includes('Photoreal film. '+shot))
}
for(const name of ['Fynn','Nori','Tico','Zori']) {
  for(const spoken of ['fecha a janela azul','cierra la ventana azul','ferme la fenêtre bleue','schließt das blaue Fenster','chiude la finestra blu']) {
    const visual=name+' opens the blue window.', line=name+' '+spoken+'.'
    assert.equal(alignEditorBeats([visual],[line],name)[0].visual, name+' closes the blue window.')
    assert.equal(alignLongCartoonBeat(visual,line,name),name+' closes the blue window.')
  }
}
for(const line of ['Fynn does not close the blue window.', 'Does Fynn close the blue window?', 'Fynn closes the green window.', 'Lumi closes the blue window.',
  'Fynn closes the blue window and waves.', 'Fynn closes the blue window in the kitchen.']) {
  const v='Fynn opens the blue window in the garden.'
  assert.equal(alignLongCartoonBeat(v,line,'Fynn'),v)
}
for(const v of ['Fynn carries an anime poster.', 'Avoid live action.', '"Photoreal film." Fynn sits.', 'No anime film. Fynn sits.']) assert.equal(cartoonMedium(v),v)
for(const seconds of [30,35,45,60]) {
  const story = Array.from({length: Math.round(seconds/5)}, (_,i) => i===1 ? 'Fynn fecha a janela azul.' : 'Fynn carries a red lantern up a winding path through the pine forest.')
  const req={modo:'public',casaExata:false,segundosAlvo:seconds,aspecto:'9:16',cartoon:{lead:{name:'Fynn',sheet:'Fynn, a green dragon'}},narracaoCompleta:story.join(' '),
    estiloVisual:'3D animated film',cenas:story.map((voiceover,i)=>({voiceover,prompt:i===1?'Photoreal film. Fynn opens the blue window.':'3D animated film. '+voiceover,seconds:5}))}
  const output = opts => blocks({...req,...opts})
  const plan=output({})
  assert.equal(plan.totalSegundos,seconds)
  assert.equal(plan.costura.narracaoCompleta,req.narracaoCompleta)
  const prompts=p=>p.blocos.map(b=>b.input.prompt).join('\n')
  assert.match(prompts(plan),/Fynn closes the blue window/i)
  assert.doesNotMatch(prompts(plan),/Photoreal film/i)
  assert.match(prompts(output({manualShots:true})),/Fynn opens the blue window/i)
  assert.match(prompts(output({narracaoCompleta:req.narracaoCompleta.replace('janela','porta')})),/Fynn opens the blue window/i)
  assert.match(prompts(output({cartoon:undefined})),/Fynn opens the blue window/i)
}
console.log('PASS Cartoon 15/30/35/45/60, named and custom leads, colors and locations, manual edits, stale voice, non-Cartoon')

// The rejected jobs had a shot plan. A similar 68-word script clips at a
// clause under the existing guard. Do not discard hand edits to force a fit.
const taggedLong='[Pexels: lake] '+Array(26).fill('blue water').join(' ')+', [Pexels: bird] '+Array(8).fill('red feather').join(' ')+'.'
const contested={...options,promptDoPedido:taggedLong,input:taggedLong,planScenes:[{sceneNumber:1},{sceneNumber:2}],events:[]}
const originalPlan=JSON.stringify(contested.planScenes)
await condense(contested)
const cut=contested.events[0].metadata
assert.equal(cut.words_before,68)
assert.equal(cut.cut,'oracoes')
assert.equal(cut.words_after,52)
assert.equal(JSON.stringify(contested.planScenes),originalPlan)
assert.equal(await condense({...contested,body:{...options.body,script_mode:'verbatim'}}),taggedLong)

const fitVoice=createOfflineLoader({globals:{AbortController,setTimeout:()=>0}})('lib/kling4TrialEncaixe.ts')
assert.ok(route.slice(speechEnd,speechEnd+1700).includes('diagnostic: true'))
for(const [stub,code] of [
  [async()=>({ok:false,status:429}),'http_429'],
  [async()=>({ok:true,json:async()=>({choices:[{message:{content:'invalid'}}]})}),'json_invalido'],
  [async()=>({ok:true,json:async()=>({choices:[{message:{content:'{"scenes": [""]}'}}]})}),'formato_invalido'],
  [async()=>{throw Object.assign(new Error('private copy'),{name:'private text'})},'indisponivel']
]) {
  const result=[]
  let calls=0
  const response=await fitVoice.encurtarFalas(['Only one scene.'],3,'en',{apiKey:'offline',fetchImpl:async()=>{calls++;return stub()}},r=>result.push(r))
  assert.equal(response,null)
  assert.deepEqual(result,[code])
  assert.equal(calls,1)
}
for(const [squeeze,motive,reason] of [
  [async()=>null,'encurtar_sem_texto','indisponivel'],
  [async()=>['A bird.'],'encurtado_reprovado','cena_curta'],
  [async()=>{throw new Error('private copy')},'erro','excecao']
]) {
  const events=[]
  let calls=0
  const result=await fitVoice.encaixarFalaNoKling4({falas:[Array(26).fill('blue water').join(' ')+'.'],language:'en',fala:{seconds:24,maxSeconds:15.5,cabe:false},diagnostic:true,
    encurtar:async()=>{calls++;return squeeze()},medir:async()=>assert.fail('unexpected voice call'),aoFalhar:(name,data)=>events.push({name,data})})
  assert.equal(result,null)
  assert.equal(calls,1)
  assert.equal(events.length,1)
  assert.equal(events[0].name,motive)
  assert.equal(events[0].data.porque,reason)
  assert.doesNotMatch(JSON.stringify(events),/private|blue water/)
}
console.log('PASS 68-word plan, verbatim guard, controlled failure codes, no blind retry or customer copy')

const j=load('lib/regua95/juizRegua19.ts')
const entry={plano:{segundos:15,elenco:[],momentos:[1,2,3].map(m=>({m,cena:m,inicio:5*(m-1),fim:5*m,nomes:[],fala:'A dragon waits.'}))},
  quadros:[1,1,2,2,3,3].map((m,i)=>({m,t:i*2.5,url:'https://example.invalid/synthetic'})),pedido:'The dragon arrives.',roteiro:null,produto:'filme',motor:'test',segundos:15,shadowReview:true,visualLook:'animated3d'}
const defect=(category,frames)=>({category,frames,evidence:'Real footage of a lizard instead of 3D animation',severity:'grave'})
const wrong=defect('ESTILO_ERRADO',[0,2])
const inspect=(ds,extra={})=>j.normalizar19({defects:ds},{...entry,...extra}).defeitos
assert.equal(inspect([wrong]).length,1)
assert.equal(inspect([wrong],{shadowReview:false}).length,0)
assert.equal(inspect([wrong],{visualLook:null}).length,0)
assert.equal(inspect([defect('ESTILO_ERRADO',[0,1])]).length,0)
assert.equal(inspect([wrong,defect('ESTILO_MUDOU',[2,4])]).length,1)
assert.match(j.buildJuiz19(entry).system,/Configured visual target = 3D animation/)
assert.doesNotMatch(j.buildJuiz19({...entry,visualLook:'injected style'}).system,/injected style|ESTILO_ERRADO/)
const single=inspect([defect('TEXTO_INVENTADO',[2])])
assert.ok(j.shadowCalibration(single).isolated_text)
assert.equal(j.shadowCalibration(single).score_without_isolated_text,8)
assert.equal(j.nota19(single),6)
assert.equal(j.shadowCalibration(inspect([defect('TEXTO_INVENTADO',[2,4])])).score_without_isolated_text,null)
assert.equal(j.shadowCalibration([...single,...single]).score_without_isolated_text,null)
console.log('PASS shadow review only, validated medium, multi-moment evidence, no double penalty, unchanged primary score')

// Evidence from before and after the 8-second cut must concern the same role.
// Synthetic observations only. No frames or model calls from a customer.
for (const name of ['Fynn','Tico','Milo the original sea otter']) {
  const sequence={...entry,plano:{...entry.plano,elenco:[name,'Ana'],
    momentos:entry.plano.momentos.map((m,i)=>({...m,nomes:[i===2?'Ana':name]}))},
    quadros:entry.quadros.map((q,i)=>({...q,t:[1,4,6,8,11,14][i]}))}
  const change=frames=>j.normalizar19({defects:[{category:'PERSONAGEM_TROCOU',frames,severity:'grave',
    evidence:'The same animal becomes a human boy at eight seconds.'}]},sequence).defeitos
  assert.equal(change([0,3]).length,1)
  assert.equal(change([0,0,1]).length,0)
  assert.equal(change([0,1,4]).length,0)
  assert.equal(change([0,12]).length,0)
  assert.ok(j.nota19(change([0,3])) < j.nota19([]))
}
console.log('PASS identity evidence across 8s, different actor and repeated-frame controls')
