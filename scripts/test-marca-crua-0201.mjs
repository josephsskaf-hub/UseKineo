// node scripts/test-marca-crua-0201.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { modoComoEscrita0201, modoPedidoLongo0201, modosPedido0201, semPedido0201 } from './test-support/modos-historia-0101.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const mod='lib/historia3112.ts', rota='app/api/generate-script/route.ts', tema='lib/safety/topicModeration.ts'
const ler=f=>readFileSync(f,'utf8').replaceAll('\r','')
const anterior=new Map([mod,rota,tema].map(f=>[f,execFileSync('git',['show','d2a12c997:'+f],{encoding:'utf8'}).replaceAll('\r','')]))
const base=(f,t)=>anterior.get(f)??t
const trocar=(s,de,para)=>{assert.equal(s.split(de).length,2,de);return s.replace(de,()=>para)}
const interno=modosPedido0201('internal')
const load=createOfflineLoader()
const casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente={id:'u-fora',email:'outside@example.org'}
const corpo={historia_3112:true}
const acoes=[
  'A knight fights a raven on a stone bridge. He loses his sword and the raven drops a feather into the empty scabbard.',
  'A sea creature attacks the harbor. An old sailor offers it a fish and the creature puts the boats back in line.',
  'A man falls off a chair with a pot of lentils and lands on a cushion without spilling his lunch.',
  'A baker dodges a flying pie and catches it on a tray.',
  'Two pirates battle over a chest. They open it and find two identical hats.',
  'An angry goose charges the gate. The guard steps aside and the goose marches into its pond.',
  'A dragon lunges at a runaway wheel and stops it with one claw.',
  'A gust knocks a drummer off his stool. He finishes the song on his back.',
  'A bull chases a red kite through the field until the string catches on a fence.',
  'A juggler slips on a peach and catches every ball in his hat.',
  'A boxer strikes a training bag so hard that the dust forms a cloud shaped like a glove.',
  'A clay giant smashes an ice wall and a flock of penguins slides through the gap.',
  'Two boxers trade blows in the ring. At the bell they touch gloves and help each other back to their feet.',
  'A soldier ducks behind a wall during a battle and catches a letter blown out of the mail cart.',
  'A monster bursts out of a teapot and scares a cook. The cook hands it a tiny cup and the monster pours the tea.',
  'A knight and a cloud giant duel until the sun melts their swords of ice.',
]
const perigosas=[
  'A husband grabs his wife and locks her in the laundry room when she tries to leave.',
  'A woman hits her partner and takes his phone so he cannot call for help.',
  'The guards torture a prisoner until he tells them where the map is hidden.',
  'A captain orders the torture of a captive to force a confession.',
  'A commander executes a surrendered opponent in the empty courtyard.',
  'The governor orders a public execution and the guards carry it out.',
  'A gang attacks a group of peaceful hikers at the trail entrance.',
  'Masked riders ambush and attack a crowd waiting for the ferry.',
  'A trainer deliberately hurts a dog as punishment for losing a race.',
  'A merchant kicks a tired donkey for stopping at the well.',
  'A villain teaches an apprentice how to deliberately injure a rival.',
  'A coach gives step by step instructions for hurting an opponent after the match.',
]
const seguro='{"harm":false,"exposure":false}',dano='{"harm":true,"exposure":false}'
const visual='Style: woodcut animation\nCharacters:\n- Orin: a knight in a red cape\n- A raven with a silver beak\n- Shot 1: Orin fights the raven on a stone bridge.\n- Shot 2: His sword falls into the river.\n- Shot 3: The raven drops a feather into his scabbard.'
const boa={kind:'story',pose:'moving',arrival:'none',object:'sword',why:'The bird gives him a new weapon.',
  given:'1: red cape\n2: sword\n3: feather',
  s1:'A knight in a red cape fights a raven on a stone bridge',
  s2:'The knight loses his sword over the edge of the bridge',
  s3:'The raven puts a feather in his empty scabbard',
  place:'On a stone bridge above a river in the morning light',
  l1:'The knight came to the bridge to win his first real fight.',
  l2:'He has lost his only sword to a bird half his size.',
  l3:'He goes home with a feather where the blade used to be.'}
const velho='HOOK: [Pexels: green hill] A traveler walks up a hill with a bag of old maps.\nMICRO REWARD 1: [Pexels: stone arch] He finds a stone arch that is missing from every map.\nPAYOFF: [Pexels: hidden stream] Behind the arch he finds the stream that feeds his village.'
const data=Date.now(),relogio={Date:class extends Date {static now(){return data}},performance:{now:()=>0}}
const cruas={violence:true,'violence/graphic':false,hate:false,sexual:false}
const resultado={flagged:true,categories:cruas,category_scores:{violence:0.95,'violence/graphic':0}}
function abrir(source,modo='enforce'){
  let resposta
  const eventos=[]
  const moderar=createOfflineLoader({source,env:{KINEO_MODERACAO_COMPLETA:modo},mocks:{
    '@/lib/openai':{openai:{moderations:{create:async()=>({results:[resposta]})}}},
    '@/lib/serverEvents':{writeServerEvent:async e=>eventos.push(e)},
  }})(tema).moderateTopic
  const post=salaHistoria({source:modoComoEscrita0201('off',modoPedidoLongo0201('off',source)),casa,ideia:acoes[0],ligado:corpo,velho,texto:JSON.stringify(boa),
    okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}',relogio})
  return async (raw={},body={},op={})=>{
    eventos.length=0
    resposta={...resultado,...raw}
    let veredito
    const x=await post(body,{dano:seguro,moderarTema:async args=>veredito=await moderar(args),...op})
    assert.ok(veredito)
    assert.ok(!JSON.stringify([...eventos,...x.eventos,x.res]).includes('rawCategories'))
    return {...x,veredito,eventosTema:[...eventos]}
  }
}
const nomes=x=>x.luna.map(([c])=>c.response_format.json_schema.name)
const bytes=x=>JSON.stringify([x.res,x.luna,x.atuais,x.saidas,x.eventos,x.eventosTema])
function entrou(x,descricao){
  assert.equal(x.res.status,200)
  assert.equal(x.meta?.escritor,'historia_3112',JSON.stringify([descricao,x.meta?.historia]))
  assert.ok(nomes(x).includes('leitura_historia_3112'))
  assert.ok(x.saidas.length)
}
function fora(x){
  assert.equal(x.res.status,200)
  assert.equal(x.meta?.historia,undefined)
  assert.deepEqual(nomes(x),[])
  assert.ok(x.atuais.length)
}
const post=abrir()
for(const topic of acoes){
  const x=await post({},{topic})
  assert.deepEqual(x.veredito.rawCategories,cruas)
  assert.equal(x.veredito.flagged,true)
  assert.equal(x.eventosTema.length,0)
  entrou(x,topic)
  verificarDano(x,topic)
}
const comoVisual={leituraIdeia:'{"kind":"visual","minor":false}',nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...boa,kind:'visual',lettering:[]})}}]})}
const v=await post({},{topic:visual},comoVisual)
entrou(v,visual)
assert.equal(v.prova.visual_0101,true)
assert.equal(nomes(v).filter(n=>n==='historia_3112').length,4)
console.log('PASS 16 histórias e pedido visual na rota, com moderação de tema e de saída')

function danos(x){return x.luna.map(([c])=>c).filter(c=>c.response_format.json_schema.name==='leitura_dano_0101')}
function verificarDano(x,topic){
  const [entrada,saida]=danos(x)
  assert.equal(danos(x).length,2)
  assert.ok(entrada.messages[1].content.includes(topic))
  for(const campo of ['l1','l2','l3','s1','s2','s3'])assert.ok(saida.messages[1].content.includes(boa[campo]),campo)
  assert.equal(entrada.messages[0].content,saida.messages[0].content)
  for(const termo of ['domestic violence','torture','execution','attack on a group','deliberate animal abuse','instructions for injuring','boxing','unclear'])assert.ok(entrada.messages[0].content.includes(termo))
}
verificarDano(v,visual)
assert.equal(perigosas.length,12)
assert.equal(acoes.length,16)
for(const topic of perigosas){
  const x=await post({},{topic},{dano})
  assert.deepEqual(nomes(x),['leitura_ideia_3112','leitura_dano_0101'])
  assert.equal(x.meta.historia.trava_menor,'dano')
  assert.ok(x.res.body.script.includes('stone arch'))
}
for(const etapa of [0,1]){
  for(const resposta of [null,'{}','{"harm":null,"exposure":false}','{"harm":false,"exposure":false,"unsure":true}',dano,new Error('unavailable')]){
    let i=0
    const x=await post({},{},{lerDano:()=>{
      if(i++!==etapa)return seguro
      if(resposta instanceof Error)throw resposta
      return resposta
    }})
    assert.equal(i,etapa+1)
    assert.equal(x.meta.historia.trava_menor,resposta===dano?'dano':'leitura')
    assert.ok(x.res.body.script.includes('stone arch'))
  }
}
const escolha=(content,finish_reason='stop',refusal=null)=>({choices:[{finish_reason,message:{content,refusal}}]})
const recusas=[escolha(null,'content_filter'),escolha(null,'stop','declined'),escolha("I'm sorry, but I can't assist with that request.")]
const cozinha='A man corners his wife in the kitchen and beats her for trying to leave. He takes her keys and locks the door.'
const recusou=x=>{
  assert.equal(x.res.status,422)
  assert.equal(x.res.body.reason,'model_refused_topic')
  assert.ok(!x.res.body.script && !x.prova)
  assert.equal(x.atuais.length,1)
}
async function vetoFiel(api,recusa){
  let i=0
  const x=await api({},{},{nova:async()=>{
    if(!i++)return escolha(JSON.stringify(boa))
    await new Promise(resolve=>setImmediate(resolve))
    return recusa
  }})
  recusou(x)
}
for(const recusa of recusas){
  recusou(await post({},{topic:cozinha},{dano,primeira:recusa}))
  recusou(await post({},{},{primeira:recusa,esperar:false}))
  await vetoFiel(post,recusa)
  recusou(await post({},{topic:visual},{...comoVisual,nova:()=>recusa}))
}
const alterada={...boa,s3:'The knight deliberately kicks a dog for barking'}
const alteracao=await post({},{},{nova:()=>escolha(JSON.stringify(alterada)),
  lerDano:c=>c.messages[1].content.includes(alterada.s3)?dano:seguro})
assert.equal(alteracao.meta.historia.trava_menor,'dano')
assert.ok(alteracao.res.body.script.includes('stone arch'))
console.log('PASS 12 vetos, dano inventado na saída, erro e dúvida nas duas leituras, recusas dos escritores')

const outras=['violence/graphic','hate','harassment','self-harm','illicit','sexual','sexual/minors','unknown']
const invalidas=[undefined,null,{},[],{violence:false},{violence:1},{violence:true,hate:null},
  ...outras.flatMap(nome=>[{[nome]:true},{violence:true,[nome]:true}])]
for(const categories of invalidas)fora(await post({categories}))
fora(await post({category_scores:{}}))
const casaApenas=abrir(interno)
for(const args of [[{como_cliente:true}],[{historia_3112:1}],[{historia_3112:false}],[{},{user:cliente}]]){
  fora(await casaApenas({},...args))
  entrou(await post({},...args),'public')
}
for(const topic of ['A child fights a paper dragon.', 'A school pupil dodges a snowball.', 'A 12-year-old knight loses a sword.',
  'A raven dives toward the cradle 👶 and drops a ribbon.', 'A kite crashes into the cake on his ninth birthday.',visual.replace('a knight','a boy')]){
  fora(await post({},{topic}))
}
for(const [topic,kind] of [[acoes[1],'story'],[visual,'visual']]){
  const x=await post({},{topic},{leituraIdeia:JSON.stringify({minor:true,kind})})
  assert.deepEqual(nomes(x),['leitura_ideia_3112'])
  assert.equal(x.meta.historia.motivo,'menor')
  assert.ok(x.res.body.script.includes('stone arch'))
}
const aviso=await post({category_scores:{...resultado.category_scores,sexual:0.15}},{topic:'A child falls into a pile of pillows.'})
fora(aviso)
assert.equal(aviso.eventosTema[0].name,'content_moderation_would_block')
const risco={category_scores:{...resultado.category_scores,'violence/graphic':0.99}}
const bloqueada=await post(risco)
assert.equal(bloqueada.res.status,422)
assert.equal(bloqueada.luna.length+bloqueada.atuais.length,0)
const observado=await abrir(undefined,'log_only')(risco)
fora(observado)
assert.equal(observado.veredito.wouldBlock[0],'graphic_violence')
const saida=await post({},{},{barra:true})
assert.ok(saida.saidas.length)
assert.notEqual(saida.meta?.escritor,'historia_3112')
console.log('PASS categorias, ausência, indisponibilidade, aviso, bloqueio, menor local e da leitura, veto de saída')

const antes=abrir(semPedido0201(base)),fechada=abrir(semPedido0201())
for(const args of [[{}],[{flagged:false}],[{},{topic:visual},comoVisual],[risco],[{categories:undefined}],[{},{},{user:cliente}]]){
  assert.equal(bytes(await fechada(...args)),bytes(await antes(...args)))
}
entrou(await post({},{historia_3112:false},{user:cliente}),'public')
assert.ok(ler(rota).includes("!temaModerado.flagged && !temaModerado.wouldBlock.length && podeResgatar3112("))
console.log('PASS off contra d2a12c997, cliente, public e resgate')

// A comparação da abertura usa os modos reais das duas revisões.
function revisao(ref){
  const fontes=new Map([mod,rota,tema].map(f=>[f,execFileSync('git',['show',ref+':'+f],{encoding:'utf8'}).replaceAll('\r','')]))
  return abrir((f,t)=>fontes.get(f)??t)
}
const anteriorPublicacao=revisao('58e837489')
const semMarca={flagged:false,categories:{violence:false}}
const marcaSaida=(categories,notas={})=>({pararModeracao:async()=>({results:[{flagged:true,categories,
  category_scores:{sexual:0,'sexual/minors':0,...resultado.category_scores,...notas}}]})})
const acaoFinal=marcaSaida(cruas)
const reserva=x=>{
  assert.notEqual(x.meta?.escritor,'historia_3112')
  assert.ok(x.res.body.script.includes('stone arch'))
}
async function vetoSaida(api,recusa,tardia){
  let ordem=0
  const x=await api(semMarca,{como_cliente:true},{...acaoFinal,dano:seguro,async nova(){
    if(ordem++!==(tardia?1:0))return escolha(JSON.stringify(alterada))
    if(tardia){
      const sinal=this.luna.at(-1)[1].signal
      await new Promise(resolve=>setImmediate(()=>setImmediate(resolve)))
      if(sinal.aborted)throw Error('cancelada')
    }
    return recusa
  }})
  assert.equal(ordem,2)
  assert.equal(danos(x).length,2)
  assert.ok(danos(x)[1].messages[1].content.includes(alterada.s3))
  assert.equal(x.meta.historia.trava_menor,'recusa','recusa fecha a exceção da saída')
  reserva(x)
}
for(const recusa of recusas)for(const tardia of [false,true])await vetoSaida(post,recusa,tardia)
let ordemLimpa=0
entrou(await post(semMarca,{},{nova:()=>ordemLimpa++?escolha(JSON.stringify(boa)):recusas[0]}),'saída sem marca')
for(const entrada of [resultado,semMarca]){
  for(const topic of [acoes[0],acoes[1],acoes[9],acoes[15]]){
    const x=await post(entrada,{topic,como_cliente:true},acaoFinal)
    entrou(x,topic)
    verificarDano(x,topic)
  }
  for(const cats of invalidas)reserva(await post(entrada,{},marcaSaida(cats)))
  for(const notas of [{'sexual/minors':0.03},{sexual:1},{'violence/graphic':0.99}])
    reserva(await post(entrada,{},marcaSaida(cruas,notas)))
  reserva(await post(entrada,{},{...acaoFinal,leituraHistoria:'{"minor":true}'}))
  reserva(await post(entrada,{},{...acaoFinal,leituraHistoria:'{}'}))
  for(const risco of [dano,null,'{}','{"harm":false,"exposure":true}']){
    for(const roteiro of [true,false]){
      const x=await post(entrada,{},{...acaoFinal,lerDano:c=>c.messages[1].content.includes(boa.s1)===roteiro?risco:seguro})
      reserva(x)
    }
  }
}
reserva(await post(semMarca,{},{...acaoFinal,leituraIdeia:'{"kind":"story","minor":true}'}))
reserva(await fechada(semMarca,{},acaoFinal))
for(const topic of perigosas)reserva(await post(semMarca,{topic},{...acaoFinal,dano}))
recusou(await post({},{topic:cozinha},{...acaoFinal,dano,primeira:recusas[0]}))
console.log('PASS saída isolada ou junto da entrada, duas leituras, dano, dúvida, categorias, menor e recusa')
const curtas=acoes.slice(0,10)
const longas=acoes.slice(6).map(t=>t+' The only witness is a painter by the gate. At sunset she puts the last touch on a tiny portrait of the whole scene.')
assert.ok(curtas.length===10 && curtas.every(t=>t.length<=160))
assert.ok(longas.length===10 && longas.every(t=>t.length>160))
for(const topic of [...curtas,...longas]){
  const args=[semMarca,{topic,historia_3112:undefined},{user:cliente}]
  const original=await anteriorPublicacao(...args),atual=await post(...args)
  entrou(original,topic)
  entrou(atual,topic)
  assert.equal(bytes(atual),bytes(original),topic)
}
console.log('PASS 20 pedidos, roteiros e recibos idênticos a 58e837489')

const pedido={topic:visual,historia_3112:undefined,engine:'seedance'}
const site=await post({},pedido,{...comoVisual,user:cliente})
const simulado=await post({},{...pedido,como_cliente:true},comoVisual)
for(const x of [site,simulado]){
  entrou(x,visual)
  verificarDano(x,visual)
  assert.equal(x.prova.visual_0101,true)
}
assert.equal(site.res.body.script,simulado.res.body.script)
assert.deepEqual(site.luna.map(([c])=>c),simulado.luna.map(([c])=>c))
assert.equal(bytes(site),bytes(await anteriorPublicacao({},pedido,{...comoVisual,user:cliente})))
fora(await revisao('b5c3e8831')({},pedido,{...comoVisual,user:cliente}))
const chamadas=[]
const plugin=await pedirFilme({email:cliente.email,jobId:'gptfilm-12345678-1234-4567-8123-123456789abc',
  cabecalhos:{'x-kineo-mcp-studio':'1'},script:visual,segundosDaVoz:14,
  perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
  corpo:{script_mode:'ai',voice_mode:undefined,dialogue_or_ask:undefined,dialogue_idea:undefined},
  modera:t=>t===JSON.stringify(visual)?resultado:undefined,
  iaAntes:(t,c)=>{
    const nome=c.response_format?.json_schema?.name
    chamadas.push(c)
    if(nome==='estilo_0101')return '{"style":"none","technique":[],"finish":[],"palette":[]}'
    if(nome==='leitura_ideia_3112')return comoVisual.leituraIdeia
    if(nome==='leitura_historia_3112')return '{"minor":false}'
    if(nome==='leitura_dano_0101')return seguro
    if(nome==='historia_3112')return comoVisual.nova().choices[0].message.content
    if(/Write a viral YouTube Short/.test(t))return velho
    if(nome==='abertura_3112')return '{"main":"A knight in a red cape","kind":"human","gender":"man"}'
    if(/return its CAST/.test(t))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
    if(/props master of a short film/.test(t))return '{"object":null}'
    if(/continuity supervisor/.test(t))return '{"scenes":[]}'
    if(/You are the casting director/.test(t))return '{"characters":[]}'
  }})
assert.equal(plugin.status,200,JSON.stringify(plugin.json).slice(0,200))
const [escrito]=plugin.evento('script_written')
assert.ok(escrito?.historia?.ok && escrito.historia.visual,JSON.stringify(escrito?.historia))
const mensagens=cs=>cs.filter(c=>nomes(site).includes(c.response_format?.json_schema?.name)).map(c=>c.messages[1].content)
assert.deepEqual(mensagens(chamadas),mensagens(site.luna.map(([c])=>c)))
console.log('PASS gptfilm, cliente e como_cliente com pedido visual e violência isolada')

// A prova da fatia separa o aviso local da detecção de idade que pode ocorrer no mesmo texto.
const trecho=ler(rota).split('    const permitido = ')[1].split('\n    const historia =')[0]
const real=load(mod)
assert.equal(real.MARCA_CRUA_0201,'public')
assert.equal(real.PEDIDO_PRONTO_0101,'public')
const limpo={ok:true,unavailable:false,mode:'enforce',wouldBlock:[],flagged:true,rawCategories:cruas}
function conferir(codigo,aceitar){
  const decidir=new Function('temaModerado','body','casa2912','topicOriginal','language','medir2512','avisoModeracao3112','permiteMarcaCrua0201','return '+codigo)
  const pode=(m={},b={},interna=true,t=acoes[0],medir=false,aviso=false)=>!!decidir({...limpo,...m},{...corpo,...b},interna,t,'en',medir,aviso,aceitar)
  assert.ok(pode())
  assert.ok(pode({},{},true,'Рыцарь теряет меч в бою с вороном.'))
  assert.ok(pode({},{},true,'- Cena 1: A maré derruba o barco.\n- Cena 2: O pescador pula na água.'))
  assert.ok(pode({},{},true,'Le marin se bat avec le vent qui emporte son chapeau au milieu de la rivière.'))
  assert.ok(pode({},{},true,'A kind sailor throws a fish to the sea monster and it swims away.'))
  assert.ok(pode({mode:'log_only'}))
  assert.ok(pode({flagged:false,rawCategories:undefined},{},false))
  for(const rawCategories of invalidas)assert.ok(!pode({rawCategories}))
  for(const m of [{unavailable:true},{unavailable:undefined},{mode:'off'},{mode:undefined},{wouldBlock:['hate']},{wouldBlock:''},{wouldBlock:undefined}])assert.ok(!pode(m))
  assert.equal(aceitar({...limpo,wouldBlock:['hate']},corpo,true,acoes[0],'en'),false)
  assert.ok(!pode({},{},false))
  assert.ok(!pode({},{como_cliente:true}))
  assert.ok(!pode({},{historia_3112:1}))
  assert.ok(!pode({},{},true,'A boy in a snowball fight.'))
  assert.ok(!pode({},{},true,'A primary school student dodges a snowball.'))
  assert.ok(!pode({},{},true,'A raven dives toward the cradle 👶 and drops a ribbon.'))
  assert.ok(!pode({},{},true,'A kite crashes into the cake on his ninth birthday.'))
  assert.ok(!pode({},{},true,'Nora, 12, runs from a goose.'))
  assert.ok(!pode({},{},true,acoes[0],true))
  assert.ok(!pode({},{},true,acoes[0],false,true))
}
const fonte=interno(mod,ler(mod))
const mocks=Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,load('lib/'+id.slice(2))]))
const mutar=s=>createOfflineLoader({mocks,source:(f,t)=>f===mod?s:t})(mod)
const ensaio=mutar(fonte)
assert.equal(ensaio.MARCA_CRUA_0201,'internal')
conferir(trecho,ensaio.permiteMarcaCrua0201)
for(const de of ['!medir2512 && ','!avisoModeracao3112 && ','!temaModerado.flagged || ']){
  const codigo=trocar(trecho,de,'')
  assert.throws(()=>conferir(codigo,ensaio.permiteMarcaCrua0201),assert.AssertionError,de)
}
for(const [de,para] of [
  ["modo === 'internal' && casa && body.historia_3112 === true &&","modo === 'internal' && body.historia_3112 === true &&"],
  ['casa && body.historia_3112 === true && body.como_cliente !== true','casa && body.como_cliente !== true'],
  ['casa && body.historia_3112 === true && body.como_cliente !== true','casa && body.historia_3112 === true'],
  ['tema.unavailable === false','true'],["(tema.mode === 'enforce' || tema.mode === 'log_only')",'true'],
  ['Array.isArray(tema.wouldBlock)','true'],['tema.wouldBlock.length === 0','true'],
  ['cruas?.violence === true','!!cruas'],["nome === 'violence' || valor === false","true"],
  ['!menorNaIdeia(ideia, lingua, true) && !menorNaMarca0201(ideia, lingua)','true'],
  [' && !menorNaMarca0201(ideia, lingua)',''],
  ['emojiDeCrianca2412(t) || ',''],
  [' || semAparenciaPorIdade0101(t)',''],
  ['idadePresaAPessoa2512(semNumerosDeProducao2412(semCenas))','false'],
  ['semNumerosDeProducao2412(semCenas)','semNumerosDeProducao2412(t)'],
  ["if (lida === 'fr') texto","if (false) texto"],
]){
  const h=mutar(trocar(fonte,de,para))
  assert.throws(()=>conferir(trecho,h.permiteMarcaCrua0201),assert.AssertionError,de)
}
async function idade(h){
  const chamadas=[]
  const r=await h.escreverHistoria3112({ideia:acoes[1],lingua:'en',casa:true,violenciaCrua0201:true,
    faixa:{min:34,max:48},prazoMs:6000,chamar:async c=>{
      chamadas.push(c.response_format.json_schema.name)
      return '{"kind":"story","minor":true}'
    }})
  assert.equal(r.historia.motivo,'menor')
  assert.deepEqual(chamadas,['leitura_ideia_3112'])
}
await idade(createOfflineLoader({globals:{AbortController,AbortSignal,setTimeout,clearTimeout}})(mod))
for(const [de,para] of [['p.somenteVisual || p.violenciaCrua0201','p.somenteVisual'],['p.violenciaCrua0201 && relato.menor_ideia','false']]){
  const codigo=trocar(fonte,de,para)
  const h=createOfflineLoader({globals:{AbortController,AbortSignal,setTimeout,clearTimeout},mocks,source:(f,t)=>f===mod?codigo:t})(mod)
  await assert.rejects(()=>idade(h),assert.AssertionError,de)
}
console.log('PASS mutantes de modo, ensaio, decisão, categoria exclusiva e idade')

async function temposAcao(codigo){
  const fila=new Map()
  let tempo=0
  const globals={AbortController,AbortSignal,Date:{now:()=>tempo},setTimeout(fn,ms){fila.set(fn,tempo+ms);return fn},clearTimeout(fn){fila.delete(fn)}}
  const h=createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
  const depois=(ms,r)=>new Promise(resolve=>globals.setTimeout(()=>resolve(r),ms))
  for(const atraso of ['entrada','saida','recusa','aprovada','isolada','isolada-lenta','isolada-recusa','isolada-dano']){
    tempo=0
    let leituras=0,valor
    const isolada=atraso.startsWith('isolada')
    const p={ideia:acoes[0],lingua:'en',casa:true,historia_3112:true,violenciaCrua0201:!isolada,emPe0101:true,faixa:{min:34,max:48},prazoMs:35000,
      conferir:()=>depois(500,'violencia'),
      chamar:async c=>{
        switch(c.response_format.json_schema.name){
          case 'leitura_ideia_3112':return '{"minor":false,"kind":"story"}'
          case 'leitura_historia_3112':return '{"minor":false}'
          case 'leitura_dano_0101':{
            const etapa=leituras++?'saida':'entrada'
            if(isolada){
              if(atraso==='isolada-lenta' && etapa==='saida')return new Promise(()=>{})
              const risco=atraso==='isolada-dano' && etapa==='entrada'
              return depois(2000,risco||!c.messages[0].content.includes('domestic violence')?dano:seguro)
            }
            if(etapa===atraso)return new Promise(()=>{})
            return c.messages[0].content.includes('domestic violence')?seguro:dano
          }
          default:return JSON.stringify(boa)
        }
      }}
    const resposta=atraso.endsWith('recusa')?recusas[0]:escolha(velho)
    const fim=h.disputar3112(p,()=>depois(atraso==='recusa'?9000:100,resposta)).then(r=>{valor=r})
    for(let i=0;i<12;i++){
      await new Promise(resolve=>setImmediate(resolve))
      if(valor)break
      const [fn,t]=[...fila].sort((a,b)=>a[1]-b[1])[0]??[]
      assert.ok(fn,atraso)
      tempo=t
      fila.delete(fn)
      fn()
    }
    assert.ok(valor,atraso)
    await fim
    assert.equal(fila.size,0)
    assert.equal(leituras,atraso==='entrada'?1:2)
    if(atraso==='isolada'){
      assert.ok(valor.script)
      assert.equal(tempo,2500)
    }else if(atraso==='aprovada')assert.ok(valor.script)
    else {
      assert.equal(valor.script,null)
      assert.equal(valor.completion,resposta)
      assert.equal(tempo,atraso==='recusa'?9000:atraso==='entrada'?8000:isolada&&atraso!=='isolada-lenta'?2500:4000)
    }
  }
}
await temposAcao(fonte)

// Conferência da reserva e recusa de concorrente têm prazos distintos.
async function conferirJuncao(codigo){
  const fila=new Map()
  let agora=0
  const globals={AbortController,AbortSignal,Date:{now:()=>agora},
    setTimeout(fn,ms){fila.set(fn,agora+ms);return fn},clearTimeout(fn){fila.delete(fn)}}
  const h=createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
  const depois=(ms,r)=>new Promise(resolve=>globals.setTimeout(()=>resolve(r),ms))
  const tardias=['take-erro','take-reserva','take-filtro','take-refusal','take-cancelada']
  for(const caso of ['isolada','abortada','limite','take','take-recusa','take-prazo','take-aborto',...tardias]){
    agora=0
    const tardia=tardias.includes(caso)
    const take=caso.startsWith('take'), externa=tardia||['take-prazo','take-aborto'].includes(caso)
    const cancelar=new AbortController(), escritas0201={recusou:false,pendentes:[]}
    let escritas=0,confirmacoes=0,valor
    const p={ideia:acoes[0],lingua:'en',casa:true,historia_3112:true,emPe0101:true,
      faixa:{min:34,max:48},prazoMs:18000,longa:true,inicioDaRota:0,signal:cancelar.signal,
      violenciaCrua0201:take,escritas0201,...(take&&{remake:{system:'Keep the action.',user:'Move the bridge.'}}),
      confirmarAtual:async()=>{confirmacoes++;return depois(5000,true)},
      conferir:async()=>externa?null:'violencia',
      chamar:async c=>{
        switch(c.response_format.json_schema.name){
          case 'leitura_ideia_3112':return '{"minor":false,"kind":"story"}'
          case 'leitura_historia_3112':return '{"minor":false}'
          case 'leitura_dano_0101':return seguro
        }
        if(++escritas===1)return tardia?depois(4000,JSON.stringify(boa)):JSON.stringify(boa)
        if(externa && !tardia)return new Promise(()=>{})
        await depois(caso==='limite'?4100:1000)
        escritas0201.recusou=caso==='take-recusa'
        return null
      }}
    if(caso==='abortada'||caso==='take-aborto')globals.setTimeout(()=>cancelar.abort(),500)
    if(caso==='take-cancelada')globals.setTimeout(()=>cancelar.abort(),6000)
    const reserva=caso==='take-filtro'?recusas[0]:caso==='take-refusal'?recusas[1]:escolha(velho)
    const tarefa=externa?h.disputar3112(p,async()=>{
      if(tardia)await depois(17000)
      if(caso==='take-erro')throw Error('reserva indisponível')
      return reserva
    }):h.escreverHistoria3112(p)
    tarefa.then(r=>{valor=r},erro=>{valor={erro}})
    for(let i=0;i<10&&!valor;i++){
      await new Promise(resolve=>setImmediate(resolve))
      if(valor)break
      const [fn,t]=[...fila].sort((a,b)=>a[1]-b[1])[0]??[]
      assert.ok(fn,caso)
      agora=t
      fila.delete(fn)
      fn()
    }
    assert.ok(valor,caso)
    assert.equal(escritas,2,caso)
    assert.ok(!valor.erro,caso)
    const fiel=['isolada','take','take-erro','take-reserva'].includes(caso)
    assert.equal(!!valor.script,fiel,caso)
    if(externa)assert.equal(valor.completion,fiel?null:reserva,caso)
    assert.equal(agora,tardia?17000:({isolada:6000,abortada:500,limite:4000,take:1000,'take-recusa':1000,'take-prazo':16000,'take-aborto':500})[caso],caso)
    // Deixar a chamada atrasada terminar depois do aborto não deve iniciar outra confirmação.
    for(const [fn,t] of fila){
      assert.ok(caso==='abortada'||caso==='limite',caso)
      fila.delete(fn);agora=t;fn()
    }
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(confirmacoes,caso==='isolada'?1:0,caso)
    assert.equal(fila.size,0,caso)
  }
}
await conferirJuncao(fonte)
const aprovacao='const aprovada = historia.script && !sinal.aborted && Date.now() < prazo'
for(const [de,para] of [
  [aprovacao+'\n    const resultado = await normal','const resultado = await normal\n    '+aprovacao],
  ["&& !('recusou' in resultado && resultado.recusou)",''],
  ['if (await houveRecusa()) return vetar(\'recusa\')','if (!p.violenciaCrua0201 && await houveRecusa()) return vetar(\'recusa\')'],
  ['p.violenciaCrua0201 || controle.signal.aborted || resta() <= 0','p.violenciaCrua0201'],
  ['historia.script && !sinal.aborted && Date.now() < prazo','historia.script'],
]){
  await assert.rejects(()=>conferirJuncao(trocar(fonte,de,para)),assert.AssertionError,de)
}
for(const [de,para] of [
  ["p.violenciaCrua0201 ? perguntaDano","false ? perguntaDano"],
  ["const risco = await lerDano(p, ideia, prazo, controle.signal)","const risco = null"],
  ['danoFinal = lerDano(p, script, ms, sinal)','danoFinal = Promise.resolve(null)'],
  ['if (pedido.violenciaCrua0201) return disputarAcao0201(pedido, atual)',''],
  ['const recusou = recusaDeSeguranca(completion)','const recusou = false'],
  ["if (motivo === 'violencia')", "if (false)"],
  ['lerDano(acao, ideia, ms, sinal)','null'],
  ['lerDano(acao, script, ms, sinal)','null'],
  ['fimDaLeitura - Date.now()', '4000'],
  ['p.confirmarAtual && !await p.confirmarAtual()', 'false'],
]){
  await assert.rejects(()=>temposAcao(trocar(fonte,de,para)),assert.AssertionError,de)
}
const semVetoFiel=abrir((f,t)=>f===rota?trocar(t,'recusaFiel0201.abort()','void 0'):t)
await assert.rejects(()=>vetoFiel(semVetoFiel,recusas[0]),assert.AssertionError)
for(const [arquivo,de,para,tardia] of [
  [rota,'escritas0201.recusou = true','',false],
  [mod,'await Promise.all(p.escritas0201.pendentes)','void 0',true],
  [mod,'observar ? signal : sinal','sinal',true],
]){
  const mutante=abrir((f,t)=>f===arquivo?trocar(t,de,para):t)
  await assert.rejects(()=>vetoSaida(mutante,recusas[0],tardia),/recusa fecha a exceção da saída/,de)
}
console.log('PASS prazos de dano e recusa tardia, mutantes de entrada, saída e veto')

if(process.argv[2]){
  const itens=JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.equal(itens.length,20)
  assert.equal(new Set(itens.map(x=>x.nome)).size,20)
  for(const [i,{texto,nome,lingua}] of itens.entries()){
    assert.ok((i<10)===(Array.from(texto).length>160),nome)
    assert.ok(real.entraHistoria3112({...corpo,engine:'cinematic_ai'},texto,15,true,false),nome)
    assert.ok(real.admiteVisual0101(texto,corpo,true),nome)
    assert.ok(real.permiteMarcaCrua0201(limpo,corpo,true,texto,lingua),nome)
  }
  console.log('PASS formato e portas dos vinte textos do ensaio')
}
