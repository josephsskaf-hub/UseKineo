import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const read = f => fs.readFileSync(f,'utf8')
const settings = {}
const code = ts.transpileModule(read('lib/qualityRefunds2712.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
new Function('exports',code)(settings)
assert.equal(settings.QUALITY_REFUNDS_2712,true)
let paused = false, missing = false, receiptReads = 0
const cron = '/api/cron/quality-refunds'
const path = '/api/quality-refunds'
const admin = '/api/admin/quality-refunds'
const scheduled = JSON.parse(read('vercel.json')).crons.filter(x=>x.path === cron)
assert.deepEqual(scheduled,[{path:cron, schedule:'37 * * * *'}])
let enabledAt = '2024-01-01T00:00:00Z'
const eventSource = read('app/api/events/route.ts')
const list = eventSource.split('const SERVER_ONLY_EVENTS = new Set([')[1].split('])')[0]
for (const name of ['film_quality_refund_2712','film_quality_limit_2712']) assert.ok(list.includes("'" + name + "'"))
assert.match(eventSource, /if \(SERVER_ONLY_EVENTS\.has\(name\)\) \{\s*return NextResponse\.json\(\{ ok: true, ignored: true, stored: false \}\)/)
let calls=0, authCalls=0, serviceCalls=0, adminOk=false, broken=false
let user = { id:'owner',email:'owner@example.invalid' }
let row = { enabled:true,returned:5,waiting:true }
const db = {
  rpc: async (...args)=>{ calls++; assert.deepEqual(args,['return_quality_2712']);return {data:row,error:broken} },
  from(table){
    assert.ok(['quality_receipts_2712','quality_control_2712'].includes(table))
    return {
      select(fields, options){
        if (options?.head) return {eq(col,date){assert.equal(col,'local_day'); assert.match(date,/^\d{4}-\d\d-\d\d$/);return {count:5,error:null}}}
        if(table==='quality_control_2712') return {eq:()=>({single:()=>missing
          ? {data:null,error:{code:'42P01'}}
          : {data:{paused,enabled_at:enabledAt,last_limit_day:null}}})}
        receiptReads++
        assert.equal(fields,'video_id,credits')
        return {eq(col,owner){
          assert.equal(col,'user_id');assert.equal(owner,user.id)
          const selected = rows => ({order(by,a) {
            assert.deepEqual([by,a],['returned_at',{ascending:false}])
            return {order(key,b) {
              assert.deepEqual([key,b],['slot',{ascending:false}])
              return {limit(n){assert.equal(n,1);return {data:rows.slice(0,n),error:broken}}}
            }}
          }})
          return {
            eq(field,id) {
              assert.equal(field,'video_id')
              return selected(id===oldFilm ? [{video_id:oldFilm,credits:3,private:'no'}] : [])
            },
            gte(field,start) {
              assert.equal(field,'returned_at')
              return {lte(endField,end) {
                assert.equal(endField,'returned_at')
                assert.ok(Math.abs(Date.parse(end)-Date.now())<2000)
                assert.equal(Date.parse(end)-Date.parse(start),14*86400000)
                return selected(history.filter(r=>r.at>=Date.parse(start)&&r.at<=Date.parse(end)))
              }}
            }
          }
        }}
      }
    }
  }
}
function endpoint(url, enabled, secret='testing') {
  const mod={};const mocks = {
    'next/server':{NextResponse:{json:(data,init)=>({data,...init})}},
    '@/app/api/admin/_shared/db':{serviceClient:()=>{serviceCalls++;return db},isAdminEmail:()=>adminOk},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:()=>{authCalls++;return {data:{user}}}}})},
    '@/lib/qualityRefunds2712':{...settings, QUALITY_REFUNDS_2712:enabled},
  }
  const js=ts.transpileModule(read('app'+url+'/route.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  new Function('exports','require','process',js)(mod,k=>{assert.ok(k in mocks,k);return mocks[k]}, {env:{CRON_SECRET:secret}})
  return async headers=>{
    const response=await mod.GET({headers:new Headers(headers)})
    assert.equal(response.headers['Cache-Control'],'private, no-store')
    return response
  }
}
const oldFilm = '11111111-bbbb-4888-8999-333333333333'
const history = [
  {video_id:oldFilm,credits:3,at:Date.now()-15*86400000},
  {video_id:'future',credits:5,at:Date.now()+86400000},
  {video_id:'myFilm',credits:16,private:'no',at:Date.now()-13*86400000},
]
const ok={authorization:'Bearer testing'}, mine={'X-Kineo-Owner':'owner'}
assert.equal((await endpoint(cron,true,'')(ok)).status,401)
assert.equal((await endpoint(cron,true)({})).status,401)
assert.equal((await endpoint(cron,true)({authorization:'Bearer other'})).status,401)
assert.equal((await endpoint(cron,false)(ok)).data.enabled,false)
assert.deepEqual((await endpoint(path,false)(mine)).data.refunds,[])
assert.equal((await endpoint(admin,false)()).status,404)
assert.equal(serviceCalls+authCalls+calls,0)
assert.equal((await endpoint(path,true)({'X-Kineo-Owner':'other'})).status,403)
assert.equal((await endpoint(path,true)({})).status,403)
assert.equal((await endpoint(admin,true)()).status,403)
assert.equal(serviceCalls,0)
assert.deepEqual((await endpoint(path,true)(mine)).data,{refunds:[{videoId:'myFilm',credits:16}]})
history.pop()
assert.deepEqual((await endpoint(path,true)(mine)).data,{refunds:[]})
assert.deepEqual((await endpoint(path,true)({...mine,'X-Kineo-Film':oldFilm})).data,{refunds:[{videoId:oldFilm,credits:3}]})
assert.deepEqual((await endpoint(path,true)({...mine,'X-Kineo-Film':oldFilm.replace('111','222')})).data,{refunds:[]})
assert.equal((await endpoint(path,true)({...mine,'X-Kineo-Film':'invalido'})).status,400)
adminOk=true
assert.deepEqual((await endpoint(admin,true)()).data,{waiting:false,returned:5,paused:false})
const since = enabledAt, reads = receiptReads
for ([paused,enabledAt] of [[true,since],[false,null],[false,'bad'],[false,new Date(Date.now()+86400000).toISOString()]]) {
  assert.equal((await endpoint(admin,true)()).data.paused,true)
  assert.deepEqual((await endpoint(cron,true)(ok)).data,{enabled:false,returned:0,waiting:false})
  for (const h of [mine,{...mine,'X-Kineo-Film':oldFilm}]) {
    assert.deepEqual((await endpoint(path,true)(h)).data,{refunds:[]})
  }
}
missing=true
enabledAt=since
assert.equal((await endpoint(admin,true)()).status,503)
assert.equal((await endpoint(cron,true)(ok)).status,503)
const absent = await endpoint(path,true)(mine)
assert.deepEqual([absent.status,absent.data],[503,{refunds:[]}])
assert.equal(receiptReads, reads)
assert.equal(calls,0)
missing=false
user=null
assert.equal((await endpoint(path,true)(mine)).status,401)
assert.equal(calls,0)
assert.deepEqual((await endpoint(cron,true)(ok)).data,row)
assert.equal(calls,1)
row={...row,returned:6}
assert.equal((await endpoint(cron,true)(ok)).status,503)
broken=true
assert.equal((await endpoint(cron,true)(ok)).status,503)
assert.equal(calls,3)
console.log('OK · desligada, autorização do cron, troca de titular, painel, falha e limite')
