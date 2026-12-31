import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const read = f => readFileSync(f, 'utf8')
const source = read('lib/scheduleProgressCheck.ts')
function check(src) {
  const document = Object.assign(new EventTarget(), { hidden: true })
  const window = new EventTarget()
  let now = 0, calls = 0, timer
  const api = {}
  runInNewContext(ts.transpile(src, {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}), {
    exports: api, document, window, Date:{now:()=>now}, setTimeout:fn=>(timer=fn), clearTimeout:()=>{},
  })
  const schedule = healthy => api.scheduleProgressCheck(()=>calls++,5000,healthy)
  const visible = () => document.dispatchEvent(new Event('visibilitychange'))
  schedule(true)
  now=3000;visible();assert.equal(calls,0,'hidden')
  document.hidden=false;visible();assert.equal(calls,1,'return')
  window.dispatchEvent(new Event('pageshow'));timer();assert.equal(calls,1,'duplicate')
  schedule(false)
  now+=4000;visible();assert.equal(calls,1,'backoff')
  now+=1000;visible();assert.equal(calls,2,'overdue')
  schedule(true).cancel();now+=5100;visible();timer();assert.equal(calls,2,'cancel')
  schedule(true);now+=500;visible();assert.equal(calls,2,'too early')
  document.hidden=true;now+=4500;timer();assert.equal(calls,3,'background')
}
check(source)
for (const [before,after,reason] of [
 ['if (finished) return','','duplicate'],['!document.hidden','true','hidden'],['healthy ?','true ?','backoff'],
]) assert.throws(()=>check(source.replace(before,after)),new RegExp(reason))
const gen=read('app/(dashboard)/generate/GenerateClient.tsx')
// A tela só oferece o aviso depois que o pedido foi aceito.
assert.match(gen,/notify=\{Boolean\(initialUserId && generationAttemptRef.current && !pendingFilm\)\}/)
assert.equal((gen.match(/stopWake\?\.\(\)/g)||[]).length,2)
assert.equal((gen.match(/scheduleProgressCheck\(/g)||[]).length,2)
const cartoon=read('components/kidsCartoon/KidsCartoonTemplate.tsx')
assert.match(cartoon,/let delay = 2500[\s\S]*let delay = 1500/)
assert.equal((cartoon.match(/scheduleProgressCheck\(resolve, delay, healthy\)/g)||[]).length,2)
console.log('PASS · foreground, hidden, duplicate, throttled, cancelled, recovery, timing, integrations + 3 mutants')

const stageSource = readFileSync('components/premiere/Premiere.tsx', 'utf8')
assert.match(stageSource, /data-premiere-pct=[\s\S]*?<PremiereNotify surface=\{surface\} \/>[\s\S]*?className=\{s.palcoGrande\}/)
