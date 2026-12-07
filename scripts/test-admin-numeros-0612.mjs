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
  function mount(file) {
    const source = transform(file,fs.readFileSync(file,'utf8'))
    const js = ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
    const exports = {}
    Function('require','exports',js)(name=>{
    if(name==='react/jsx-runtime') return runtime
    if(name==='react') return React
    if(name==='./GrowthCharts') return mount('components/admin/GrowthCharts.tsx')
    if(name.endsWith('growthDays0612')) return growth
    if(name.endsWith('LiveNowData') || name.endsWith('visiblePolling')) return {}
    throw Error('Unknown '+name)
    },exports)
    return exports
  }
  const exports = mount(ui)
  const html=renderToStaticMarkup(React.createElement(exports.GrowthStrip,{days,active:10,online:2}))
  const names = ['Pagantes','Começaram a comprar','Fizeram o 1º filme','Nota do filme','Contas novas de país que compra','Gente de país que compra','Online agora']
  assert.deepEqual([...html.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]),names,'Ordem da faixa')
  assert.ok(html.includes('Visitas totais') && html.includes('Robôs') && html.includes('Média 7d'))
  return {growth,days,strip:exports.GrowthStrip,charts:mount('components/admin/GrowthCharts.tsx')}
}
import * as runtime from 'react/jsx-runtime'
const {strip,charts,growth}=run()
const fixtureDays=await checkRead()
function checkScore(days) {
  assert.equal(days[1].day,'2026-12-05')
  assert.deepEqual([days[1].scored,days[1].good,days[2].scored],[6,2,5],'Notas agrupadas pelo dia do filme em Brasília')
  assert.equal(days[1].unverifiedReviews,3,'Notas sem correspondência, ambíguas e sem titular confirmado ficam separadas')
  const html=renderToStaticMarkup(React.createElement(strip,{days,active:10,online:2}))
  assert.match(html,/Ontem 6,17 \(2 de 6 ≥8\) · Média 7d 5,64 \(n=11\)/,'Ontem e média ponderada dos filmes')
}
checkScore(fixtureDays)
function checkDirection(component) {
  const days = fixtureDays.map((day, i) => ({
    ...day, ...(i === 0 ? { starts: 2, first: 10, buyers: 0, score: 7 }
                        : i === 1 ? { starts: 4, first: 5, buyers: 0, score: 6.17, traffic: null, online: 0 } : {})
  }))
  const html = renderToStaticMarkup(React.createElement(component, { days, active: 10, online: 2 }))
  const cards = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(m => m[1])
  assert.match(cards[1], /↓ −2 \(50%\)/, 'Queda em relação a ontem')
  assert.match(cards[2], /↑ \+5 \(100%\)/)
  assert.match(cards[3], /↑ \+0,83 pt/)
  assert.match(cards[4], /→ Igual/)
  assert.match(cards[5], /Sem comparação disponível/)
  assert.match(cards[6], /↑ \+2<\/strong>/)
  assert.match(cards[6], /vs. ontem no mesmo horário/)
  assert.doesNotMatch(cards[0], /data-direction=/)
}
checkDirection(strip)
assert.throws(() => checkDirection(run((f,s) => f === ui ? s.replace('value - prior','prior - value') : s).strip), /Queda em relação a ontem/)
assert.equal(growth.completedWeek([99,1,1,1,1,1,1,1,2,2,2,2,2,2,2],1),7)
assert.equal(growth.completedWeek([99,1,1,1,1,1,1,1,2,2,2,2,2,2,2],8),14)
assert.equal(growth.completedWeek([4,0,null,0,0,0,0],0),null)
const constant=fixtureDays.map(()=>3)
const countPlot=(values)=>renderToStaticMarkup(React.createElement(charts.CountHistory,{values,days:fixtureDays}))
assert.ok(!countPlot(constant).includes('fm-growth-outlier'))
assert.ok(countPlot([10,...constant.slice(1)]).includes('fm-growth-outlier'))
assert.ok(countPlot(constant).includes('fm-growth-band') && !countPlot(constant).includes('NaN'))
assert.match(countPlot(constant),/Escala 0–7/)
assert.match(countPlot(fixtureDays.map(()=>100)),/Escala 0–120/)
const scorePlot=renderToStaticMarkup(React.createElement(charts.ScoreHistory,{days:fixtureDays}))
assert.match(scorePlot,/05\/12 · Omni .*\(n=3\)/)
assert.match(scorePlot,/05\/12 · H3 .*\(n=3\)/)
assert.ok(!scorePlot.includes('03/12 · H3') && !scorePlot.includes('03/12 · Omni'))
for(const [state,label] of [['loading','Carregando…'],['loaded','Aguardando histórico'],['failed','Leitura indisponível']]){
  const html=renderToStaticMarkup(React.createElement(strip,{days:[],active:null,online:null,state}))
  assert.ok(html.includes(label))
  if(state!=='loaded')assert.ok(!html.includes('Aguardando histórico'))
}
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
const scoreDate='const day = byDay.get(brasilDay(note.quando))!'
assert.ok(fs.readFileSync(reader,'utf8').includes(scoreDate))
await assert.rejects(checkRead((file,src)=>file===reader?src.replace(scoreDate,'const day = byDay.get(brasilDay(note.updated_at || note.quando))!'):src).then(checkScore),/Notas agrupadas|Cada filme|Expected values/)
const eligibility="!video.quality_mode?.startsWith('cinematic')"
assert.ok(fs.readFileSync(reader,'utf8').includes(eligibility))
await assert.rejects(checkRead((file,src)=>file===reader?src.replace(eligibility,'!FILM_QUALITIES.includes(video.quality_mode)'):src).then(checkScore),/Notas agrupadas pelo dia do filme/)
console.log('PASS · 7 cartões · notas por dia e motor · denominador 11 · semanas completas · lacunas e séries constantes · estados de leitura e mutantes')
