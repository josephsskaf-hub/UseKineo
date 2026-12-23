import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import vm from 'node:vm'
import ts from 'typescript'

const component = 'components/admin/GrowthNumbers.tsx'
const polling = 'lib/admin/visiblePolling.ts'
const base = process.argv[2] === '--base' ? process.argv[3] : null
const flush = () => new Promise(resolve => setImmediate(resolve))

async function mount(replies, mutate = source => source) {
  const timers = new Map(), listeners = new Set(), states = [], calls = []
  let now = 0, sequence = 0, cleanup
  const window = {
    setTimeout(fn, ms) { const id = ++sequence; timers.set(id, { fn, at: now + ms }); return id },
    clearTimeout(id) { timers.delete(id) },
  }
  const document = {
    visibilityState: 'visible',
    addEventListener(_, fn) { listeners.add(fn) },
    removeEventListener(_, fn) { listeners.delete(fn) },
  }
  const react = {
    useState(initial) { const i = states.push(initial) - 1; return [initial, value => { states[i] = value }] },
    useEffect(fn) { cleanup = fn() },
  }
  const fetch = async (url, { signal, headers }) => {
    assert.equal(url, '/api/admin/fluxo-pais?view=growth')
    calls.push({ at: now, signal, preference:headers?.['X-Growth-Read'] })
    const answer = replies[calls.length - 1]
    if (answer === 'pending') await new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('abort')), { once: true }))
    assert.ok(answer, 'Leitura inesperada')
    if (typeof answer === 'object') return {ok:answer.status===200,status:answer.status,json:async()=>answer.body}
    return { ok: answer !== '503', json: async () => ({ days: [] }) }
  }
  function load(file, deps) {
    const input = base ? execFileSync('git', ['show', base + ':' + file], {encoding:'utf8'}) : fs.readFileSync(file,'utf8')
    const code = ts.transpileModule(mutate(input,file), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText
    const exports = {}
    vm.runInNewContext(code, { exports, require(name) { assert.ok(Object.hasOwn(deps,name), name); return deps[name] }, window, document, fetch, AbortController })
    return exports
  }
  const scheduler = load(polling,{})
  load(component,{
    react, 'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null}, './LiveNowData':{useLiveNow:()=>({data:null})}, './GrowthCharts':{},
    '@/lib/admin/growthDays0612':{}, '@/lib/admin/visiblePolling':scheduler,
  }).default({active:null})
  await flush()
  return {
    calls, states, timers, stop:()=>cleanup(),
    async visible(value) { document.visibilityState = value ? 'visible':'hidden'; for(const fn of listeners) fn(); await flush() },
    async advance(ms) {
      const until = now + ms
      for (;;) {
        const next = [...timers].sort((a,b)=>a[1].at-b[1].at)[0]
        if (!next || next[1].at > until) break
        const [id,timer] = next
        now = timer.at; timers.delete(id); timer.fn(); await flush()
      }
      now = until
    },
  }
}

async function recovery(answer, mutate) {
  const page = await mount([answer,'ok'],mutate)
  // KINEO-PAINEL-RAPIDO-2312 — a tela espera 45 s pela leitura completa e tenta de novo 2 s depois.
  await page.advance(48_000)
  assert.equal(page.calls.length,2,'A primeira leitura deve se recuperar em até 48 s')
  assert.equal(page.states[1],'loaded')
  if (answer === 'pending') assert.ok(page.calls[0].signal.aborted,'Abortou o pedido pendente antes de tentar outra vez')
  assert.ok(!page.calls[1].signal.aborted)
  page.stop()
  assert.equal(page.timers.size,0)
}

if (base) {
  for (const first of ['503','pending']) {
    const page = await mount([first,'ok'])
    await page.advance(18_000)
    console.log('BASE',base,first,'18 s:',page.calls.length,'chamada(s),',page.states[1])
    assert.equal(page.calls.length,1)
    assert.equal(page.states[1],first==='503'?'failed':'loading')
    if(first==='503'){await page.advance(282_000);assert.equal(page.states[1],'loaded')}
    page.stop()
  }
} else {
  await recovery('503'); await recovery('pending')
  const saved = {status:200,body:{previous:true,cutoff:123456789,days:Array(21).fill({})}}
  const stale = await mount([saved,'503','ok'])
  assert.deepEqual(stale.calls.map(call=>call.preference),['previous-or-fresh','fresh'])
  assert.deepEqual(stale.states.slice(1),['failed',saved.body.cutoff,true],'Falha conserva somente a leitura anterior identificada')
  await stale.advance(2_000)
  assert.deepEqual(stale.states.slice(1),['loaded',null,false])
  stale.stop()
  const denied = await mount([saved,{status:403}])
  assert.equal(denied.states[0].length,0,'Sem histórico após perder autorização')
  assert.deepEqual(denied.states.slice(1),['failed',null,false])
  denied.stop()
  for (const [replies, calls] of [[['ok','ok'],1],[['503','503','ok'],2]]) {
    const page = await mount(replies)
    await page.advance(59_999)
    assert.equal(page.calls.length,calls,'Sucesso ou segunda falha respeita intervalo normal')
    await page.advance(2_002)
    assert.equal(page.calls.length,calls+1)
    page.stop()
  }
  const hidden = await mount(['503','ok'])
  await hidden.visible(false); await hidden.advance(30_000); assert.equal(hidden.calls.length,1)
  await hidden.visible(true); assert.equal(hidden.states[1],'loaded'); hidden.stop()
  const left = await mount(['pending'])
  await left.visible(false); await left.visible(true)
  assert.equal(left.calls.length,1,'Sem leitura em paralelo')
  left.stop(); await left.advance(600_000)
  assert.ok(left.calls[0].signal.aborted)
  assert.equal(left.calls.length,1)
  for (const [file, needle, replacement, first] of [
    [polling,'nextDelay = options.firstFailureRetryMs','nextDelay = delayMs','503'],
    [component,'() => controller.abort(), 45_000','() => {}, 45_000','pending'],
  ]) {
    let hit = false
    await assert.rejects(recovery(first,(src,f)=>{
      if(f!==file)return src
      assert.ok(src.includes(needle)); hit=true
      return src.replace(needle,replacement)
    }),/primeira leitura deve se recuperar/)
    assert.ok(hit)
  }
  console.log('PASS · 503 → recuperação, timeout → recuperação, cadência, visibilidade, desmontagem e dois mutantes')
}

