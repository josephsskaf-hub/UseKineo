import {strict as assert} from 'node:assert'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs:25000})
const {rehearseSceneRepair:rehearse} = load('lib/cinematic/sceneRepairRehearsal.ts')
import {grid,fixture} from './test-support/scene-repair-fixture.mjs'
const {sourceFrameClock}=load('lib/cinematic/sceneRepairRehearsal.ts')
const shape = {width:32,height:18,frames:4,fps:30}
assert.equal(sourceFrameClock(shape,[0,1600,3200,4800],48000).delay,0)
assert.equal(sourceFrameClock(shape,[0,2624,4224,5824],48000).delay,1024)
for (const ticks of [[0,2624,4225,5824],[0,2624,5824],[0,1600,1600,4800],
  [-1,1599,3199,4799],[0,2600,4200,0],[0,4000,5600,7200],[0,1600,3200,NaN]]) {
  assert.equal(sourceFrameClock(shape,ticks,48000),undefined)
}
console.log('PASS two original clocks, seven unsupported timelines held for review')
let rehearsals=0,blocked=0
for (const lengths of grid) for (const fps of [24,25,30,50,60]) {
  for (const target of [0,Math.floor(lengths.length*3/2),lengths.length*3-1]) {
    const {master,blocks,review,candidate} = fixture(lengths,fps,target)
    const before = JSON.stringify({master,blocks,review,candidate})
    const preview = rehearse(master,blocks,review)
    assert.equal(preview.mode,'preview')
    assert.equal(preview.cut.index,target)
    const plan = rehearse(master,blocks,review,candidate)
    assert.equal(plan.mode,'simulation')
    assert.equal(plan.audio,'original')
    assert.equal(plan.slices.reduce((n,v)=>n+v.to-v.from,0),master.frames)
    assert.ok(plan.slices.every(s=>s.to>s.from))
    assert.equal(plan.slices.filter(s=>s.source==='replacement').length,1)
    assert.equal(plan.cut.start,review.shots[target].startFrame)
    assert.equal(plan.cut.end,review.shots[target].endFrame)
    assert.equal(plan.cut.anchorBefore,target===0?null:plan.cut.start-1)
    assert.equal(plan.cut.anchorAfter,target===review.shots.length-1?null:plan.cut.end)
    assert.doesNotMatch(JSON.stringify(plan),/fox|girl|key|master-v1|new-cut/)
    assert.equal(JSON.stringify({master,blocks,review,candidate}),before)
    rehearsals++
  }
  const {master,blocks,review,candidate} = fixture(lengths,fps)
  const refuse=(m=master,b=blocks,r=review,c=candidate)=>{
    assert.equal(rehearse(m,b,r,c).mode,'review')
    blocked++
  }
  for (const change of [{manual:true},{manual:undefined},{attempts:1},{revision:'new-master'},
    {fps:29.97},{frames:master.frames+1},{width:-1}]) refuse({...master,...change})
  for (const change of [{index:0},{frames:candidate.frames-1},{fps:12},{height:34},{width:18},
    {forRevision:'v0'},{candidate:'master-v1'},{reviewedCandidate:'other'},
    {subjectMatches:false},{actionMatches:false},{propsMatch:false},{entryMatches:false},{exitMatches:false}])
    refuse(master,blocks,review,{...candidate,...change})
  for (const change of [{revision:'other'},{source:'prompt'},{shots:review.shots.slice(1)},
    {shots:[...review.shots,review.shots[0]]},{shots:[...review.shots].reverse()}])
    refuse(master,blocks,{...review,...change})
  for (const change of [{index:2},{startFrame:121},{endFrame:239},{verdict:'uncertain'},{verdict:'unknown'}])
    refuse(master,blocks,{...review,shots:review.shots.map((s,i)=>i===1?{...s,...change}:s)})
  refuse(master,blocks,{...review,shots:review.shots.map((s,i)=>i===0?{...s,verdict:'action'}:s)})
  for (const [from,to] of [['0-4','1-4'],['lifts','drops'],['red key','green book']])
    refuse(master,blocks.map(b=>({...b,prompt:b.prompt.replace(from,to)})))
  assert.equal(rehearse(master,blocks,{...review,shots:review.shots.map(s=>({...s,verdict:'pass'}))}).mode,'keep')
}
console.log('PASS simulated frame boundaries',{rehearsals,blocked,durations:grid.length})
