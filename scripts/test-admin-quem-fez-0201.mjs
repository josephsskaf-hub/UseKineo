// Somente linhas inventadas. Os mutantes rodam em série, sem escrever na árvore.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createClient } from '@supabase/supabase-js'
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
  const motores = ['muse2','omni','kling4','vidu_q4','h3_max_turbo']
  const misto = quemFez(motores.map((motor,i)=>filme(String(i),'u'+i,-i-5,motor)),[],agora)
  assert.deepEqual(puro(misto.motores.map(m=>[m.motor,m.filmes])),[['Muse',1],['Gemini',1],['outro motor',3]])
  assert.deepEqual(puro(misto.lista.map(f=>f.motor)),['Muse','Gemini','outro motor','outro motor','outro motor'])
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

// O SDK monta os filtros, a paginação e o cancelamento reais. A resposta HTTP é local.
function simular(filmes, sinais = [], notas = [], falhar = () => false) {
  const tabelas = {
    videos: filmes.map(f => ({status:'completed', ...f})),
    profiles: filmes.map(f => ({id:f.user_id, email:f.email, plan:f.plan, signup_country:'BR'})),
    events: sinais.map((e,i) => ({...e, id:i})), film_review_notes: notas,
  }
  const chamadas = []
  let simultaneas = 0, pico = 0
  const fetch = async (url, op) => {
    const {pathname,searchParams:p} = new URL(url)
    const tabela = pathname.split('/').at(-1)
    const de = Number(p.get('offset')), limite = Number(p.get('limit'))
    const colunas = p.get('select').split(',')
    const chamada = {tabela, de, limite, colunas, filtro:p, metodo:op.method, signal:op.signal}
    chamadas.push(chamada)
    pico = Math.max(pico, ++simultaneas)
    await new Promise(resolve=>setImmediate(resolve))
    simultaneas--
    if (falhar(chamada)) return Response.json({message:'indisponível'},{status:520})
    let linhas = tabelas[tabela]
    for (const [campo,filtro] of p) {
      if (['order','limit','offset','select'].includes(campo)) continue
      const lista = filtro.startsWith('in.(') && filtro.slice(4,-1).split(',')
      linhas = linhas.filter(l => lista ? lista.includes(l[campo])
        : filtro === 'not.is.null' ? l[campo]!=null : filtro === 'is.null' ? l[campo]==null
        : filtro.startsWith('gte.') ? l[campo]>=filtro.slice(4) : filtro.startsWith('lte.') ? l[campo]<=filtro.slice(4)
        : filtro==='eq.'+l[campo])
    }
    const projetar = (l,c) => {
      const [alias,caminho] = c.split(':')
      const valor = caminho ? l.metadata?.[caminho.split(/->>?/)[1]] : l[alias]
      return [alias, valor==null ? null : caminho?.includes('->>') ? String(valor) : valor]
    }
    return Response.json(linhas.slice(de,de+Math.min(1000,limite)).map(l=>Object.fromEntries(colunas.map(c=>projetar(l,c)))))
  }
  const db = createClient('https://example.invalid','offline',{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}, global:{fetch},
  })
  return {db,chamadas,pico:()=>pico}
}

async function leitura(source) {
  let expirar, prazo
  const globals = { AbortController, setTimeout(fn,n){ expirar=fn; prazo=n; return 1 },clearTimeout(){} }
  const {lerQuemFez}=createOfflineLoader({mocks,source,globals})(banco)
  const ler = base => lerQuemFez(base.db,agora)
  const nota = (link, n, produto='filme', fonte='gemini') => ({link,nota:n,produto,fonte})
  const base = simular([{...f[1],final_video_url:'final'}, {...f[2],status:'failed'}, f[4],f[5],
    filme('bot','auto',-90), filme('t','teste',-110),filme('old','antigo',-15*dia)], [
    ...inicio('v',-612),ev('video_ready_email_watched',-499,{video_id:'v'},null,'v'),
    ev('video_downloaded',-490,{video_id:'v'}), ev('payment_success',-400,venda),
    ev('video_ready_viewed',-80,{is_bot:true,video_id:'bot'},'auto'),ev('payment_success',-40,{environment:'Sandbox'},'z'),
  ],[nota('final',9),nota('final',4,'anuncio'),nota('final',6,'filme','manual'),nota('url-v',2)])
  const q=await ler(base)
  assert.equal(prazo,8000)
  assert.equal(base.chamadas.length,5)
  assert.ok(base.pico()>=3)
  assert.deepEqual(puro(q.lista.map(l=>l.id)),['v'])
  assert.equal(q.lista[0].nota,9)
  assert.equal(q.lista[0].pessoa.pais,'Brasil')
  assert.deepEqual(puro(q.atual),{filmes:1,espera:112,viram:1,baixaram:1,fizeram:0,abriram:0,pagaram:1})
  for (const c of base.chamadas) {
    assert.equal(c.metodo,'GET')
    assert.ok(!c.colunas.some(x=>['*','metadata','topic','prompt','script'].includes(x)))
    if (c.tabela==='events') {
      assert.deepEqual(c.filtro.getAll('created_at'),['gte.'+data(-500-dia),'lte.'+data(0)])
      assert.ok(c.filtro.has('name'))
      assert.equal(c.filtro.get('order'),'created_at.asc,id.asc')
      assert.equal(c.limite,1000)
    }
  }
  const muitos = n=>Array.from({length:n},(_,i)=>filme('f'+i,'u'+i,-600))
  const paginas = n=>Array.from({length:n},()=>ev('visit_page_seen',-560,{},'u0'))
  const cheio = simular(muitos(151), [...paginas(1000),ev('video_downloaded',-560,{video_id:'f0'},'u0')],
    [nota('url-f150',8)])
  const lista=await ler(cheio)
  assert.equal(lista.atual.filmes,151)
  assert.equal(lista.atual.baixaram,1)
  assert.equal(lista.lista.find(f=>f.id==='f150').nota,8)
  const tamanhos = (tabela,campo)=>cheio.chamadas.filter(c=>c.tabela===tabela&&!c.de&&c.filtro.get(campo)?.startsWith('in.'))
    .map(c=>c.filtro.get(campo).split(',').length).sort((a,b)=>b-a)
  assert.deepEqual(tamanhos('profiles','id'),[150,1])
  assert.deepEqual(tamanhos('film_review_notes','link'),[60,60,31])
  assert.deepEqual(tamanhos('events','user_id'),[150,1])
  assert.deepEqual(cheio.chamadas.filter(c=>c.de).map(c=>[c.tabela,c.de,c.limite]),[['events',1000,1000]])
  const exato = simular(muitos(300),paginas(2000))
  await assert.doesNotReject(async()=>assert.equal((await ler(exato)).atual.filmes,300))
  assert.equal(exato.chamadas.length,14)
  const excesso = simular(muitos(300),paginas(3000))
  await assert.rejects(ler(excesso),/sem leitura/)
  assert.equal(excesso.chamadas.length,14)
  // Falhar uma única resposta. Repetir a chamada automaticamente também estouraria o orçamento.
  for (const alvo of [
    c=>c.tabela==='videos',
    c=>c.tabela==='profiles' && c.filtro.get('id')==='in.(u150)',
    c=>c.tabela==='film_review_notes' && c.filtro.get('link').startsWith('in.(url-f60,'),
    c=>c.tabela==='events' && c.de===1000,
    c=>c.tabela==='events' && c.filtro.get('session_id')==='in.(f150)',
  ]) {
    const falha = simular(muitos(151),paginas(1000),[],alvo)
    await assert.rejects(ler(falha),/sem leitura/)
    assert.equal(falha.chamadas.filter(alvo).length,1)
  }
  const truncada = simular(muitos(601).map(f=>({...f,user_id:'a',video_url:null})))
  await assert.rejects(ler(truncada),/sem leitura/)
  assert.equal(truncada.chamadas.length,1)
  const vazia=simular([])
  assert.equal((await ler(vazia)).atual.filmes,0)
  assert.equal(vazia.chamadas.length,1)
  const lenta=simular(muitos(1))
  const pendente=ler(lenta)
  await new Promise(resolve=>setImmediate(resolve))
  expirar()
  await assert.rejects(pendente,/sem leitura/)
  assert.ok(lenta.chamadas.length && lenta.chamadas.every(c=>c.signal.aborted))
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
 [tela,'falhou ?','false ?'],[dominio,"codigo === 'muse2'","codigo === 'muse'"],
 [dominio,"m.filmes > 0","m.filmes >= 0"],
 [banco,'++idas > MAX_IDAS','++idas > MAX_IDAS + 1'],[banco,'MAX_IDAS = 14','MAX_IDAS = 13'],
 [banco,'PRAZO = 8_000','PRAZO = 9_000'],[banco,'filmes.map(f => f.user_id), 150','filmes.map(f => f.user_id), 151'],
 [banco,'}), 60)','}), 61)'],[banco,".eq('fonte', 'gemini')",''],[banco,".eq('produto', 'filme')",''],
 [banco,'stripe_livemode:metadata->stripe_livemode','stripe_livemode:metadata->>stripe_livemode'],
 [banco,'.limit(MAX_FILMES + 1)','.limit(MAX_FILMES)'],
]
for (const [file,a,b] of mutantes) {
  const source=(path,s)=>path===file?s.replace(a,b):s
  assert.ok(fs.readFileSync(file,'utf8').includes(a),a)
  await assert.rejects(async()=>file===rota?portao(source):file===banco?leitura(source):provar(source),{name:'AssertionError'},a)
}
console.log('OK · Quem fez filme · '+mutantes.length+' mutantes barrados em série')
