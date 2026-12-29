// Offline. Compare a known delivery path with the new scheduler. No network, charges or secrets.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const path = 'app/api/cron/finish-stranded-renders/route.ts'
const speed = 'lib/velocidade3011.ts'
const read = p => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const base = p => execFileSync('git', ['show', '14b6377b9af981e1a08412c24902246ed0e420b5:' + p], { encoding: 'utf8' }).replaceAll('\r\n', '\n')
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }}).outputText
function collector(src) {
  const code = src.slice(src.indexOf('async function collectFinishedClips('), src.indexOf('\n}',src.indexOf('async function collectFinishedClips('))+2)
  const body = compile(src.match(/^const STALE_SCENE_MINUTES = .+$/m)[0] + '\n' + code)
  const chave = {}; new Function('exports', compile(read('lib/cinematic/chaveCasa2612.ts')))(chave)
  const bloco = { exports: {} }; new Function('exports', 'require', compile(read('lib/cinematic/blocoPerdido2612.ts')))(bloco.exports, () => chave) // KINEO-BLOCO-PERDIDO-2612: o módulo real, puro
  return (...a) => new Function('fal','process','console','saldoNoErro2612','quedaDoMotor2812', body+';return collectFinishedClips')(...a.slice(0, 3), bloco.exports.saldoNoErro2612, async () => null)
}
const old = collector(base(path)), current = collector(read(path))
const sleep = ms => new Promise(ok=>setTimeout(ok,ms))
async function simulation(fn, states, age=0, frozen=false, full=false, stagger=false) {
  let active=0,peak=0
  const calls=[]
  const run=async (method,id) => {
    const i=Number(id), state=states[i]
    calls.push(method+id)
    peak=Math.max(peak,++active)
    if(stagger) await sleep([15,7,1][i%3])
    active--
    if(method==='s') {
      if(state==='network') throw Error('connection')
      return {request_id: state==='wrong'?'other':id, status: state==='pending'?'IN_PROGRESS':state==='fail'?'FAILED':'COMPLETED',error:state==='bad'?'input_error':undefined}
    }
    if(['422','500'].includes(state)) throw {status:Number(state)}
    if(state==='empty') return {}
    return {data:{video:{url:'asset'+id}}}
  }
  const queue={status:(_,o)=>run('s',o.requestId),result:(_,o)=>run('r',o.requestId)}
  const collect=fn({queue,config(){}},{env:{FAL_KEY:'offline-only'}},{warn(){}})
  const trace={prontas:[],falhas:[],mortasPorIdade:[]}
  const start=performance.now()
  const result=await collect(states.map((s,i)=>s==='null'?null:String(i)),states.map(()=> 'fixture'),age,trace,frozen,states.map((s,i)=>s==='known'?'safe'+i:null),full)
  return {body:{result,trace,calls:calls.sort()},peak,ms:Math.round(performance.now()-start)}
}
let n=0
for(const s of ['ready','known','null','wrong','pending','fail','bad','422','500','network','empty']){
 for(const age of [0,121])for(const f of [false,true])for(const full of [false,true]){
   for(const row of [[s,'known','ready'],['ready',s,'ready','null','fail','empty'],[s,'pending']]){
     const args=[row,age,f,full]
     assert.deepEqual((await simulation(current,...args)).body,(await simulation(old,...args)).body)
     n++
   }
 }
}
const args=[Array(9).fill('ready'),0,false,false,true]
const before=await simulation(old,...args),after=await simulation(current,...args)
assert.deepEqual(after.body,before.body)
assert.equal(before.peak,1);assert.equal(after.peak,3)
assert.deepEqual(after.body.result.clips.map(x=>x.requestId),args[0].map((_,i)=>String(i)))
const mutant=collector(read(path).replace('for (const slot of slots)', 'for (const slot of slots.reverse())'))
assert.notDeepEqual((await simulation(mutant,...args)).body,before.body)
function tail(src) {
  const out={}
  new Function('require','exports',compile(src))(()=>({contaDaCasaExata:()=>false}),out)
  return out.cutucadaCedo
}
async function clock(source, times) {
  let now=times[0];const checks=[]
  const filmes=times.slice(1).map(t=>({email:null,userId:'same',renderId:String(t),montadoEm:t}))
  const result=await tail(source)({filmes,inicioDaRodada:0,maxDurationCronS:300,agora:()=>now,dormir:async ms=>{now+=ms},cutucar:async f=>{checks.push([f.renderId,now]);return {phase:'ready'}}})
  assert.ok(checks.every(([t,x])=>x>=Number(t)+35000&&x<=90000))
  return {checks,status:result.motivo}
}
const slow=await clock(base(speed),[30000,30000,0])
const fast=await clock(read(speed),[30000,30000,0])
assert.deepEqual(fast.checks,[['0',35000],['30000',65000]])
assert.deepEqual((await clock(read(speed),[65000,65000,0])).checks,[['0',65000]])
assert.equal((await clock(read(speed),[95000,90000])).status,'sem_tempo')
assert.equal((await clock(read(speed),[1000,0])).checks[0][1],35000)
const area=read(path).slice(read(path).indexOf('for (const claim of candidates)'))
assert.ok(area.indexOf("outcome: 'already_notified'") < area.indexOf("from('profiles')"))
assert.ok(area.indexOf("outcome: 'user_finished_themselves'") < area.indexOf("from('profiles')"))
assert.ok(area.indexOf('clientStillAlive(') < area.indexOf("from('profiles')"))
console.log(JSON.stringify({equivalentCases:n,serialMs:before.ms,parallelMs:after.ms,peak:after.peak,reads:after.body.calls.length,slow,fast}))

const api={}
new Function('exports',compile(read('lib/pollingRapido.ts')))(api)
for(const flag of ['quality_review','safety_review']){
  const next=api.nextReviewRead()
  const waiting={phase:'processing',[flag]:true}
  for(const msg of [null,{}, {phase:'processing'}, {...waiting,phase:'failed'}, {...waiting,reconcile:true}, {...waiting,[flag]:'true'}]){
    assert.equal(next(msg,5000),5000)
  }
  assert.equal(next(waiting,2500),400)
  assert.equal(next(waiting,2500),2500)
  assert.equal(next({phase:'processing',safety_review:true},5000),5000)
}
const editor=read('app/(dashboard)/generate/GenerateClient.tsx')
assert.match(editor, /const normal2912 = intervaloDePoll\(pollStartedAt, Date.now\(\), POLL_RAPIDO_FILME_MS, POLL_COMPOSING_MS\)\s*scheduleNextComposePoll\(reviewDelay\(data, intervalo2912\(normal2912, data.phase, Date.now\(\) - inicioGet2912\)\)\)/)
assert.ok(editor.includes('scheduleNextComposePoll(POLL_COMPOSING_MS * Math.min(retry, 2))'))
console.log('PASS one review re-read per effect, normal failures and settlement backoff')
