import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const read = f => fs.readFileSync(f,'utf8')
assert.match(read('lib/qualityRefunds2712.ts'), /export const QUALITY_REFUNDS_2712: boolean = false/)
const cron = '/api/cron/quality-refunds'
const path = '/api/quality-refunds'
const admin = '/api/admin/quality-refunds'
const scheduled = JSON.parse(read('vercel.json')).crons.filter(x=>x.path === cron)
assert.deepEqual(scheduled,[{path:cron, schedule:'37 * * * *'}])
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
        if(table==='quality_control_2712') return {eq:()=>({single:()=>({data:{paused:false,enabled_at:'yes',last_limit_day:null}})})}
        assert.equal(fields,'video_id,credits')
        return {eq(col,owner){
          assert.equal(col,'user_id');assert.equal(owner,user.id)
          return {order:()=>({order:()=>({data:[{video_id:'myFilm',credits:16,private:'no'}],error:broken})})}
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
    '@/lib/qualityRefunds2712':{QUALITY_REFUNDS_2712:enabled},
  }
  const js=ts.transpileModule(read('app'+url+'/route.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  new Function('exports','require','process',js)(mod,k=>{assert.ok(k in mocks,k);return mocks[k]}, {env:{CRON_SECRET:secret}})
  return async headers=>{
    const response=await mod.GET({headers:new Headers(headers)})
    assert.equal(response.headers['Cache-Control'],'private, no-store')
    return response
  }
}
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
adminOk=true
assert.deepEqual((await endpoint(admin,true)()).data,{waiting:false,returned:5,paused:false})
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
