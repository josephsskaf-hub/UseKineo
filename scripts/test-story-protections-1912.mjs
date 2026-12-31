// Offline. Use the real classic direction before the camera and the real
// multiblock reviewer. Capture only synthetic submissions in memory.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({evaluationTimeoutMs:20000,globals:{AbortController, setTimeout, clearTimeout}})
const { directNarratedShots } = load('lib/cinematic/shotFidelity.ts')
const { scrubInventedSetting, buildClassicVisualPrompt } = load('lib/cinematic/visualPromptPolicy.ts')
const { deriveStyleAnchor, deriveStoryCharacter } = load('lib/cinematic/sceneStyle.ts')
const { montarContrato, aplicarContrato, severidadeDe } = load('lib/cinematic/sceneTruth.ts')
const { proibidosPorModo } = load('lib/cinematic/visualMode.ts')
const { isMultiBlockDuration, STANDARD_DURATIONS } = load('lib/standardDurations.ts')
const { longEditorApproval } = load('lib/kidsCartoon/editorContinuity.ts')
const { comPersonagemInfantil } = load('lib/kidsCartoon/kidsCartoon.ts')
const { cartoonShotPolicy } = load('lib/cinematic/cartoonShotContinuity.ts')
const { parseUserScript } = load('lib/scriptParser.ts')
const { aplicarOmni15Nota95_0812 } = load('lib/cinematic/omni15Nota95_0812.ts')
const { buildKling4TrialInput } = load('lib/kling4Trial.ts')
const { geminiDoGratis0212 } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { promptDaCenaKling4, eixoCurtoKling4 } = load('lib/cinematic/cenaKling4.ts')
const { KLING25_SHOT_AXES } = load('lib/cinematic/klingShots.ts')
const { despacharOmniMultiBloco0612: dispatch } = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const { LONGO_NAO_CAI_3112 } = load('lib/cinematic/longoNaoCai3112.ts')
const { reservaLongo3112 } = load('lib/cinematic/reservaLongo3112.ts')
const { julgarEConsertarBlocos1112: review } = load('lib/cinematic/juizMultiBloco1112.ts')
const route = readFileSync('app/api/generate-video-cinematic/route.ts','utf8').replace(/\r/g,'')
const slice = (a,b) => {
  const start=route.indexOf(a), end=route.indexOf(b,start)
  assert.ok(start>0 && end>start, a)
  return route.slice(start,end)
}
const stage = new Script(ts.transpile(
  slice('const source1412 =','if (wantsVeo) for (let i = 0; i < classicScenePrompts.length') +
  '\n;({directed1412,classicScenePrompts})',{target:ts.ScriptTarget.ES2022}))
const compile = source => new Script(ts.transpile(source,{target:ts.ScriptTarget.ES2022}))
const decision = compile(slice('const submittedShots =','// KINEO-REGUA-UNICA-') +
  slice('const plannerShots =','// [TRAVA 8.2') + '\n;({manualShots,plannerShots})')
function policy(body, verbatim=false) {
  const prompt = body.prompt
  return decision.runInNewContext({prompt,promptDoPedido:prompt,body,planScenes:body.brollScenes??[],
    verbatimDoCliente2011:body.script_mode==='verbatim',verbatim,
    parseUserScript,parsedScript:parseUserScript(prompt),cartoonShotPolicy})
}
const wrong='The girl closes the red box.', right='The girl opens the red box.'
const hint='The girl watches the red box.'
const durations=STANDARD_DURATIONS.filter(isMultiBlockDuration)
function prepare(duration, blank, flags={}, patch={}) {
  const lines=['The sun shines on the grass.', 'The girl waits in the garden.', right,'The girl smiles.']
  const prompt=lines.join(' ')
  const style=deriveStyleAnchor(prompt,undefined,'photoreal')
  const pics=['A flower shines.', 'The girl waits.',wrong,lines[3]]
  const scenes=lines.map((voiceover,i)=>({
    voiceover,stockSearchQuery:hint,description:pics[i],
    aiPrompt:scrubInventedSetting(i===blank?'Avoiding repetition':pics[i],prompt).text,
  }))
  if (blank>=0) assert.equal(scenes[blank].aiPrompt,'')
  const body={prompt,script_mode:'ai',...patch}
  const author=policy(body)
  const result=stage.runInNewContext({
    scenes, body,duration,
    parsedScript:{narration:prompt},verbatim:false,verbatimDoCliente2011:false,
    classicVisualPolicy:{mode:'character_story',style,character:deriveStoryCharacter(prompt),aspect:'9:16'},
    classicVisualMode:'character_story',contratoRelatoClassico:[],romanceAdulto:{ativo:false},eraSuffix:'',
    qualidadeHerdada:null,herancaPersonagem0612:null,desenhoInfantil:{ativo:false},
    ...author,privatePair:null,estrelaAtiva:false,filmCompleteId:null,seriesParentVideoId0612:null,
    explicitFilmLook:null,customLead:null,faladoPedido2511:false,ehStandardMultiBloco0612:true,
    viaMultiBloco0612:{ativa:true},wantsKling:false,
    directNarratedShots,isMultiBlockDuration,longEditorApproval,buildClassicVisualPrompt,comPersonagemInfantil,
    montarContrato,aplicarContrato,severidadeDe,proibidosPorModo,
    console:{log(){},warn(){assert.fail('classic contract failed')}},...flags,
  })
  return {...result,prompt,style,scenes,lines,author}
}

// Missing visuals never license inventing a gesture on the empty shot,
// handling a different prop, repainting a prop or changing an authored pose.
for (const blank of [0,1,2,3]) {
  const a=prepare(30,blank)
  assert.equal(a.directed1412[blank],'')
  assert.equal(a.directed1412[2],blank===2?'':right)
  assert.equal(a.classicScenePrompts[blank],prepare(30,blank,{manualShots:true}).classicScenePrompts[blank])
}
for (const flag of [{manualShots:true},{privatePair:{}},{estrelaAtiva:true},{filmCompleteId:'edit'},
    {qualidadeHerdada:{}},{herancaPersonagem0612:{}},{seriesParentVideoId0612:'series'},
    {verbatimDoCliente2011:true},{faladoPedido2511:true},{customLead:{}},{ehStandardMultiBloco0612:false},
    {viaMultiBloco0612:{ativa:false}},{verbatim:true}]) assert.equal(prepare(30,1,flag).directed1412[2],wrong)
for (const blank of [-1,1]) for(const patch of [{characterId:'private'},{globalStyle:{cameraStyle:'fixed'}}]) {
  assert.equal(prepare(30,blank,{},patch).directed1412[2],wrong)
}
for(const duration of [15,90]) assert.equal(prepare(duration,1).directed1412[2],wrong)

const sparse={allowMissingVisuals:true}
for(const [shot,line,tail=[]] of [
  [wrong,right.replace('red','blue')],[wrong,right.replace('girl','boy')],[wrong,right.replace('box','door')],
  [wrong,right.replace('opens','never opens')],[wrong,right.replace('.','?')],[wrong,'Maybe '+right],
  [wrong,right,['It was','a lie.']],[wrong,right,[wrong]],[hint,right],['',right],
  [wrong,right.replace('.',' in the garden.')],
]) {
  const shots=['',shot,...tail.map(()=>hint)], lines=['Sunlight shines.',line,...tail]
  assert.deepEqual([...directNarratedShots(shots,lines,lines.join(' '),false,sparse)],shots)
}
for(const [speech,voice,photo,opts] of [
  [['Sunlight shines.',right],'Stale script.',false,sparse],
  [['',right],right,false,sparse],
  [['Sunlight shines.',right],'Sunlight shines. '+right,true,sparse],
  [['Sunlight shines.',right],'Sunlight shines. '+right,false,undefined],
]) assert.deepEqual([...directNarratedShots(['',wrong],speech,voice,photo,opts)],['',wrong])
assert.deepEqual([...directNarratedShots([right,''],[wrong,'Light.'],wrong+' Light.',false,sparse)],[wrong,''])

const url='https://example.invalid/frame.jpg'
// Read the actual arguments of the short camera pass and both long routes.
// A veto on the first pass alone does not protect the submitted action.
const shortTiming=compile(slice('const kling4Timing: {','\n')+'\nkling4Timing')
const shortFinal=compile(slice("if (typeof aplicarOmni15Nota95_0812 === 'function') simples0212.entrada.prompt",'\n')+
  '\nsimples0212.entrada.prompt')
const longCalls=[...route.matchAll(/await despacharOmniMultiBloco0612\(\{([\s\S]*?)\n          referencias:/g)]
  .map(m=>compile('({'+m[1]+'})'))
assert.equal(longCalls.length,2)
async function submitted(duration,lines,shots,author,styleAnchor=deriveStyleAnchor(lines.join(' '),undefined,'photoreal')) {
  const scenes=lines.map(voiceover=>({voiceover,clipSeconds:duration/lines.length}))
  const ctx={...author,scenes,narrationRate:{wordsPerSecond:2.4},styleAnchor}
  if(duration===15) {
    const timing=shortTiming.runInNewContext({...ctx,fatia16s0612:null})
    const wire=buildKling4TrialInput(shots,[],timing)
    const simples0212=geminiDoGratis0212('on',wire.model,wire.input)
    const prompt=shortFinal.runInNewContext({...ctx,e:{timing},casa0812K4:false,noVisualReference:true,
      aplicarOmni15Nota95_0812,simples0212,editorCartoon15:null})
    return [prompt]
  }
  const result=[]
  for(const call of longCalls) {
    const args=call.runInNewContext({...ctx,hd1080_2412:false,privatePair:null,viaMultiBloco0612:{modoDespacho:'public'},
      LONGO_NAO_CAI_3112,reservaLongo3112,faladoPedido2511:false,
      casaExata0212:false,guiasOmniMultiBloco1112:false,ehStandardMultiBloco0612:true,ehStandardAssinante0712:true,
      estrelaAtiva:false,planoFalaLonga0712:{segundosNecessarios:duration},duration,aspectRequested:'9:16',
      kling4Prompts:shots,kling4ApprovedStills:[],verbatim:false,longCartoon:undefined,
      revisarBlocos1112:async e=>review({...e,protagonista:null,rubricaNaFala:false})})
    const sent=[]
    const r=await dispatch({...args,submit:async(input,model)=>{sent.push(input.prompt);return {requestId:'offline',model}}})
    assert.ok(r.ok)
    assert.equal(r.narracoes.join(' '),lines.join(' '))
    assert.equal(r.clipSeconds.reduce((a,b)=>a+b,0),duration)
    result.push(sent.join('\n'))
  }
  return result
}
const denied='The girl never opens the red box.'
for (const place of ['jardim','parque','bosque','quarto']) {
  const pt='A menina no '+place+' abre a caixa.'
  assert.ok(cartoonShotPolicy(pt,null,false,[]))
  assert.equal(policy({prompt:pt}).manualShots,false)
  for (const negative of ['La niña no abre la caja.', pt.replace(' abre',' não abre'), denied]) {
    assert.equal(cartoonShotPolicy(pt,negative,false,[]),false)
    assert.equal(policy({prompt:negative}).manualShots,true)
  }
}
for(const duration of [15,...durations]) {
  const lines=['The girl watches the wooden box.','The girl smiles in the garden.','The girl opens the book.',
    'The girl walks home.'].slice(0,duration===15?3:Math.ceil(duration/15))
  const shots=['The girl lifts the wooden box.',...lines.slice(1)]
  for(const fixed of [false,true]) {
    const body={prompt:lines.join(' '),...(fixed&&{globalStyle:{cameraStyle:'fixed'}})}
    for(const text of await submitted(duration,lines,shots,policy(body))) {
      assert.equal(text.includes('lifts the wooden box'),fixed,text)
      if(!fixed) assert.match(text,/watches the wooden box/)
    }
  }
  for(const patch of [{prompt:denied},{original_idea:denied}]) {
    const a=prepare(duration,duration===15?-1:1,{},patch)
    assert.equal(a.directed1412[2],wrong)
    const framed=a.classicScenePrompts.map((s,i)=>promptDaCenaKling4(s,a.style,i,duration===15))
    for(const text of await submitted(duration,a.lines,framed,a.author,a.style)) {
      assert.match(text,/closes the red box/)
      assert.doesNotMatch(text,/opens the red box/i)
    }
  }
}
let checks=0
for(const duration of durations) {
  const {classicScenePrompts,lines,prompt,style}=prepare(duration,1)
  const {confirmsSequence}=cartoonShotPolicy(prompt,null,false,[])
  assert.ok(confirmsSequence(lines))
  for(const axis of KLING25_SHOT_AXES.keys()) for (const mode of ['auto','still','reference']) {
    const captured=[]
    const cenas=classicScenePrompts.map((s,i)=>({
      prompt:promptDaCenaKling4(s,style,i===2?axis:i),voiceover:lines[i],seconds:duration/lines.length,
      stillUrl:mode==='still' && i===0?url:null,
    }))
    // The stock direction stays only when it fits the action (KINEO-ENQUADRAMENTO-CABE-2612).
    assert.equal(cenas[2].prompt.includes(eixoCurtoKling4(axis)),load('lib/cinematic/enquadramento2612.ts').enquadramentoCabe2612(eixoCurtoKling4(axis),classicScenePrompts[2]))
    // A supplied image is deliberately at odds with the narration here.
    // The closing caption must not inject the opposite action a second time.
    if(mode!=='auto') cenas[2].prompt=cenas[2].prompt.replace('opens the red box','closes the red box')
    const original=JSON.stringify(cenas)
    const r=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
      segundosAlvo:duration,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:false,confirmsSequence,
      cenas,narracaoCompleta:prompt,referencias:mode==='reference'?[{url,descricao:'The girl'}]:[],
      revisarBlocos1112:async e=>review({...e,protagonista:null,rubricaNaFala:false}),
      submit:async(input,model)=>{captured.push(input);return {requestId:'offline',model}}})
    assert.ok(r.ok)
    assert.equal(JSON.stringify(cenas),original)
    assert.equal(r.narracoes.join(' '),prompt)
    assert.equal(r.clipSeconds.reduce((n,d)=>n+d,0),duration)
    if(mode==='still') assert.equal(captured[0].image_url,url)
    if(mode==='reference') assert.ok(captured.every(p=>p.image_urls?.[0]===url))
    const rows=captured.flatMap(p=>p.prompt.split('\n').slice(1))
    const gestures=rows.join('\n').match(/The girl (?:opens|closes) the red box/g)
    assert.deepEqual(gestures,[(mode==='auto'?right:wrong).slice(0,-1)],mode+' '+duration+' '+axis)
    assert.match(rows.at(-1),/The girl smiles/)
    checks++
  }
}
console.log('OK · sparse descriptions, authorship and '+checks+' synthetic block submissions with camera and review')
