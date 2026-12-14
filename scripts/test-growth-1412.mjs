import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { offlineModules } from './gpt24h-offline-support.mjs'
const parent='90000000-0000-4000-8000-000000000001'
const film={title:'The night train',script:'Cora finds the ticket. Mia waits by the red door.',topic:'The night train',duration:35,quality_mode:'cinematic_ai'}
let owner='alice',calls=0,got
const db={auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},from(){
 const filter={}
 return {select(){return this},eq(k,v){filter[k]=v;return this},async maybeSingle(){
  return {data:filter.id===parent && filter.user_id==='alice'?film:null}
 }}
}}
const load=createOfflineLoader({mocks:{
 'next/server':{NextResponse:{json:(data,{status=200}={})=>({data,status})}},
 '@/lib/supabase/server':{createClient:()=>db},'@/app/api/next-episode/route':{POST:()=>{calls++;throw Error('writer')}},
 '@/lib/fichaDoEpisodio':{lerFichaDoFilme:()=>({aplicada:{formato:'story',fichas:['Cora the capybara','Mia the squirrel']},auditoria:{}})},
 '@/lib/analytics':{trackEvent:()=>{}},react:{},'@/lib/offers/continuationEpisodeChoice':{forgetEpisodeChoice:()=>{}}
},globals:{AbortSignal,fetch:async(path,init)=>{
 assert.equal(path,'/api/next-episode/studio')
 const request=JSON.parse(init.body)
 const response=await post({json:async()=>request})
 got=response
 return {ok:response.status===200,json:()=>response.data}
}}})
const {POST:post}=load('@/app/api/next-episode/studio/route')
const {filmDirections,matchDirection,directedIdea}=load('@/lib/growth/filmDirections')
const {abrirProximoEpisodio}=load('@/lib/proximoEpisodioCliente')
const {filmeDeOrigemDoLink}=load('@/lib/proximoEpisodioLink')
for(const t of ['A forest','The night train','A ship at sea','Three dogs','A key','Mars']){
 const paths=filmDirections(t)
 assert.equal(new Set(paths.map(x=>x.idea)).size,3)
 for(const {id,idea} of paths)assert.equal(matchDirection(id,idea),idea)
}
assert.equal(matchDirection('after','untrusted text'),null)
assert.ok(directedIdea('a'.repeat(1500),'abc','x'.repeat(260)).length<=1500)
for(const [duration,language] of [[15,'en'],[35,'pt'],[60,'es']]){
 for(const {id,idea} of filmDirections(film.title)){
  let target
  await abrirProximoEpisodio({videoId:parent,engine:'seedance',durationSeconds:duration,durationIsTarget:true,language,
    surface:'done_screen_top',direction:id,directionIdea:idea,fallbackHref:'/bad',navegar:h=>{target=h}})
  assert.equal(got.status,200)
  const url=new URL(target,'https://example.test')
  assert.equal(url.pathname,'/studio')
  const q=url.searchParams
  assert.equal(filmeDeOrigemDoLink(q),parent)
  for(const [k,v] of Object.entries({language,duration:String(duration),engine:'seedance'}))assert.equal(q.get(k),v)
  for(const part of ['Cora the capybara','Mia the squirrel','red door',idea]) assert.ok(q.get('prompt').includes(part),part)
  assert.ok(!q.has('autostart'))
 }
}
assert.equal(calls,0)
for(const [id,status] of [['other',404],['',401]]){
 owner=id
 assert.equal((await post({json:async()=>({fromVideoId:parent})})).status,status)
}
let count=0
const storage=new Map()
const loadUI=offlineModules({globals:{window:{location:{search:'?intent_campaign=public_video_remake&utm_content='+parent}},
 sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 fetch:async()=>({ok:++count>1,json:async()=>({counted:true})})},replacements:{
 'components/RemixSignupArrival.tsx':(await import('node:fs')).readFileSync('components/RemixSignupArrival.tsx','utf8').replace("import { useEffect } from 'react'","const useEffect = fn => fn()")
}})
const arrival=loadUI('components/RemixSignupArrival.tsx').default
for(let i=0;i<3;i++){arrival();await new Promise(r=>setImmediate(r))}
assert.equal(count,2,'visitor 401 then signup and reload')
console.log('OK · 9 draft handoffs, original cast, ending, owner guard, no writer, visitor → signup → reload')
