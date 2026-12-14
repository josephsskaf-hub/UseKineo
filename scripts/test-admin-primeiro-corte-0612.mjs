import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const base = 'ff2807b27c2faa433f7976c25ac7ceba1b099747'
const paths = ['lib/admin/fluxoPaisLeitura.ts','lib/admin/readGrowthDays0612.ts']
const originals = new Map(paths.map(file=>[file,execFileSync('git',['show',base+':'+file],{encoding:'utf8'})]))
const cutoff = Date.parse('2026-12-06T12:00:00Z')
const stamp = new Date(cutoff-900_000).toISOString()
const team = 'team@example.invalid'
const house = {INTERNAL_EXACT_EMAILS:[team], INTERNAL_LIKE_PATTERNS:[], isInternalEmail:e=>e===team}
function dataset() {
  const events=[]
  const add=(name,user_id,session_id,created_at=stamp,metadata={})=>events.push({id:String(events.length).padStart(6,'0'),name,user_id,session_id,created_at,metadata,path:'/'})
  for(let i=0;i<8_125;i++)add('page_view','team','busy')
  for(let i=0;i<1_021;i++)add('page_view','team','tab'+String(i).padStart(4,'0'))
  add('page_view','team','busy-extra')
  for(const sid of ['busy','busy-extra','tab1020','person','old-only'])add('landing_session_started',null,sid,stamp,{country:'US',is_bot:'false'})
  add('page_view','team','old-only','2026-10-01T00:00:00Z')
  add('page_view','team',null)
  for(let d=0;d<21;d++){
    const t=new Date(Date.parse('2026-12-06T02:59:59.000Z')-d*86400000).toISOString()
    for(let i=0;i<40;i++)add('checkout_started','viewer',null,t,{stripe_session_id:'s'+d+'-'+i})
    add('subscription_ended','viewer',null,t,{source:'stripe_webhook',subscription_ref:'monthly'})
  }
  return {events,profiles:[{id:'team',email:team,created_at:stamp},{id:'viewer',email:'viewer@example.invalid',created_at:stamp,signup_country:'US'}],film_review_notes:[],videos:[]}
}
const tables=dataset()
const value=(row,k)=>k.startsWith('metadata->>')?row.metadata?.[k.slice(11)]:row[k]
function database(latency,failLater,noRepeatedPolls){
  const stats={requests:0,staffPages:0,staffRows:0}
  const events=noRepeatedPolls ? tables.events.filter(e=>e.session_id!=='busy'||e.name!=='page_view'||e.id==='000000') : tables.events
  return {stats,from(table){
    assert.ok(Object.hasOwn(tables,table),table)
    let rows=table==='events'?events:tables[table], columns='',offset=0,size=1000,keys=[],cursor=false
    const filter=fn=>{rows=rows.filter(fn);return q}
    const q={
      select(c){columns=c;return q}, in:(k,vs)=>filter(r=>vs.includes(value(r,k))),eq:(k,v)=>filter(r=>value(r,k)===v),
      gte:(k,v)=>filter(r=>value(r,k)>=v),lte:(k,v)=>filter(r=>value(r,k)<=v),lt:(k,v)=>filter(r=>value(r,k)<v),
      gt(k,v){cursor=true;return filter(r=>value(r,k)>v)},not:(k,op,v)=>{assert.equal(op,'is');assert.equal(v,null);return filter(r=>value(r,k)!=null)},
      or(expr){
        if(table==='profiles')return filter(r=>r.email===team)
        if(expr.startsWith('and(created_at.gte.')){
          const times=[...expr.matchAll(/and\(created_at\.gte\.([^,]+),created_at\.lte\.([^)]+)\)/g)]
          assert.ok(times.length);return filter(r=>times.some(([,a,b])=>a<=r.created_at&&r.created_at<=b))
        }
        assert.ok(['videos','film_review_notes'].includes(table)&&rows.length===0)
        return q
      },
      order(k){keys.push(k);return q},range(a,b){offset=a;size=b-a+1;return q},limit(n){size=n;return q},
      then(resolve,reject){
        return (async()=>{
          stats.requests++
          if(latency)await new Promise(r=>setTimeout(r,latency))
          const sorted=[...rows].sort((a,b)=>{for(const k of keys){if(a[k]<b[k])return -1;if(a[k]>b[k])return 1}return 0})
          const page=sorted.slice(offset,offset+size)
          if(columns==='session_id'){
            stats.staffPages++;stats.staffRows+=page.length
            if(cursor && failLater)return {data:null,error:{message:'interrupção fictícia'}}
          }
          const data=page.map(row=>Object.fromEntries(columns.split(',').map(part=>{
            const [alias,field]=part.trim().split(':');return [alias,value(row,field??alias)]
          })))
          return {data,error:null}
        })().then(resolve,reject)
      },
    }
    return q
  }}
}
const measure=process.argv.includes('--measure')
async function trial(useBase, transform=(_,s)=>s, failLater=false,noRepeatedPolls=false){
  const db=database(measure?25:0,failLater,noRepeatedPolls)
  const calendar=createOfflineLoader()('lib/admin/growthDays0612.ts')
  let dayComputations=0
  class Clock extends Date{static now(){return cutoff}}
  const load=createOfflineLoader({globals:{URL,performance,Date:Clock},source:(file,src)=>transform(file,useBase?(originals.get(file)??src):src),
    mocks:{'../serverEvents':{},'./growthDays0612':{...calendar,brasilDay(at){dayComputations++;return calendar.brasilDay(at)}},
      'next/server':{NextResponse:{json:(body,init)=>({body,...init})}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'admin',email:team}}}),getSession:async()=>({data:{session:{access_token:'fixture'}}})}})},
      '../_shared/db':{isAdminEmail:house.isInternalEmail,serviceClient:()=>db},'@/lib/internalAccounts':house,'../internalAccounts':house,
      '@/lib/billing/loadCreditBalanceNotice':{FILM_QUALITIES:['cinematic_ai']},'@/app/api/admin/_shared/mrr':{isNewSubscriberEvent:()=>false},
    }})
  const {GET}=load('app/api/admin/fluxo-pais/route.ts')
  const request=new Request('https://example.invalid/api/admin/fluxo-pais?view=growth',{headers:{'X-Growth-Read':'previous-or-fresh'}})
  const start=performance.now(),cold=await GET(request),coldMs=performance.now()-start
  if(failLater){assert.equal(cold.status,503,'Falha de página não pode entregar uma exclusão parcial');return}
  assert.equal(cold.headers['Cache-Control'],'private, no-store')
  assert.equal(cold.body.days.length,21)
  assert.equal(cold.body.days[0].traffic,2,'Excluir inclusive a última sessão interna e preservar a externa e a antiga')
  assert.equal(cold.body.days[1].starts,1,'Contar a pessoa e manter a meia-noite de Brasília')
  assert.equal(cold.body.days[0].starts,0,'A abertura às 02:59 UTC pertence ao dia anterior em Brasília')
  assert.equal(cold.body.days[1].ends,1)
  const queries=db.stats.requests,warmStart=performance.now(),warm=await GET(request),warmMs=performance.now()-warmStart
  assert.equal(db.stats.requests,queries,'Cache quente sem consultas de dados')
  assert.deepEqual(cold.body,warm.body)
  // Compare every pre-existing field. The added counters have their own assertions.
  if (!useBase) {
    assert.ok(cold.body.days[0].filteredVisits >= cold.body.days[0].traffic)
    assert.equal(cold.body.days[1].weekStarts,1)
    const [today,yesterday]=cold.body.days
    for (const key of ['first','filteredVisits','newPayers','accounts','starts','score','scored']) {
      assert.equal(today.toTime[key],today[key],key+' at cutoff')
    }
    assert.equal(yesterday.toTime.starts,0,'23:59 BRT must stay outside a morning comparison')
    assert.equal(yesterday.starts,1,'full day still counts the checkout')
    assert.ok(Number.isInteger(cold.body.days[0].visits24h))
  }
  const legacy = {...cold.body,days:cold.body.days.map(({filteredVisits,visits24h,weekStarts,toTime,...day})=>day)}
  return {digest:createHash('sha256').update(JSON.stringify(legacy)).digest('hex'),...db.stats,dayComputations,coldMs,warmMs,timing:cold.headers['Server-Timing']}
}
const runs=[]
for(let i=0;i<(measure?3:1);i++){
  const before=await trial(true),after=await trial(false)
  assert.equal(after.digest,before.digest,'Corpo do GET idêntico ao da base')
  assert.ok(after.staffRows < before.staffRows,'A página repetida precisa saltar eventos já representados')
  assert.ok(after.staffPages < before.staffPages)
  assert.ok(after.dayComputations * 10 < before.dayComputations,'Os 21 dias não devem reclassificar a mesma data 21 vezes')
  runs.push({before,after})
}
const sparseBefore=await trial(true,undefined,false,true),sparseAfter=await trial(false,undefined,false,true)
assert.equal(sparseAfter.digest,sparseBefore.digest)
assert.equal(sparseAfter.staffPages,sparseBefore.staffPages,'Sem repetição, não acrescentar viagens ao banco')
await trial(false,(_,s)=>s,true)
for(const [from,to,reason] of [
  ["page.gt('session_id',after)","page.gt('session_id',after+'z')",'Excluir inclusive'],
  ['for (const event of data) blocked.add(event.session_id)','for (const event of data.slice(0,1)) blocked.add(event.session_id)','Excluir inclusive'],
]){
  let applied=false
  await assert.rejects(trial(false,(file,src)=>{if(file!==paths[0])return src;assert.ok(src.includes(from));applied=true;return src.replace(from,to)}),new RegExp(reason))
  assert.ok(applied)
}
console.log(JSON.stringify({base,delayPerDataRequestMs:measure?25:0,runs},null,2))

