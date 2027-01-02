// Somente linhas inventadas. Os mutantes rodam em série, sem escrever na árvore.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const dominio = 'lib/admin/painel/quemFez0201.ts', banco = 'lib/admin/painel/lerQuemFez0201.ts'
const tela = 'components/admin/painel/QuemFezFilme0201.tsx'
const agora = Date.parse('2027-01-02T16:00:00Z'), dia = 86400
const data = s => new Date(agora + s * 1000).toISOString()
const filme = (id, user_id, s, engine_used = 'muse') => ({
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
function provar(source) {
  const {quemFez} = createOfflineLoader({ mocks,source })(dominio)
  const q = quemFez(f,e,agora)
  assert.deepEqual(puro(q.atual),{filmes:3,espera:161,viram:1,baixaram:1,fizeram:1,abriram:1,pagaram:1})
  assert.equal(q.anterior.espera,260)
  assert.equal(q.anterior.pagaram,0)
  assert.equal(q.anterior.baixaram,0)
  assert.deepEqual(puro(q.lista.map(x=>x.id)),['x','v','w'])
  const [x,v,w] = q.lista
  assert.equal(v.espera,112)
  assert.equal(v.saiuAntes,true)
  assert.equal(x.saiuAntes,false)
  assert.equal(w.espera,null)
  assert.equal(w.motor,'Motor não registrado')
  assert.deepEqual(puro(q.motores.map(m=>[m.motor,m.filmes,m.viram,m.pagaram,m.abriram])),[['Muse',1,1,1,1],['Gemini',1,0,0,0]])
  assert.deepEqual(puro(v.depois.map(p=>p.acao)),['viu','baixou','compartilhou','planos','pagamento','pagou','pediu','pronto'])
  assert.deepEqual(puro(w.depois.map(p=>p.acao)),['voltou'])
  assert.doesNotMatch(JSON.stringify(q),/TEXTO PRIVADO|stripe_|url-/)
  const um = sinais=>quemFez([f[1]],sinais,agora)
  assert.equal(um([ev('video_ready_viewed',-120,{video_id:'v'})]).atual.viram,0)
  assert.equal(um([ev('video_ready_viewed',-120,{video_id:'v',is_bot:true})]).atual.filmes,0)
  assert.equal(um([ev('video_ready_email_watched',-120,{video_id:'v'},null,'v')]).atual.viram,1)
  assert.equal(um([ev('video_ready_email_watched',-120,{video_id:'v'},null,'x')]).atual.viram,0)
  assert.equal(um([ev('next_episode_generate_clicked',-320)]).atual.fizeram,0)
  assert.equal(um([ev('video_downloaded',-501,{video_id:'v'})]).atual.baixaram,0)
  assert.equal(um([ev('payment_success',-150,{...venda,card_trial:true})]).atual.pagaram,0)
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
  assert.match(ver(um([])),/Não abriu o filme/)
  assert.match(ver(um([ev('film_reveal_played_5s',-495,{video_id:'v'}),ev('visit_tab_hidden',-460)])),/Viu e saiu em 40 s/)
  const dez = quemFez(Array.from({length:10},(_,i)=>filme(String(i),'u'+i,-30)),[],agora)
  assert.equal((ver(dez).match(/ainda pouco para comparar/g)??[]).length,1)
}

async function leitura(source) {
  let chamadas=0, erro=false, excesso=false, vencido=false
  const pagina = rows=>({edges:rows.map(node=>({node})),pageInfo:{hasNextPage:excesso}})
  const fetch=async(url,opts)=>{
    chamadas++
    assert.equal(url.pathname,'/graphql/v1')
    assert.equal(opts.signal.aborted,false)
    const {query,variables}=JSON.parse(opts.body)
    assert.doesNotMatch(query,/\b(?:mutation|script|topic|prompt)\b/)
    assert.match(query,/created_at:\{gte:.*lte:/)
    assert.ok(variables.nomes.includes('video_shared') && !variables.nomes.includes('cinematic_submission_claim'))
    return {ok:true,json:async()=>({errors:erro?[{}]:undefined,data:{
      profiles0:pagina([{...f[1],id:'a'}]),film_review_notes0:pagina([{link:'url-v',nota:9}]),
      pedidos0:pagina([inicio('v',-612)[0]]),
      events0:pagina([inicio('v',-612)[1],ev('video_downloaded',-490,JSON.stringify({video_id:'v'}))]),
    }})}
  }
  const db={from(n){chamadas++; assert.equal(n,'videos'); return this},
    select(s){assert.doesNotMatch(s,/topic|prompt|script/); return this},eq(k,v){assert.equal(v,'completed');return this},not(){return this},
    gte(k,v){assert.equal(v,data(-14*dia));return this},lte(k,v){assert.equal(v,data(0));return this},order(){return this},
    limit(n){assert.ok(n<=1000);return this},abortSignal(){return {data:[f[1]]}}}
  const load=createOfflineLoader({mocks,source,env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'offline'},
    globals:{fetch,AbortController,setTimeout:(fn,n)=>{assert.ok(n<=8000);if(vencido)fn()},clearTimeout(){}}})
  const {lerQuemFez}=load(banco)
  const ler=()=>lerQuemFez(db,agora)
  const q=await ler()
  assert.equal(chamadas,2)
  assert.equal(q.lista[0].nota,9)
  assert.equal(q.atual.baixaram,1)
  assert.equal(q.atual.espera,112)
  erro=true; await assert.rejects(ler,/sem leitura/)
  erro=false; excesso=true; await assert.rejects(ler,/sem leitura/)
  excesso=false; vencido=true; await assert.rejects(ler,/sem leitura/)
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
await portao()
provar()
await leitura()
const mutantes=[
 [rota,'!user || !isAdminEmail(user.email)','!user'],
 [dominio,'isInternalEmail(f.email) || /@usekineo','isInternalEmail(f.email) || /@outro'],
 [dominio,'testes.has(f.user_id)','false'],[dominio,'sim(m?.is_bot)','false'],[dominio,'robos.has(f.user_id)','false'],
 [dominio,'sim(m?.prefetch)','false'],[dominio,'if (t < em)','if (false)'],
 [dominio,'id === f.id','true'],[dominio,'motorEntregue(f.engine_used)',"motorEntregue('omni')"],
 [dominio,'(em - inicio) / 1000','(em - inicio) / 60000'],[dominio,'t >= fim','t >= agora'],
 [dominio,'saiuAntes = true','saiuAntes = false'],[dominio,"pessoas('pronto')","pessoas('pediu')"],
 [dominio,'map(f => f.pessoa.id)','map(f => f.id)'],[dominio,'e.session_id === video(e)','true'],
 [tela,'sobe !== espera','sobe === espera'],[tela,'m.filmes < 10','m.filmes <= 10'],
 [tela,'falhou ?','false ?'],[banco,'errors?.length','false'],[banco,'!pagina.pageInfo.hasNextPage','true'],
]
for (const [file,a,b] of mutantes) {
  const source=(path,s)=>path===file?s.replace(a,b):s
  assert.ok(fs.readFileSync(file,'utf8').includes(a),a)
  await assert.rejects(async()=>file===rota?portao(source):file===banco?leitura(source):provar(source),{name:'AssertionError'},a)
}
console.log('OK · Quem fez filme · '+mutantes.length+' mutantes barrados em série')
