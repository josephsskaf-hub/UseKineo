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
for(const t of ['A forest','The night train','A ship at sea','Three dogs','A key','Mars','The fox','Paper boat','A kitten']){
 const paths=filmDirections(t)
 assert.equal(new Set(paths.map(x=>x.idea)).size,3)
 for(const {id,idea} of paths)assert.equal(matchDirection(id,idea),idea)
}
assert.equal(matchDirection('after','untrusted text'),null)
assert.equal(filmDirections('A paper boat at sea')[0].label,'One more coin')
assert.equal(filmDirections('A gold coin')[0].label,'The aftermath')
assert.equal(filmDirections('A raposa e o vaga-lume')[0].label,'The way back')
assert.equal(filmDirections('Un gato perdido')[1].label,'A loose thread')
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

// The free-form link is a separate continuation choice. It never opens a
// writer, carries the parent, and must not send the prompt to analytics.
const {loader: loadReact} = (await import('../docs/recreate-0911/test-recreate.cjs')).default
// The cards exist only with the film's own saved episodes; without them the block is absent.
const episodios = [2,3,4].map(n => ({ n, title:`Chapter ${n}`, seed:`Episode ${n}: Rae follows the light further along the shore.` }))
for (const surface of ['delivery','library']) {
  const events = []
  let busy = false
  const Directions = loadReact({
    '@/components/InterfaceLanguage':{useUiCopy:()=>s=>s},
    react:{useEffect(){},useState:()=>[undefined,()=>{}],useId:()=>'heading',useRef:()=>({current:null})},
    '@/lib/analytics':{trackClosedEvent:(name,props)=>events.push({name,props})},
    '@/lib/proximoEpisodioCliente':{
      useProximoEpisodioEmVoo:()=>busy ? parent : null,
      proximoEpisodioOcupado:()=>busy,
      abrirProximoEpisodio:()=>assert.fail('no writer for a custom continuation')
    }
  })('components/library/FilmDirections').default
  assert.equal(Directions({surface,videoId:parent,title:film.title,language:'pt',duration:35}), null)
  const link = () => Directions({surface,videoId:parent,title:film.title,language:'pt',duration:35,episodios})
    .props.children.find(child=>child?.props?.className==='kc-custom')
  // Signed targets outrank the measured video length for every editor link.
  const aspect = surface === 'library' ? '4:5' : '1:1'
  const row = Directions({ surface, videoId:parent, title:film.title, language:'en', duration:35, episodios,
    settings:{engine:'seedance',language:'es',seconds:60,look:'anime',aspect} }).props.children
  const links = [...row.find(el=>el?.props?.className==='kd-options').props.children,
    row.find(el=>el?.props?.className==='kc-custom')]
  assert.equal(links.length,4)
  for (const item of links) {
    const q = new URL(item.props.href,'https://example.test').searchParams
    assert.equal(filmeDeOrigemDoLink(q),parent)
    assert.deepEqual(['engine','duration','language','look','aspect'].map(k=>q.get(k)),['seedance','60','es','anime',aspect])
    assert.equal(q.has('autostart'),false)
  }
  const custom = link()
  const params = new URL(custom.props.href,'https://example.test').searchParams
  assert.equal(filmeDeOrigemDoLink(params),parent)
  assert.ok(params.get('prompt').includes(film.title))
  assert.ok(!params.has('autostart'))
  custom.props.onClick({preventDefault:()=>assert.fail('must open editor')})
  assert.deepEqual(events,[{name:'film_next_step_clicked',props:{
    video_id:parent,surface,suggestion:'continue',format:'film',variant:'custom'
  }}])
  busy = true
  let blocked = false
  link().props.onClick({preventDefault(){blocked=true}})
  assert.ok(blocked)
  assert.equal(events.length,1)
}
console.log('OK · own idea measured once on delivery and Library, no content, no charge, no double click while busy')
