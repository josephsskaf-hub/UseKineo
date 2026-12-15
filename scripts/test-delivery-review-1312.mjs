import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { reviewDuration, reviewTimeline } = load('lib/cinematic/deliveryReview.ts')
const { recurringTraits, memoryForShots } = load('lib/cinematic/visualMemory.ts')
const { aplicarOmni15Nota95_0812: stage } = load('lib/cinematic/omni15Nota95_0812.ts')
const { montarBlocosOmni0612: plan } = load('lib/cinematic/omniMultiBloco0612.ts')
const shot = (time,duration) => ({ type:'video',track:2,time,duration,source:'private-asset' })
for (const n of [15,30,35,45,60]) {
  const cap = {type:'text',track:5,time:n-0.5,duration:1,text:'word'}
  const title = {...cap,track:9}, voice = {type:'audio',track:4,time:0,duration:n+1}
  const elements = [shot(5,n-5),shot(0,5.1),voice,title,cap]
  const timeline = {duration:n,elements}
  const result = reviewTimeline(timeline,n)
  assert.equal(result.gapMs,0)
  assert.equal(result.clipped,1)
  assert.equal(cap.duration,0.5)
  assert.equal(title.duration,1)
  assert.equal(voice.duration,n+1)
  assert.equal(reviewTimeline(timeline,n).clipped,0)
  assert.doesNotMatch(JSON.stringify(result),/private-asset|word/)
  assert.equal(reviewTimeline({duration:n,elements:[shot(0,2),shot(3,n-3)]},n).gapMs,1000)
  assert.equal(reviewTimeline({duration:n,elements:[shot(0,NaN)]},n).gapMs,null)
  assert.equal(reviewTimeline({duration:n,elements:[{...cap,time:n}]},n).outside,1)
  assert.equal(reviewDuration(n,n-0.5),'within_floor')
}
assert.equal(reviewDuration(60,34),'short')
for (const bad of [null,0,'15',NaN,Infinity]) assert.equal(reviewDuration(15,bad),'unknown')
assert.equal(reviewTimeline({duration:6,elements:[]},44),null)

const shots = ['The girl wearing a red hoodie meets a boy wearing a blue hoodie.', 'The boy and the girl run.', 'The girl catches the boy.']
const beats = ['A race starts.', 'They run.', 'They reach the end.']
const traits = recurringTraits(shots,beats.join(' '))
assert.ok(traits.includes('boy wearing blue hoodie') && traits.includes('girl wearing red hoodie'))
assert.doesNotMatch(memoryForShots(traits,['The boy stops.']),/girl/)
for (const ambiguity of ['They exchange hoodies.', 'The boy wearing a red hoodie.', 'A second girl enters.', 'Two boys arrive.', 'No girl here.', 'They trade clothes.']) {
  assert.equal(recurringTraits(shots,ambiguity).length,0,ambiguity)
}
const raw = ['15 second film.',...shots.map((v,i)=>i*5+'-'+(i+1)*5+' s (shot '+(i+1)+', hard cut): '+v)].join('\n')
for(const casaExata of [false,true]) for(const look of ['photoreal','animated3d','anime']){
  const header = stage(raw,{falas:beats,casaExata,look}).split('\n')[0]
  assert.match(header,/girl wearing red hoodie/)
  assert.match(header,/boy wearing blue hoodie/)
}
for (const segundosAlvo of [30,35,45,60]) {
  const lines = [...beats,'They stop.', 'They wave.', 'They smile.']
  const allShots = [...shots,'The boy waves.', 'The girl waves.', 'The boy and the girl smile.']
  const args={segundosAlvo,casaExata:false,aspecto:'9:16',modo:'public',cenas:lines.map((voiceover,i)=>({prompt:allShots[i],voiceover,seconds:segundosAlvo/6})),narracaoCompleta:lines.join(' ')}
  const blocks = plan(args).blocos
  assert.equal(blocks.reduce((acc,b)=>acc+b.duration,0),segundosAlvo)
  const tail=blocks.at(-1).input.prompt.split('\n')[0]
  assert.match(tail,/girl wearing red hoodie/)
  assert.match(tail,/boy wearing blue hoodie/)
}
const compose=fs.readFileSync('app/api/compose/route.ts','utf8')
const review=compose.indexOf('const review = reviewTimeline(source, cinematicBirthClaim.response?.duration)')
assert.ok(review>compose.indexOf('source = captionSelection.source')&&review<compose.indexOf('renderId = await submitCreatomateOnce(source'))
const delivery=fs.readFileSync('app/api/compose/status/[renderId]/route.ts','utf8')
const at=delivery.indexOf('const verdict = reviewDuration(ordered, actual)')
assert.ok(at>delivery.indexOf('await runFree15Gate') && at<delivery.indexOf('const result = await persistCompletedVideo'))
console.log('PASS · Standard final edit, delivery duration, paired outfits across 15/30/35/45/60')
