// Real handlers, collectors, sampling and normalization. Only in-memory storage and synthetic images.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const env = { CRON_SECRET:'fixture', NEXT_PUBLIC_SUPABASE_URL:'local', SUPABASE_SERVICE_ROLE_KEY:'fixture',
  FAL_KEY:'fixture', OPENAI_API_KEY:'fixture' }
const globals = { setTimeout:()=>1, clearTimeout:()=>{}, AbortController }
const cron = JSON.parse(readFileSync('vercel.json','utf8')).crons
const seen = []
const handlers = createOfflineLoader({env,globals,mocks:{
  'next/server':{NextResponse:{json:(o,init)=>({...o,status:init?.status})}},
  '@supabase/supabase-js':{createClient:()=>({})},
  '@/lib/supabase/readAll':{}, '@/lib/lifecycle/freshFetch':{}, '@/lib/supplier/notify':{},
  '@/lib/qualityRadar':{}, '@/lib/admin/fastCoherence':{listFastCoherence:async()=>[]},
  '@/lib/regua95/coletar':{REGUA95_JANELA_HORAS:168,resumoRegua95:()=>'',
    julgarPendentesRegua:async(_db,options)=>{seen.push([options.scope,options.maxJudge]);return {julgadas:[]}}}
}})
for (const path of ['/api/cron/regua-95','/api/cron/quality-radar']){
  assert.ok(cron.find(c=>c.path===path))
  const route = handlers('app'+path+'/route.ts')
  const req=qs=>({headers:{get:()=> 'Bearer fixture'}, nextUrl:new URL('https://offline.invalid'+path+qs)})
  if(path.endsWith('95')) assert.equal((await route.GET({...req(''),headers:{get:()=>null}})).status,401)
  for(const q of (path.endsWith('95')?['','?max=0','?max=','?max=bad','?max=-5','?max=999','?max=1']:[''])){
    assert.equal((await route.GET(req(q))).ok,true)
  }
}
assert.deepEqual(seen, [2,0,0,0,0,12,1].map(v=>['films',v]).concat([['others',2]]))

const load=createOfflineLoader({env,globals,evaluationTimeoutMs:20000})
const {openFilmFrames,sealFilmFrames,HANDOFF_MS}=load('lib/regua95/filmFrameHandoff.ts')
const {julgarEGravarNotaAuto}=load('lib/regua95/notaRevisor.ts')
const {julgarPendentesRegua}=load('lib/regua95/coletar.ts')
const {buildCoherenceV2Messages,normalizeReadingV2}=load('lib/regua95/coherenceV2.ts')
const now=Date.now()
const makeImages=n=>Array.from({length:n},(_,i)=>({url:'https://v3.fal.media/files/fixture/a'+i+'.jpg',file_size:54000}))
const target={key:'sample',user_id:'principal',render_id:'render'}
const packet=sealFilmFrames(target,makeImages(15),now)
assert.ok(packet && !packet.includes('fal.media'))
assert.equal(openFilmFrames(target,packet,now).length,8)
assert.equal(openFilmFrames(target,packet,now+HANDOFF_MS),null)
assert.equal(openFilmFrames(target,packet,now-1),null)
assert.equal(openFilmFrames(target,'q'+packet,now),null)
for(const key of Object.keys(target)) assert.equal(openFilmFrames({...target,[key]:'another'},packet,now),null)
for(const url of ['https://example.invalid/files/a.jpg','https://fal.media/files/a.jpg?token=private','http://fal.media/files/a','https://fal.media.evil.invalid/files/a','https://fal.media/files/../private']){
  assert.equal(sealFilmFrames(target,[...makeImages(7),{url}]),null)
}
assert.equal(sealFilmFrames(target,[...makeImages(7),...makeImages(2)]),null)
assert.equal(createOfflineLoader()('lib/regua95/filmFrameHandoff.ts').sealFilmFrames(target,makeImages(15)),null)
assert.equal(normalizeReadingV2({idea_fidelity:95,narration_vs_scenes:80,problems:['Cena incorreta'],summary:'x',worst_scene:null},true,[1]).score,null)
assert.match(JSON.stringify(buildCoherenceV2Messages({idea:'a',narration:'a',ideaSource:'roteiro',scenes:[{scene:1,spoken:'a',prompt:'a'}]})),/actual integer Scene IDs/)

const db={events:[],videos:[],clips:[]}
const admin={from:table=>{
  let rows=db[table]??[],projection=''
  const q={
    select:s=>{projection=s;return q},
    insert:async entry=>{assert.equal(table,'events');db.events.push({...entry,created_at:new Date().toISOString()});return {error:null}},
    eq(k,v){rows=rows.filter(row=>row[k]===v);return q},
    in(k,v){rows=rows.filter(row=>v.includes(row[k]));return q},
    gte(k,v){rows=rows.filter(row=>row[k]>=v);return q},
    order(){return q},limit(){return q},
    then(ok){return ok({data:rows.map(row=>projection.includes('packet:metadata->>film_frames_v1')?
      {...row,packet:row.metadata.film_frames_v1,version:row.metadata.version,defects:row.metadata.defeitos,count:row.metadata.frames}:row),error:null})}
  }
  return q
}}
const readAll=async build=>await build()
const film=(id,s)=>({id,user_id:'owner-'+id,render_id:'render-'+id,duration:s,quality_mode:'cinematic_ai',
  created_at:new Date(now-s*1000).toISOString(),status:'completed',video_url:'https://storage.invalid/'+id})
const seconds=[15,30,35,45,60]
let primary=0,vision=0,bad=0
for(const s of seconds){
  const row=film('movie'+s,s)
  db.videos.push(row)
  const e={key:row.id,product:'filme',render_id:row.render_id,user_id:row.user_id,video_url:'https://compose.invalid/'+s,
    seconds:s,delivered_at:row.created_at,notaAuto:{pedido:'fixture',plano:{segundos:s,momentos:[{m:1,inicio:0,fim:s}]}}}
  const result=await julgarEGravarNotaAuto(admin,{modo:'sombra',entrega:e,base:{product:'filme',video_id:e.key},route:'/api/compose/status',
    juiz:async({shadow})=>{assert.equal(shadow,true);return {nota:9,defeitos:[],resumo:'ok',model:'offline',usd:0,version:'test'}},
    fetchImpl:async()=>{primary++;return {ok:true,json:async()=>({images:makeImages(s)})}}})
  assert.equal(result.nota,9)
  const saved=db.events.find(x=>x.name==='nota_auto' && x.session_id===row.id)
  if (s===15) Object.assign(saved.metadata, {version:'nota_auto_v3_regua19',frames:9,defeitos:[
    {origem:'visao',gravidade:'grave',categoria:'PERSONAGEM_TROCOU',quadros:[0,3,4,6],evidencia:'A criatura virou uma pessoa.'}
  ]})
  if (s===35) Object.assign(saved.metadata,{version:'nota_auto_v3_regua19',frames:makeImages(s).length,defeitos:[
    {origem:'visao',gravidade:'grave',categoria:'PESSOA_FALTANDO',quadros:[2,3],evidencia:'Missing role in sample.'}
  ]})
  assert.ok(saved.metadata.film_frames_v1 && !JSON.stringify(saved).includes('fal.media'))
}
db.videos.push(film('waiting',85),film('other-owner',80),{...film('clip',8),quality_mode:'clip'})
db.events.push({...db.events.find(x=>x.name==='nota_auto'),session_id:'other-owner',user_id:'owner-other-owner'})
const run=(scope='films',maxJudge=2)=>julgarPendentesRegua(admin,{scope,maxJudge,fetchImpl:async(url,init)=>{
  if(!url.startsWith('https://api.openai.com/')){bad++;throw Error('Unexpected provider')}
  vision++
  const body=JSON.parse(init.body)
  const images=body.messages.flatMap(m=>Array.isArray(m.content)?m.content:[]).filter(m=>m.type==='image_url')
  assert.equal(images.length,8)
  assert.ok(images[0].image_url.url.endsWith('/a0.jpg'))
  const frames=images.map((_,k)=>({i:k+1,subject:'fox',score:100,issues:[],note:''}))
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({frames,identity_consistent:true,identity_changes:[],caption_present:false,summary:'ok'})}}]})}
}},readAll)
assert.equal((await run('others',0)).candidatas,1)
assert.equal((await run('films',0)).julgadas.length,0)
assert.equal(vision,0)
const a=await run()
assert.equal(a.candidatas,7)
assert.equal(a.semAmostra,2)
assert.equal(a.julgadas.length,2)
assert.ok(a.julgadas.every(j=>j.frame_via==='nota_auto' && j.pixel===100))
assert.deepEqual(a.julgadas.map(j=>j.key).sort().join(','),'movie45,movie60')
assert.equal((await run()).julgadas.length,2)
assert.equal((await run()).julgadas.length,1)
const final=await run()
assert.equal(final.julgadas.length,0)
assert.equal(final.pendentes,2)
assert.equal(vision,10)
assert.equal(primary,5)
assert.equal(bad,0)
const saved=db.events.filter(x=>x.name==='pixel_score')
assert.equal(saved.length,5)
assert.ok(saved.every(x=>x.metadata.usd_frames===0 && x.metadata.frame_via==='nota_auto'))
assert.equal(new Set(saved.map(x=>x.session_id)).size,5)
// Same video, same authenticated packet. A high score on the complementary
// pass cannot silently clear a severe identity change found in the first one.
const {crossCheckStory}=load('lib/regua95/storyReview.ts')
const {readJudgeEvidence}=load('lib/admin/qualityEvidence.ts')
const swap={origem:'visao',gravidade:'grave',categoria:'PERSONAGEM_TROCOU',quadros:[0,3,4,6],evidencia:'A criatura virou uma pessoa.'}
const missed={...swap,categoria:'CENA_FORA_DO_PEDIDO',quadros:[6]}
const primaryFlags={version:'nota_auto_v3_regua19',count:9,defects:[swap,missed]}
const clean={identity_consistent:true,story_review:{version:'story_v1',passes:['action','cast'],conflicts:[]}}
assert.equal(crossCheckStory(primaryFlags,clean).status,'conflict')
assert.equal(crossCheckStory(primaryFlags,{...clean,identity_consistent:null}).status,'needs_review')
assert.equal(crossCheckStory(primaryFlags,{identity_consistent:false, story_review:{conflicts:[{kind:'action'}]}}).status,'both_flagged')
for (const bad of [undefined,{...primaryFlags,count:null},{...primaryFlags,version:'old'},
  ...[[0],[1,1],[0,9],[-1,3],[0,0.7]].map(quadros=>({...primaryFlags,defects:[{...swap,quadros}]})),
  {...primaryFlags,defects:[{...swap,gravidade:'leve'}]}, {...primaryFlags,defects:[{...swap,origem:'codigo'}]}]) {
  assert.equal(crossCheckStory(bad,clean),null)
}
const flagged=saved.find(row=>row.session_id==='movie15').metadata
assert.equal(flagged.score,100)
assert.equal(flagged.story_crosscheck.status,'conflict')
assert.equal(flagged.scene_repair_preview.status,'review_only')
assert.equal(flagged.scene_repair_preview.reason,'disputed')
assert.equal(flagged.scene_repair_preview.targets.length,0)
assert.equal(saved.filter(r=>r.metadata.scene_repair_preview).length,2)
assert.equal(readJudgeEvidence(flagged,'pixel').state,'incomplete')
assert.ok(flagged.evidence_reasons.includes('story_review_disputed_cast'))
assert.ok(!JSON.stringify(flagged.story_crosscheck).includes('pessoa'))
assert.equal(saved.filter(r=>r.metadata.story_crosscheck).length,2)
const absence=saved.find(row=>row.session_id==='movie35').metadata
assert.equal(absence.score,100)
assert.equal(absence.story_crosscheck.status,'needs_review')
assert.deepEqual([...absence.story_crosscheck.primary_frames_zero_based.presence],[2,3])
assert.ok(absence.evidence_reasons.includes('story_review_disputed_presence'))
assert.equal(readJudgeEvidence(absence,'pixel').state,'incomplete')
assert.equal(absence.scene_repair_preview.status,'review_only')
assert.equal(absence.scene_repair_preview.targets.length,0)
assert.ok(!JSON.stringify(absence.story_crosscheck).includes('Missing role'))
assert.equal(db.events.find(x=>x.name==='nota_auto' && x.session_id==='movie35').metadata.nota,9)
const absent={...swap,categoria:'PESSOA_FALTANDO',quadros:[2,3]}
const withAbsence=(...defects)=>({...primaryFlags,defects:[absent,...defects]})
for (const identity_consistent of [true, false, null]) {
  const other={identity_consistent,story_review:{conflicts:[{kind:'cast'},{kind:'action'}]}}
  const dispute=crossCheckStory(withAbsence(missed,swap),other)
  assert.equal(dispute.status,'needs_review')
  assert.deepEqual([...dispute.unresolved],['presence'])
}
for (const override of [{quadros:[2]},{quadros:[1,1]},{quadros:[2,3,9]},{quadros:[-1,2]},{quadros:[1,2.1]},
  {quadros:['1',2]},{gravidade:'leve'},{origem:'codigo'},{evidencia:'  '},{categoria:'FINAL_FRACO'}]) {
  assert.equal(crossCheckStory({...primaryFlags,defects:[{...absent,...override}]},clean),null)
}
assert.deepEqual([...crossCheckStory(withAbsence({...absent,quadros:[3,4]}),clean).primary_frames_zero_based.presence],[2,3,4])
assert.equal(crossCheckStory({...primaryFlags,defects:[missed]},clean).status,'needs_review')
assert.equal(saved.filter(r=>r.metadata.story_crosscheck===undefined).length,3)
console.log('Queue OK. 5 durations, 5 simulated primary extractions, 0 new fal calls, 10 mocked vision reads. Replays, missing samples and owner isolation passed.')

// Invalid model JSON must not masquerade as a clean eight or prompt another paid read.
const {notasAutoFeitas}=load('lib/regua95/notaRevisor.ts')
const {shadowEvidence}=load('lib/regua95/juizRegua19.ts')
const {gastoDoDia}=load('lib/regua95/notaAutoFilme.ts')
const spent = await gastoDoDia(admin,readAll,'/fixture',now)
let reads=0
for (const [key,body,grade] of [['missing',{},null],['invalid',{defects:'none'},null],['clean',{defects:[]},8]]) {
  const alvo={pedido:'synthetic',plano:{segundos:15,momentos:[{m:1,inicio:0,fim:15}]}}
  const entrega={key,product:'filme',user_id:'fixture',render_id:'fixture-'+key,video_url:'https://example.invalid/'+key,
    seconds:15,delivered_at:new Date(now).toISOString(),notaAuto:alvo}
  const result=await julgarEGravarNotaAuto(admin,{modo:'sombra',entrega,base:{product:'filme'},route:'/fixture',versao:'fixture',
    juiz:async({shadow,plano,quadros})=>{
      assert.equal(shadow,true)
      reads++
      return {version:'fixture',model:'offline',nota:8,defeitos:[],resumo:'',usd:0.12,
        bruto:{private:'never saved'},calibration:{vision:shadowEvidence({plano,quadros},body,0)}}
    },
    fetchImpl:async()=>({ok:true,json:async()=>({images:makeImages(15)})})})
  assert.equal(result.nota,grade)
  assert.equal(result.painel,'pular')
  const rows=db.events.filter(x=>x.name==='nota_auto' && x.session_id===key)
  assert.equal(rows.length,1)
  const data=rows[0].metadata
  assert.equal(data.usd,0.12)
  assert.equal(data.score,grade)
  assert.equal(data.nota,grade)
  assert.ok(data.film_frames_v1 && !('bruto' in data))
  if (grade===null) assert.equal(data.falha,'nota_auto_visao_formato_invalido')
  assert.ok((await notasAutoFeitas(admin,[key],readAll,'/fixture',now+75*60000,'fixture')).has(key))
}
assert.equal(reads,3)
assert.ok(Math.abs(await gastoDoDia(admin,readAll,'/fixture',now)-spent-0.36)<1e-6)
console.log('PASS shadow malformed JSON, valid empty list, cost, no automatic retry')
