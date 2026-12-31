// Execute the real client waits and dispatch guards against a virtual clock.
// The hooks and transport are test doubles. Stop at the render boundary.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const { originalComTela2812 } = createOfflineLoader()('lib/telaDoFim2812.ts')
const file = 'app/(dashboard)/generate/GenerateClient.tsx'
const src = fs.readFileSync(file, 'utf8').replaceAll('\r\n','\n')
function span(from,to) {
  const left = src.indexOf(from), right = src.indexOf(to,left+from.length)
  assert.ok(left>=0 && right>left, from+' ... '+to)
  return src.slice(left,right)
}
const functions = new Map()
let writerEngineDeclaration
const ast = ts.createSourceFile(file,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
function collect(n) {
  if (ts.isVariableDeclaration(n) && n.name.getText(ast)==='writerEngine') writerEngineDeclaration=n.parent.parent.getText(ast)
  if (ts.isFunctionDeclaration(n) && n.name) functions.set(n.name.text,n.getText(ast))
  ts.forEachChild(n,collect)
}
collect(ast)
const real = name => { assert.ok(functions.has(name)); return functions.get(name) }
assert.match(real('handleReset'),/handleReset\(\)\s*\{\s*cancelScenePlanning\(\)/)
assert.ok(real('handleAnalyze').includes('cancelScenePlanning()'))
assert.ok(src.includes('if (!scenePlanningRef.current?.submitted()) cancelScenePlanning()'))
assert.ok(src.indexOf("trackEvent('cinematic_request_started'")>src.indexOf('if (!cinePlan && pendingPlan)'))
assert.ok(src.indexOf("trackEvent('cinematic_request_response'")>src.indexOf("res = await fetch('/api/generate-video-cinematic'"))
assert.ok(src.indexOf("void fetch('/api/render-jobs'")<src.indexOf('if (!plan && pendingPlan)'))
const dispatch = real('handleGenerate')
const lock = dispatch.slice(dispatch.indexOf('if (generationInFlightRef.current || isProcessingPhase(phase)) {'),
  dispatch.indexOf('dispatchedPromptRef.current = prompt'))
assert.ok(lock.includes('generationInFlightRef.current = true'))
const code = [
  writerEngineDeclaration,
  span('const cancelScenePlanning = useCallback','  // Clear the guard once'),
  ...['returnToScriptAfterPlanTimeout','handleApproveVisualDirector','handleRegenerateAllScenes','refreshServerActiveRender','pararDialogoIncompativel','handleWriteFullScript','handleSceneUpdateInDirector','handleApplySuggestion'].map(real),
  'async function begin(mode) { if (duration === 15 && !semPlano) aiEngine = "kling"; cancelScenePlanning(); setBrollPlanLoading(true); setBrollPlan(null);',
  span("const review = mode === 'creator' && !opts?.completionApproved",'    } catch (err) {'),'}',
  'async function cinematic() {',
  span('const cinematicGenerationId = generationAttemptRef.current ?? newGenerationAttemptId()','const cineUsable ='),
  'crossBoundary(cinePlan) }',
  // Exercise the actual lock, plan, payload and transport against a fetch
  // double. No API, credit operation or renderer is ever reached.
  'async function confirmFilm() { const trimmed = prompt, mode = "cinematic_ai", avatarImageUrl = null, original = prompt, textoDoFilme = { current: null }, initialUserId = currentUserIdRef.current, rascunhoDoPedido = () => null;', // RECUSA-DO-MOTOR-2812: o texto da pessoa só é guardado, não muda o envio
  lock,
  span('const filmSubmission = mode', 'const preserveExistingAttempt ='),
  'try {',
  span('const cinematicGenerationId = generationAttemptRef.current ?? newGenerationAttemptId()','async function reconnectOrGiveUp('),
  span('if (!leavingPage && primeiroFilmeAtivo', 'if (reconnectAttempt > 0 && res.ok)'),
  'return res.status',
  span('} finally {\n        filmSubmission?.release(', '\n      return'),
  '} globalThis.confirmFilm=confirmFilm;',
  'async function fast() {',
  span('let plan: BrollPlan | null = brollPlan','const planUsable ='),
  'crossBoundary(plan) }',
  'async function checkPrior() { const dispatchRevision = editorRevisionRef.current;',
  span('const freshProbe = await refreshServerActiveRender()', '\n    }\n\n    const textoInicial ='),
  'return true }',
  'async function analyze() { const revision=editorRevisionRef.current, analyzeStartedAt=Date.now(), analyzeBody="{}"; let analyzeResponded=false, analyzeHttpStatus=null; try {',
  span('const analyzeOnce = (signal: AbortSignal)', '      if (revision !== editorRevisionRef.current) return'),
  'if (revision !== editorRevisionRef.current) return; return res.status',
  span('    } catch (err) {\n      if (revision !== editorRevisionRef.current) return\n      if (err instanceof EditorTimeout)', "      console.error('[generate] analyze threw:'"),
  'throw err } }',
  'globalThis.analyze=analyze;globalThis.probe=refreshServerActiveRender;',
  real('pararRecusa3112'), real('repetirRecusa3112'),
  real('fetchResilienteSemDinheiro'),
  'async function write() { const revision=editorRevisionRef.current, rawSource=prompt,duracaoPedida=duration; let colado3012=false; const modoDoTextoNoCurto=null; let source=rawSource;',
  span('const sgStartedAt = Date.now()', '      // Push #311 — show script preview for manual flow'),
  'return source }',
  'async function shorten() { const dispatchRevision=editorRevisionRef.current,revisao3012=null,motorDoEnvio="seedance",tetoEnvio=10,MAX_NEW_FILM_SECONDS=60,aspectRequested="9:16";let trimmed=prompt;',
  span("if (!revisao3012 && motorDoEnvio && scriptMode === 'ai' && trimmed.length > tetoEnvio)",'    // KINEO-PROMPT-LONGO-0312'),
  'return trimmed }',
  'globalThis.write=write;globalThis.shorten=shorten;',
  'globalThis.handlers={begin,cinematic,fast,checkPrior,cancelScenePlanning,handleApproveVisualDirector,handleRegenerateAllScenes,handleWriteFullScript,handleSceneUpdateInDirector,handleApplySuggestion}',
].join('\n')
const compiled = ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const next = async () => { for(let i=0;i<16;i++) await Promise.resolve() }
const fixture={globalStyle:'day',scenes:[{sceneNumber:1}]}
const ok=(obj=fixture)=>({status:200,ok:true,json:async()=>obj})
const ref=current=>({current})
const { planoDescartado2912 } = createOfflineLoader()('lib/create/planoDescartado2912.ts')
let tests=0
function world(duration=15) {
  tests++
  let now=0, counter=0
  const timers=new Map(), requests=[],events=[],failures=[],boundary=[]
  const vars={
    ...createOfflineLoader()('lib/safety/recusa3112.ts'),override:undefined,recusada3112:ref(null),
    AbortController, Date:{now:()=>now,parse:Date.parse},
    setTimeout:(fn,ms)=>{timers.set(++counter,{fn,at:now+ms});return counter},
    clearTimeout:id=>{timers.delete(id)},
    fetch:(url,options)=>new Promise((resolve,reject)=>{
      requests.push({url,options,resolve,reject})
    }),
  }
  const listeners = new Map()
  function target() {
    return {
      addEventListener: (k,fn) => { assert.ok(!listeners.has(k)); listeners.set(k,fn) },
      removeEventListener: (k,fn) => { if (listeners.get(k) === fn) listeners.delete(k) },
    }
  }
  vars.window=target()
  vars.document=target()
  const mod = createOfflineLoader({globals:vars})('lib/create/scenePlanning.ts')
  let detach
  const state = { newWait:false, sent:[], setSent3112:id=>state.sent.push(id), pedidoComoCliente3112: () => ({}),
    planoDescartado2912,avatarImageUrl:null,analiseNaRevisaoRef:ref(null),leitura2912:{roteiro(){}},abriu2912:0,phase:'idle',
    storedDelivery: createOfflineLoader()('lib/create/resumeSubmittedFilm2912.ts').storedDelivery,
    relogio2912:ref(null),geracaoInicioRef:ref(null),espera2912:id=>({id,pediu(){},recebido(){}}),
    CONTINUACAO_CEDO_2912:createOfflineLoader()('lib/growth/continuacaoRelease2412.ts').CONTINUACAO_CEDO_2912,hasPaid:false,dispatchedPromptRef:ref(null),
    useEffect:fn=>{detach=fn()},currentUserIdRef:ref(null),editorDetachedRef:ref(false),
    // A confirmed dispatch records the draft locally before sending. This transport
    // fixture has no earlier editor draft or part two and never calls a real API.
    segundaNarracao2912:()=>false,
    pedidoParaEditar:text=>({text,duration:state.duration,engine:state.aiEngine}),
    revisao3012:null, requestId: 'studio-order', voiceMode:'narration', freeFilmFrom:null, receipts:[],
    saveFilmReturn:(owner,order,job)=>state.receipts.push({owner,order,generation:job.generation,
      kind:job.kind,posts:requests.filter(r=>r.url==='/api/generate-video-cinematic').length}),
    drafts:[], guardarPedidoDaGeracao:(owner,id,draft)=>state.drafts.push({owner,id,draft}),
    isProcessingPhase:()=>false,process:{env:{}},selectedFootageIds:[],footageItems:[],filmLook:null,
    myVoiceUrl:null,useClonedVoice:false,aspectRequested:'9:16',kidsCartoonId:null,searchParams:null,
    parseUserScript:()=>({hasMarkers:false}),voiceModeFields:()=>({}),voiceForFilm:()=>null,hd1080NoFilme:()=>false,resumedStyle:()=>null,
    CINEMATIC_DISPATCH_TIMEOUT_MS:150000,dispatchTimeoutSignal:ms=>({timeout:ms}),
    primeiroFilmeAtivo:true,primeiroFilmeStartedRef:ref(false),PRIMEIRO_FILME_VERSION:1,
    reconnectOrGiveUp:()=>{throw Error('unexpected reconnect')},
    ...mod,...vars,...createOfflineLoader()('lib/standardDurations.ts'),useCallback:f=>f,editorRevisionRef:ref(0),estrelaRef:ref(false),
    isStandaloneHttpUrl:()=>false, DOMException, mode:'creator',authoring:false,
    // KINEO-FILME-15S-SEM-PLANO-2512 — the automatic 15 s film on the standard engine no longer asks for a plan (checked right below).
    // The life of a plan at 15 s keeps being exercised on another engine: begin() switches it, unless the case says otherwise.
    semPlano:false,planSkippedRef:ref(false),trimmed:'reviewed draft',
    voiceMode:'narrator',scriptMode:'ai',aiEngine:'seedance',quality:'cinematic_ai',writerVoiceFields:()=>({}),duracoesDaNarracao2812:(s)=>[s],revisarNarracao2812:()=>false,
    telaFinal2812:false,originalComTela2812,ideiaDoPlanoRef:ref(null),
    ideiaDoRoteiroRef:ref(null),expandBaseRef:ref(null),setPrompt:v=>{state.prompt=v},cleanScriptPreview:v=>v,
    setAuthoring:v=>{state.authoring=v},setAuthoredStillShort(){},setAuthoredScript:v=>{state.authored=v},
    setExpandState:v=>{state.expand=v},applyingSuggestion:null,setApplyingSuggestion:v=>{state.applyingSuggestion=v},
    handleAnalyze:v=>{state.applied=v},
    source:'private-idea',niche:'test',language:'pt',inglesEscolhido2612:{},duration,alvoAnalise:duration,opts:{},
    analysis:{niche:'test'},prompt:'reviewed draft',structuredScriptRef:ref('reviewed draft'),
    capacityLocale:'pt',writtenPlan:ref(null),automatic:null,generationAttemptRef:ref('attempt'),scenePlanningRef:ref(null),
    approvedCompletionRef:ref(true),activationAutoGenerateRef:ref(true),onboardingAutoGenerateRef:ref(true),
    studioAutoFirePendingRef:ref(true),filmeGratisDespachoRef:ref(true),recusaDespachoRef:ref(true),
    generationInFlightRef:ref(true),serverActiveRenderRef:ref({state:'rendering',renderId:'keep'}),
    serverProbeProvesIdleRef:ref(false),serverProbeDegradedRef:ref(false),SERVER_ACTIVE_RENDER_WINDOW_MS:900000,
    setBrollPlanLoading:v=>{state.loading=v},setBrollPlan:v=>{state.brollPlan=typeof v==='function'?v(state.brollPlan):v},setBrollPlanRevision(){},
    setSceneRegenError:v=>{state.sceneError=v},setPhase:v=>{state.phase=v},setError:v=>{state.error=v},
    setServerActiveRender(){},setServerActiveRenderTick(){},setFilmeFalhou(){},
    trackGenerationFailure:(...args)=>failures.push(args),trackEvent:(...args)=>events.push(args),
    crossBoundary:p=>boundary.push(p),
  }
  vm.runInNewContext(compiled,state,{timeout:5000})
  async function tick(ms,run=true) {
    now+=ms
    if(run) for(const [id,t] of timers) if(t.at<=now) {timers.delete(id);t.fn()}
    await next()
  }
  const verify=(expected='reviewed draft')=>{
    assert.equal(timers.size,0)
    assert.ok(requests.every(r=>['/api/compose/active','/api/generate-broll-plan','/api/generate-script','/api/regenerate-scene','/api/apply-suggestion','/api/analyze-idea','/api/diretor/suggest'].includes(r.url)))
    assert.ok(!JSON.stringify([events,failures]).includes('private-idea'))
    assert.equal(state.structuredScriptRef.current,expected)
    assert.equal(state.prompt,expected)
  }
  return {s:state,h:state.handlers,tick,requests,events,failures,boundary,verify,
    detach,emit:key=>listeners.get(key)?.(),listeners,timers}
}
const start='cinematic_ai'
// KINEO-FILME-15S-SEM-PLANO-2512 — no plan request, nothing to wait for, and the dispatch goes out with no plan.
for (const antes of [false,true]) {
  const {h,s,requests:r,boundary,events,timers}=world(15)
  s.semPlano=true
  let cancelado=0; if(antes) s.scenePlanningRef.current={cancel:()=>{cancelado++}}
  await h.begin(start)
  assert.deepEqual([s.phase,s.loading,s.brollPlan,s.scenePlanningRef.current,r.length,timers.size,cancelado],['options',false,null,null,0,0,antes?1:0])
  assert.ok(!events.some(e=>e[0]==='scene_plan_started'))
  s.mode=start
  await h.cinematic()
  assert.equal(boundary.length,1); assert.equal(boundary[0],null); assert.equal(r.length,0)
}
// Engine, length or clips changed after the analysis: the plan is requested at dispatch and waited for, with the new values.
for (const troca of [s=>{s.aiEngine='kling'},s=>{s.duration=30},s=>{s.selectedFootageIds=['clip']}]) {
  const {h,s,requests:r,boundary}=world(15)
  s.semPlano=true;s.currentUserIdRef.current='a'
  await h.begin(start); assert.equal(r.length,0)
  s.mode=start; troca(s)
  const gate=h.cinematic(); await next()
  assert.equal(r.length,1,'late plan: '+troca); assert.equal(r[0].url,'/api/generate-broll-plan'); assert.equal(s.loading,true); assert.equal(boundary.length,0)
  assert.deepEqual([JSON.parse(r[0].options.body).duration,JSON.parse(r[0].options.body).script],[s.duration,'reviewed draft'])
  r[0].resolve(ok()); await gate
  assert.equal(s.loading,false); assert.equal(boundary.length,1); assert.ok(boundary[0])
}
// Analysed without a plan and then switched to Fast Mode: that mode searches footage by the plan and carries the person's own clips in it, so the plan is requested before the call.
for (const clipes of [[],['clip']]) {
  const {h,s,requests:r,boundary}=world(15)
  s.semPlano=true;s.currentUserIdRef.current='a'
  await h.begin(start); assert.equal(r.length,0)
  s.mode='fast'; s.selectedFootageIds=clipes
  const gate=h.fast(); await next()
  assert.equal(r.length,1,'late plan in fast mode'); assert.equal(r[0].url,'/api/generate-broll-plan'); assert.equal(s.loading,true); assert.equal(boundary.length,0)
  r[0].resolve(ok()); await gate
  assert.equal(s.loading,false); assert.equal(boundary.length,1); assert.ok(boundary[0])
}
// Fast Mode with nothing skipped asks for nothing new, and a reset forgets that the plan was skipped.
for (const pulou of [false,true]) {
  const {h,s,requests:r,boundary}=world(15)
  s.semPlano=true;s.brollPlan=null
  if(pulou){ await h.begin(start); assert.equal(s.planSkippedRef.current,true); h.cancelScenePlanning(); assert.equal(s.planSkippedRef.current,false) }
  s.mode='fast'; await h.fast()
  assert.equal(r.length,0); assert.deepEqual(boundary,[null])
}
for (const muda of [s=>{s.selectedFootageIds=['clip']},s=>{s.aiEngine='kling'},s=>{s.alvoAnalise=30},s=>{s.mode='creator'}]) {
  const {h,s,requests:r}=world(15)
  s.semPlano=true; muda(s)
  void h.begin(s.mode==='creator'&&muda.toString().includes('creator')?'creator':start); await next()
  assert.equal(r.length,1,'the plan is still requested: '+muda)
  assert.equal(r[0].url,'/api/generate-broll-plan')
}
for (const seconds of [15,30,35,45,60]) {
  for(const type of ['stalled','body','retry','late','cancel','changed','approve','OK','near','http','offline','invalid']) {
    const {h,s,requests:r,events,failures,tick,boundary,verify}=world(seconds)
    await h.begin(start)
    assert.equal(s.phase,'options')
    const gate=h.cinematic()
    assert.equal(JSON.parse(r[0].options.body).duration,seconds)
    assert.equal(boundary.length,0)
    if(['stalled','body','retry','late'].includes(type)){
      let resolveBody
      if(type==='body'){r[0].resolve({ok:true,json:()=>new Promise(res=>{resolveBody=res})});await next()}
      if(type==='retry'){r[0].reject(Error('temporary')); await next();await tick(2000); assert.equal(r.length,2)}
      await tick(type==='retry'?117999:119999)
      assert.equal(boundary.length,0)
      assert.equal(s.loading,true)
      await tick(1,type!=='late')
      if(type==='late') r[0].resolve(ok())
      await gate
      assert.equal(s.phase,'idle')
      assert.equal(s.generationInFlightRef.current,false)
      assert.equal(s.activationAutoGenerateRef.current,false)
      assert.equal(s.studioAutoFirePendingRef.current,false)
      assert.equal(s.filmeGratisDespachoRef.current,null)
      assert.equal(s.scenePlanningRef.current,null)
      assert.ok(r.at(-1).options.signal.aborted)
      assert.ok(s.error.includes('roteiro'))
      assert.equal(failures.length,1)
      assert.equal(events[1][1].outcome,'expired')
      resolveBody?.(fixture)
      r.at(-1).resolve(ok())
      await next()
      assert.equal(boundary.length,0)
      assert.equal(s.brollPlan,null)
      // Only an explicit new attempt may progress.
      s.generationInFlightRef.current=true
      s.generationAttemptRef.current='retry'
      await h.begin(start)
      const second=h.cinematic()
      r.at(-1).resolve(ok())
      await second
      assert.deepEqual(boundary,[fixture])
    } else if (type==='cancel'||type==='changed'||type==='approve'){
      if(type==='cancel'){r[0].reject(Error('net'));await next();h.cancelScenePlanning()}
      if(type==='changed') await h.begin(start)
      if(type==='approve') h.handleApproveVisualDirector({globalStyle:'edited'})
      r[0].resolve(ok())
      await gate
      await tick(3000)
      assert.equal(boundary.length,0)
      assert.ok(r[0].options.signal.aborted)
      if(type==='approve') assert.equal(s.brollPlan.globalStyle,'edited')
      if(type==='changed'){r[1].resolve(ok({globalStyle:'new',scenes:[{}]}));await next();assert.equal(s.brollPlan.globalStyle,'new')}
      else assert.equal(r.length,1)
    } else {
      if(type==='near') await tick(119999)
      if(type==='offline'){r[0].reject(Error('net'));await next();await tick(2000);r[1].reject(Error('net'))}
      else r[0].resolve(type==='http'?{status:503,ok:false}:type==='invalid'?ok({}):ok())
      await gate
      assert.deepEqual(boundary,[['OK','near'].includes(type)?fixture:null])
      assert.equal(s.loading,false)
    }
    verify()
  }
  for(const mode of ['fast','creator','creator-ready','regenerate']) {
    const {h,s,requests:r,boundary,tick,verify}=world(seconds)
    if(mode==='fast'){
      await h.begin(mode);const job=h.fast();await tick(120000);await job
      assert.deepEqual(boundary,[null])
      assert.notEqual(s.phase,'idle')
      assert.equal(s.error,undefined)
    } else if(mode==='regenerate'){
      s.brollPlan=fixture
      const job=h.handleRegenerateAllScenes(); await tick(120000);await job
      assert.equal(s.brollPlan,fixture)
      assert.equal(s.loading,false)
    } else {
      const job=h.begin('creator')
      assert.equal(s.phase,'broll_planning')
      if(mode==='creator-ready')r[0].resolve(ok())
      else await tick(120000)
      await job
      assert.equal(s.phase,mode==='creator'?'idle':'visual_director')
      assert.equal(boundary.length,0)
    }
    verify()
  }
}
assert.equal(tests,93)
console.log('PASS',tests,'bounded scene planning and dispatch guard cases across five durations')
for(const key of ['stalled','reader','503','error','degraded','malformed','array','badDegraded','active','completed','none','failed']) {
  const {h,s,tick,requests:r,boundary,verify}=world()
  const gate=h.checkPrior()
  assert.equal(r[0].url,'/api/compose/active')
  if(key==='stalled' || key==='reader') {
    if(key==='reader'){r[0].resolve({ok:true,json:()=>new Promise(()=>{})});await next()}
    await tick(15000)
    assert.ok(r[0].options.signal.aborted)
    r[0].resolve(ok({state:'none'}))
  } else if(key==='503')r[0].resolve({ok:false})
  else if(key==='error')r[0].reject(Error('net'))
  else if(key==='array')r[0].resolve(ok({state:['none']}))
  else if(key==='badDegraded')r[0].resolve(ok({state:'none',degraded:'yes'}))
  else r[0].resolve(ok(key==='degraded'?{state:'none',degraded:true}:key==='active'?
    {state:'rendering',started_at:'1970-01-01T00:00:00.000Z',render_id:'keep'}:{state:key}))
  if(['none','failed','completed'].includes(key)) assert.equal(await gate,true,key)
  else {
    assert.equal(await gate,undefined,key)
    assert.equal(s.generationInFlightRef.current,false)
    assert.equal(s.serverActiveRenderRef.current.renderId,'keep')
    if(key==='active')assert.match(s.error,/already have a video/)
    else assert.ok(s.error.includes('Biblioteca'))
  }
  assert.equal(boundary.length,0)
  verify()
}
console.log('PASS 12 previous-job checks with terminal, malformed, unresponsive and active results')
{
  const {h,s,requests,boundary,verify}=world(15)
  const avisos=[]
  s.voiceMode='characters'
  s.avisarSemDialogo=motivo=>avisos.push(motivo)
  await h.handleWriteFullScript({speechSeconds:2,targetSeconds:15})
  assert.deepEqual(avisos,['language'])
  assert.equal(requests.length,0)
  assert.equal(boundary.length,0)
  verify()
}
const previous=tests
for (const duration of [15,30,35,45,60]) {
  for (const target of ['writer','scene','suggestion']) for (const type of ['stalled','reader','late','changed','success']) {
    const {h,s,tick,requests:r,boundary,verify}=world(duration)
    s.brollPlan=fixture
    const job=target==='writer'?h.handleWriteFullScript({speechSeconds:2,targetSeconds:duration}):
      target==='scene'?h.handleSceneUpdateInDirector(1):h.handleApplySuggestion('test',0)
    assert.equal(r.length,1)
    if(target==='writer') assert.equal(JSON.parse(r[0].options.body).engine,'fast','creator usa o motor fast')
    const deadline=target==='writer'?75000:50000
    const data={script:'accepted',brollPrompt:'accepted'}
    let finish
    if(type==='reader'){r[0].resolve({ok:true,json:()=>new Promise(res=>{finish=res})});await next()}
    if(type==='changed')h.cancelScenePlanning()
    if(type==='late')await tick(deadline,false)
    if(type==='stalled'||type==='reader')await tick(deadline)
    r[0].resolve(ok(data))
    await job
    finish?.(data)
    await next()
    const accepted=target==='writer'?s.authored:target==='scene'?s.brollPlan.scenes[0].brollPrompt:s.applied
    assert.equal(accepted,type==='success'?'accepted':undefined)
    if(['stalled','reader','late'].includes(type)){
      assert.ok(r[0].options.signal.aborted)
      if(target==='writer')assert.match(s.expand.message,/roteiro/)
      else if(target==='scene')assert.equal(s.sceneError.sceneNumber,1)
      else assert.ok(s.error)
    }
    assert.equal(s.applyingSuggestion,null)
    assert.equal(s.authoring,false)
    assert.equal(boundary.length,0)
    verify()
  }
}
console.log('PASS',tests-previous,'writer, suggestion and scene tests with reset, timeout, late response and success')
for(const duration of [15,30,35,45,60,90]) {
  const {s,requests:r,verify}=world(duration)
  const p=s.probe()
  r[0].resolve(ok({state:'rendering', duration, render_id:'stored-render'}))
  const active=await p
  assert.equal(active.duration,duration)
  assert.equal(active.resumable,true)
  verify()
}
console.log('PASS 6 duration restore cases including old 90 s projects')
for(const type of ['reader','connection','late','retry','retryReset','http','success','reset']) {
  const {s,h,requests:r,tick,failures,boundary,verify}=world()
  const job=s.analyze()
  if (type==='reader') { r[0].resolve({ok:true,status:200,json:()=>new Promise(()=>{})});await next() }
  if (type==='reset') h.cancelScenePlanning()
  if (type==='retry'||type==='retryReset') {
    r[0].reject(Error('network'))
    await next()
    if (type==='retryReset')h.cancelScenePlanning()
    await tick(2000)
  }
  if (['reader','connection','late'].includes(type)) await tick(50000,type!=='late')
  r.at(-1).resolve(type==='http'?{ok:false,status:503,json:async()=>({})}:ok())
  const value=await job
  assert.equal(r.length,type==='retry'?2:1)
  if (['reader','connection','late'].includes(type)) {
    assert.equal(s.generationInFlightRef.current,false)
    assert.equal(s.phase,'idle')
    assert.equal(failures[0][1],'analyze_timeout_50s')
    assert.equal(failures[0][2].responded,type!=='connection')
    assert.ok(r[0].options.signal.aborted)
  } else assert.equal(value,type==='http'?503:type==='reset'||type==='retryReset'?undefined:200)
  assert.equal(boundary.length,0)
  verify()
}
console.log('PASS 8 idea analysis waits with one shared deadline, one network retry and cancellation')
const beforeScript=tests
for (const duration of [15,30,35,45,60]) {
  for (const type of ['reader','stall','success','late','reset','capacity','retry','lateRetry']) {
    const {s,h,requests:r,tick,failures,boundary,verify}=world(duration)
    s.mode='cinematic_ai'
    const job=s.write()
    assert.equal(r[0].url,'/api/generate-script')
    const body=JSON.parse(r[0].options.body)
    assert.equal(body.targetSeconds,duration)
    assert.equal(!!body.align_short_plan,duration===15)
    if (type==='reset') h.cancelScenePlanning()
    if (type==='reader') {r[0].resolve({ok:true,json:()=>new Promise(()=>{})});await next()}
    if (type==='retry'||type==='lateRetry') {
      if(type==='lateRetry')await tick(74900)
      r[0].reject(Error('network'))
      await next()
      await tick(900)
    }
    if (['reader','stall','late'].includes(type))await tick(75000,type!=='late')
    r.at(-1).resolve(type==='capacity'?{ok:false,status:503,json:async()=>({code:'engine_capacity', error:'Unavailable'})}:ok({script:'draft 2'}))
    const out=await job
    const success=type==='success'||type==='retry'
    if (success) assert.equal(out,'draft 2')
    else if(type==='capacity'){assert.equal(s.phase,'failed');assert.equal(s.error,'Unavailable');assert.ok(!failures.some(([,reason])=>reason==='generate_script_threw'))}
    else if(type!=='reset'){
      assert.equal(s.phase,'idle')
      assert.equal(failures[0][1],'script_timeout_before_dispatch')
      assert.equal(s.generationInFlightRef.current,false)
      assert.ok(r[0].options.signal.aborted)
    }
    assert.equal(r.length,type==='retry'?2:1)
    assert.equal(boundary.length,0)
    verify(success?'draft 2':'reviewed draft')
  }
  for (const type of ['reader','success','reset','resetStall']) {
    const {s,h,requests:r,tick,boundary,verify}=world(duration)
    const job=s.shorten()
    assert.equal(r[0].url,'/api/diretor/suggest')
    if(type.startsWith('reset'))h.cancelScenePlanning()
    if(type==='reader'){r[0].resolve({ok:true,json:()=>new Promise(()=>{})});await next()}
    if(type==='reader'||type==='resetStall')await tick(50000)
    r[0].resolve(ok({suggestion:{text:'short'}}))
    assert.equal(await job,type==='success'?'short':type==='reader'?'reviewed draft':undefined)
    assert.equal(boundary.length,0)
    verify(type==='success'?'short':'reviewed draft')
  }
}
console.log('PASS',tests-beforeScript,'main script and optional shortening cases with real network retry logic')
console.log('PASS',tests,'isolated cases with no render transport')

// An account switch during a pending plan must not turn a confirmed click
// into a submission paid by a different person. Execute the route's guard.
const api=fs.readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const owner=api.indexOf("const clickOwner = req.headers.get('x-kineo-film-owner')")
const before=api.lastIndexOf('if (!user) {',owner)
const after=api.indexOf('// KINEO-HOLLYWOOD-2026-07-09',owner)
assert.ok(before>=0 && owner>before && after>owner && after<api.indexOf('body = await req.json()'))
function admission(id,header) {
  return vm.runInNewContext('(()=>{'+api.slice(before,after)+';return 200})()',{
    user:id?{id}:null,req:{headers:{get:k=>k==='x-kineo-film-owner'?header:null}},
    NextResponse:{json:(_,init)=>init.status},
  })
}
assert.equal(admission(null,'a'),401)
assert.equal(admission('b','a'),409)
assert.equal(admission('a','a'),200)
assert.equal(admission('a',null),200)

const confirmedStart=tests
for (const seconds of [15,30,35,45,60]) {
  for(const action of ['navigate','before','leave','freeze','background','expire','near','reset','double',
    'stale','account','offline','late','oversize','footage','footage-timeout','keep','cancel-on-leave','detached-error']) {
    const {s,h,events,tick,requests:r,detach,emit,listeners,timers}=world(seconds)
    s.currentUserIdRef.current='a'
    s.generationInFlightRef.current=false
    if (action==='oversize') s.prompt='é'.repeat(30001)
    if (action.startsWith('footage')) s.selectedFootageIds=['clip']
    await h.begin(start)
    assert.equal(listeners.size,0)
    assert.equal(r.length,1)
    if (action==='before') {
      detach();emit('pagehide');r[0].resolve(ok());await next()
      assert.ok(r[0].options.signal.aborted)
      assert.equal(r.length,1)
      assert.equal(timers.size,0)
      continue
    }
    s.newWait = action === 'navigate'
    const send=s.confirmFilm()
    if (action==='double') await s.confirmFilm()
    if (action==='navigate' || action==='detached-error') detach()
    if (action==='stale') s.generationAttemptRef.current='replacement'
    if (action==='account') s.currentUserIdRef.current='b'
    if (action==='reset') h.cancelScenePlanning()
    if (action==='background') {
      emit('visibilitychange')
      await tick(9000)
      assert.equal(r.length,1)
    }
    if (action==='footage' || action==='footage-timeout') {
      emit('pagehide');await tick(35000)
      assert.equal(r.length,1)
      if(action==='footage')h.cancelScenePlanning()
      else await tick(85000)
    } else if(['leave','freeze','oversize','cancel-on-leave'].includes(action)){
      emit(action==='freeze'?'freeze':'pagehide')
      if(action==='cancel-on-leave')h.cancelScenePlanning()
      // Observe the first signal in isolation. A later pagehide used to
      // hide a missing freeze listener (and vice versa).
      await next()
      assert.ok(r[0].options.signal.aborted,action)
      assert.equal(r.length,action==='cancel-on-leave'?1:2,action)
      assert.equal(listeners.size,0,action)
      emit('pagehide');emit('freeze')
    } else if (action==='expire' || action==='late') {
      await tick(seconds===15 ? 34999 : 119999)
      assert.equal(r.length,1)
      await tick(1,action!=='late')
      if (action==='late') r[0].resolve(ok())
    } else if (action==='offline') {
      r[0].reject(Error('net')); await tick(0);await tick(2000)
      assert.equal(r.length,2)
      r[1].reject(Error('net'))
    } else {
      if (action==='near')await tick(seconds===15 ? 34999 : 119999)
      r[0].resolve(ok())
    }
    await next()
    if(['reset','stale','account','footage','footage-timeout','cancel-on-leave'].includes(action)){
      // A stray POST never settles in this fixture. Inspect it before
      // awaiting the handler, so a regression fails for the right reason.
      assert.equal(r.length,1,action)
      await send
      assert.equal(s.receipts.length,0,action+' never submitted')
      assert.equal(r.length,1,action)
      assert.equal(listeners.size+timers.size,0)
      continue
    }
    const posts=()=>r.filter(x=>x.url==='/api/generate-video-cinematic')
    assert.equal(posts().length,1,action)
    assert.deepEqual(s.sent,s.newWait ? ['attempt'] : [],action)
    const last=posts()[0]
    assert.equal(last.options.method,'POST')
    const payload=JSON.parse(last.options.body)
    assert.equal(payload.generationId,'attempt')
    assert.deepEqual(s.receipts,[{owner:'a',order:'studio-order',generation:payload.generationId,kind:'submitted',posts:0}],action+' bound before POST')
    assert.deepEqual(s.drafts,[{owner:'a',id:payload.generationId,draft:{text:s.prompt,duration:seconds,engine:s.aiEngine}}],action+' saved the dispatched request once')
    assert.equal(last.options.headers['x-kineo-film-owner'],'a')
    assert.equal(payload.prompt,s.prompt)
    assert.equal(payload.duration,seconds)
    const left=['leave','freeze','oversize'].includes(action)
    assert.equal(!!last.options.keepalive,left && action!=='oversize')
    assert.equal(last.options.signal?.timeout,last.options.keepalive ? undefined : 150000)
    assert.equal(events.filter(([e])=>e==='first_film_started'||e==='cinematic_request_started').length,left?0:2)
    const outcome=left?'left':['late','expire'].includes(action)?'expired':action==='offline'?'unavailable':'ready'
    assert.equal(payload.globalStyle,outcome==='ready'?'day':undefined)
    assert.equal(Array.isArray(payload.brollScenes),outcome==='ready')
    assert.deepEqual(events.filter(e=>e[0]==='scene_plan_finished').map(e=>e[1].outcome),left?[]:[outcome])
    if(action==='detached-error')last.reject(Error('detached'))
    else last.resolve(ok({}))
    await send
    r[0].resolve(ok());emit('pageshow');emit('pagehide');emit('freeze');await tick(120000)
    assert.equal(posts().length,1,'no second submission after restore')
    assert.equal(listeners.size+timers.size,0,action)
  }
}
const bytes=createOfflineLoader()('lib/create/scenePlanning.ts')
assert.ok(bytes.canKeepFilmAlive('é'.repeat(30000)))
assert.ok(!bytes.canKeepFilmAlive('é'.repeat(30001)))
console.log('PASS',tests-confirmedStart,'Film lifecycle cases, 4 owner checks and 2 UTF-8 limits')

// An SPA navigation destroys React refs, but both mounts share the same
// module. Two different attempt ids must not create two Film submissions.
const remountStart=tests
const submissions=x=>x.requests.filter(r=>r.url==='/api/generate-video-cinematic')
for(const seconds of [15,30,35,45,60]) {
  for(const stage of ['planning','sending','cancel','other-owner','reload','disabled-storage']) {
    const [a,b]=[world(seconds),world(seconds)]
    const storage=new Map()
    for(const [i,x] of [a,b].entries()) {
      x.s.currentUserIdRef.current=i && stage==='other-owner'?'B':'A'
      x.s.generationAttemptRef.current='attempt-'+i
      x.s.generationInFlightRef.current=false
      Object.defineProperty(x.s.window,'sessionStorage',{get(){
        if(stage==='disabled-storage')throw Error('storage blocked')
        return {setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),getItem:k=>storage.get(k)??null}
      }})
    }
    if(stage!=='reload') b.s.reserveFilmSubmission=a.s.reserveFilmSubmission
    await a.h.begin(start)
    const first=a.s.confirmFilm()
    if(stage==='cancel')a.h.cancelScenePlanning()
    else a.detach()
    await a.tick(5000);await b.tick(5000)
    if(stage!=='planning'){a.requests[0].resolve(ok());await next()}
    await b.h.begin(start);b.requests[0].resolve(ok());await next()
    const repeat=b.s.confirmFilm();await next()
    if(stage==='planning'){a.requests[0].resolve(ok());await next()}
    const independent=['other-owner','cancel'].includes(stage)
    assert.equal(submissions(a).length,stage==='cancel'?0:1,stage)
    assert.equal(submissions(b).length,independent?1:0,stage)
    if(!independent) {
      assert.equal(b.s.generationInFlightRef.current,false)
      assert.equal(b.s.error,b.s.renderCheckMessage('pt'))
    }
    for(const req of [...submissions(a),...submissions(b)])req.resolve(ok({}))
    await Promise.all([first,repeat])
    if(!independent) {
      await b.s.confirmFilm()
      assert.equal(submissions(b).length,0,'still checking detached request')
      await a.tick(90000);await b.tick(90000)
      await b.s.confirmFilm()
      assert.equal(submissions(b).length,0,'still reserved after 90 s')
      await a.tick(60000);await b.tick(60000)
      const after=b.s.confirmFilm();await next()
      assert.equal(submissions(b).length,1,'bounded reservation')
      submissions(b)[0].resolve(ok({}));await after
      assert.equal(storage.size,0,'active editor released its reservation, '+stage)
    }
  }
  const x=world(seconds)
  x.s.currentUserIdRef.current='A';x.s.generationInFlightRef.current=false
  await x.h.begin(start);await x.tick(110000)
  const send=x.s.confirmFilm();await x.tick(9999)
  assert.equal(submissions(x).length,0)
  await x.tick(1)
  assert.equal(submissions(x).length,1,'existing plan deadline never extended')
  submissions(x)[0].resolve(ok({}));await send
}
console.log('PASS',tests-remountStart,'editor instances across navigation and late confirmation')
