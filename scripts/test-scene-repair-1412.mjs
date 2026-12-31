import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file='lib/cinematic/sceneRepair.ts'
const load = createOfflineLoader({ mocks:{'@/lib/internalAccounts':{contaDaCasaExata: e=>e==='pilot'}},
  globals:{Date: class extends Date {static now(){ return Date.parse('2026-12-14T03:15:00Z') }}} })
const {repairDirections,repairTinyGaps,inRepairPilot}=load(file)
const lines=['A baker in a red coat and black cap waits.','The blue door opened onto a tiny bakery.', 'He broke the loaf in half.', 'He stepped back onto the platform.']
const original=['A baker in a brown coat and a fedora beside a train.','The green door opens.','At the counter in the station.','He walks outside.']
const story=lines.join(' ')
const adjusted=original.slice()
assert.equal(repairDirections(adjusted,lines,story).join(','),'0,1,2,3')
assert.match(adjusted[0],/red coat and a black cap/)
assert.match(adjusted[1],/blue door/)
assert.match(adjusted[2],/inside the bakery/)
assert.doesNotMatch(adjusted[2],/station/)
assert.doesNotMatch(adjusted[3],/Stay inside/)
assert.match(adjusted[3],/continuous shot/)
assert.equal(repairDirections(adjusted,lines,story).length,0)
assert.equal(repairDirections(original.slice(),lines,story+' He removes his cap.').length,0)
assert.equal(repairDirections(original.slice(),lines.slice(0,2),story).length,0)
assert.equal(repairDirections(original.slice(),['?','?','?','?'],story).join(','),'0')
const unvoiced=['The baker with a white toque checks the clock.', 'A clock on a wall.']
assert.equal(repairDirections(unvoiced,['',''],story).join(','),'0')
assert.match(unvoiced[0],/red coat/)
assert.match(unvoiced[0],/black cap/)
assert.doesNotMatch(unvoiced[0],/toque/)
assert.equal(repairDirections(original.map(p=>p+' '.repeat(2100)),lines,story).length,0)
assert.equal(inRepairPilot('pilot',60,'unapproved'),false)
assert.equal(inRepairPilot('external',60,story),false)
for(const n of [15,35,60]){
 const mid=5
 const base={type:'video',track:2,volume:'0%',trim_start:0.10}
 const take1={...base,time:0,duration:mid,source:'first'}
 const take2={...base,time:mid+0.08,duration:n-mid-0.08,source:'second'}
 const overlay=[{type:'text',track:5,text:'stay',time:4,duration:2},{type:'audio',track:4,source:'voice',time:0,duration:n}]
 const before=JSON.stringify([take1,...overlay])
 const edit={duration:n,elements:[take2,...overlay,take1]}
 assert.equal(repairTinyGaps(edit),1)
 assert.equal(take2.time,mid)
 assert.equal(take2.duration+take2.time,n)
 assert.equal(take2.trim_start,0.02)
 assert.equal(repairTinyGaps(edit),0)
 assert.equal(JSON.stringify([take1,...overlay]),before)
 for(const variant of [{volume:'100%'},{trim_start:0},{speed:2},{time:mid+0.8},{source:'first'},{animations:[{}]},{enter_transition:{}},{type:'image'}]){
   const bad={elements:[take1,{...take2,time:mid+0.08,trim_start:0.1,...variant}]}
   const snapshot=JSON.stringify(bad)
   assert.equal(repairTinyGaps(bad),0)
   assert.equal(JSON.stringify(bad),snapshot)
 }
}
const gen=fs.readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
assert.ok(gen.indexOf('repairDirections(classicScenePrompts')>0 && gen.indexOf('repairDirections(classicScenePrompts')<gen.indexOf('const classicSceneInputs'))
assert.match(gen,/inRepairPilot\(user.email, duration, promptRaw\)/)
const compose=fs.readFileSync('app/api/compose/route.ts','utf8')
assert.ok(compose.indexOf('repairTinyGaps(source)')>0 && compose.indexOf('repairTinyGaps(source)')<compose.lastIndexOf('submitCreatomateOnce(source, submissionKey, avisoMontagem())'))
console.log('PASS: costume, door, location, return, ambiguity, limits, idempotency, 15/35/60 silent gaps, untouched audio and captions')
