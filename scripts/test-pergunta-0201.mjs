// Offline. The browser half shares the real wait harness with test-espera-e-volta-0201.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const read=p=>readFileSync(p,'utf8').replaceAll('\r','')
const endpoint='app/api/entry-survey/route.ts', report='app/api/admin/perguntas-ia/route.ts'
const server='lib/growth/perguntaServer0201.ts', shared='lib/growth/pergunta0201.ts'
const actor='person'
async function exercise(change) {
  const rows=[],logs=[]
  let user={id:actor,email:'person'},adminReads=0
  const db={from(table) {
    assert.equal(table,'events')
    let found=rows.slice()
    const field=(r,k)=>k.startsWith('metadata->>')?r.metadata?.[k.split('>>')[1]]:r[k]
    return {
      select(){return this},
      eq(k,v){found=found.filter(r=>String(field(r,k))===String(v));return this},
      in(k,values){found=found.filter(r=>values.includes(field(r,k)));return this},
      not(k){found=found.filter(r=>field(r,k)!=null);return this},
      order(k,opts){if(opts?.ascending===false)found.reverse();return this},
      limit(n){found=found.slice(0,n);return this},
      maybeSingle(){const r=found[0];return {data:r&&{...r,...r.metadata}}},
      gte(k,v){found=found.filter(r=>r[k]>=v);return this},
      range(a,b){return {data:found.slice(a,b+1)}},
      then(fn){fn({data:found})},
      insert(row){
        if(rows.some(x=>x.id===row.id))return {error:{code:'23505'}}
        rows.push({...row,created_at:new Date().toISOString()})
        return {}
      }
    }
  }}
  const mocks={
    '@/lib/freeRedo/core':{uuidFrom:s=>s},
    '@/lib/internalAccounts':{isInternalEmail:()=>false,contaDaCasaExata:()=>false},
    '@/lib/freeFilmPolicy':{paisDoRequest:()=> 'BR'},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user}})}})},
    '@/app/api/admin/_shared/db':{serviceClient:()=>{adminReads++;return db},isAdminEmail:e=>e==='admin'},
  }
  const load=createOfflineLoader({mocks,env:{SUPABASE_SERVICE_ROLE_KEY:'fixture-only'},globals:{Response,
    console:{error:(...v)=>logs.push(v),warn:(...v)=>logs.push(v),log:(...v)=>logs.push(v)}},
    source:(p,s)=>change && change[0]===p?s.replace(change[1],change[2]):s})
  const api=load(endpoint), panel=load(report)
  const {fontes0201,cleanQuestion}=load(shared)
  const catalog=load('lib/ui/pergunta0201.ts').questionCopy
  assert.deepEqual(Object.keys(catalog),Object.keys(JSON.parse(read('lib/ui/espera3112.json'))))
  for(const copy of Object.values(catalog))assert.equal(new Set([...copy.home,...copy.text,...copy.cartoon]).size,9)
  assert.deepEqual([...fontes0201],[...catalog.en.choices])
  assert.equal(cleanQuestion('x'.repeat(160)).length,160)
  assert.equal(cleanQuestion('x'.repeat(161)),'')
  const post=async data=>api.POST(new Request('https://example.test/api/entry-survey',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({actor,...data})}))
  const state=async()=> (await api.GET()).json()
  assert.equal((await panel.GET()).status,403)
  assert.equal(adminReads,0)
  user=null
  assert.equal((await state()).step,'done')
  user={id:actor,email:'person'}
  rows.push({name:'entry_survey_answered',user_id:actor,metadata:{question:'role',answer:'Creator'}})
  assert.equal((await state()).step,'source')
  assert.equal((await post({actor:'other',step:'source',answer:'Google'})).status,403)
  await post({step:'ask',answer:'Google'})
  assert.equal(rows.length,1)
  for (const [page,expected] of [['/','home'],['/text-to-video?foo=bar','text'],['/cartoon','cartoon']]){
    rows.push({name:'auth_callback_completed',user_id:actor,metadata:{signup_landing_path:page}})
    assert.equal((await state()).landing,expected)
    rows.pop()
  }
  rows.push({name:'auth_callback_completed',user_id:actor,metadata:{signup_landing_path:'/text-to-video?foo=bar'}})
  const source={step:'source',answer:fontes0201[0]}
  await post(source)
  assert.equal((await state()).step,'ask')
  const ask={step:'ask',answer:'Turn my story into a film test@example.com +55 (11) 99999-9999 and 555-1234'}
  const sent=await post(ask)
  assert.equal(sent.status,200)
  assert.doesNotMatch(JSON.stringify([rows,await sent.json(),logs]),/my story|example.com|99999/)
  await post(ask)
  assert.equal(rows.length,4)
  assert.equal((await state()).step,'done')
  rows.push({name:'checkout_started',user_id:'different',created_at:new Date().toISOString()})
  rows.push({name:'video_ready_viewed',user_id:actor,created_at:new Date().toISOString()})
  user={id:'boss',email:'admin'}
  const answers=async()=> (await (await panel.GET()).json()).rows
  const [row]=await answers()
  assert.equal(row?.text,'Turn my story into a film [email] [number] and [number]')
  assert.equal(row.country,'BR')
  assert.equal(row.page,'/text-to-video')
  assert.equal(row.seen,true)
  assert.equal(row.checkout,false)
  rows.push({name:'checkout_started',user_id:actor,created_at:new Date().toISOString()})
  assert.ok((await answers())[0].checkout)
  user={id:actor,email:'person'}
  rows.splice(0)
  await post(source)
  await post({step:'ask',skip:true})
  assert.equal((await state()).step,'done')
  user.email='admin'
  assert.deepEqual(await answers(),[])
  for(const data of [{step:'source',skip:true},{step:'source',answer:'Google'}]){
    rows.splice(0)
    await post(data)
    assert.equal((await state()).step,'done')
  }
  rows.splice(0)
  const s=load(server)
  const first=await s.surveyState(db,actor)
  await s.saveSurvey(db,actor,first,source,'BR',false)
  await s.saveSurvey(db,actor,first,{...source,answer:'Google'},'BR',false)
  assert.equal(rows.length,1)
  rows.splice(0)
  for(let i=0;i<31;i++)await s.saveSurvey(db,actor+i,{step:'ask'},ask,'BR',false)
  assert.equal((await answers()).length,30)
}
await exercise()
for(const change of [
  [report,'!isAdminEmail(user.email)','false'],[report,'.limit(30)','.limit(31)'],
  [server,'seal(actor, answer)','answer'],[shared,'limpaTextoLivre(line, 160)','raw'],
  [server,"state.step !== body.step","false"],[server,"+ actor),","+ actor + answer),"],
  [endpoint,'body?.actor !== user.id','false'],[shared,'raw.length > 160','raw.length > 180'],
  [report,"if (seen.includes(e.name))","if (false)"],
]){
  assert.ok(read(change[0]).includes(change[1]),change[1])
  await assert.rejects(exercise(change),assert.AssertionError,change[1])
}
console.log('Survey & admin server OK, 9 mutants rejected')
