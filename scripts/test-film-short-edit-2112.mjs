// Offline control of the real editing callback. No network, customer script or generation.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { randomUUID } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const {parseVideoQualityFailure, shortNarrationExit} = load('lib/cinematic/qualityFailureUi.ts')
const {cenasDoPlano} = load('lib/growth/planoDoFilme.ts')
const source = readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8').replace(/\r/g,'')
const callback = source.match(/const editAfterQualityFailure = useCallback\((\(\) => \{[\s\S]*?\n  \}), \[initialUserId, duration, mode, prompt\]\)/)?.[1]
assert(callback)
const js = ts.transpileModule('const edit = '+callback,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const id = '00000000-0000-4000-8000-000000000123'
const later = '00000000-0000-4000-8000-000000000124'
const response = {qualityCheckFailed:true, generationId:id, refunded:true, refundConfirmed:true,
  claimReleased:true, reason:'narration_over_short_clip', suggestedWords:21, narrationSeconds:19}
const marked = '[Pexels: window in the rain] The pilot draws a map on the glass.\n[Pexels: blue ink] A little boat follows the new blue line.'
assert.equal(cenasDoPlano(marked).length,2)
function edit({change={},attempt=id,script=marked,mode='cinematic_ai',duration=15,studio=true,voices=false,saved=true}={}) {
  const fail = parseVideoQualityFailure({...response,...change},id)
  const state = {}, routes = [], calls = []
  const map = new Map()
  const store = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
  const m = createOfflineLoader({globals:{crypto:{randomUUID},localStorage:store,window:{sessionStorage:store,location:{search:''}}}})
  const records=m('lib/create/ideiaPorFilme2912.ts')
  const {editorForDraft,peekFilmDraft}=m('lib/create/libraryFilmDraft.ts')
  const draft={text:'Earlier',duration:15,language:'en',engine:'seedance',aspect:'9:16',verbatim:true,dialogue:null}
  if(saved && studio)assert.ok(records.guardarIdeiaDoFilme('user',id,draft))
  const scope = {
    initialUserId:'user', lerIdeiaDoFilme:records.lerIdeiaDoFilme,editorForDraft,
    setCaixaDoRoteiro:v=>{state.edit=v},setPrompt:v=>{state.prompt=v},
    qualityFailureRef:{current:fail}, generationAttemptRef:{current:attempt}, structuredScriptRef:{current:script},
    generationInFlightRef:{current:false}, composeStartedRef:{current:false}, confirmouNaRevisaoRef:{current:7},
    mode,duration,prompt:'My edited version',cenasDoPlano,filmVoiceEnabled:()=>voices,voiceForFilm:()=>'characters',
    window:{location:{replace:p=>routes.push(p),search:studio?'?studio=1&prompt=Earlier&duration=15&language=en&extra=hidden':''}},
    router:{push:path=>routes.push(path)},fetch:()=>assert.fail('unexpected request')
  }
  for (const name of ['QualityFailure','QualityFailureExit','Error','GenerationId','RenderId','ClipUrls','FilmPlanEdit','CenaAberta','FilmPlanSaveError','Phase','ShortEditReview']) {
    scope['set'+name]=value=>{calls.push(name);state[name]=value}
  }
  const run = new Function(...Object.keys(scope),js+'\nreturn edit')( ...Object.values(scope))
  run()
  const n = calls.length
  run()
  assert.equal(calls.length,n,'double tap')
  assert.equal(scope.structuredScriptRef.current,script)
  if(routes.length){
    assert.equal(routes.length,1)
    assert.match(routes[0],/^\/create\/film\?checkout_return=[0-9a-f-]{36}$/)
    const ref = new URL(routes[0],'https://example.invalid').searchParams.get('checkout_return')
    assert.deepEqual({...peekFilmDraft('user',ref)},draft)
    assert.equal(peekFilmDraft('other',ref),null)
  }
  return {scope,state,routes,calls}
}
let cases=0
for(const studio of [true,false])for(const voices of [true,false]){
  const {state,routes,scope}=edit({studio,voices})
  assert.equal(state.Phase,'script_preview')
  assert.equal(state.ShortEditReview.script,marked)
  for (const ui of ['en','pt','es','fr','de','it']) {
    const hint=shortNarrationExit(state.ShortEditReview.failure,ui)
    assert(hint.title.includes('19 s'))
    assert(hint.detail.includes('21'))
  }
  assert.equal(scope.confirmouNaRevisaoRef.current,0)
  assert.equal(scope.generationAttemptRef.current,null)
  assert.deepEqual(routes,[])
  assert.equal(cenasDoPlano(scope.structuredScriptRef.current)[1].visual,'blue ink')
  cases++
}
for(const change of [{refunded:false},{refundConfirmed:false},{claimReleased:false},{generationId:later},{sceneRetryPending:true}]){
  const {calls,routes,scope}=edit({change})
  assert.equal(calls.length+routes.length,0)
  assert.equal(scope.generationAttemptRef.current,id)
  cases++
}
const stale=edit({attempt:later})
assert.equal(stale.scope.generationAttemptRef.current,later)
assert.equal(stale.calls.length+stale.routes.length,0)
cases++
for(const option of [{duration:30},{duration:35},{duration:45},{duration:60},{mode:'fast'},{script:''},{script:null},
  {script:'An unstructured idea'},{change:{reason:'other'}},{change:{noDebit:true}},{attempt:null}]){
  const {state,routes}=edit(option)
  assert.notEqual(state.Phase,'script_preview')
  assert.equal(state.ShortEditReview,undefined)
  assert.equal(routes.length,1)
  cases++
}
for (const studio of [true, false]) {
  const {state,routes}=edit({studio,change:{reason:'plan_silence_inside_scenes'}})
  assert.equal(state.ShortEditReview, undefined)
  assert.equal(routes.length,studio?1:0)
  assert.equal(state.Phase,studio ? undefined : 'idle')
  cases++
}
const fallback=edit({saved:false,script:null})
assert.equal(fallback.routes.length,0)
assert.equal(fallback.state.edit,true)
assert.equal(fallback.state.Phase,'idle')
assert.equal(edit({studio:false,script:null}).state.Phase,'idle')
cases++
console.log(cases,'offline Film editing cases passed.')

// The pending flag is taken from the mounted editor, including the mode,
// avatar exclusion and actual request phase. No copy survives acceptance.
const {filmSubmissionNotice} = load('lib/renderWaitCopy.ts')
const {filmDispatchErrorMessage} = load('lib/cinematic/standardFilmOffer0212.ts')
const pendingExpression = source.match(/const pendingFilm = ([\s\S]*?)\n  const premiereNow/)[1]
const waiting = new Function('mode','phase','avatarImageUrl','capacityLocale','brollPlanLoading','filmSubmissionNotice','returningFilm','checkingSubmission','return '+pendingExpression)
const stage = source.match(/className="gv-card render-workspace-primary[\s\S]*?<PremiereStage([\s\S]*?)<\/PremiereStage>/)[1]
const notify = new Function('pendingFilm','initialUserId','generationAttemptRef','return '+stage.match(/notify=\{([^}]+)\}/)[1])
assert.match(stage, /now=\{escutandoNoPronto \? null : pendingFilm \?\? premiereNow\}/)
assert.match(stage, /: pendingFilm \? pendingFilm.note/)
const blocked = { reason:'film_engine_unavailable',freeAttemptUnavailable:true,charged:false,retryable:false,error:'original' }
for (const ui of ['en','pt','es','fr','de','it']) {
  const check = (phase, mode='cinematic_ai', hasAvatar=false, planning=false) =>
    waiting(mode, phase, hasAvatar, ui, planning, filmSubmissionNotice)
  const returning = (checking,phase='fal_polling') =>
    waiting('cinematic_ai',phase,null,ui,false,filmSubmissionNotice,true,checking)
  const pre = check('generating','cinematic_ai',false,true)
  const sent = check('generating')
  assert.ok(pre.note && pre.text && sent.text)
  assert.deepEqual(returning(true),sent)
  assert.equal(returning(false),null)
  assert.equal(returning(true,'composing'),null)
  assert.equal(notify(returning(true),true,{current:id}),false)
  assert.notEqual(pre.text,sent.text)
  assert.equal(sent.note,pre.note)
  assert.doesNotMatch(pre.note,/e-?mail/i)
  assert.equal(notify(pre,true,{current:id}),false)
  assert.equal(notify(sent,true,{current:id}),false)
  assert.equal(notify(check('fal_polling'),true,{current:id}),true)
  for(const phase of ['idle','fal_polling','composing','done','failed']) assert.equal(check(phase),null)
  assert.equal(check('generating','cinematic_ai',true),null)
  for(const mode of ['fast','creator']) assert.equal(check('generating',mode),null)
  if(ui!=='en') assert.notEqual(filmDispatchErrorMessage(422,blocked,15,'9:16',ui),'original')
  for(const change of [{charged:true},{retryable:true},{freeAttemptUnavailable:false},{reason:'other'}]){
    assert.equal(filmDispatchErrorMessage(422,{...blocked,...change},15,'9:16',ui),'original')
  }
  assert.equal(filmDispatchErrorMessage(422,blocked,30,'9:16',ui),'original')
}
assert.equal(filmSubmissionNotice('pt-BR',true).text, 'Preparando as cenas')
assert.equal(filmSubmissionNotice('unknown',false).text, 'Waiting for confirmation')
console.log('PASS pending request, delivery copy and recovery guards across six interface languages')
