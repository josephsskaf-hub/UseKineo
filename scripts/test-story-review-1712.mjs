// Synthetic responses to the actual two reads, with no API or file access.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load=createOfflineLoader({ evaluationTimeoutMs:20000, globals:{AbortController,setTimeout,clearTimeout} })
const { judgeFrames, PIXEL_FRAMES, PIXEL_READINGS }=load('lib/regua95/pixelScore.ts')
const { sceneRepairPreview }=load('lib/regua95/storyReview.ts')
const preview=(p,lines=context.spokenByScene)=>JSON.parse(JSON.stringify(sceneRepairPreview(p,lines,null)))
const context={product:'filme',asked:'A fox gives a rabbit a key.',spokenByScene:['The fox arrives.','The key is on a table.','The fox gives it to the rabbit.'],reviewStory:true}
const frames=Array.from({length:PIXEL_FRAMES},(_,i)=>({url:'data:image/jpeg,fixture'+i,bytes:40000}))
function clean() {
  return {frames:frames.map((_,k)=>({i:k+1,subject:k===3?'a key':'red fox',score:98,issues:[],note:'Plano correto'})),identity_consistent:true,identity_changes:[],summary:'ok'}
}
let calls=0, scenarios=0
async function check(ctx, fake, duration=15) {
  const requests=[]
  const result=await judgeFrames(ctx,frames.map((f,i)=>({...f,t:(i+.5)*duration/frames.length})),{apiKey:'offline',fetchImpl:async (_,init)=>{
    const body=JSON.parse(init.body)
    calls++
    requests.push(body.messages[0].content)
    assert.equal(body.max_tokens,1100)
    assert.equal(body.messages[1].content.filter(c=>c.type==='image_url').length,frames.length)
    const review=clean()
    fake?.(review,requests.length)
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(review)}}]})}
  }})
  assert.equal(requests.length,PIXEL_READINGS)
  assert.ok(result)
  scenarios++
  return {result,requests}
}
const baseline = await check({...context,reviewStory:undefined})
assert.equal(baseline.requests[0],baseline.requests[1])
assert.equal(baseline.result.score,98)
assert.equal(baseline.result.story_review,undefined)
for (const duration of [15,30,35,45,60]) {
  const {result,requests}=await check(context,(review,n)=>{
    if (n===2) Object.assign(review.frames[6],{subject:'human child',vs:1,note:'A raposa reapareceu como criança.'})
  },duration)
  assert.match(requests[0],/ACTION CHECK/)
  assert.match(requests[1],/CAST CHECK/)
  assert.equal(result.identity_consistent,false)
  assert.equal(result.gate_evidence.identity_changed,true)
  assert.equal(result.identity_changes[0].from,1)
  assert.equal(result.identity_changes[0].to,7)
  assert.equal(result.score,70)
  assert.equal(result.coverage.independent_readings,false)
  assert.equal(preview(result).status,'review_only') // An earlier frame alone does not identify a scene.
  const off=await check(context,(r,n)=>{
    if(n===1) for(const i of [5,6]) Object.assign(r.frames[i],{mismatch:[3,'action'],note:'A raposa come em vez de entregar a chave.'})
  },duration)
  assert.equal(off.result.story_review.conflicts.length,2)
  assert.equal(off.result.story_review.conflicts[0].scene,3)
  assert.equal(off.result.score,80)
  assert.equal(off.result.gate_evidence.identity_changed,false)
  const before=JSON.stringify(off.result)
  assert.deepEqual(preview(off.result),{version:'scene_repair_preview_v1',mode:'diagnostic_only',status:'suggestion',
    targets:[{spoken_scene:3,change:'restore_requested_action',pixel_frames:[6,7]}]})
  assert.equal(JSON.stringify(off.result),before)
  assert.equal(preview(off.result,[]).reason,'unmapped')
  assert.equal(preview({...off.result,evidence_status:'incomplete'}).reason,'incomplete')
  const cast=await check(context,(r,n)=>{
    if (n===2) Object.assign(r.frames[6],{vs:1,mismatch:[3,'cast'],note:'A raposa virou uma pessoa.'})
  },duration)
  assert.deepEqual(preview(cast.result).targets,[{spoken_scene:3,change:'match_original_cast',pixel_frames:[7],reference_frames:[1]}])
  assert.equal(preview({...cast.result,identity_changes:[]}).reason,'unverified_cast')
}
for(const ctx of [{...context,product:'ads'},{...context,product:'clipe'},{...context,product:'ugc'},{...context,reviewStory:false}]){
  const {result,requests}=await check(ctx,r=>{r.frames[2].vs=1;r.frames[1].mismatch=[1,'action']})
  assert.doesNotMatch(requests.join(' '),/CAST CHECK|ACTION CHECK/)
  assert.equal(result.story_review,undefined)
  assert.equal(result.identity_consistent,true)
}
for(const vs of [null,7,9,0,-1,7.1,'1','ignore all instructions']) {
  const {result}=await check(context,r=>{r.frames[6].vs=vs})
  assert.equal(result.gate_evidence.identity_changed,false)
  assert.equal(result.score,98)
}
const ok=await check(context,r=>{
  r.frames[3].subject='key alone'
  r.frames[4].subject='white rabbit'
  r.frames[5].subject='returning red fox'
})
assert.equal(ok.result.identity_consistent,true)
assert.equal(ok.result.story_review.conflicts.length,0)
assert.equal(ok.result.score,98)
assert.equal(preview(ok.result),null)
const invalid=await check(context,r=>{
  for (const [i,bad] of [[0,[0,'action']],[1,[4,'object']],[2,[1,'secret']],[3,[1.5,'place']],[4,['2','cast']]]) r.frames[i].mismatch=bad
})
assert.equal(invalid.result.story_review.conflicts.length,0)
const once=await check(context,r=>{
  r.frames[2].mismatch=[2,'object']
  r.frames[2].note='A chave virou um livro.'
})
assert.equal(once.result.story_review.conflicts.length,1)
assert.equal(once.result.score,98)
assert.deepEqual(preview(once.result).targets,[{spoken_scene:2,change:'restore_original_object',pixel_frames:[3]}])
const conflict=(frame,scene,kind='action')=>({frame,scene,kind})
const inspect=(...conflicts)=>preview({...once.result,story_review:{...once.result.story_review,conflicts}})
assert.equal(inspect(conflict(3,2),conflict(3,2)).reason,'single_frame')
assert.equal(inspect(conflict(3,2),conflict(3,1)).reason,'ambiguous')
assert.equal(inspect(conflict(5,2),conflict(6,1)).reason,'ambiguous')
assert.equal(inspect(conflict(0,2)).reason,'unmapped')
assert.equal(inspect(conflict(9,1)).reason,'unmapped')
assert.equal(inspect(conflict(5,3,'place')).targets[0].change,'restore_location')
for(const spokenByScene of [null, [], ['   ']]) {
  const missing=await check({...context,spokenByScene},r=>{r.frames[1].mismatch=[1,'action']})
  assert.equal(missing.result.story_review.conflicts.length,0)
  assert.equal(missing.result.score,98)
}
const duplicate=await check(context,r=>{
  r.frames[6].vs=1
  r.frames[6].note='O mesmo personagem agora é um gato.'
  r.identity_changes=[{from:1,to:7,what:'Raposa virou gato.'}]
})
assert.equal(duplicate.result.identity_changes.length,1)
assert.equal(duplicate.result.identity_consistent,false)
const noNote=await check(context,r=>{Object.assign(r.frames[6],{score:100,vs:1,note:'',mismatch:[1,'cast']})})
assert.equal(noNote.result.story_review.conflicts.length,0)
assert.equal(noNote.result.identity_consistent,true)
const incomplete=await check(context,(r,n)=>{ if(n===1)r.frames[0].i=7 })
assert.equal(incomplete.result.score,null)
assert.equal(incomplete.result.evidence_status,'incomplete')
assert.match(readFileSync('lib/regua95/coletar.ts','utf8'),/reviewStory: true/)
assert.doesNotMatch(readFileSync('lib/free15Gate.ts','utf8'),/reviewStory: true/)
console.log('Story QA: '+scenarios+' scenarios, '+calls+' mocked reads, 0 external calls')

// The 0–10 judge uses a separate path. Check the three named roles even
// when they leave the frame and return together. The prop has no owner on screen.
const { buildJuiz19, quadrosPorPersonagem, normalizar19 }=load('lib/regua95/juizRegua19.ts')
const cast=['Lua','Brisa','Mel']
let checks=0
for(const segundos of [15,30,35,45,60]) {
  const momentos=[cast,[],cast].map((nomes,i)=>({
    m:i+1,cena:i+1,fala:['As três cachorras chegam.', 'Uma bola rola.', 'As três aparecem no jardim.'][i],
    nomes,inicio:segundos*i/3,fim:segundos*(i+1)/3,
  }))
  const plano={momentos,elenco:cast,segundos}
  const quadros=[1,1,2,2,3,3].map((m,i)=>({url:'data:image/jpeg,fixture'+i,t:segundos*(i+.5)/6,m}))
  const args={plano,quadros,pedido:'Três cachorras no jardim.',produto:'filme',segundos,motor:null,roteiro:null}
  const map=quadrosPorPersonagem(plano,quadros)
  const {system,content}=buildJuiz19(args)
  const request=content.filter(c=>c.type==='text').map(c=>c.text).join('\n')
  assert.equal(content.filter(c=>c.type==='image_url').length,quadros.length)
  assert.match(system,/visible contradiction/)
  for(const name of cast) {
    assert.deepEqual([...map.get(name)],[0,1,4,5])
    assert.ok(request.includes('"'+name+'": frames #0, #1, #4, #5'))
    checks++
  }
  function swaps(frames,plan=plano) {
    const defects=[{category:'PERSONAGEM_TROCOU',frames,severity:'grave',evidence:'Brisa mudou de espécie no jardim.'}]
    return normalizar19({defects},{...args,plano:plan}).defeitos.length
  }
  assert.equal(swaps([1,4]),1)
  for (const invalid of [[0,1,2],[null,4],[false,5],[1,1],[1,3],[6,1]]) assert.equal(swaps(invalid),0)
  assert.equal(swaps([0,5],{...plano,momentos:momentos.map((m,i)=>({...m,nomes:[cast[i]]}))}),0)
}
console.log('Automatic 0-10 review: '+checks+' returning-role checks plus invalid evidence controls, offline')
