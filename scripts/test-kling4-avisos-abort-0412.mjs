import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const tick = () => new Promise(resolve => setImmediate(resolve))
async function exercise(kind, change = s => s) {
  const warnings = [], requests = [], timers = new Map(), writes = []
  const win = new EventTarget(), doc = new EventTarget()
  doc.visibilityState = 'visible'
  const log = {warn:(...args)=>warnings.push(args)}
  const read = createOfflineLoader({globals:{console:log}})
  const helper = read('lib/kling4NoticeRequest.ts')
  let stop
  const React = {
    useState:() => [null, value=>writes.push(value)],
    useEffect:effect => {stop = effect()},
  }
  const fetch = (path,{signal}) => new Promise((resolve,reject)=>{
    requests.push({path,signal,resolve,reject})
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  const file = 'components/Kling4'+(kind==='paid'?'Paid':'Trial')+'Notice.tsx'
  const code = ts.transpileModule(change(fs.readFileSync(file,'utf8')),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022}
  }).outputText
  const exports = {}
  vm.runInNewContext(code,{exports,require:name=>{
    if(name==='react')return React
    if(name==='@/lib/kling4NoticeRequest')return helper
    if(name==='@/components/InterfaceLanguage'||name==='@/lib/analytics')return {}
    return read(name)
  },window:win,document:doc,AbortController,fetch,Date,console:log,
    setTimeout:(fn,ms)=>{const id=Symbol();timers.set(id,{fn,ms});return id},
    clearTimeout:id=>timers.delete(id)})
  const hook=kind==='paid'?exports.useKling4PaidAvailability:exports.useKling4TrialNoticeVisible
  hook()
  const fire=name=>win.dispatchEvent(new Event(name))
  assert.equal(requests[0].path,'/api/kling4-'+kind+'/availability')
  fire('blur')
  assert.equal(requests[0].signal.reason,helper.NOTICE_CANCELLED,'lifecycle cancellation has an explicit reason')
  await tick()
  assert.equal(warnings.length,0)
  assert.equal(timers.size,0)

  fire('focus')
  const body=requests.at(-1)
  body.resolve({ok:true,json:()=>new Promise((_,reject)=>body.signal.addEventListener('abort',()=>reject(new DOMException('body read cancelled','AbortError'))))})
  await tick()
  doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'))
  await tick()
  assert.equal(warnings.length,0,'cancelled JSON reader stays quiet')
  doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'))
  requests.at(-1).resolve({ok:false,status:503})
  await tick()
  assert.match(String(warnings.at(-1)),/503/,'HTTP error stays observable')
  assert.equal(writes.at(-1),null)
  assert.ok([...timers.values()].some(t=>t.ms===15000))
  for (const error of [new DOMException('unexpected abort','AbortError'),new TypeError('network unavailable'),new SyntaxError('bad JSON')]){
    fire('focus')
    const n=warnings.length
    if(error instanceof SyntaxError) requests.at(-1).resolve({ok:true,json:async()=>{throw error}})
    else requests.at(-1).reject(error)
    await tick()
    assert.equal(warnings.length,n+1,'real errors stay observable')
  }
  fire('focus')
  const count=warnings.length
  const timer=[...timers.values()].find(t=>t.ms===5000)
  timer.fn()
  await tick()
  assert.equal(warnings.length,count+1,'timeout remains observable')
  assert.match(String(warnings.at(-1)),/timed out/i)
  fire('focus')
  const last=requests.at(-1)
  const countWrites=writes.length, countWarnings=warnings.length
  stop()
  await tick()
  assert.equal(last.signal.reason,helper.NOTICE_CANCELLED)
  assert.equal(writes.length,countWrites,'unmounted effect cannot update React')
  assert.equal(warnings.length,countWarnings)
  assert.equal(timers.size,0)
  fire('focus')
  assert.equal(requests.at(-1),last)
}
for (const kind of ['paid','trial']) {
  await exercise(kind)
  for (const [from,to,reason] of [
    ['request?.abort(NOTICE_CANCELLED)','request?.abort()','lifecycle cancellation'],
    ['reportNoticeFailure(', 'void (','HTTP error stays observable'],
  ]) {
    await assert.rejects(exercise(kind,s=>{assert.ok(s.includes(from));return s.replace(from,to)}),
      error=>error instanceof assert.AssertionError && error.message.includes(reason))
  }
}
console.log('OK · foco, visibilidade, desmontagem, leitura do corpo, HTTP 503, rede, JSON e timeout nos dois avisos; quatro mutantes.')
