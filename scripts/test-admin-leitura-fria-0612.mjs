import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const routeFile = 'app/api/admin/fluxo-pais/route.ts'
function server(mutate = source => source) {
  let time = Date.parse('2026-12-06T14:00:00Z'), reads = 0, unblock
  let user = {id:'a', email:'admin'}, token = 'session-A'
  class Clock extends Date { static now() { return time } }
  const auth = {
    getUser:async()=>({data:{user}}),
    getSession:async()=>({data:{session:token?{access_token:token}:null}}),
  }
  const db = {}
  const load = createOfflineLoader({
    globals:{URL, Date:Clock,performance:{now:()=>time}},
    source:(file,src)=>file===routeFile?mutate(src):src,
    mocks:{
      'next/server':{NextResponse:{json:(body,init)=>({body,...init})}},
      '@/lib/supabase/server':{createClient:()=>({auth})},
      '../_shared/db':{isAdminEmail:email=>email==='admin',serviceClient:()=>db},
      '@/lib/admin/fluxoPaisLeitura':{readCountryFunnel:async(client,cutoff,growth,timing)=>{
        assert.equal(client,db); assert.equal(growth,true); reads++
        await new Promise((resolve,reject)=>{unblock={resolve,reject}})
        timing('entradas');timing('sessoes');timing('indicadores')
        return {cutoff,days:[{day:'2026-12-06',first:reads}]}
      }},
    },
  })
  const {GET}=load(routeFile)
  return {
    get:(pref='previous-or-fresh')=>GET({url:'https://test.invalid/api/admin/fluxo-pais?view=growth',headers:new Headers({'X-Growth-Read':pref})}),
    identity:(id,email,session)=>{user=id?{id,email}:null;token=session},
    tick:ms=>{time+=ms}, now:()=>time, reads:()=>reads,
    done:()=>unblock.resolve(), fail:()=>unblock.reject(Error('offline')),
  }
}
const next=()=>new Promise(resolve=>setImmediate(resolve))
async function seed(s) {
  const pending=s.get();await next()
  assert.equal(s.reads(),1,'A primeira visita aguarda a consulta real')
  s.tick(9_300);s.done()
  const result=await pending
  assert.equal(result.headers['Cache-Control'],'private, no-store')
  assert.match(result.headers['Server-Timing'],/indicadores;dur=/)
  assert.ok(!result.body.previous)
  return result.body.cutoff
}
async function run(mutate){
  const s=server(mutate),initial=await seed(s)
  const warm=await s.get()
  assert.equal(s.reads(),1);assert.ok(!warm.body.previous)
  s.tick(6*60_000)
  const result=s.get();await next()
  assert.equal(s.reads(),1,'A recarga da mesma sessão pode mostrar a leitura confirmada antes da consulta fria')
  const old=await result
  assert.deepEqual([old.body.previous,old.body.cutoff],[true,initial])
  assert.equal(old.headers['Cache-Control'],'private, no-store')
  const refresh=s.get('fresh');await next()
  assert.equal(s.reads(),2);s.fail();assert.equal((await refresh).status,503)
  const retry=s.get('fresh');await next();s.done();assert.equal((await retry).body.previous,undefined)
  s.tick(6*60_000);s.identity('b','admin','session-A')
  const other=s.get(); await next()
  assert.equal(s.reads(),4,'Outro titular não recebe a leitura anterior');s.done();assert.ok(!(await other).body.previous)
  s.tick(6*60_000);s.identity('b','admin','session-B')
  const relog=s.get();await next()
  assert.equal(s.reads(),5,'Outra sessão do mesmo titular não recebe a leitura anterior');s.done();await relog
  for (const id of ['external',null]){s.identity(id,'not-admin',null);assert.equal((await s.get()).status,403)}
  s.identity('b','admin','session-B');s.tick(31*60_000)
  const expired=s.get();await next()
  assert.equal(s.reads(),6,'Expiração de 30 minutos');s.done();await expired
  // At midnight in Brasília "today" and "yesterday" refer to a new day.
  s.tick(Date.parse('2026-12-07T02:58:00Z')-s.now())
  const evening=s.get();await next();s.done();await evening
  s.tick(7*60_000)
  const morning=s.get();await next()
  assert.equal(s.reads(),8,'Não reaproveitar o dia anterior em Brasília');s.done();await morning
}
await run()
for (const [from,to,reason] of [
  ['lastGrowth?.scope === scope','lastGrowth !== undefined','Outro titular'],
  ['.update(token)',".update('same')",'Outra sessão'],
  ['age >= freshnessMs','false && age >= freshnessMs','recarga da mesma sessão'],
]) {
  let applied=false
  await assert.rejects(run(src=>{assert.ok(src.includes(from));applied=true;return src.replace(from,to)}),new RegExp(reason))
  assert.ok(applied)
}
console.log('PASS · fria, quente, anterior datada, falha, recuperação, troca de titular e sessão, autorização, expiração, virada de dia e três mutantes')

