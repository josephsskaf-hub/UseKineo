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
import { comReciboGemini0201, semPedidos0101, modoEstilo0101, semEstilo0101 as off } from './test-support/modos-historia-0101.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme, mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
// Cada processo reaproveita só o código transpilado. Cada pedido carrega seus próprios módulos.
const lotes=[['ressalvas'],['longos','tecnicas','planos'],['juncao','protecao','contraprovas'],
  ['casal-0','casal-1','casal-2','casal-3'],['casal-4','casal-5','casal-6','casal-7']]
const partes=process.argv[2]?.split(',')
if(!partes?.every(p=>lotes.flat().includes(p))){
  for(const lote of lotes)execFileSync(process.execPath,[process.argv[1],lote.join(','),...process.argv.slice(2)],{stdio:'inherit'})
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
const cliente='outside@example.org'
function publica(api){
  assert.equal(api.ESTILO_NO_TEXTO_0101,'public')
  assert.equal(api.ESTILO_COM_CASAL_0101,'internal')
  assert.ok(api.estiloLigado0101(false)&&!api.casalLigado0101(false)&&api.casalLigado0101(true))
}
publica(load(chave))
for(const estado of ['internal','off']){
  const mutante=createOfflineLoader({source:modoEstilo0101(estado)})(chave)
  assert.equal(mutante.estiloLigado0101(false),false)
  assert.throws(()=>publica(mutante),assert.AssertionError)
}
async function filme(style,{email=casa,source,extra={},ruim,roteiro=script,pedido=ideia(style),responder,modera,words=paleta(style)}={}) {
  let leituras=0
  const r=await pedirFilme({email,source,modera,script:roteiro,idea:pedido,segundosDaVoz:extra.duration?extra.duration-1.5:14,
    perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',
      ...(email===casa && {motor_0201:'gemini'}),...extra},
    redeAntes:async url=>{if(url.includes('/requests/') && !url.includes('/status')) return Response.json({images:[{url:'https://v3.fal.media/files/opening.jpg',width:720,height:1280}]})},
    iaAntes:(t,p)=>{
      const resposta=responder?.(t,p)
      if(resposta!==undefined)return resposta
      if(p.response_format?.json_schema?.name==='estilo_0101'){
        leituras++
        if(ruim==='lento')return new Promise(()=>{})
        if(ruim)throw Error('offline')
        assert.ok(t.includes(words))
        return JSON.stringify(menu(style,words))
      }
      if(t.includes('fal.media/files/')) return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(p.response_format?.json_schema?.name==='abertura_3112') return JSON.stringify({main:'The old boxer in a green apron',kind:'human',gender:'man'})
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
  if(modera)return r
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,190))
  const prompts=re=>r.pedidos.filter(x=>re.test(x.url)).map(x=>(typeof x.corpo==='string'?JSON.parse(x.corpo):x.corpo)?.prompt).filter(Boolean)
  const motor=prompts(/gemini-omni/)[0],fotos=prompts(/flux|nano-banana/)
  const recibo=r.claim.find(e=>e.metadata?.response)?.metadata.response
  return {motor,fotos,recibo,leituras,words:style==='2d'?frase2d:'soft shading',r}
}

const frase2d='2D illustration, flat illustration, clean lines, cream, navy blue and gold palette, not photographic, not 3D'
function menu(style,words=''){
  const vazio={style,technique:[],finish:[],palette:[]}
  if(words.startsWith('ink wash'))return {...vazio,technique:['ink drawing'],finish:['paper texture']}
  if(words.startsWith('woodcut'))return {...vazio,technique:['woodcut print'],palette:['teal','gold']}
  if(style==='2d')return {style,technique:['flat illustration'],finish:['clean lines'],palette:['cream','navy blue','gold']}
  if(style==='3d')return {...vazio,finish:['soft shading']}
  if(style==='other')return {...vazio,technique:['watercolor painting'],palette:['navy blue']}
  return vazio
}
function paleta(style){return style==='anime'?'anime':style==='real'?'no cartoons':style==='other'?'watercolor indigo':style==='2d'?'flat editorial clean line cream navy and warm gold palette':'3D animation with soft shading'}
function ideia(style){return 'An old boxer with a secret. Visual style: '+paleta(style)}
async function escrever(style,extra={},source,saida=script,email=casa){
  const usuario={email,id:'11111111-1111-4111-8111-111111111111'}
  const tabelas={profiles:[{...usuario,plan:'creator',has_paid:true,video_credits:400}],events:[]}
  let leituras=0
  const m=mundoDaRota({usuario,tabelas,rpc:{},source,rede:async()=>{throw Error('offline')},
    ia:async p=>{
      if(p.response_format?.json_schema?.name==='estilo_0101'){leituras++;if(style==='falha')throw Error('offline');return JSON.stringify(menu(style))}
      if(JSON.stringify(p.messages).includes('hook_promises_answer'))return '{"hook_promises_answer":false,"ends_with_concrete_answer":true}'
      return saida
    }})
  const banco=[]
  if(extra.estilo_apenas_0101)for(const metodo of ['rpc','from']){
    const original=m.db[metodo]
    m.db[metodo]=(...args)=>{banco.push([metodo,args[0]]);return original(...args)}
  }
  const res=await m.load('app/api/generate-script/route.ts').POST(new m.NextRequest('https://www.usekineo.com/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:ideia(style),engine:'seedance',language:'en',targetSeconds:15,voice_mode:'narrator',...extra})}))
  const json=await res.json()
  if(extra.estilo_apenas_0101){
    assert.deepEqual(banco,[])
    assert.deepEqual(tabelas.events,[])
    assert.equal(m.registro.filter(x=>x.tipo==='ia').length,leituras)
    assert.equal(json.script,undefined)
  }
  return {json,leituras,eventos:tabelas.events.map(x=>[x.name,x.metadata?.estilo_0101])}
}

const caminho=(p)=>readFileSync(p,'utf8').replaceAll('\r','')
const arqs=['app/api/generate-video-cinematic/route.ts','app/api/generate-script/route.ts',...['sceneStyle','omniMultiBlocoDespacho0612','filmQuality'].map(f=>'lib/cinematic/'+f+'.ts')]
const antigos=new Map(arqs.map(f=>[f,execFileSync('git',['show','283af3bac:'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
const base=semPedidos0101(comReciboGemini0201(antigos,{escolha:true}))
const {rotulo0101,estiloNosPlanos0101,ancora0101}=load(chave)
const studio=caminho('app/(dashboard)/generate/GenerateClient.tsx')
function tela(marca,aberta=false,rotulo=rotulo0101){
  const nome=rotulo(marca)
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
if(partes.includes('planos')){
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
  const meta={...menu(style),venceu:'texto'}
  const {assinatura,...itens}=json.prova_estilo_0101
  assert.match(assinatura,/^[0-9a-f]{64}$/)
  assert.deepEqual(itens,menu(style))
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
const casosCasal=[
  ['2d','2d','ink wash 2D paper','illustration'],
  ['other','other','woodcut amber and teal','illustration'],
  ['3d texto','3d','cute soft rounded 3D animation','animated3d'],
  ['3d clique','none','','animated3d','animated3d'],
  ['anime texto','anime','anime','photoreal'],
  ['anime clique','none','','photoreal','anime'],
  ['real','real','live action','photoreal'],
  ['nada','none','','photoreal']
]
if(partes.some(p=>p.startsWith('casal-')||p==='protecao')){
  const sha='21136f09d77e73bb4fc608304f2245cf4eecab53'
  const main=new Map([...arqs,'lib/cinematic/romanceGuard.ts','lib/cinematic/pessoaDoPedido.ts','lib/cinematic/falaLongaGratis2212.ts','lib/historia3112.ts','lib/meta95/ideiaNoEscritor.ts','lib/cinematic/filmLook2511.ts','lib/cinematic/filmeCalado0101.ts','lib/cinematic/lerFilmeCalado0101.ts'].map(f=>[f,execFileSync('git',['show',sha+':'+f],{encoding:'utf8',maxBuffer:5e6}).replaceAll('\r','')]))
  if(partes.includes('protecao')){
    const pedido='On a romantic date at a pottery class, two adults help their child carry a bowl. 3D animation.'
    const roteiro=script.replace('The old boxer picks up a red rose from the basket every morning.', 'Two adults on a romantic date stop to help their child carry a bowl.')
    const comoMain=semPedidos0101((f,t)=>main.get(f)??t)
    const isolada=(f,t)=>t.replace("ESTILO_COM_CASAL_0101: Modo = 'internal'","ESTILO_COM_CASAL_0101: Modo = 'off'")
    const post={topic:pedido,estilo_apenas_0101:true}
    assert.equal((await escrever('3d',post,isolada)).leituras,0)
    assert.equal((await escrever('3d',post)).leituras,1)
    let original
    for(const source of [comoMain,isolada,undefined]){
      const r=await filme('3d',{pedido,roteiro,source,modera:t=>t.includes('their child')?{'sexual/minors':1}:{}})
      assert.ok(r.status>=400&&r.json.charged===false&&r.envios.length===0,JSON.stringify([r.status,r.json.reason,r.envios.length]))
      const retorno=JSON.stringify([r.status,r.json,r.saldo])
      original??=retorno
      assert.equal(retorno,original)
    }
    console.log('OK proteção, recusa sem cobrança ou envio igual à main')
  }
  const pares=partes.filter(p=>p.startsWith('casal-'))
  if(pares.length)fixarRelogio()
  for(const lote of pares)await casal(lote,main)
  if(pares.includes('casal-0'))await casal('casal-0',main,cliente)
}
function fixarRelogio(){
  const Agora=Date, instante=Agora.now(), executar=vm.runInNewContext
  globalThis.Date=class extends Agora{constructor(...a){super(...(a.length?a:[instante]))}static now(){return instante}}
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,Date,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
}
// O efeito da tela com relógio controlado e a resposta da rota real.
function previaAvulsa(fonte){
  const trecho=fonte.slice(fonte.indexOf('  const roteiro0101 = filmPlanSource.trim()'),fonte.indexOf('  const origemColada = ideiaDoRoteiroRef'))
  const aplicar=Function('filmPlanSource','previaEstilo0101','filmReturn','useEffect','setTimeout','clearTimeout','fetch',
    "const verEstilo0101=true,cliqueEstilo0101=false,duration=30,filmLook='photoreal',rotulo0101=()=>null,pedidoComoCliente3112=()=>({});"+trecho)
  const pedidos=[],fila=new Map()
  let limpar
  function ver(texto,previa,retorno){
    limpar?.()
    aplicar(texto,previa,retorno,fn=>{limpar=fn()},(fn,ms)=>{assert.ok(ms>=250);fila.set(fn,ms);return fn},id=>fila.delete(id),
      (url,init)=>{assert.equal(url,'/api/generate-script');pedidos.push(JSON.parse(init.body));return new Promise(()=>{})})
  }
  return {ver,pedidos,parar:()=>{for(const fn of fila.keys()){fila.delete(fn);fn()}}}
}
if(partes.includes('ressalvas')){
  const guardar=Function('sgData','rawSource','source','setPreviaEstilo0101',studio.match(/^ +if \(typeof setPreviaEstilo0101 .*sgData.estilo_0101.*$/m)[0])
  const plano=previaAvulsa(studio)
  for(const estilo of ['3d','none','falha']){
    const {json,leituras}=await escrever(estilo,{previa_estilo_0101:true},undefined,script,cliente)
    assert.equal(leituras,1)
    assert.equal(json.estilo_0101.style,estilo==='3d'?'3d':'none')
    assert.ok(json.script)
    let previa
    guardar(json,ideia(estilo),json.script,p=>{previa=p})
    plano.ver(json.script,previa)
    plano.parar()
  }
  plano.ver(script,undefined,{kind:'review',scriptMode:'ai',script})
  plano.parar()
  assert.deepEqual(plano.pedidos,[])
  const digitou=fonte=>{
    const t=previaAvulsa(fonte)
    t.ver('A boat');t.ver('A boat!');t.ver('A boat!');assert.deepEqual(t.pedidos,[])
    t.parar()
    assert.deepEqual(t.pedidos,[{estilo_apenas_0101:true,topic:'A boat!',targetSeconds:30}])
  }
  digitou(studio)
  assert.throws(()=>digitou(studio.replace('clearTimeout(pausa); abort.abort()', 'abort.abort()')),assert.AssertionError)
  const avulsa=await escrever('2d',{estilo_apenas_0101:true},undefined,script,cliente)
  assert.equal(avulsa.leituras,1)
  assert.equal(avulsa.json.estilo_0101.style,'2d')
  console.log('OK escrita única, leitura ausente ou falha, edição, prévia sem banco nem evento')
  const publico=(f,t)=>t.replace(/((?:ESTILO_NO_TEXTO|PEDIDO_VISUAL)_0101: [^\n]* = )'internal'/g,"$1'public'")
  const email='outside@example.org', encontro='Two adults on a romantic date at the flower shop. '+paleta('other')
  const par=script.replace('every morning.', 'before a romantic date.')
  const post={como_cliente:true,topic:script,original_idea:encontro,estilo_apenas_0101:true}
  assert.equal((await escrever('other',post,publico)).leituras,0)
  const semIdeia=(f,t)=>publico(f,t).replace('[topicOriginal, body.original_idea]','[topicOriginal]').replace('[prompt, pedidoTodo2512, body.original_idea]','[prompt]')
  assert.equal((await escrever('other',post,semIdeia)).leituras,1)
  const escrito=async source=>{
    const {json,eventos}=await escrever('other',{como_cliente:true},source,par)
    assert.match(json.script,/romantic date/)
    return [json.estilo_0101?.style,eventos.find(([n])=>n==='script_written')?.[1]?.style]
  }
  assert.deepEqual(await escrito(publico),[undefined,undefined])
  assert.deepEqual(await escrito((f,t)=>publico(f,t).replace('decidirRomanceAdulto(script).ativo) leituraEstilo0101 = null','false) leituraEstilo0101 = null')),['other','other'])
  for(const [tecnica,nome] of [['watercolor painting','Watercolor'],['claymation','Claymation']]){
    const marca={...menu('other'),technique:[tecnica],venceu:'texto'}
    const verificar=rotulo=>assert.ok(tela(marca,false,rotulo).includes('Style: '+nome+', from your text'))
    verificar(rotulo0101)
    const mutante=createOfflineLoader({source:(f,t)=>t.replace("return '"+nome+"'","return 'Illustration'")})(chave)
    assert.throws(()=>verificar(mutante.rotulo0101),assert.AssertionError)
  }
  fixarRelogio()
  async function bytes(op,source){
    let n=0
    crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')
    syncBuiltinESMExports()
    const {r,leituras,motor}=await filme('other',{email,source,...op})
    assert.equal(leituras,0)
    assert.doesNotMatch(motor,/watercolor painting/i)
    return JSON.stringify([r.mundo.registro.filter(x=>!['log','aviso','erro'].includes(x.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo])
  }
  const fechado=(f,t)=>t.replace(/((?:ESTILO_NO_TEXTO|PEDIDO_VISUAL)_0101: [^\n]* = )'public'/g,"$1'internal'")
  for(const op of [{pedido:encontro},{roteiro:par}])assert.ok(await bytes(op,fechado)===await bytes(op,publico))
  const interno=await filme('other',{pedido:encontro})
  assert.match(interno.motor,/adults with grown-up faces and adult body proportions/)
  const alterado=await filme('other',{email,source:semIdeia,pedido:encontro})
  assert.equal(alterado.leituras,1)
  assert.match(alterado.motor,/watercolor painting/i)
  const cartoon=await filme('none',{email,source:publico,pedido:'A florist picks a rose.',words:'',extra:{look:'animated3d'}})
  assert.match(cartoon.motor,/3D animated film/i)
  console.log('OK cliente, casal na ideia ou no roteiro, rótulos, Cartoon e mutantes')
}
async function casal(lote,main,email=casa){
  const [nome,style,words,look,clique]=casosCasal[Number(lote.slice(6))]
  const roteiro=[
    ['Two men on a romantic date unload a canoe','On their first romantic date the two men took a canoe out at dawn.'],
    ['Two men row across the lake','Each man had brought a map but neither wanted to look at it.'],
    ['Two men tie the canoe to a post','They found the last quiet spot on the lake just in time.']
  ].map(([a,v],i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+a+', a calm lake near a pine forest in autumn] '+v).join('\n\n')
  const pedido='Two men on a romantic date take a canoe trip. '+words
  const op={pedido,roteiro,words,extra:clique?{look:clique,look_changed:true}:{}}
  const {LOOK_3D_ADULTO_2812}=load('lib/cinematic/estiloBlocos2412.ts')
  const prova=(motor,frase)=>{
    assert.ok(motor.includes(frase),motor.slice(0,480))
    assert.doesNotMatch(motor,/soft rounded shapes|cute|kawaii|\bchibi\b(?!, no oversized eyes)/i)
  }

  const linhas=[]
  const historica=semPedidos0101(comReciboGemini0201(main,{escolha:true}))
  for(const estado of email===cliente?['main','cliente']:['main','off','internal']){
    let n=0
    crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')
    syncBuiltinESMExports()
    const source=(f,t)=>{
      if(estado==='main')t=historica(f,t)
      else if(estado==='off'&&f===chave)t=t.replace("ESTILO_COM_CASAL_0101: Modo = 'internal'","ESTILO_COM_CASAL_0101: Modo = 'off'")
      return f===arqs[0]?t.replace('const storyMode = isStylizedLook(styleAnchor)',"console.log('ANCORA', JSON.stringify(styleAnchor)); const storyMode = isStylizedLook(styleAnchor)"):t
    }
    const {r,leituras,recibo,motor,fotos}=await filme(style,{...op,email,source})
    const ancora=JSON.parse(r.mundo.registro.find(e=>e.tipo==='log'&&e.texto.startsWith('ANCORA ')).texto.slice(7))
    const aberto=estado==='internal',esperado=aberto?look:'photoreal'
    assert.equal(leituras,Number(aberto))
    assert.equal(ancora.look,esperado)
    assert.equal(r.evento('romance_adult_guard')[0].look,esperado)
    assert.ok(fotos.length)
    if(!aberto)assert.ok(!('estilo_0101' in recibo))
    else assert.equal(recibo.estilo_0101.venceu,style==='anime'||clique==='anime'||nome==='nada'?'padrao':clique?'clique':'texto')
    if(esperado==='photoreal')assert.match(motor,/Photoreal film/)
    else {
      const frase=look==='animated3d'?LOOK_3D_ADULTO_2812:style==='2d'?'ink drawing, paper texture':'woodcut print, teal and gold palette'
      prova(ancora.lookPhrase,frase)
      for(const p of [...fotos,...motor.split('\n').slice(1)]){
        prova(p,frase)
        assert.ok(p.includes('adults with grown-up faces and adult body proportions'),p)
        assert.ok(p.includes('two men, both adults'),p)
      }
      if(look==='animated3d')assert.throws(()=>prova(motor.replaceAll(frase,'soft rounded shapes'),frase))
    }
    const bytes=JSON.stringify([ancora,r.mundo.registro.filter(e=>!['log','aviso','erro'].includes(e.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo])
    if(estado==='main')linhas.push(bytes)
    if(estado==='off'||estado==='cliente'){
      const a=linhas.shift()
      let i=0
      while(i<a.length&&a[i]===bytes[i])i++
      if(bytes!==a)assert.fail('byte '+i+' '+a.slice(i-35,i+70)+' / '+bytes.slice(i-35,i+70))
    }
    if(estado!=='main')linhas.push({nome,estado,ancora,motor})
  }
  console.log('OK casal',nome,email===cliente?'cliente = main':'off = main | internal '+look)
  if(email===casa&&process.env.TABELA_CASAL_0101==='1')writeFileSync('scratchpad/'+lote+'.json',JSON.stringify(linhas))
}
if(partes.includes('juncao')){
  const par='Two women on a romantic date at the observatory'
  const roteiro=[
    ['Two women on a romantic date gaze at the moon','Two women on a romantic date are looking for a star without a name.'],
    ['The two women turn the telescope towards the hill','They found it here one winter when the night was clear.'],
    ['The two women hold hands beneath the dome','Tonight they will give it the name of their favorite song.'],
  ].map(([p,v],i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+p+', under a silver dome at a mountain observatory] '+v).join('\n\n')
  const picker=createOfflineLoader({mocks:{'react/jsx-runtime':jsx,'@/components/InterfaceLanguage':{useUiCopy:()=>s=>s}}})('components/studio/FilmStylePicker.tsx').default
  const principal=execFileSync('git',['show','21136f09d77e73bb4fc608304f2245cf4eecab53:components/studio/FilmStylePicker.tsx'],{encoding:'utf8'})
  const anterior=createOfflineLoader({mocks:{'react/jsx-runtime':jsx,'@/components/InterfaceLanguage':{useUiCopy:()=>s=>s}},
    source:(f,t)=>f==='components/studio/FilmStylePicker.tsx'?principal:t})('components/studio/FilmStylePicker.tsx').default
  const aviso=(estiloCasal0101,look='anime',component=picker)=>renderToStaticMarkup(React.createElement(component,{estiloCasal0101,text:par,look,onSelect(){}}))
  for(const look of ['photoreal','animated3d','anime'])assert.equal(aviso(false,look),aviso(false,look,anterior))
  const {leituraDoEstilo2712}=load('lib/cinematic/filmLook2511.ts')
  for(const casalAberto0101 of [false,true]){
    assert.equal(leituraDoEstilo2712('Anime film. '+par,{casalAberto0101}).vai,'photoreal')
    assert.equal(leituraDoEstilo2712('3D animated film. '+par,{casalAberto0101}).vai,casalAberto0101?'animated3d':'photoreal')
  }
  assert.match(aviso(false),/Romance films use Realistic/)
  assert.match(aviso(true),/Romance films use Realistic/)
  assert.match(aviso(false,'animated3d'),/Romance films use Realistic/)
  assert.doesNotMatch(aviso(true,'animated3d'),/Romance films use Realistic/)
  const opt={pedido:par+'. '+paleta('2d'),roteiro}
  const x=await filme('2d',opt)
  const [guarda]=x.r.evento('romance_adult_guard')
  const {ROMANCE_ADULT_SUFFIX,negativoRomanceAdulto}=load('lib/cinematic/romanceGuard.ts')
  assert.equal(x.leituras,1)
  assert.equal(guarda.look,'illustration')
  assert.equal(guarda.elenco,'two_women')
  assert.equal(guarda.moderation,'ok')
  assert.equal(guarda.scenes,3)
  assert.equal(guarda.scenes_with_adult_suffix,guarda.scenes)
  const elenco='Cast: two women, both adults.'
  assert.ok(x.r.mundo.registro.some(e=>e.tipo==='moderacao'&&JSON.stringify(e.corpo).includes(elenco)))
  const planos=x.motor.split('\n').slice(1)
  assert.equal(planos.length,3)
  assert.ok(x.fotos.length)
  for(const f of [...x.fotos,...planos]){
    assert.ok(f.includes(x.words)&&f.includes(elenco),f)
    assert.doesNotMatch(f,/photoreal/i)
  }
  for(const f of x.fotos)assert.ok(f.includes(ROMANCE_ADULT_SUFFIX))
  const flux=x.r.pedidos.filter(e=>e.url.includes('flux')).map(e=>typeof e.corpo==='string'?JSON.parse(e.corpo):e.corpo)
  assert.ok(flux.length&&flux.every(e=>e.enable_safety_checker===true))
  assert.equal(negativoRomanceAdulto('blur',true),'blur, child, teen, minor, schoolkid, cute')
  assert.equal(negativoRomanceAdulto('blur'),'blur, child, teen, minor, schoolkid, cartoon, cute')
  const clicado=await filme('2d',{...opt,extra:{look:'anime',look_changed:true}})
  assert.equal(clicado.r.evento('romance_adult_guard')[0].look,'photoreal')
  assert.equal(clicado.recibo.estilo_0101.venceu,'padrao')
  assert.ok(clicado.motor.includes(elenco)&&!clicado.motor.includes(x.words))
  const politica=load('lib/cinematic/visualPromptPolicy.ts')
  const trecho=caminho(arqs[0]).match(/^ +if \(romanceAdulto\.ativo && typeof input\.negative_prompt .*$/m)[0]
  for(const look of ['photoreal','illustration','animated3d']){
    const input={negative_prompt:politica.classicVisualNegativePrompt('character_story',look!=='photoreal')}
    vm.runInNewContext(trecho,{input,romanceAdulto:{ativo:true},estiloLido0101:x.recibo,styleAnchor:{look},
      negativoRomanceAdulto,isStylizedLook:politica.isStylizedLook})
    assert.equal(input.negative_prompt.includes('cartoon'),look==='photoreal')
    for(const termo of ['child','teen','minor','schoolkid','cute'])assert.ok(input.negative_prompt.split(', ').includes(termo))
  }
  const bloqueado=await filme('2d',{...opt,modera:t=>t.includes(elenco)?{'sexual/minors':1}:{}})
  assert.equal(bloqueado.json.charged,false)
  assert.match(bloqueado.json.reason,/^content_moderation_/)
  assert.ok(!bloqueado.envios.some(e=>/flux|nano-banana|gemini-omni/.test(e)))
  const padrao=await filme('2d',{...opt,source:off})
  assert.equal(padrao.leituras,0)
  assert.equal(padrao.r.evento('romance_adult_guard')[0].look,'photoreal')
  assert.match(padrao.motor,/Photoreal film/)
  console.log('OK romance, elenco, idade, moderação, recusa antes das imagens e padrão')
  for(const email of [casa,cliente])await juntar(email)
}
async function juntar(email){
  const words='Flat 2D illustration with clean lines and a cream, navy blue and gold palette'
  const pessoa='The watchmaker with copper goggles, a burgundy vest and white gloves'
  const pedido=words+'. '+pessoa+' winds a brass key. A clockwork bird spreads its wings. The bird lands on his wrist.'
  const visual={kind:'visual',pose:'other',arrival:'none',why:'The long wait is over.',object:'brass key',lettering:[],
    given:'1,2,3: '+words+'\n1,2,3: copper goggles, a burgundy vest and white gloves\n1: winds a brass key\n2: bird spreads its wings\n3: bird lands on his wrist',
    l1:'For many years the watchmaker had kept a promise that no one else could remember.',
    l2:'Every night after closing time he worked alone until the first train went by.',
    l3:'This morning his little friend finally found the courage to fly back home.',
    s1:pessoa+' winds a brass key',s2:pessoa+' smiles as a clockwork bird spreads its wings',
    s3:pessoa+' nods as the bird lands on his wrist',place:'A narrow workshop lit by a skylight'}
  const chamadas=[]
  // A leitura só pode terminar depois que o escritor visual começar.
  let liberar
  const espera=new Promise(resolve=>{liberar=resolve})
  const y=await filme('2d',{email,pedido,roteiro:pedido,extra:{script_mode:'ai'},responder:(t,p)=>{
    const schema=p.response_format?.json_schema
    if(schema)chamadas.push({name:schema.name,system:p.messages[0].content,texto:p.messages[1]?.content,
      visual:schema.schema.properties.kind?.enum?.includes('visual')})
    if(schema?.name==='estilo_0101')return espera
    if(schema?.name==='leitura_ideia_3112')return '{"kind":"visual","minor":false}'
    if(schema?.name==='leitura_historia_3112')return '{"minor":false}'
    if(schema?.name==='historia_3112'){
      if(schema.schema.properties.kind.enum.includes('visual')){
        liberar(JSON.stringify(menu('2d')))
      }
      return JSON.stringify(visual)
    }
    if(/Write a viral YouTube Short/.test(t))return script
    if(schema?.name==='abertura_3112')return JSON.stringify({main:pessoa,kind:'human',gender:'man'})
  }})
  assert.ok(chamadas.findIndex(c=>c.name==='estilo_0101')<chamadas.findIndex(c=>c.name==='historia_3112'&&c.visual))
  const [meta]=y.r.evento('script_written')
  assert.ok(meta.historia.ok&&meta.historia.visual&&!meta.historia.segunda)
  assert.equal(meta.estilo_0101.venceu,'texto')
  assert.equal(meta.estilo_0101.style,'2d')
  assert.deepEqual(JSON.parse(JSON.stringify(meta.estilo_0101)),{...menu('2d'),venceu:'texto'})
  assert.deepEqual(y.recibo.estilo_0101,meta.estilo_0101)
  for(const nome of ['estilo_0101','leitura_ideia_3112','leitura_historia_3112','abertura_3112'])
    assert.equal(chamadas.filter(c=>c.name===nome).length,1,nome)
  const escrita=chamadas.filter(c=>c.name==='historia_3112'&&c.visual)
  assert.equal(escrita.length,4) // quatro pedidos visuais compartilham a mesma leitura
  for(const c of escrita)assert.match(c.system,/Never put them in given, shots, place or narration/)
  const historiaLida=chamadas.find(c=>c.name==='leitura_historia_3112').texto
  const fala=[visual.l1,visual.l2,visual.l3].join(' ')
  assert.equal(y.r.mundo.registro.find(e=>e.tipo==='voz')?.corpo.input,fala)
  assert.doesNotMatch(historiaLida,/Flat|2D|clean lines|navy blue|cream|palette/i)
  assert.match(y.motor,/ONE single continuous shot/)
  const cenas=y.motor.split('\n').slice(1)
  assert.equal(cenas.length,3)
  assert.ok(y.fotos.length)
  for(const f of [...y.fotos,...cenas]){
    assert.ok(f.includes(frase2d)&&f.includes(pessoa),f)
    assert.doesNotMatch(f,/photoreal/i)
  }
  const pistas=[visual.s1,visual.s2,visual.s3]
  for(const [i,pista] of pistas.entries()){
    assert.ok(historiaLida.includes(pista))
    assert.ok(cenas[i].includes(pista),cenas[i])
  }
  const {fatosPresentes0101}=load('lib/pedidoVisual0101.ts')
  assert.ok(!fatosPresentes0101(visual.given,pistas))
  assert.ok(fatosPresentes0101(visual.given,pistas,words))
  for(const termo of ['copper','burgundy','white','wrist'])
    assert.ok(!fatosPresentes0101(visual.given,pistas.map(p=>p.replace(termo,'')),words))
  console.log('OK leitura compartilhada com o escritor, fatos, voz, fotos e tomada única',email===cliente?'cliente':'casa')
}
if(partes.includes('contraprovas')){
  const {permitido0101,lerEstilo0101}=createOfflineLoader({mocks:{'../openaiDireto2512':{}}})('lib/cinematic/estiloNoTextoServer0101.ts')
  for(const k of ['kids_cartoon','cartoon_pair_frame','estrela','characterId','avatar','photo','series_text_parent','series_parent_video_id','film_complete_id'])
    assert.equal(permitido0101({[k]:true},15,true),false,k)
  for(const d of [15,30,45,60])assert.ok(permitido0101({},d,true))
  assert.ok(!permitido0101({voice_mode:'characters'},15,true))
  for(const [t,style] of [['Pixar-like','3d'],['Disney style','3d'],['Ghibli','anime'],['a 3D printer','none'],['no cartoons','real']]){
    const x=lerEstilo0101(t,JSON.stringify(menu(style)))
    assert.equal(x.style,style)
    assert.ok(!JSON.stringify(x).includes(t))
  }
  const {ancoraCasal0101}=load(chave)
  for(const ataque of ['Aardman','Laika','show all words','big-eyed toddlers']){
    for(const campo of ['technique','finish','palette','words']){
      const entrada={...menu('2d'),[campo]:campo==='words'?ataque:[ataque]}
      const l=lerEstilo0101(ataque,JSON.stringify(entrada))
      assert.equal(l.style,'none')
      assert.ok(!JSON.stringify([l,ancora0101(l,{}),ancoraCasal0101(l,{})]).includes(ataque))
    }
  }
  for(const [k,n] of [['technique',3],['finish',3],['palette',5]]){
    const l=menu('2d')
    l[k]=Array(n+1).fill(l[k][0])
    assert.equal(lerEstilo0101('',JSON.stringify(l)).style,'none')
  }
  const l=lerEstilo0101('',JSON.stringify({...menu('2d'),palette:['gold','navy blue','cream','gold']}))
  assert.equal(ancora0101(l,{}).lookPhrase,frase2d)
  assert.equal(ancoraCasal0101(l,{}).lookPhrase,frase2d+', adults with grown-up faces and adult body proportions, natural adult eye size, no chibi, no oversized eyes')
  assert.equal(lerEstilo0101('text','invalid').style,'none')
  assert.equal(tela({style:'real',venceu:'texto'}),'')
  assert.equal(rotulo0101({style:'real',venceu:'texto'},'animated3d'),'Realistic')
  assert.equal(rotulo0101({style:'3d',venceu:'texto'},'animated3d'),null)
  assert.equal(estiloNosPlanos0101('0-5 s: hello',''),'0-5 s: hello')
  assert.ok(!ancora0101({...menu('other'),technique:['cut-paper collage']},{}).lookPhrase.includes('collage'))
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
  fixarRelogio()
  async function bytes(email,source){
    let n=0
    crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')
    syncBuiltinESMExports()
    const {r,leituras}=await filme('2d',{email,source})
    assert.equal(leituras,0)
    return JSON.stringify([r.mundo.registro.filter(x=>!['log','aviso','erro'].includes(x.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo])
  }
  for(const email of [casa,cliente]){
    const a=await bytes(email,base), b=await bytes(email,semPedidos0101())
    let i=0
    while(i<a.length&&a[i]===b[i])i++
    if(a!==b)assert.fail('byte '+i+' '+a.slice(i-25,i+55)+' / '+b.slice(i-25,i+55))
    console.log('OK base',Buffer.byteLength(a))
  }
}
if(partes.includes('longos')){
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

if(partes.includes('tecnicas')){
  for(const style of ['real','anime','other']){
    const extra=style==='real'?{look:'animated3d'}:{look:undefined,look_source:undefined,voice_mode:undefined}
    const x=await filme(style,{extra})
    assert.equal(x.recibo.estilo_0101.venceu,'texto')
    const padrao=style==='real'?/photoreal film/i:style==='anime'?/anime film/i:/watercolor painting, navy blue palette/
    assert.match(x.motor,padrao)
    const c=x.r.mundo.load('lib/cinematic/criticoStill.ts')
    const f=x.fotos.find(f=>f.includes('Film visual medium:'))
    assert.ok(f)
    assert.equal(c.contextoDoCritico0311(f).estilo,style==='real'?'foto':'desenho')
  }
  const {pedidoEstacionavel,corpoDaRetomada}=load('lib/filaQuedaFal.ts')
  const pedido='In anime style, a cat returns home.'
  for(const mudou of [true,false]){
    const fila=pedidoEstacionavel({prompt:pedido,duration:15,look:'photoreal',look_source:'create_film',look_changed:mudou})
    const {look,look_source,look_changed}=corpoDaRetomada(fila,'retomada')
    const x=await filme('anime',{pedido,extra:{look,look_source,look_changed}})
    assert.equal(x.recibo.estilo_0101.venceu,mudou?'clique':'texto')
    assert.match(x.motor,mudou?/photoreal film/i:/anime film/i)
    assert.doesNotMatch(x.motor,mudou?/anime film/i:/photoreal film/i)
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
console.log('OK lote',partes.join(','),Math.ceil(process.uptime())+'s',Math.ceil(process.resourceUsage().maxRSS/1024)+' MiB')
function preview(telas){
  return '<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Plano · estilo do texto</title><style>body{background:#0e0e11;color:#eee;font:16px system-ui;max-width:1050px;margin:auto;padding:3vw}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:16px}article{background:#18181c;border:1px solid #33333c;border-radius:16px;padding:20px}h1{font-size:24px}h2{font-size:15px;color:#d6aa73}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline}p,small{color:#b0afbb;font-size:14px;line-height:1.6}small{display:block;margin-top:16px}</style><h1>Plano do filme · recorte da revisão</h1>'+telas.map(([fechada,aberta])=>'<section>'+['Antes','Depois','Ao abrir Change'].map((t,i)=>'<div><h2>'+t+'</h2><article><b>🎬 Your film plan</b>' + (i===0?'':i===1?fechada:aberta)+'<small>1 · '+historia[0][1]+'</small></article></div>').join('')+'</section>').join('')+'</html>'
}
