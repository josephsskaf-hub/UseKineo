// Real components and GET with synthetic data. No database, network or credentials.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import {renderToStaticMarkup} from 'react-dom/server'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

function chart(mutant) {
  const load=createOfflineLoader()
  const growth=load('lib/admin/growthDays0612.ts')
  const src=fs.readFileSync('components/admin/GrowthNumbers.tsx','utf8')
  const code=ts.transpileModule(mutant?mutant(src):src,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
  }}).outputText
  const deps={'react/jsx-runtime':jsx,react:React,'./LiveNowData':{},'./GrowthCharts':{},
    '@/lib/admin/growthDays0612':growth,'@/lib/admin/visiblePolling':{}}
  const out={}
  Function('require','exports',code)(key=>{assert.ok(Object.hasOwn(deps,key));return deps[key]},out)
  const fixture=Array.from({length:21},(_,i)=>({
    day:new Date(Date.UTC(2026,11,12-i)).toISOString().slice(0,10),newPayers:i===0?900:i===1?2:0,
    starts:i===0?900:i<=7?1:2,weekStarts:i===1?7:i===8?14:undefined,first:3,score:i===1?9:i===2?5:i<=7?null:6,scored:i===1?3:1,
    accounts:i===0?999:i<=7?3:2,filteredVisits:i===0?999:i<=7?12:15,
    buyers:4,traffic:i===10?null:20
  }))
  function card(key,days=fixture) {
    const html=renderToStaticMarkup(React.createElement(out.WeekStrip,{days}))
    assert.doesNotMatch(html,/NaN|Infinity|undefined/)
    const tag=html.split('data-week-metric="'+key+'">')[1]
    assert.ok(tag,key)
    return tag.split('</a>')[0]
  }
  assert.match(card('newPayers'),/<b>2<\/b>.*data-direction="up">↑ 2<\/strong>/,'zero and exclusion of today')
  assert.match(card('starts'),/<b>7<\/b>.*data-direction="down">↓ 50%/,'decline against previous week')
  assert.match(card('score'),/<b>8<\/b>.*↑ 2 pt/,'weighted grades')
  assert.match(card('first'),/→ Igual/)
  assert.match(card('accounts'),/<b>21<\/b>.*↑ 50%/)
  assert.match(card('filteredVisits'),/<b>84<\/b>.*↓ 20%/)
  const missing=card('filteredVisits',fixture.map((d,i)=>i===3?{...d,filteredVisits:undefined}:d))
  assert.match(missing,/Semana sem base/)
  assert.doesNotMatch(missing,/data-direction/)
  assert.match(missing,/class="fm-week-line"/)
  assert.match(missing,/<path d="[^"]*M[^"]*M[^"]*" stroke="currentColor"/,'gap in the line when a day is missing')
  assert.doesNotMatch(card('traffic'),/data-direction/)
  assert.doesNotMatch(card('starts',fixture.slice(0,14)),/data-direction/)
  assert.doesNotMatch(card('score',fixture.map(d=>({...d,score:null,scored:0}))),/data-direction/)
}
chart()
for (const [a,b,reason] of [
  ['completedWeek(values,1)','completedWeek(values,0)',/zero and exclusion of today/],
  ['100\u002aMath.abs(delta)\/prior','100*Math.abs(delta)/value',/decline against previous week/],
  ['weeklyFilmScore(days.slice(7))','weeklyFilmScore(days)',/weighted grades/],
]) assert.throws(()=>chart(source=>source.replace(a,b)),reason)

async function pulse(mutate=s=>s) {
  let authorized=false, reads=0, now=Date.parse('2026-12-12T12:00:00Z'), failed=false
  const user={id:'admin',email:'house@example.invalid'}
  const row={user_id:'viewer',session_id:'tab',path:'/',name:'view',created_at:new Date(now-1000).toISOString(),is_bot:'false'}
  const events=[row,{...row,session_id:'two'},{...row,user_id:'house'},{...row,user_id:'bot',is_bot:'true'},
    {...row,user_id:'admin',path:'/admin'},{...row,name:'checkout_started',session_id:null},
    {...row,user_id:null,name:'payment_success',session_id:null}]
  const db={from(table){return {
    select(fields){this.fields=fields;return this},gte(_,start){assert.equal(Date.parse(start),now-300000);return this},
    lte(_,end){assert.equal(Date.parse(end),now);return this},order(){return this},
    range(){assert.equal(table,'events');reads++;return {data:events,error:null}},
    limit(){assert.equal(table,'profiles');return {data:[],error:null}},
    in(_,users){return failed ? {error:'offline',data:null} : {error:null,data:users.map(id=>({email:id+'@example.invalid'}))}}
  }}}
  const mocks={
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user}})}})},
    '../_shared/db':{serviceClient:()=>db,isAdminEmail:()=>authorized},
    'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status??200,headers:o?.headers})}},
    '@/lib/internalAccounts':{isInternalEmail:email=>email===user.email}
  }
  const load=createOfflineLoader({mocks,globals:{Date:class extends Date {static now(){return now}}},
    source:(file,s)=>file==='app/api/admin/pulso/route.ts'?mutate(s):s})
  const {GET}=load('app/api/admin/pulso/route.ts')
  assert.equal((await GET()).status,403,'admin only')
  assert.equal(reads,0)
  authorized=true
  const [a,b]=await Promise.all([GET(),GET()])
  assert.equal(a.status,200)
  assert.equal(a.body.online,1,'distinct external browser accounts')
  assert.equal(a.body.businessAt,now-1000)
  assert.equal(a.body.checkoutAt,now-1000)
  assert.equal(a.headers['Cache-Control'],'private, no-store')
  assert.deepEqual(Object.keys(b.body).sort(),['at','businessAt','checkoutAt','online'])
  assert.equal(reads,1)
  authorized=false
  assert.equal((await GET()).status,403,'admin only')
  authorized=true
  now+=5000;failed=true
  assert.equal((await GET()).status,503,'failed reads must not become zero')
  failed=false
  assert.equal((await GET()).body.online,1)
}
await pulse()
await assert.rejects(pulse(s=>s.replace('!isAdminEmail(user.email)','false')),/admin only/)
await assert.rejects(pulse(s=>s.replace('!isInternalEmail(person.email)','true')),/distinct external browser accounts/)
await assert.rejects(pulse(s=>s.replace('countsForOnline(row)','true')),/distinct external browser accounts/)
console.log('PASS · weeks, missing data, grades, admin pulse, shared cache, denied and recovery · 6 mutants')

async function firstPulse(mutate=s=>s) {
  const file='components/admin/LiveNowData.tsx'
  const page=fs.readFileSync('app/admin/completo/page.tsx','utf8')
  assert.match(page,/const initialReadAt = Date\.now\(\)\s+const data = await computeCeoData\(\)[\s\S]*<LiveNowProvider initialReadAt=\{initialReadAt\}>/,'server cutoff')
  const js=ts.transpileModule(mutate(fs.readFileSync(file,'utf8')),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
  }}).outputText
  const reports=['kineo:business','kineo:growth']
  async function probe(start,expected) {
    const alerts=[],effects=[],timers=new Map()
    let id=0,visibility, latest=start,requests=0
    const document={visibilityState:'visible',addEventListener:(_,fn)=>{visibility=fn},removeEventListener:()=>{visibility=null}}
    const window={dispatchEvent:e=>alerts.push(e.type),setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},clearTimeout(k){timers.delete(k)}}
    const react={createContext:()=>({Provider:'section'}),useEffect:fn=>effects.push(fn),useState:initial=>[initial,()=>{}]}
    const out={},deps={react,'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'@/lib/admin/visiblePolling':{startVisiblePolling:()=>()=>{}}}
    const fetch=async url=>{assert.equal(url,'/api/admin/pulso');requests++;return {ok:true,json:async()=>latest}}
    Function('require','exports','window','document','fetch',js)(k=>deps[k],out,window,document,fetch)
    out.default({children:null,initialReadAt:100})
    const cleanups=effects.map(f=>f())
    const flush=()=>new Promise(resolve=>setImmediate(resolve))
    await flush()
    assert.deepEqual(alerts,expected,'first sample after SSR')
    const [key,timer]=[...timers][0]
    assert.equal(timer.ms,5000)
    timers.delete(key)
    await timer.fn()
    assert.deepEqual(alerts,expected,'no duplicate signal')
    document.visibilityState='hidden';visibility()
    assert.equal(timers.size,0)
    latest={...start,at:250,businessAt:210}
    assert.equal(requests,2)
    document.visibilityState='visible';visibility();await flush()
    assert.deepEqual(alerts,[...expected,...reports],'change while hidden')
    for(const stop of cleanups) stop?.()
    assert.equal(timers.size,0)
    assert.equal(visibility,null)
  }
  const empty={at:150,online:0,businessAt:0,checkoutAt:0}
  await probe(empty,[])
  await probe({...empty,businessAt:90,checkoutAt:70},[])
  await probe({...empty,businessAt:110},reports)
  await probe({...empty,checkoutAt:110},['kineo:growth'])
}
await firstPulse()
await assert.rejects(firstPulse(s=>s.replace('last?.businessAt ?? initialReadAt','last?.businessAt ?? next.businessAt')),/first sample after SSR/)
console.log('PASS · SSR gap, no earlier/duplicate signal, checkout only, return to tab and lost-signal mutant')
