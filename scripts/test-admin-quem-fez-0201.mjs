// Somente linhas inventadas. Os mutantes rodam em série, sem escrever na árvore.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRequire } from 'node:module'
const { PGlite } = createRequire(import.meta.url)('@electric-sql/pglite')
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const dominio = 'lib/admin/painel/quemFez0201.ts', banco = 'lib/admin/painel/lerQuemFez0201.ts'
const tela = 'components/admin/painel/QuemFezFilme0201.tsx'
const agora = Date.parse('2027-01-02T16:00:00Z'), dia = 86400
const data = s => new Date(agora + s * 1000).toISOString()
const filme = (id, user_id, s, engine_used = 'muse2') => ({
  id, user_id, created_at: data(s), engine_used, render_id: id, title: 'O oceano', thumbnail_url: null,
  duration: 30, email: user_id + '@example.org', plan: 'free', pais: 'BR', video_credits: 3, has_paid: false,
  topic: 'TEXTO PRIVADO', quality_mode: 'cinematic_omni', video_url: 'url-' + id,
})
const ev = (name, s, metadata = {}, user_id = 'a', session_id = null) => ({ name, created_at: data(s), user_id, metadata, session_id })
const inicio = (id, s, u='a') => [ev('cinematic_submission_claim',s,{},u,id+'-s'),ev('compose_submission_claim',s+5,{render_id:id},u,id+'-s')]
const venda = { source:'stripe_webhook', stripe_livemode:true, checkout_mode:'subscription', stripe_payment_status:'paid',
  stripe_session_id:'s', stripe_subscription_id:'sub', amount_total:1200 }
const f = [filme('antigo','p',-8*dia), filme('v','a',-500), filme('x','a',-200,'omni'),
  filme('w','b',-2*dia,null), {...filme('casa','c',-30),email:'c@usekineo.com'}, filme('teste','z',-50)]
const e = [
  ...inicio('antigo',-8*dia-260,'p'),...inicio('v',-612),...inicio('x',-410),
  ev('render_wait_abandoned',-550),ev('video_ready_viewed',-498,{video_id:'v',attempt_id:'ok'}),
  ev('result_video_value_sampled',-495,{attempt_id:'ok'}),ev('video_downloaded',-490,{video_id:'v'}),
  ev('video_shared',-489,{video_id:'v'}),ev('pricing_view',-480),ev('checkout_started',-476),
  ev('payment_success',-475,venda),ev('video_downloaded',-195,{video_id:'v'}),
  ev('video_downloaded',-189,{video_id:'x'}),ev('film_reveal_played_5s',-178,{video_id:'x',is_bot:true}),
  ev('video_ready_viewed',-180,{video_id:'x'}),ev('payment_success',-170,{...venda,billing_reason:'subscription_cycle'}),
  ev('checkout_started',-168,{prefetch:true}),ev('visit_tab_hidden',-160),ev('visit_page_seen',-15,{},'b'),
  ev('video_downloaded',-19,{video_id:'v'},'b'),ev('payment_success',-18,{environment:'Sandbox'},'z'),
  ev('payment_success',-5,venda,'p'),ev('film_reveal_played_5s',1,{video_id:'x'}),
  ev('video_downloaded',-60,{video_id:'antigo'},'p'),
].reverse()
const puro = v => JSON.parse(JSON.stringify(v))
const mocks = { stripe:{__esModule:true,default:class{}},'@/lib/stripe':{stripe:{}},'../serverEvents':{writeServerEvent:async()=>{}},
  react:React, 'react/jsx-runtime':jsx,'next/link':({prefetch,...p})=>React.createElement('a',p),'next/image':()=>null,'./quemFez0201.css':{} }

const sql = fs.readFileSync('supabase/migrations/20270102060000_admin_quem_fez_0201.sql','utf8').replaceAll('\r','')
const pg = new PGlite()
const indices = fs.readFileSync('supabase/migrations/20261017110000_events_indices.sql','utf8')
  .split('\n').filter(l=>l.startsWith('create index')).join('\n').replaceAll('concurrently ','')
await pg.exec(`
  create role anon; create role authenticated; create role service_role;
  create table profiles(id uuid primary key,email text, plan text, has_paid boolean, video_credits int, last_country text, signup_country text);
  create table videos(id uuid primary key,user_id uuid,status text,created_at timestamptz,render_id text,title text,duration int,
    engine_used text,thumbnail_url text,video_url text,final_video_url text,topic text,script text);
  create table events(id uuid primary key default gen_random_uuid(),user_id uuid,name text,created_at timestamptz,session_id text,metadata jsonb);
  create table film_review_notes(link text primary key,produto text,fonte text,nota numeric);
  grant select on all tables in schema public to service_role;
  ${indices}
`)
await pg.exec(sql)
async function consultar() {
  await pg.exec('set role service_role')
  try {
    return (await pg.query('select public.admin_quem_fez_0201($1) as filmes',[data(0)])).rows[0].filmes
  } finally {await pg.exec('reset role')}
}

const ids = new Map()
function uid(id) {
  if (id==null) return null
  if (!ids.has(id)) ids.set(id,'00000000-0000-4000-8000-'+String(ids.size+1).padStart(12,'0'))
  return ids.get(id)
}
async function preparar(filmes, sinais, notas=[]) {
  await pg.exec('truncate events,profiles,videos,film_review_notes')
  const perfis = new Map(filmes.map(v=>[v.user_id,{...v,id:uid(v.user_id),signup_country:v.pais}]))
  const videos = filmes.map(v=>({status:'completed',...v,id:uid(v.id),user_id:uid(v.user_id)}))
  const eventos = sinais.map((e,i)=>{
    const m={...e.metadata, prompt:'TEXTO PRIVADO'}
    for (const k of ['video_id','source_video_id']) if(m[k])m[k]=uid(m[k])
    return {...e,id:uid('evento'+i),user_id:uid(e.user_id),metadata:m,
      session_id:e.name==='video_ready_email_watched'?uid(e.session_id):e.session_id}
  })
  for (const [tabela,linhas] of Object.entries({profiles:[...perfis.values()],videos,events:eventos,film_review_notes:notas})) {
    await pg.query('insert into public.'+tabela+' select * from jsonb_populate_recordset(null::public.'+tabela+',$1::jsonb)', [JSON.stringify(linhas)])
  }
}
const nota=(id,valor,produto='filme',fonte='gemini')=>({link:'url-'+id,nota:valor,produto,fonte})
async function base() {
  const {INTERNAL_EXACT_EMAILS,INTERNAL_LIKE_PATTERNS}=createOfflineLoader()('lib/internalAccounts.ts')
  const internos = [...INTERNAL_EXACT_EMAILS,...INTERNAL_LIKE_PATTERNS.map(p=>p.replaceAll('%','alias'))]
  await preparar([
    ...f,{...filme('falha','a',-10),status:'processing'},filme('futuro','a',1),filme('velho','a',-14*dia-1),
    filme('bot','auto',-30),filme('sandbox','sandbox',-40),
    ...internos.map((email,i)=>({...filme('i'+i,'i'+i,-30),email:' '+email.toUpperCase()+' '})),
  ],[...e,ev('video_ready_viewed',-15,{is_bot:true,video_id:'bot'},'auto'),
    ev('payment_success',-10,{...venda,stripe_livemode:false},'sandbox')],
    [nota('antigo',5),nota('v',9),nota('x',6,'filme','manual'),nota('w',4,'anuncio')])
}
async function permissoes() {
  const {rows:[r]}=await pg.query(`select provolatile,prosecdef,proconfig,prorettype::regtype::text as tipo,
    has_function_privilege('anon',oid,'execute') as anon,has_function_privilege('authenticated',oid,'execute') as conta,
    has_function_privilege('service_role',oid,'execute') as servico from pg_proc
    where oid='public.admin_quem_fez_0201(timestamptz)'::regprocedure`)
  assert.deepEqual([r.provolatile,r.prosecdef,r.tipo,r.anon,r.conta,r.servico],['s',false,'jsonb',false,false,true])
  assert.ok(r.proconfig.includes('search_path=""'))
}
function provar(linhas,source) {
  const {quemFez} = createOfflineLoader({mocks,source})(dominio)
  assert.equal(linhas.length,4)
  assert.doesNotMatch(JSON.stringify(linhas),/TEXTO PRIVADO|metadata|stripe_|url-|visit_page_seen|visit_tab_hidden/)
  const porId=id=>linhas.find(l=>l.id===uid(id))
  assert.equal(Date.parse(porId('v').pedido_em),Date.parse(data(-612)))
  assert.equal(porId('v').nota,9)
  for(const id of ['x','w','antigo']) assert.equal(porId(id).nota,null)
  assert.equal(Date.parse(porId('x').saida_em),Date.parse(data(-160)))
  assert.equal(Date.parse(porId('w').voltou_em),Date.parse(data(-15)))
  const q = quemFez(linhas,agora)
  assert.deepEqual(puro(q.atual),{filmes:3,espera:161,viram:1,baixaram:1,fizeram:1,abriram:1,pagaram:1})
  assert.equal(q.anterior.espera,260)
  assert.equal(q.anterior.pagaram,0)
  assert.equal(q.anterior.baixaram,0)
  assert.deepEqual(puro(q.lista.map(x=>x.id)),['x','v','w'].map(uid))
  const [x,v,w] = q.lista
  assert.equal(v.espera,112)
  assert.equal(v.saiuAntes,true)
  assert.equal(x.saiuAntes,false)
  assert.equal(w.espera,null)
  assert.equal(w.motor,'Motor não registrado')
  assert.deepEqual(puro(q.motores.map(m=>[m.motor,m.filmes,m.viram,m.pagaram,m.abriram])),[['Muse',1,1,1,1],['Gemini',1,0,0,0]])
  assert.deepEqual(puro(q.motores.map(m=>m.fizeram)),[1,0])

  const motores = ['muse2','omni','kling4','vidu_q4','h3_max_turbo']
  const misto = quemFez(motores.map((motor,i)=>({...linhas[0],id:'m'+i,engine_used:motor})),agora)
  assert.deepEqual(puro(misto.motores.map(m=>[m.motor,m.filmes])),[['Muse',1],['Gemini',1],['outro motor',3]])
  assert.deepEqual(puro(misto.lista.map(f=>f.motor)),['Muse','Gemini','outro motor','outro motor','outro motor'])
  assert.deepEqual(puro(v.depois.map(p=>p.acao)),['viu','baixou','compartilhou','planos','pagamento','pagou','pediu','pronto'])
  assert.deepEqual(puro(w.depois.map(p=>p.acao)),['voltou'])
  assert.doesNotMatch(JSON.stringify(q),/TEXTO PRIVADO|stripe_|url-/)

  const ver = (dados,falhou=false,semana=false)=>{
    const mock = { ...mocks,react:{...React,useState:v=>[v===false?semana:v,()=>{}]},'./useBloco':{useBloco:()=>({dados,falhou})} }
    return renderToStaticMarkup(React.createElement(createOfflineLoader({mocks:mock,source})(tela).default))
  }
  const html = ver(q)
  assert.match(html,/data-tom="bom">▼ 38%/)
  assert.match(html,/ainda pouco para comparar/)
  assert.match(html,/Ficou pronto em 1 min 52/)
  assert.doesNotMatch(html,/b@example/)
  assert.match(ver(q,false,true),/b@example/)
  assert.match(ver(q,true),/sem leitura agora/)
  assert.doesNotMatch(ver(q,true),/pagaram|example.org/i)

  const vazio={...linhas[0],passos:[],saida_em:null,voltou_em:null}
  assert.match(ver(quemFez([vazio],agora)),/Não abriu o filme/)
  const viu={...vazio,created_at:data(-500),passos:[{acao:'viu',em:data(-495)}],saida_em:data(-460)}
  assert.match(ver(quemFez([viu],agora)),/Viu e saiu em 40 s/)
  const dez = quemFez(Array.from({length:10},(_,i)=>({...linhas[0],id:'f'+i,engine_used:'muse2'})),agora)
  assert.equal((ver(dez).match(/ainda pouco para comparar/g)??[]).length,1)
}

async function casos() {
  const {quemFez} = createOfflineLoader({mocks})(dominio)
  const um=async sinais=>{
    await preparar([f[1]],sinais)
    return quemFez(await consultar(),agora)
  }
  assert.equal((await um([ev('video_ready_viewed',-120,{video_id:'v'})])).atual.viram,0)
  assert.equal((await um([ev('video_ready_viewed',-120,{video_id:'v',is_bot:true})])).atual.filmes,0)
  assert.equal((await um([ev('video_ready_email_watched',-120,{video_id:'v'},null,'v')])).atual.viram,1)
  assert.equal((await um([ev('video_ready_email_watched',-120,{video_id:'v'},null,'x')])).atual.viram,0)
  assert.equal((await um([ev('next_episode_generate_clicked',-320)])).atual.fizeram,0)
  assert.equal((await um([ev('video_downloaded',-501,{video_id:'v'})])).atual.baixaram,0)
  assert.equal((await um([ev('payment_success',-150,{...venda,card_trial:true})])).atual.pagaram,0)

  const muitos = Array.from({length:45},(_,i)=>ev('video_ready_viewed',-440+i,{video_id:'v'}))
  await preparar([{...f[1],final_video_url:'url-final'}],[
    ...inicio('v',-620), ev('visit_tab_hidden',-570), ev('visit_page_seen',-550), ...muitos,
    ev('visit_tab_hidden',-330),ev('visit_page_seen',-250),ev('visit_tab_hidden',-190),
    ev('payment_success',-15,venda), ev('video_downloaded',-4,{video_id:'v'}),
  ],[nota('v',2),nota('final',8.5)])
  const [filmeLongo]=await consultar()
  assert.equal(filmeLongo.nota,8.5)
  assert.equal(filmeLongo.saiu_antes,false)
  assert.equal(Date.parse(filmeLongo.saida_em),Date.parse(data(-330)))
  assert.deepEqual(filmeLongo.passos.map(p=>p.acao),['abriu','pagou','baixou'])
  assert.equal((await um([...inicio('v',-620),ev('visit_tab_hidden',-570)])).lista[0].saiuAntes,true)
  assert.equal((await um([ev('video_downloaded',-480,{video_id:'v',ua_class:'bot'}),ev('visit_page_seen',-450,{is_bot:false})])).atual.baixaram,0)
  const trial=ev('payment_success',-460,{...venda,card_trial:true})
  const fatura=ev('subscription_invoice_paid',-320,{source:'stripe_webhook',trial_conversion:true,stripe_invoice_id:'in',stripe_subscription_id:'sub',amount_paid:1200})
  const apple={source:'apple_webhook',environment:'Production',checkout_mode:'subscription',amount_total:1200,apple_transaction_id:'a'}
  const {firstPaidSubscriptions}=createOfflineLoader({mocks})('lib/admin/fluxoPaisComprador.ts')
  for (const sinais of [[trial,fatura],[fatura],[ev('payment_success',-300,apple)],[ev('payment_success',-300,{...apple,renewal:true})],
    [ev('payment_success',-300,{...venda,pack:'credits'})],[ev('payment_success',-300,{...venda,billing_reason:'subscription_cycle'})]]) {
    assert.equal((await um(sinais)).atual.pagaram,firstPaidSubscriptions(sinais).length)
  }
}

async function leitura(linhas,source) {
  let chamadas=0, expirar, prazo, resposta={data:linhas,error:null}, sinal, repeticao
  const globals = {AbortController,setTimeout(fn,n){expirar=fn;prazo=n;return 1},clearTimeout(){}}
  const {lerQuemFez}=createOfflineLoader({mocks,source,globals})(banco)
  const ler=()=>lerQuemFez({rpc(nome,args){
    chamadas++
    assert.equal(nome,'admin_quem_fez_0201')
    assert.deepEqual(puro(args),{p_agora:data(0)})
    return {retry(valor){repeticao=valor;return this},abortSignal(s){sinal=s;return resposta}}
  }},agora)
  const q=await ler()
  assert.equal(chamadas,1)
  assert.equal(prazo,8000)
  assert.equal(repeticao,false)
  assert.equal(q.atual.filmes,3)
  assert.equal(q.atual.espera,161)
  resposta={data:[],error:null}
  assert.equal((await ler()).atual.filmes,0)
  for(const erro of [{data:null},{data:[],error:{message:'falhou'}},{data:{}},{data:[{}]}]){
    resposta=erro
    await assert.rejects(ler,/sem leitura/)
  }
  resposta=new Promise(()=>{})
  const pendente=ler()
  expirar()
  await assert.rejects(pendente,/sem leitura/)
  assert.equal(sinal.aborted,true)
  assert.equal(chamadas,7)
}
const painel=fs.readFileSync('components/admin/painel/Painel.tsx','utf8')
assert.match(painel,/\['ultimas', 'Últimas'\], \['quemfez', 'Quem fez filme'\]/)
assert.match(fs.readFileSync('components/admin/painel/useBloco.ts','utf8'),/COM_PESSOAS:.*'quemfez'/)
const rota = 'app/api/admin/painel/[bloco]/route.ts'
async function portao(source) {
  let user=null, leituras=0
  const load=createOfflineLoader({source,mocks:{
    'next/server':{NextResponse:{json:(body,{status=200,headers})=>({body,status,headers})}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user}})}})},
    '../../_shared/db':{isAdminEmail:email=>email==='painel@example.org',serviceClient:()=>({})},
    '@/lib/admin/painel/leitura':{LEITORES:{quemfez:async()=>{leituras++;return {lista:[]}}}},
  }})
  const get=load(rota).GET
  const abrir=()=>get(null,{params:{bloco:'quemfez'}})
  assert.equal((await abrir()).status,403)
  user={email:'cliente@example.org'}
  assert.equal((await abrir()).status,403)
  assert.equal(leituras,0)
  user={email:'painel@example.org'}
  const r=await abrir()
  assert.equal(r.status,200)
  assert.equal(r.headers['Cache-Control'],'private, no-store')
  await abrir()
  assert.equal(leituras,1)
  user=null
  assert.equal((await abrir()).status,403)
}

async function medir(fator) {
  const filmes = 296*fator, contas = 171*fator, recentes = 197*fator
  const visitas = 9003*fator, outros = 1359*fator
  await pg.exec(`
    truncate events,profiles,videos,film_review_notes;
    insert into profiles select md5('u'||i)::uuid,'u'||i||'@example.org','free',false,2,'BR','US'
      from generate_series(1,${contas}) i;
    insert into videos (id,user_id,status,created_at,render_id,title,duration,engine_used,video_url)
      select md5('v'||i)::uuid,md5('u'||(1+(i-1)%${contas}))::uuid,'completed',
        '${data(0)}'::timestamptz - interval '1 hour' * (case when i <= ${recentes} then 1+i%166 else 169+i%166 end),
        'r'||i,'Filme',30,case when i%2=0 then 'muse2' else 'omni' end,'link'||i
      from generate_series(1,${filmes}) i;
    insert into film_review_notes select video_url,'filme','gemini',8 from videos;
    insert into events(user_id,name,created_at,metadata)
      select md5('u'||(1+(i-1)%${contas}))::uuid,case when i%2=0 then 'visit_page_seen' else 'visit_tab_hidden' end,
        '${data(0)}'::timestamptz - interval '1 second' * ((i*127)%1209600),'{"is_bot":false}'::jsonb
      from generate_series(1,${visitas}) i;
    insert into events(user_id,name,created_at,session_id,metadata)
      select user_id,'cinematic_submission_claim',created_at-interval '112 seconds',render_id,'{}' from videos
      union all select user_id,'compose_submission_claim',created_at-interval '12 seconds',render_id,jsonb_build_object('render_id',render_id) from videos
      union all select user_id,'film_reveal_played_5s',created_at+interval '5 seconds',null,jsonb_build_object('video_id',id) from videos
      union all select user_id,'video_downloaded',created_at+interval '14 seconds',null,jsonb_build_object('video_id',id) from videos;
    insert into events(user_id,name,created_at,metadata)
      select user_id,'checkout_started',created_at+interval '25 seconds','{}' from videos limit ${outros-4*filmes};
    analyze profiles; analyze events; analyze videos; analyze film_review_notes;
  `)
  const t = performance.now()
  const linhas = await consultar()
  const ms = Math.round(performance.now()-t)
  assert.equal(linhas.length,filmes)
  assert.equal(linhas.filter(f=>f.nota===8).length,recentes)
  assert.ok(linhas.every(f=>f.espera===112 && f.passos.length<=30))
  console.log({filmes,contas,recentes,visitas,outros,ms})
  if (process.argv.includes('--plano')) {
    const corpo=sql.split('return (\n')[1].split('\n);\nend;')[0].replaceAll('p_agora', '$1::timestamptz')
    const plano = (await pg.query('explain (analyze, costs off) '+corpo,[data(0)])).rows.map(r=>r['QUERY PLAN'])
    console.log(plano.filter(l=>l.includes('events_')||l.includes('Execution Time')||l.includes('Rows Removed by Join Filter')).join('\n'))
  }
}

const mutantesSQL=[
  ["security invoker","security definer"],["from public, anon, authenticated","from anon, authenticated"],
  ["v.status = 'completed'","true"],["interval '336 hours'","interval '400 hours'"],
  ["'%@usekineo.com'","'%@outro.com'"],["'test%'","'nada%'"],
  ["e.name = 'render_wait_abandoned'","false"],["from eventos where not prefetch and","from eventos where"],
  ["not prefetch and not automatico and bot <> 'true'\n    and","not prefetch and not automatico\n    and"],
  ["where not exists (select 1 from excluidas x where x.user_id = f.user_id)","where true"],
  ["recibo->>'environment' = 'Sandbox'","false"],["recibo->'stripe_livemode' = 'false'::jsonb","false"],
  ["m.session_id","m.name"],["extract(epoch from (f.created_at - f.pedido_em))","0"],
  ["e.video = f.id::text","true"],["and e.em < f.fim",""],
  ["e.em < f.ate and (e.acao","false and (e.acao"],
  ["coalesce(e.video,t.video)","e.video"],["n.fonte = 'gemini'","true"],["n.produto = 'filme'","true"],
  ["f.created_at >= p_agora - interval '168 hours'","true"],
  ["v.title","v.topic as title"],
]
const mutantes=[
 [rota,'!user || !isAdminEmail(user.email)','!user'],
 [dominio,'motorEntregue(f.engine_used)',"motorEntregue('omni')"],
 [dominio,"pessoas('pronto')","pessoas('abriu')"],
 [dominio,'map(f => f.pessoa.id)','map(f => f.id)'],
 [tela,'sobe !== espera','sobe === espera'],[tela,'m.filmes < 10','m.filmes <= 10'],
 [tela,'falhou ?','false ?'],[dominio,"codigo === 'muse2'","codigo === 'muse'"],
 [dominio,"m.filmes > 0","m.filmes >= 0"],
 [banco,'PRAZO = 8_000','PRAZO = 9_000'],[banco,'error || !Array','!Array'],[banco,'.retry(false)','.retry(true)'],
]
try {
  await portao()
  await permissoes()
  assert.deepEqual(await consultar(),[])
  await casos()
  await base()
  const linhas=await consultar()
  provar(linhas)
  await leitura(linhas)
  for(const [a,b] of mutantesSQL) {
    assert.ok(sql.includes(a),a)
    await pg.exec('drop function public.admin_quem_fez_0201(timestamptz)')
    await pg.exec(sql.replace(a,b))
    await assert.rejects(async()=>{await permissoes();provar(await consultar())},{name:'AssertionError'},a)
  }
  await pg.exec(sql.replace('create function','create or replace function'))
  for(const [file,a,b] of mutantes) {
    const source=(path,s)=>path===file?s.replace(a,b):s
    assert.ok(fs.readFileSync(file,'utf8').includes(a),a)
    await assert.rejects(async()=>file===rota?portao(source):file===banco?leitura(linhas,source):provar(linhas,source),{name:'AssertionError'},a)
  }
  await medir(1)
  await medir(2)
  console.log('OK · Quem fez filme · '+(mutantesSQL.length+mutantes.length)+' mutantes barrados em série')
} finally { await pg.close() }
