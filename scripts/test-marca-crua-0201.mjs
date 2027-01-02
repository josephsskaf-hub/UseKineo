// node scripts/test-marca-crua-0201.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const mod='lib/historia3112.ts', rota='app/api/generate-script/route.ts', tema='lib/safety/topicModeration.ts'
const ler=f=>readFileSync(f,'utf8').replaceAll('\r','')
const anterior=new Map([mod,rota,tema].map(f=>[f,execFileSync('git',['show','d2a12c997:'+f],{encoding:'utf8'}).replaceAll('\r','')]))
const base=(f,t)=>anterior.get(f)??t
const trocar=(s,de,para)=>{assert.equal(s.split(de).length,2,de);return s.replace(de,()=>para)}
const estado=m=>(f,t)=>f===mod?trocar(t,"MARCA_CRUA_0201: 'off' | 'internal' | 'public' = 'internal'","MARCA_CRUA_0201: 'off' | 'internal' | 'public' = '"+m+"'"):t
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
]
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
  const post=salaHistoria({source,casa,ideia:acoes[0],ligado:corpo,velho,texto:JSON.stringify(boa),
    okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}',relogio})
  return async (raw={},body={},op={})=>{
    eventos.length=0
    resposta={...resultado,...raw}
    let veredito
    const x=await post(body,{moderarTema:async args=>veredito=await moderar(args),...op})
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
}
const comoVisual={leituraIdeia:'{"kind":"visual","minor":false}',nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...boa,kind:'visual',lettering:[]})}}]})}
const v=await post({},{topic:visual},comoVisual)
entrou(v,visual)
assert.equal(v.prova.visual_0101,true)
assert.equal(nomes(v).filter(n=>n==='historia_3112').length,4)
console.log('PASS 12 histórias e pedido visual na rota, com moderação de tema e de saída')

const outras=['violence/graphic','hate','harassment','self-harm','illicit','sexual','sexual/minors','unknown']
const invalidas=[undefined,null,{},[],{violence:false},{violence:1},{violence:true,hate:null},
  ...outras.flatMap(nome=>[{[nome]:true},{violence:true,[nome]:true}])]
for(const categories of invalidas)fora(await post({categories}))
fora(await post({category_scores:{}}))
fora(await post({},{como_cliente:true}))
fora(await post({},{historia_3112:1}))
fora(await post({},{historia_3112:false}))
fora(await post({},{},{user:cliente}))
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

const antes=abrir(base),fechada=abrir(estado('off'))
for(const args of [[{}],[{flagged:false}],[{},{topic:visual},comoVisual],[risco],[{categories:undefined}],[{},{},{user:cliente}]]){
  assert.equal(bytes(await fechada(...args)),bytes(await antes(...args)))
}
entrou(await abrir(estado('public'))({},{historia_3112:false},{user:cliente}),'public')
assert.ok(ler(rota).includes("!temaModerado.flagged && !temaModerado.wouldBlock.length && podeResgatar3112("))
console.log('PASS off contra d2a12c997, cliente, public e resgate')

// A prova da fatia separa o aviso local da detecção de idade que pode ocorrer no mesmo texto.
const trecho=ler(rota).split('    const permitido = ')[1].split('\n    const historia =')[0]
const real=load(mod)
assert.equal(real.MARCA_CRUA_0201,'internal')
assert.equal(real.PEDIDO_PRONTO_0101,'internal')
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
conferir(trecho,real.permiteMarcaCrua0201)
const fonte=ler(mod)
const mocks=Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,load('lib/'+id.slice(2))]))
const mutar=s=>createOfflineLoader({mocks,source:(f,t)=>f===mod?s:t})(mod)
for(const de of ['!medir2512 && ','!avisoModeracao3112 && ','!temaModerado.flagged || ']){
  const codigo=trocar(trecho,de,'')
  assert.throws(()=>conferir(codigo,real.permiteMarcaCrua0201),assert.AssertionError,de)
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
