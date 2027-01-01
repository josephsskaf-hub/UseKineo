import crypto from 'node:crypto'
import vm from 'node:vm'
import { syncBuiltinESMExports } from 'node:module'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, writeFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme, mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
const lote=process.argv[2]
if(!['contraprovas','longos','tecnicas','planos'].includes(lote)){
  for(const grupo of ['contraprovas','longos','tecnicas','planos'])execFileSync(process.execPath,[process.argv[1],grupo,...process.argv.slice(2)],{stdio:'inherit'})
  process.exit(0)
}
const load=createOfflineLoader(), casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const historia=[
  ['The old boxer in a green apron picks up a rose from the basket','The old boxer picks up a red rose from the basket every morning.'],
  ['The same boxer carries a red rose to the door','Then the boxer takes it to the door and waits for the bell.'],
  ['The boxer puts the rose on the step','The bell rings and the boxer finally puts the rose on the step.'],
]
const script = historia.map(([p,v],i) => ['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+p+
  ', a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs] '+v).join('\n\n')
const chave='lib/cinematic/estiloNoTexto0101.ts'
const off=(f,t)=>f===chave?t.replace("Modo = 'internal'","Modo = 'off'"):t
async function filme(style,{email=casa,source,extra={},ruim,roteiro=script}={}) {
  const words=paleta(style)
  let leituras=0
  const r=await pedirFilme({email,source,script:roteiro,idea:ideia(style),segundosDaVoz:extra.duration?extra.duration-1.5:14,
    perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...extra},
    redeAntes:async url=>{if(url.includes('/requests/') && !url.includes('/status')) return Response.json({images:[{url:'https://v3.fal.media/files/opening.jpg',width:720,height:1280}]})},
    iaAntes:(t,p)=>{
      if(p.response_format?.json_schema?.name==='estilo_0101'){
        leituras++
        if(ruim==='lento')return new Promise(()=>{})
        if(ruim)throw Error('offline')
        assert.ok(t.includes(words))
        return JSON.stringify({style,words})
      }
      if(t.includes('fal.media/files/')) return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(p.response_format?.json_schema?.name==='abertura_3112') return JSON.stringify({main:'The old boxer in a green apron',kind:'human',gender:'man'})
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,190))
  const prompts=re=>r.pedidos.filter(x=>re.test(x.url)).map(x=>(typeof x.corpo==='string'?JSON.parse(x.corpo):x.corpo)?.prompt).filter(Boolean)
  const motor=prompts(/gemini-omni/)[0],fotos=prompts(/flux|nano-banana/)
  const recibo=r.claim.find(e=>e.metadata?.response)?.metadata.response
  return {motor,fotos,recibo,leituras,words,r}
}

function paleta(style){return style==='anime'?'anime':style==='real'?'no cartoons':style==='other'?'watercolor indigo':style==='2d'?'flat editorial clean line cream navy and warm gold palette':'3D animation'}
function ideia(style){return 'An old boxer with a secret. Visual style: '+paleta(style)}
async function escrever(style,extra={},source){
  const usuario={email:casa,id:'11111111-1111-4111-8111-111111111111'}
  const tabelas={profiles:[{...usuario,plan:'creator',has_paid:true,video_credits:400}],events:[]}
  let leituras=0
  const m=mundoDaRota({usuario,tabelas,rpc:{},source,rede:async()=>{throw Error('offline')},
    ia:async p=>{
      if(p.response_format?.json_schema?.name==='estilo_0101'){leituras++;return JSON.stringify({style,words:paleta(style)})}
      if(JSON.stringify(p.messages).includes('hook_promises_answer'))return '{"hook_promises_answer":false,"ends_with_concrete_answer":true}'
      return script
    }})
  const res=await m.load('app/api/generate-script/route.ts').POST(new m.NextRequest('https://www.usekineo.com/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:ideia(style),engine:'seedance',language:'en',targetSeconds:15,voice_mode:'narrator',...extra})}))
  const json=await res.json()
  return {json,leituras,eventos:tabelas.events.map(x=>[x.name,x.metadata?.estilo_0101])}
}

const caminho=(p)=>readFileSync(p,'utf8').replaceAll('\r','')
const arqs=['app/api/generate-video-cinematic/route.ts','app/api/generate-script/route.ts',...['sceneStyle','omniMultiBlocoDespacho0612','filmQuality'].map(f=>'lib/cinematic/'+f+'.ts')]
const antigos=new Map(arqs.map(f=>[f,execFileSync('git',['show','283af3bac:'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
const base=(f,t)=>antigos.get(f)??t
const {rotulo0101,estiloNosPlanos0101,ancora0101}=load(chave)
const studio=caminho('app/(dashboard)/generate/GenerateClient.tsx')
function tela(marca,aberta=false){
  const nome=rotulo0101(marca)
  const trecho=studio.slice(studio.indexOf('{nomeEstilo0101 && <p'),studio.indexOf('{narracaoDoPlano?.inteira && <p'))
  const picker=createOfflineLoader({mocks:{'react/jsx-runtime':jsx,'@/components/InterfaceLanguage':{useUiCopy:()=>s=>s}}})('components/studio/FilmStylePicker.tsx').default
  const js=ts.transpile('return <>'+trecho+'</>',{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022})
  const render=Function('setAbrirEstilo0101','React','nomeEstilo0101','verEstilo0101','abrirEstilo0101','FilmStylePicker','setTrocaEstilo0101','trocaEstilo0101','roteiro0101',js)
  let expandiu=false
  const tree=render(fn=>{expandiu=fn(false)},React,nome,true,aberta,picker,()=>{},undefined,script)
  if(nome&&!aberta){
    const linha=React.Children.toArray(tree.props.children)[0]
    const mudar=React.Children.toArray(linha.props.children).find(x=>x.type==='button')
    mudar.props.onClick()
    assert.equal(expandiu,true)
  }
  return renderToStaticMarkup(tree)
}
if(lote==='planos'){
const caixa=caminho('components/studio/StudioSimples.tsx')
const escolha=caixa.match(/setStyleChoice\(choice => \(\{([\s\S]*?)\}\)\)/)[1]
const selecionar=Function('estiloTexto0101','choice','look','next','return ({'+escolha+'})')
const sufixo=caixa.match(/\+ (\(estiloTexto0101.*?look_changed=1.*?\))$/m)[1]
const enviar=Function('estiloTexto0101','styleChoice','return '+sufixo)
for(const ativo of [true,false]){
  const anterior={initial:'photoreal',chosen:'photoreal',changed:false}
  assert.equal(enviar(ativo,anterior),'')
  for(const proxima of ['photoreal','animated3d','anime']){
    const nova=selecionar(ativo,anterior,'photoreal',proxima)
    assert.equal(enviar(ativo,nova),ativo?'&look_changed=1':'')
  }
}
const saida=[],telas=[]
for(const style of ['2d','3d']){
  const antes=await filme(style,{source:base})
  const {json,leituras,eventos}=await escrever(style)
  assert.equal(leituras,1)
  const meta={style,words_chars:paleta(style).length,venceu:'texto'}
  assert.deepEqual(json.estilo_0101,meta)
  assert.deepEqual(eventos.find(([n])=>n==='script_written')?.[1],meta)
  assert.match(tela(meta),style==='2d'?/Style: 2D illustration, from your text/:/Style: 3D animation, from your text/)
  assert.match(tela(meta,true),/aria-label="Film style"/)
  telas.push([tela(meta),tela(meta,true)])
  const x=await filme(style,{roteiro:json.script,extra:{prova_estilo_0101:json.prova_estilo_0101}})
  assert.equal(x.leituras,0)
  assert.equal(JSON.stringify(x.recibo.estilo_0101),JSON.stringify(meta))
  assert.match(antes.motor,/photoreal film/i)
  assert.doesNotMatch(x.motor,/photoreal film|photorealistic, ultra-detailed/i)
  assert.ok(x.fotos.length)
  for(const f of x.fotos)assert.ok(f.includes(x.words),f.slice(0,250))
  const planos=x.motor.split('\n').slice(1)
  assert.equal(planos.length,3)
  for(const linha of planos)assert.ok(linha.includes(x.words),linha)
  saida.push(style.toUpperCase()+' · ANTES\n'+antes.motor+'\n\n'+style.toUpperCase()+' · DEPOIS\n'+x.motor)
  console.log('OK',style,'roteiro, tela, recibo, fotos',x.fotos.length,'planos',planos.length)
}
if(process.argv[3]){
  writeFileSync(process.argv[3],saida.join('\n\n')+'\n')
  if(process.argv[4])writeFileSync(process.argv[4],preview(telas))
}
}
if(lote==='contraprovas'){
  const {permitido0101,lerEstilo0101}=createOfflineLoader({mocks:{'../openaiDireto2512':{}}})('lib/cinematic/estiloNoTextoServer0101.ts')
  for(const k of ['kids_cartoon','cartoon_pair_frame','estrela','characterId','avatar','photo','series_text_parent','series_parent_video_id','film_complete_id'])
    assert.equal(permitido0101({[k]:true},15,true),false,k)
  for(const d of [15,30,45,60])assert.ok(permitido0101({},d,true))
  assert.ok(!permitido0101({voice_mode:'characters'},15,true))
  for(const [t,style,words] of [['Pixar-like','3d',''],['Disney style','3d',''],['Ghibli','anime',''],['a 3D printer','none',''],['no cartoons','real','no cartoons']]){
    const x=lerEstilo0101(t,JSON.stringify({style,words:t.split(' style')[0]+' invented'}))
    assert.equal(x.words,words)
    assert.equal(x.style,style)
  }
  const longo='navy '.repeat(24)
  assert.equal(lerEstilo0101(longo,JSON.stringify({style:'other',words:longo})).words.split(' ').length,20)
  assert.equal(lerEstilo0101('text','invalid').style,'none')
  assert.equal(tela({style:'real',venceu:'texto'}),'')
  assert.equal(rotulo0101({style:'real',venceu:'texto'},'animated3d'),'Realistic')
  assert.equal(rotulo0101({style:'3d',venceu:'texto'},'animated3d'),null)
  assert.equal(estiloNosPlanos0101('0-5 s: hello',''),'0-5 s: hello')
  assert.ok(!ancora0101({style:'other',words:'paper collage'},{}).lookPhrase.includes('collage'))
  const clicado=await filme('2d',{extra:{look_changed:true}})
  assert.equal(clicado.recibo.estilo_0101.venceu,'clique')
  assert.match(clicado.motor,/photoreal film/i)
  assert.equal(tela(clicado.recibo.estilo_0101),'')
  for(const ruim of ['falhou','lento']){
    const x=await filme('2d',{ruim})
    assert.equal(x.leituras,1)
    assert.equal(x.recibo.estilo_0101.venceu,'padrao')
    assert.equal(x.motor,clicado.motor)
  }
  console.log('OK clique, pane, atraso, exclusões')
  const Agora=Date, instante=Agora.now(), executar=vm.runInNewContext
  globalThis.Date=class extends Agora{constructor(...a){super(...(a.length?a:[instante]))}static now(){return instante}}
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,Date,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
  async function bytes(email,source){
    let n=0
    crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')
    syncBuiltinESMExports()
    const {r,leituras}=await filme('2d',{email,source})
    assert.equal(leituras,0)
    return JSON.stringify([r.mundo.registro.filter(x=>!['log','aviso','erro'].includes(x.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo])
  }
  for(const [email,fonte] of [[casa,off],['example@example.org',undefined]]){
    const a=await bytes(email,base), b=await bytes(email,fonte)
    let i=0
    while(i<a.length&&a[i]===b[i])i++
    if(a!==b)assert.fail('byte '+i+' '+a.slice(i-25,i+55)+' / '+b.slice(i-25,i+55))
    console.log('OK base',Buffer.byteLength(a))
  }
}
if(lote==='longos'){
  for(const duration of [30,45,60]){
  const n=Math.round(duration/4.5)
  const roteiro=Array.from({length:n},(_,i)=>i===0?'HOOK':i===n-1?'PAYOFF':'MICRO REWARD '+i).map((p,i)=>{
    const [a,b]=historia[i%3]
    return p+': [Pexels: '+a+', the interior of the flower shop in warm light] '+b.replace(' every morning','').replace('finally ','')
  }).join('\n\n')
  const x=await filme('2d',{extra:{duration},roteiro})
  const envios=x.recibo.scene_fal_inputs
  console.log('longos',duration,envios.length,x.fotos.length,x.recibo?.estilo_0101)
  assert.equal(envios.length,duration/15)
  for(const f of x.fotos)assert.ok(f.includes(x.words),f.slice(0,250))
  for(const {prompt} of envios){
    assert.doesNotMatch(prompt,/Photoreal film\./)
    const planos=prompt.split('\n').slice(1)
    assert.ok(planos.length)
    for(const linha of planos)assert.ok(linha.includes(x.words),linha.slice(0,150))
  }
  }
}

if(lote==='tecnicas'){
  for(const style of ['real','anime','other']){
    const extra=style==='real'?{look:'animated3d'}:{look:undefined,look_source:undefined,voice_mode:undefined}
    const x=await filme(style,{extra})
    assert.equal(x.recibo.estilo_0101.venceu,'texto')
    const padrao=style==='real'?/photoreal film/i:style==='anime'?/anime film/i:/watercolor indigo/
    assert.match(x.motor,padrao)
    const c=x.r.mundo.load('lib/cinematic/criticoStill.ts')
    const f=x.fotos.find(f=>f.includes('Film visual medium:'))
    assert.ok(f)
    assert.equal(c.contextoDoCritico0311(f).estilo,style==='real'?'foto':'desenho')
  }
  const p=await escrever('2d',{estilo_apenas_0101:true})
  assert.equal(p.json.estilo_0101.venceu,'texto')
  assert.equal(p.json.script,undefined)
  const x=await filme('2d',{extra:{prova_estilo_0101:{...p.json.prova_estilo_0101,style:'anime'}}})
  assert.equal(x.leituras,1)
  assert.equal(x.recibo.estilo_0101.style,'2d')
  const s=await escrever('3d',{look:'anime',look_changed:true})
  assert.equal(s.json.estilo_0101.venceu,'clique')
  assert.equal(tela(s.json.estilo_0101),'')
  console.log('OK real, anime, aquarela, crítico, prévia e assinatura')
}
function preview(telas){
  return '<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Plano · estilo do texto</title><style>body{background:#0e0e11;color:#eee;font:16px system-ui;max-width:1050px;margin:auto;padding:3vw}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:16px}article{background:#18181c;border:1px solid #33333c;border-radius:16px;padding:20px}h1{font-size:24px}h2{font-size:15px;color:#d6aa73}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline}p,small{color:#b0afbb;font-size:14px;line-height:1.6}small{display:block;margin-top:16px}</style><h1>Plano do filme · recorte da revisão</h1>'+telas.map(([fechada,aberta])=>'<section>'+['Antes','Depois','Ao abrir Change'].map((t,i)=>'<div><h2>'+t+'</h2><article><b>🎬 Your film plan</b>' + (i===0?'':i===1?fechada:aberta)+'<small>1 · '+historia[0][1]+'</small></article></div>').join('')+'</section>').join('')+'</html>'
}
