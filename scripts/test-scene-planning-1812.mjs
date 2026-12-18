// Execute the real client waits and dispatch guards against a virtual clock.
// The hooks and transport are test doubles. Stop at the render boundary.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const file = 'app/(dashboard)/generate/GenerateClient.tsx'
const src = fs.readFileSync(file, 'utf8').replaceAll('\r\n','\n')
function span(from,to) {
  const left = src.indexOf(from), right = src.indexOf(to,left+from.length)
  assert.ok(left>=0 && right>left, from+' ... '+to)
  return src.slice(left,right)
}
const functions = new Map()
const ast = ts.createSourceFile(file,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
function collect(n) {
  if (ts.isFunctionDeclaration(n) && n.name) functions.set(n.name.text,n.getText(ast))
  ts.forEachChild(n,collect)
}
collect(ast)
const real = name => { assert.ok(functions.has(name)); return functions.get(name) }
assert.match(real('handleReset'),/handleReset\(\)\s*\{\s*cancelScenePlanning\(\)/)
assert.ok(real('handleAnalyze').includes('cancelScenePlanning()'))
assert.ok(src.includes('useEffect(() => cancelScenePlanning, [cancelScenePlanning])'))
assert.ok(src.indexOf("trackEvent('cinematic_request_started'")>src.indexOf('if (!cinePlan && pendingPlan)'))
assert.ok(src.indexOf("trackEvent('cinematic_request_response'")>src.indexOf("res = await fetch('/api/generate-video-cinematic'"))
assert.ok(src.indexOf("void fetch('/api/render-jobs'")<src.indexOf('if (!plan && pendingPlan)'))
const code = [
  span('const cancelScenePlanning = useCallback','  useEffect(() => cancelScenePlanning,'),
  ...['returnToScriptAfterPlanTimeout','handleApproveVisualDirector','handleRegenerateAllScenes','refreshServerActiveRender','handleWriteFullScript','handleSceneUpdateInDirector','handleApplySuggestion'].map(real),
  'async function begin(mode) { cancelScenePlanning(); setBrollPlanLoading(true); setBrollPlan(null);',
  span("const review = mode === 'creator' && !opts?.completionApproved",'    } catch (err) {'),'}',
  'async function cinematic() {',
  span('const cinematicGenerationId = generationAttemptRef.current ?? newGenerationAttemptId()','const cineUsable ='),
  'crossBoundary(cinePlan) }',
  'async function fast() {',
  span('let plan: BrollPlan | null = brollPlan','const planUsable ='),
  'crossBoundary(plan) }',
  'async function checkPrior() { const dispatchRevision = editorRevisionRef.current;',
  span('const freshProbe = await refreshServerActiveRender()', '\n    }\n\n    let trimmed ='),
  'return true }',
  'async function analyze() { const revision=editorRevisionRef.current, analyzeStartedAt=Date.now(), analyzeBody="{}"; let analyzeResponded=false, analyzeHttpStatus=null; try {',
  span('const analyzeOnce = (signal: AbortSignal)', '      if (revision !== editorRevisionRef.current) return'),
  'if (revision !== editorRevisionRef.current) return; return res.status',
  span('    } catch (err) {\n      if (revision !== editorRevisionRef.current) return\n      if (err instanceof EditorTimeout)', "      console.error('[generate] analyze threw:'"),
  'throw err } }',
  'globalThis.analyze=analyze;globalThis.probe=refreshServerActiveRender;',
  real('fetchResilienteSemDinheiro'),
  'async function write() { const revision=editorRevisionRef.current, rawSource=prompt,duracaoPedida=duration,modoDoTextoNoCurto=null; let source=rawSource;',
  span('const sgStartedAt = Date.now()', '      // Push #311 — show script preview for manual flow'),
  'return source }',
  'async function shorten() { const dispatchRevision=editorRevisionRef.current,motorDoEnvio="seedance",tetoEnvio=10,MAX_NEW_FILM_SECONDS=60,aspectRequested="9:16";let trimmed=prompt;',
  span("if (motorDoEnvio && scriptMode === 'ai' && trimmed.length > tetoEnvio)",'    // KINEO-PROMPT-LONGO-0312'),
  'return trimmed }',
  'globalThis.write=write;globalThis.shorten=shorten;',
  'globalThis.handlers={begin,cinematic,fast,checkPrior,cancelScenePlanning,handleApproveVisualDirector,handleRegenerateAllScenes,handleWriteFullScript,handleSceneUpdateInDirector,handleApplySuggestion}',
].join('\n')
const compiled = ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const next = async () => { for(let i=0;i<16;i++) await Promise.resolve() }
const fixture={globalStyle:'day',scenes:[{sceneNumber:1}]}
const ok=(obj=fixture)=>({status:200,ok:true,json:async()=>obj})
const ref=current=>({current})
let tests=0
function world(duration=15) {
  tests++
  let now=0, counter=0
  const timers=new Map(), requests=[],events=[],failures=[],boundary=[]
  const vars={
    AbortController, Date:{now:()=>now,parse:Date.parse},
    setTimeout:(fn,ms)=>{timers.set(++counter,{fn,at:now+ms});return counter},
    clearTimeout:id=>{timers.delete(id)},
    fetch:(url,options)=>new Promise((resolve,reject)=>{
      requests.push({url,options,resolve,reject})
    }),
  }
  const mod = createOfflineLoader({globals:vars})('lib/create/scenePlanning.ts')
  const state = {
    ...mod,...vars,...createOfflineLoader()('lib/standardDurations.ts'),useCallback:f=>f,editorRevisionRef:ref(0),estrelaRef:ref(false),
    isStandaloneHttpUrl:()=>false, DOMException, mode:'creator',authoring:false,
    scriptMode:'ai',aiEngine:'seedance',quality:'cinematic_ai',writerVoiceFields:()=>({}),
    ideiaDoRoteiroRef:ref(null),expandBaseRef:ref(null),setPrompt:v=>{state.prompt=v},cleanScriptPreview:v=>v,
    setAuthoring:v=>{state.authoring=v},setAuthoredStillShort(){},setAuthoredScript:v=>{state.authored=v},
    setExpandState:v=>{state.expand=v},applyingSuggestion:null,setApplyingSuggestion:v=>{state.applyingSuggestion=v},
    handleAnalyze:v=>{state.applied=v},
    source:'private-idea',niche:'test',language:'pt',duration,alvoAnalise:duration,opts:{},
    analysis:{niche:'test'},prompt:'reviewed draft',structuredScriptRef:ref('reviewed draft'),
    capacityLocale:'pt',generationAttemptRef:ref('attempt'),scenePlanningRef:ref(null),
    approvedCompletionRef:ref(true),activationAutoGenerateRef:ref(true),onboardingAutoGenerateRef:ref(true),
    studioAutoFirePendingRef:ref(true),filmeGratisDespachoRef:ref(true),recusaDespachoRef:ref(true),
    generationInFlightRef:ref(true),serverActiveRenderRef:ref({state:'rendering',renderId:'keep'}),
    serverProbeProvesIdleRef:ref(false),serverProbeDegradedRef:ref(false),SERVER_ACTIVE_RENDER_WINDOW_MS:900000,
    setBrollPlanLoading:v=>{state.loading=v},setBrollPlan:v=>{state.brollPlan=typeof v==='function'?v(state.brollPlan):v},setBrollPlanRevision(){},
    setSceneRegenError:v=>{state.sceneError=v},setPhase:v=>{state.phase=v},setError:v=>{state.error=v},
    setServerActiveRender(){},setServerActiveRenderTick(){},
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
  return {s:state,h:state.handlers,tick,requests,events,failures,boundary,verify}
}
const start='cinematic_ai'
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
assert.equal(tests,80)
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
const previous=tests
for (const duration of [15,30,35,45,60]) {
  for (const target of ['writer','scene','suggestion']) for (const type of ['stalled','reader','late','changed','success']) {
    const {h,s,tick,requests:r,boundary,verify}=world(duration)
    s.brollPlan=fixture
    const job=target==='writer'?h.handleWriteFullScript({speechSeconds:2,targetSeconds:duration}):
      target==='scene'?h.handleSceneUpdateInDirector(1):h.handleApplySuggestion('test',0)
    assert.equal(r.length,1)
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
    else if(type==='capacity'){assert.equal(s.phase,'failed');assert.equal(s.error,'Unavailable')}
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
