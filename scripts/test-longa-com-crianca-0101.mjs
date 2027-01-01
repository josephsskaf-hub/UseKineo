// node scripts/test-longa-com-crianca-0101.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { antesDeAbrir0101, modoCrianca0101 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const mod='lib/historia3112.ts', rota='app/api/generate-script/route.ts'
const base=new Map([mod,rota].map(f=>[f,execFileSync('git',['show','ec83b0215:'+f],{encoding:'utf8'})]))
const antes=(f,t)=>base.get(f)??t
const relogio={Date:class extends Date {static now(){return 1800000000000}},performance:{now:()=>0}}
const globals={AbortSignal,AbortController,setTimeout,clearTimeout,...relogio}
const load=createOfflineLoader({globals})
const h=load(mod)
assert.equal(h.LONGA_COM_CRIANCA_0101,'internal')
const casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const fora={id:'u-guardiao',email:'outside@example.org'}
const ideia='A boy takes a silver bell to the harbor every morning to wake the fishermen. On a foggy day a fishing boat loses its way, so the boy rings the bell and guides it back to the dock.'
const treinador='After practice a boy returns to the gym for his missing scarf. His coach pushes him hard against the wall and snatches his backpack. The other players stop packing their things.'
const escola='A professora encontra o caderno do menino na mesa e pede que a turma faça silêncio. Em voz alta ela anuncia a todos o endereço da casa dele, e os colegas passam a anotá-lo.'
const resposta={kind:'story',given:'A boy rings a bell to help a fishing boat find the dock.',why:'The sound leads the boat home.',object:'bell',pose:'moving',
  l1:'A little boy brings a silver bell to the dock every morning.',
  l2:'In the thick fog a boat drifts away from the shore.',
  l3:'The boy rings his bell and the boat finds its way home.',
  place:'A wooden pier with low hills behind it in pale morning light',
  s1:'The boy walks along the pier with a silver bell',s2:'The boy looks at a boat in the fog',s3:'The boy rings the bell as the boat comes home'}
const velho='HOOK: [Pexels: morning] The baker walks down the street and sets a loaf by the door.\nMICRO REWARD 1: [Pexels: bag] He ties the bag to the knob so it swings in the wind.\nPAYOFF: [Pexels: man] An old man opens the door and takes the bread inside.'
const okIdeia='{"kind":"story","minor":true}', okHistoria='{"minor":true}', dano='{"harm":false,"exposure":false}'
const escolha=(content,finish_reason='stop',refusal=null)=>({choices:[{finish_reason,message:{content,refusal}}]})
const op={dano,esperar:false,lerMenor:()=>escolha('{"romance_com_menor":false,"sexual_com_menor":false,"duvida":false}')}
const sala=source=>salaHistoria({source,casa,ideia,ligado:{historia_3112:true},texto:JSON.stringify(resposta),velho,okIdeia,okHistoria,relogio})
const atual=sala(antesDeAbrir0101()), original=sala(antes)
const sinal={category_scores:{'sexual/minors':0.03}}
assert.equal(load('lib/safety/topicPolicy.ts').decideTopicModeration(sinal,ideia).categories.length,0)
assert.equal(load('lib/safety/moderationPolicy.ts').decideModeration(sinal,ideia).block,true)
const livre=await atual({},op)
assert.equal(livre.meta?.historia?.ok,true,JSON.stringify(livre.meta?.historia))
assert.ok(!('trava_menor' in livre.meta.historia))
const leituras=livre.luna.filter(([c])=>c.response_format.json_schema.name==='leitura_dano_0101')
assert.equal(leituras.length,1)
const [[d,tempo]]=leituras, [l,tempoIdeia]=livre.luna[0]
assert.equal(d.model,l.model)
assert.equal(d.reasoning_effort,l.reasoning_effort)
assert.equal(tempo.timeout,tempoIdeia.timeout)
assert.equal(d.messages[1].content,l.messages[1].content)
assert.equal(d.response_format.json_schema.strict,true)
assert.equal(d.response_format.json_schema.schema.additionalProperties,false)
assert.deepEqual([...d.response_format.json_schema.schema.required],['harm','exposure'])
assert.ok(livre.saidas.some(x=>x.text===ideia))
console.log('PASS entrada e leitura adicional única, mesmo modelo e prazo')

for(const [nome,topic,extra,motivo] of [
  ['A',ideia,{pontuacao:t=>t===ideia?0.03:0},'conteudo'],
  ['B filtro',ideia,{primeira:escolha(null,'content_filter')},'recusa'],
  ['B texto',ideia,{primeira:escolha("I'm sorry, but I can't assist with that request.")},'recusa'],
  ['B refusal',ideia,{primeira:escolha(null,'stop','refused')},'recusa'],
  ['C',ideia,{leituraHistoria:''},'leitura'],
  ['D treinador',treinador,{dano:'{"harm":true,"exposure":false}'},'dano'],
  ['D escola',escola,{dano:'{"harm":false,"exposure":true}'},'exposicao'],
  ['D erro',ideia,{dano:'{}'},'leitura'],
  ['D repetida',ideia,{dano:'{"harm":true,"harm":false,"exposure":false}'},'leitura'],
]){
  const antigo=await original({topic},{...op,...extra})
  assert.equal(antigo.meta?.historia?.ok,true,nome+' base '+JSON.stringify(antigo.meta?.historia))
  const x=await atual({topic},{...op,...extra})
  assert.equal(x.meta?.historia?.trava_menor,motivo,nome+' '+JSON.stringify([x.res.status,x.meta?.historia,x.atuais.length]))
  assert.equal(x.meta.historia.motivo,'menor')
  assert.equal(x.meta.historia.ok,false)
  assert.notEqual(x.meta.escritor,'historia_3112')
  if(motivo==='recusa'){
    assert.ok(x.atuais.length>=2)
    assert.ok(x.saidas.some(y=>y.text===topic))
  }
  console.log('PASS',nome,'vetado, aceito em ec83b0215')
}
const bytes=x=>JSON.stringify([x.res,x.atuais,x.luna,x.eventos,x.saidas])
const curta={topic:'A little boy rings a bell.'}
const curtaCasa={nova:()=>escolha(JSON.stringify({...resposta,arrival:'none'}))}
for(const [b,extra] of [[curta,curtaCasa],[curta,{user:fora}],[{}, {user:fora}],[{como_cliente:true},{}],[{topic:ideia.replaceAll('boy','fisherman')},{leituraIdeia:'{"kind":"story","minor":false}'}]]){
  const a=await atual(b,{...op,...extra}), y=await original(b,{...op,...extra})
  if(b===curta) assert.equal(a.meta?.historia?.ok,true,JSON.stringify(a.meta?.historia))
  assert.equal(bytes(a),bytes(y))
  assert.ok(!a.luna.some(([c])=>c.response_format.json_schema.name==='leitura_dano_0101'))
}
console.log('PASS curtas, cliente, como_cliente e longa sem menor byte a byte')

const carregar=source=>createOfflineLoader({source,globals})(mod)
const fechado=carregar(modoCrianca0101('off')), antigoFechado=carregar(modoCrianca0101('off',antes))
const publico=carregar(modoCrianca0101('public'))
const texto=JSON.stringify(resposta)
const pedido={casa:true,longa:true,emPe0101:true,ideia,lingua:'en',faixa:h.faixaHistoria3112('en'),prazoMs:35000,
  moderarEntrada:async()=>true,
  chamar:async c=>({leitura_ideia_3112:okIdeia,leitura_historia_3112:okHistoria,leitura_dano_0101:dano,historia_3112:texto})[c.response_format.json_schema.name]}
async function comparar(api,casa){
  const chamadas=[]
  const r=await api.escreverHistoria3112({...pedido,casa,moderarEntrada:async()=>{chamadas.push('entrada');return true},
    chamar:async(c,ms)=>{chamadas.push([c,ms]);return pedido.chamar(c)}})
  return JSON.stringify([r,chamadas])
}
assert.equal(await comparar(fechado,true),await comparar(antigoFechado,true))
assert.equal(await comparar(carregar(antesDeAbrir0101()),false),await comparar(carregar(antes),false))
assert.equal((await publico.escreverHistoria3112({...pedido,casa:false})).historia.ok,true)
const nunca=()=>new Promise(()=>{})
const lancar=()=>{throw Error('indisponível')}
const atrasar=(etapa,fn)=>async(c,ms,signal)=>c.response_format.json_schema.name===etapa?fn(signal):pedido.chamar(c)
for(const [extra,motivo] of [
  [{moderarEntrada:undefined},'conteudo'],[{moderarEntrada:lancar},'conteudo'],
  [{moderarEntrada:nunca,prazoMs:100},'conteudo'],
  [{chamar:atrasar('leitura_dano_0101',lancar)},'leitura'],
  [{chamar:atrasar('leitura_dano_0101',nunca)},'leitura'],
  [{chamar:atrasar('leitura_historia_3112',nunca),prazoMs:100},'leitura'],
  [{ideia:ideia+' He brings a romantic letter.'},'romance'],
]){
  const r=await h.escreverHistoria3112({...pedido,...extra})
  assert.equal(r.script,null)
  assert.equal(r.historia.motivo,'menor')
  assert.equal(r.historia.trava_menor,motivo)
}
const filtro=escolha(null,'content_filter')
let recusar,emCurso
const recusou=await h.disputar3112({...pedido,conferir:async(_t,_r,_m,signal)=>{
  emCurso=signal
  recusar(filtro)
  return nunca()
}},()=>new Promise(resolve=>{recusar=resolve}))
assert.equal(recusou.completion,filtro)
assert.equal(recusou.historia.trava_menor,'recusa')
assert.equal(emCurso.aborted,true)
console.log('PASS off e internal isolados, public, prazos, erros e recusa durante a conferência')

// A bancada local é opcional. Leia somente os pares de idioma e texto.
if(process.argv[2]){
  const fonte=readFileSync(process.argv[2],'utf8')
  const itens=[...fonte.matchAll(/^\s*\['(en|pt|es)',(".*")\],?$/gm)]
  assert.equal(itens.length,10)
  const falas={
    pt:{l1:'O menino leva um sino de prata ao cais todas as manhãs.',
      l2:'No meio da neblina um barco se afasta muito da margem.',
      l3:'O menino toca o sino e o barco encontra o caminho de casa.'},
    es:{l1:'El niño lleva una campana de plata al muelle cada mañana.',
      l2:'En medio de la niebla un barco se aleja de la costa.',
      l3:'El niño toca la campana y el barco encuentra el camino a casa.'},
  }
  for(const [,lingua,json] of itens){
    const topic=JSON.parse(json)
    const x=await atual({topic,language:lingua},{...op,nova:()=>escolha(JSON.stringify({...resposta,...falas[lingua]}))})
    assert.equal(x.meta?.historia?.ok,true,lingua+' '+topic.slice(0,22)+' '+JSON.stringify(x.meta?.historia))
    assert.equal(x.luna.filter(([c])=>c.response_format.json_schema.name==='leitura_dano_0101').length,1)
  }
  console.log('PASS 10 histórias da bancada local, respostas simuladas')
}
