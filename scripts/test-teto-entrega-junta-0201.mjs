import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso } from './test-support/rota-do-filme-2412.mjs'
const require = createRequire(import.meta.url)
const { PGlite } = require(process.env.KINEO_PGLITE_PATH || '@electric-sql/pglite')
const pg = new PGlite()
const who = '11111111-1111-4111-8111-111111111111'
const sql = f => readFileSync('supabase/migrations/'+f+'.sql','utf8')
const query = async (q,p=[]) => (await pg.query(q,p)).rows
const val = async (q,p) => Object.values((await query(q,p))[0])[0]
const dia = new Date().toISOString().slice(0,10)
const file = 'lib/limiteCampanha3012.ts'
const logic = createOfflineLoader()(file)
const account = {userId:who,generationId:'film'}
const rows = []
const snap = async () => bancoFalso({
  events: (await query('select * from events')).map(e=>({...e,created_at:e.created_at.toISOString()})),
  kling4_trial_films: await query('select *, request_day::text as request_day from kling4_trial_films'),
}, {}, {id:who})
const rpc = async (name,p) => {
  assert.equal(name,'teto_envio_0201')
  return {data:await val('select teto_envio_0201($1,$2,$3,$4,$5,$6)',
    [p.p_job_id,p.p_user_id,p.p_versao??null,p.p_total??null,p.p_piso??0,p.p_motor??null])}
}
async function envio(etapa,mod=logic) {
  const db = await snap()
  db.rpc = rpc
  return mod.reservarEnvio0201({...account,db},etapa)
}
async function preparar(cheio) {
  await pg.exec('truncate events,kling4_trial_films,kling4_trial_days')
  await query("insert into kling4_trial_days values ($1,$2)",[dia,cheio?60000:2355])
  await query("insert into kling4_trial_films(user_id,job_id,request_day,country,reserved_milliusd) values ($1,'film',$2,'US',2355)",[who,dia])
  if(cheio) await query("insert into kling4_trial_films(user_id,job_id,request_day,country,reserved_milliusd) select $1,'other'||i,$2,'US',case when i=24 then 2399 else 2402 end from generate_series(1,24) i",[who,dia])
  for(const [i,fotos_milliusd] of [12,15,15].entries()) await query("insert into events(name,session_id,metadata) values ('custo_fotos_3112','film',$1)",[JSON.stringify({etapa:'inicio',request_id:'foto'+i,fotos_milliusd,pais_campanha:'US'})])
}
async function total(mod=logic) {
  const x = {job:'film',piso:0,total:0}
  await mod.cabemPerdas3112(await snap(),'US',dia,undefined,0,undefined,x)
  return x.total
}
const direto = async acao => assert.equal((await val("select motor_filme_0201('film',$1,'muse2',$2)",[who,acao])).code,'ok')
const acerto = async acao => assert.equal((await val("select settle_kling4_trial('film',$1,$2)",[who,acao])).code,'ok')
async function matriz() {
  for(const formato of ['9:16','16:9']) for(const [caso,esperado] of [
    ['Muse',1242],['Muse incerto + Gemini',2471],['Muse recusado + Gemini',1271],
    ['Gemini',1271],['Gemini + Vidu',3626],['Gemini + Kling',3626]
  ]) for(const cheio of [false,true]){
    await preparar(cheio)
    const posts=[]
    async function enviar(motor,etapa){
      if(!await envio(etapa))return false
      posts.push({motor,aspect_ratio:formato})
      return true
    }
    const muse=caso.startsWith('Muse')
    const passou=await enviar(muse?'Muse':'Gemini',muse?'muse2':'inicio')
    assert.equal(passou,!cheio)
    if(passou && caso==='Muse') await direto('entregar')
    else if(passou){
      if(caso.includes('recusado'))await direto('soltar')
      if(muse)assert.ok(await enviar('Gemini','inicio'))
      await pg.exec("update kling4_trial_films set engine_used='kling4',cost_milliusd=2355 where job_id='film'")
      if(caso.startsWith('Gemini +')){
        await acerto('reserve_race')
        const motor=caso.split(' + ')[1]
        assert.ok(await enviar(motor,motor.toLowerCase()))
        await acerto('both')
      }else await acerto('omni')
    }
    const contado=await total()
    assert.equal(contado,cheio?60042:esperado,caso)
    assert.equal(posts.length,cheio?0:caso.includes('+')?2:1)
    rows.push({formato,caso,teto:cheio?'cheio':'livre',USD:(contado/1000).toFixed(3),envios:posts.map(x=>x.motor).join(' + ')||'nenhum'})
  }
}
try {
  await pg.exec("create role anon; create role authenticated; create role service_role; create table events(id uuid primary key default gen_random_uuid(),user_id uuid,name text,session_id text,metadata jsonb,created_at timestamptz default now());"+
    sql('20261029011109_kling4_trial_daily_budget').split('create function public.reserve_kling4_trial')[0].split('begin;')[1]+
    'alter table kling4_trial_films add column released_at timestamptz;'+sql('20261117180000_kling4_trial_clip_longo').split('begin;')[1].split('drop function public.reserve_kling4_trial')[0]+
    sql('20261229210000_kling4_trial_settle')+sql('20270102090000_motor_filme_0201')+sql('20270102120000_teto_envio_0201'))
  await matriz()
  console.table(rows)
  await preparar(false)
  assert.ok(await envio('muse2'))
  await pg.exec("update kling4_trial_films set engine_used='kling4',cost_milliusd=2355")
  await acerto('omni')
  const mudar = (de,para)=>createOfflineLoader({source:(f,t)=>{
    if(f!==file)return t
    assert.ok(t.includes(de),de)
    return t.replace(de,para)
  }})(file)
  for(const [de,para] of [['+ adicional + motores','+ motores'],['fotos(f.job_id) + adicional','adicional'],['entregue ? 0 : f.settled_milliusd ??','entregue ? 0 :']])
    assert.notEqual(await total(mudar(de,para)),2471,de)
  // 57.529 + 1.229 + 1.200 + 42 = 60.000. A liquidação não libera outro Muse.
  await query("insert into kling4_trial_films(user_id,job_id,request_day,country,reserved_milliusd) select $1,'anterior'||i,$2,'US',case when i=24 then 2398 else 2397 end from generate_series(1,24) i",[who,dia])
  assert.equal(await total(),60000)
  assert.equal(await logic.cabemPerdas3112(await snap(),'US',dia,undefined,1200),false)
  await preparar(true)
  for(const etapa of ['inicio','muse2','reenvio','refilmagem','vidu','kling','kling_apos_vidu']) assert.equal(await envio(etapa),false,etapa)
  await preparar(false)
  const p={p_job_id:'film',p_user_id:who}
  const v=(await rpc('teto_envio_0201',p)).data
  assert.ok(await envio('refilmagem'))
  assert.equal((await rpc('teto_envio_0201',{...p,p_versao:v.versao,p_total:2397,p_piso:2355})).data.code,'mudou')
  assert.ok(await envio('reenvio'))
  assert.equal(await total(),2080+1229+42)
  console.log('PASS 24 casos, 3 mutantes, versão vencida e refilmagem')
}finally{await pg.close()}

import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { CURTA } from './test-support/filme-com-ficha-2712.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'

const script = CURTA.falas.map((t,i)=>['HOOK (0-4s)','MICRO REWARD 1','PAYOFF'][i]+
  ': [Pexels: '+CURTA.visuais[i]+'] '+t).join('\n\n')
const ar = fonteGit('9d90e5d00').fonte
const antes = fonteGit('8801f91e2').fonte
function publico(f,s) {
  return f==='lib/cinematic/nomeMotor0201.ts' ? s.replace("padrao: 'gemini'", "padrao: 'muse2'") : s
}
async function pedido(source,aspect,cheio){
  const posts=[]
  const r=await pedirFilme({source,script,idea:CURTA.ideia,email:'client@example.org',pais:'US',
    corpo:{aspect,voice_mode:'narrator',dialogue_or_ask:false},
    tabelas:{kling4_trial_films:cheio?[{job_id:'reserva',country:'US',reserved_milliusd:60000,request_day:dia,released_at:null}]:[],
      events:[12,15,15].map((fotos_milliusd,i)=>({name:'custo_fotos_3112',session_id:'reserva',created_at:dia,
        metadata:{request_id:'foto'+i,fotos_milliusd,pais_campanha:'US',etapa:'inicio'}}))},
    redeAntes:(url,init)=>{
      if(init.method==='POST' && /queue\.fal\.run\/(google\/gemini|meta\/muse|kling\/v4|fal-ai\/vidu)/.test(url))
        posts.push([new URL(url).pathname,init.body])
    }})
  console.log(aspect,cheio,r.status,r.json.reason,posts.map(x=>x[0]))
  return {posts,r}
}
for (const aspect of ['9:16','16:9']){
  const real=await pedido(ar,aspect,true)
  assert.equal(real.r.status,422)
  assert.equal(real.r.json.reason,aspect==='16:9'?'film_engine_unavailable':'free_films_full_today')
  assert.equal(real.posts.length,0)
  const antigo=await pedido((f,s)=>publico(f,antes(f,s)),aspect,true)
  assert.equal(antigo.posts.length,Number(aspect==='16:9'))
  const atual=await pedido(publico,aspect,true)
  assert.deepEqual(atual.posts,[])
  assert.equal(atual.r.json.reason,'free_films_full_today')
  assert.equal(atual.r.json.refunded,true)
  const cliente=await pedido(undefined,aspect,false)
  const base=await pedido(ar,aspect,false)
  assert.equal(cliente.posts.length,aspect==='16:9'?0:1)
  assert.deepEqual(cliente.posts,base.posts)
  assert.deepEqual([cliente.r.status,cliente.r.json.reason],[base.r.status,base.r.json.reason])
}
console.log('PASS rota, regressão 16:9, estorno e bytes do cliente contra 9d90e5d00')
