// Exercise the editor/autopilot request, server plan, scoring and automatic
// retry in memory. Neither an SDK nor a real account is available.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const opens='The girl opens the red box.', closes='The girl closes the red box.'
const lines=['The sun shines in the garden.',opens,'The girl smiles in the garden.']
const input={script:lines.join(' '),niche:'story',duration:30,language:'en'}
let scores=[],calls=[],retry=false
const load=createOfflineLoader({evaluationTimeoutMs:25000,env:{OPENAI_API_KEY:'offline'},
  globals:{AbortController,setTimeout,clearTimeout,fetch:async(path,init)=>{
    assert.equal(path,'/api/generate-broll-plan')
    return POST({json:async()=>JSON.parse(init.body)})
  }},
  mocks:{
    'next/server':{NextResponse:{json:(data,opts)=>({ok:!opts?.status,json:async()=>data})}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'offline'}}})}})},
    '@/lib/broll/hybrid-source':{assignSources:scenes=>scenes},
    '@/lib/broll/relevance-score':{scoreAllScenes:async scenes=>{
      scores.push(scenes.map(s=>s.brollPrompt))
      return scenes.map(s=>({...s,relevanceScore:retry&&scores.length===1&&s.sceneNumber===2?20:96}))
    }},
    '@/lib/openai':{openai:{chat:{completions:{create:async req=>{
      calls.push(req.messages[0].content)
      const content=calls.length===1?{scenes:lines.map((line,i)=>({sceneNumber:i+1,
        brollPrompt:i===1?(retry?'The girl watches the red box.':closes):line,caption:'original',pexelsQuery:'red box'}))}
        :{brollPrompt:closes}
      return {choices:[{message:{content:JSON.stringify(content)}}]}
    }}}}},
  }})
const {POST}=load('app/api/generate-broll-plan/route.ts')
const {startScenePlanning}=load('lib/create/scenePlanning.ts')
const {automaticBrollRequest,directBrollDraft,BROLL_ACTION_DIRECTION}=load('lib/broll/broll-engine.ts')
const {STANDARD_DURATIONS}=load('lib/standardDurations.ts')
let plan
for(const duration of STANDARD_DURATIONS) for(const autopilot of [false,true]) for(const regenerate of [false,true]){
  scores=[];calls=[];retry=regenerate
  const r=await startScenePlanning({...input,duration},autopilot).result
  assert.equal(r.state,'ready')
  plan=r.plan
  assert.equal(plan.totalDuration,duration)
  assert.equal(plan.scenes.map(s=>s.narration).join(' '),input.script)
  assert.equal(plan.scenes[1].caption,'original')
  assert.equal(plan.scenes[1].brollPrompt,opens)
  assert.equal(scores.at(-1)[regenerate?0:1],opens)
  assert.equal(calls.length,regenerate?2:1)
  assert.equal(scores.length,calls.length)
  assert.ok(calls.every(prompt=>prompt.includes(BROLL_ACTION_DIRECTION)))
}
for(const veto of [{globalStyle:{}},{brollScenes:[]},{imageUrl:'offline'},{approved:true},{duration:90},
  {script:'[Pexels: box] '+input.script},{script:'@Image1 '+input.script},{script:'The girl never opens the box. '+input.script},
  {script:'Maybe the girl opens the box. '+input.script},{script:'Does the girl open the box? '+input.script}]){
  assert.equal(automaticBrollRequest({...input,...veto}),false)
  calls=[];scores=[];retry=false
  await POST({json:async()=>({...input,...veto})})
  assert.equal(scores[0][1],closes)
}
const shots=plan.scenes.map((s,i)=>Object.freeze(i===1?{...s,brollPrompt:closes}:s))
assert.equal(directBrollDraft(shots,'Not the script.')[1],shots[1])
assert.equal(directBrollDraft(shots,input.script)[1].brollPrompt,opens)
assert.equal(shots[1].brollPrompt,closes)
for(const patch of [{requiresExtension:true},{sceneNumber:4},{brollPrompt:'@Image1 on the grass.'}])
  assert.equal(directBrollDraft([{...shots[0],...patch},...shots.slice(1)],input.script)[1],shots[1])
console.log('OK · automatic B-roll before score and retry, editor/autopilot, five durations, vetoes')
