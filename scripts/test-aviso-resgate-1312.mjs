// Offline fake clock. The live renderer, mailer and billing are never called.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

function load(path, context = {}, change = s => s) {
  const code = ts.transpileModule(change(readFileSync(path, 'utf8')), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText
  const out = {}
  new Function('exports','require', ...Object.keys(context), code)(out, () => ({contaDaCasaExata:()=>false}), ...Object.values(context))
  return out
}
const assembling = {phase:'composing',progress:89}
async function simulate(first, {starts=[0],limit=300,lag=0,slow=0,change,fail=false}={}) {
  const {cutucadaCedo} = load('lib/velocidade3011.ts', {}, change)
  let now=Math.max(...starts)
  const times=[]
  const result=await cutucadaCedo({
    inicioDaRodada:0,maxDurationCronS:limit,
    filmes:starts.map((montadoEm,i)=>({montadoEm,renderId:String(i),email:null,userId:'a'})),
    agora:()=>now,dormir:async ms=>{now+=ms+(times.length?lag:0)},
    cutucar:async f=>{
      const again=times.some(t=>t[0]===f.renderId)
      times.push([f.renderId,now])
      if(again && fail)throw Error('connection')
      if(!again)now+=slow
      return again?{phase:'done'}:first
    }
  })
  assert.equal(times.length,result.cutucadas)
  return times
}
const once=[['0',35000]], twice=[...once,['0',50000]]
assert.deepEqual(await simulate(assembling),twice)
assert.deepEqual(await simulate(assembling,{fail:true}),twice)
assert.deepEqual(await simulate(assembling,{starts:[0,2500]}),[...once,['1',37500],['0',50000]])
assert.deepEqual(await simulate(assembling,{starts:[10000]}),[['0',45000]])
assert.deepEqual(await simulate(assembling,{slow:10001}),once)
assert.deepEqual(await simulate(assembling,{limit:219}),once)
assert.deepEqual(await simulate(assembling,{lag:10001}),once)
for(const msg of [null,{}, {phase:'done'}, {phase:'failed'}, {phase:'processing'}, {...assembling,reconcile:true}, {...assembling,error:'retry'}, {...assembling,safety_review:true}])
  assert.deepEqual(await simulate(msg),once)
for(const flag of ['quality_review','safety_review'])
  assert.deepEqual(await simulate({phase:'processing',[flag]:true}),[...once,['0',35000]])
assert.deepEqual(await simulate(assembling,{change:s=>s.replace("CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'all'", "CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'off'")}),once)
assert.notDeepEqual(await simulate({phase:'done'},{change:s=>s.replace("status?.phase === 'composing'","status?.phase === 'done'")}),once)

let at=0,reads=0
const channels=[],messages=[],doc={visibilityState:'visible'}
class Channel {
  constructor(name){this.name=name;channels.push(this)}
  postMessage(data){messages.push(data);for(const c of channels)if(c!==this&&!c.closed&&c.name===this.name)c.onmessage({data})}
  close(){this.closed=true}
}
const path='lib/filmReadySignal1312.ts'
const live=load(path,{BroadcastChannel:Channel,document:doc,performance:{now:()=>at}})
const close=live.listenForFilmReady(()=>reads++)
channels[0].onmessage({data:{id:'wrong',url:'wrong'}})
assert.equal(reads,0)
live.signalFilmReady();live.signalFilmReady()
assert.deepEqual(messages,['refresh','refresh'])
assert.equal(reads,1)
at=3000;doc.visibilityState='hidden';live.signalFilmReady();assert.equal(reads,1)
doc.visibilityState='visible';live.signalFilmReady();assert.equal(reads,2)
close();at=6000;live.signalFilmReady();assert.equal(reads,2)
assert.ok(channels.every(c=>c.closed))
const old=load(path,{BroadcastChannel:undefined})
old.signalFilmReady();old.listenForFilmReady(()=>reads++)()
assert.equal(reads,2)
console.log('PASS: 35/50 s, deadline, first checks first, review, reconciliation, error, switch, mutant, private refresh, cleanup and fallback')
