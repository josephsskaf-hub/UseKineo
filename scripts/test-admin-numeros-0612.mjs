import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
import {checkRead} from './test-support/admin-growth-fixture0612.mjs'

const ui = 'components/admin/GrowthNumbers.tsx'
const rule = 'lib/admin/fluxoPaisComprador.ts'
const now = Date.parse('2026-12-06T09:51:00-03:00')
const iso = new Date(now-1000).toISOString()
function run(transform = (_,s)=>s) {
  const load = createOfflineLoader({source:transform})
  const {countryFunnel} = load(rule)
  const landing = {created_at:iso,country:'US',path:'/',user_id:null,is_bot:'false'}
  const landings = [['person','false'],['person','false'],['robot','true'],['unknown',null],['house','false']]
    .map(([session_id,is_bot])=>({...landing,session_id,is_bot}))
  const rows = countryFunnel(now,[],landings,new Set(['house']),[],[])
  const growth = load('lib/admin/growthDays0612.ts')
  const days = growth.growthDays(now,rows)
  assert.equal(days[0].traffic,1,'Somente uma sessão humana externa do país comprador')
  assert.equal(days[4].traffic,null,'Dia anterior à cobertura')
  assert.equal(growth.precedingAverage([99,1,2,3,4,5,6,7]),4)
  assert.equal(growth.precedingAverage([99,1,null,3,4,5,6,7]),null)
  const source = transform(ui,fs.readFileSync(ui,'utf8'))
  const js = ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const exports = {}
  Function('require','exports',js)(name=>{
    if(name==='react/jsx-runtime') return runtime
    if(name==='react') return React
    if(name.endsWith('growthDays0612')) return growth
    if(name.endsWith('LiveNowData') || name.endsWith('visiblePolling')) return {}
    throw Error('Unknown '+name)
  },exports)
  const html=renderToStaticMarkup(React.createElement(exports.GrowthStrip,{days,active:10,online:2}))
  const names = ['Pagantes','Começaram a comprar','Fizeram o 1º filme','Nota do filme','Contas novas de país que compra','Gente de país que compra','Online agora']
  assert.deepEqual([...html.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]),names,'Ordem da faixa')
  assert.ok(html.includes('Visitas totais') && html.includes('Robôs') && html.includes('Média 7d'))
}
import * as runtime from 'react/jsx-runtime'
run()
await checkRead()
for(const [file,from,to,reason] of [
  [ui,'metrics.map(m','metrics.slice().reverse().map(m','Ordem da faixa'],
  [rule,"landing.is_bot !== 'false'","landing.is_bot === 'offline-mutant'",'Somente uma sessão humana'],
]){
  let changed=false
  assert.throws(()=>run((f,s)=>{
    if(f!==file)return s
    assert.ok(s.includes(from))
    changed=true
    return s.replace(from,to)
  }),new RegExp(reason))
  assert.ok(changed)
}
const reader = 'lib/admin/readGrowthDays0612.ts'
for (const [from,to] of [
  ["receipts15.get(v.id)?.engine ?? verifiedFilmEngine(v.engine_used, v.render_id ? events.get(v.render_id) : undefined)",'v.engine_used'],
  [".or('fonte.is.null,fonte.neq.auto')",''],
]) {
  let applied = false
  await assert.rejects(checkRead((file,src) => {
    if (file !== reader) return src
    assert.ok(src.includes(from))
    applied = true
    return src.replace(from,to)
  }), /Cada filme deve usar a nota do revisor e o motor comprovado/)
  assert.ok(applied)
}
console.log('PASS · 7 cartões, ordem, casa/robô, média, notas históricas, motores e 4 mutantes')
