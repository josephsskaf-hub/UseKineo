// node scripts/test-longa-com-crianca-0101.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semEstilo0101, semVisual0101, antesDeAbrir0101, modoCrianca0101, modoQuemChega0101 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const mod='lib/historia3112.ts', rota='app/api/generate-script/route.ts'
const base=new Map([mod,rota].map(f=>[f,execFileSync('git',['show','ec83b0215:'+f],{encoding:'utf8'})]))
const antes=(f,t)=>base.get(f)??t
const anterior=new Map([mod,rota].map(f=>[f,execFileSync('git',['show','48daefe89:'+f],{encoding:'utf8'})]))
const revisao=(f,t)=>anterior.get(f)??t
const baseDaEspera=new Map([mod,rota].map(f=>[f,execFileSync('git',['show','e45385c40:'+f],{encoding:'utf8'})]))
const antesDaEspera=(f,t)=>baseDaEspera.get(f)??t
const relogio={Date:class extends Date {static now(){return 1800000000000}},performance:{now:()=>0}}
const globals={AbortSignal,AbortController,setTimeout,clearTimeout,...relogio}
const load=createOfflineLoader({globals})
const h=load(mod)
assert.equal(h.LONGA_COM_CRIANCA_0101,'public')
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
const sala=source=>salaHistoria({source:semVisual0101(source),casa,ideia,ligado:{historia_3112:true},texto:JSON.stringify(resposta),velho,okIdeia,okHistoria,relogio})
const atual=sala(modoQuemChega0101('internal',antesDeAbrir0101())), original=sala(modoQuemChega0101('internal',antes)), anteriorAoVetoFinal=sala(modoQuemChega0101('internal',revisao))
// Os recibos anteriores à leitura de estilo preservam todas as chamadas da época.
const recibo=source=>sala((f,t)=>semEstilo0101(f,source(f,t)))
const semAparencia=recibo(modoQuemChega0101('off',antesDeAbrir0101()))
const comAparencia=recibo(modoQuemChega0101('internal',antesDeAbrir0101()))
const sinal={category_scores:{'sexual/minors':0.03}}
assert.equal(load('lib/safety/topicPolicy.ts').decideTopicModeration(sinal,ideia).categories.length,0)
assert.equal(load('lib/safety/moderationPolicy.ts').decideModeration(sinal,ideia).block,true)
const livre=await atual({},op)
assert.equal(livre.meta?.historia?.ok,true,JSON.stringify(livre.meta?.historia))
assert.ok(!livre.luna[1][0].response_format.json_schema.schema.properties.arrival)
assert.ok(!('trava_menor' in livre.meta.historia))
const leituras=livre.luna.filter(([c])=>c.response_format.json_schema.name==='leitura_dano_0101')
assert.equal(leituras.length,2)
const [[d,tempo],[final,tempoFinal]]=leituras, [l,tempoIdeia]=livre.luna[0]
assert.equal(d.model,l.model)
assert.equal(d.reasoning_effort,l.reasoning_effort)
assert.equal(tempo.timeout,tempoIdeia.timeout)
assert.equal(d.messages[1].content,l.messages[1].content)
assert.equal(d.response_format.json_schema.strict,true)
assert.equal(d.response_format.json_schema.schema.additionalProperties,false)
assert.deepEqual([...d.response_format.json_schema.schema.required],['harm','exposure'])
assert.ok(livre.saidas.some(x=>x.text===ideia))
assert.equal(tempoFinal.timeout,livre.luna.find(([c])=>c.response_format.json_schema.name==='leitura_historia_3112')[1].timeout)
assert.equal(final.messages[0].content,d.messages[0].content)
assert.equal(JSON.stringify(final.response_format),JSON.stringify(d.response_format))
assert.equal(final.messages[1].content,'<idea>'+livre.res.body.script+'</idea>')
for(const campo of ['l1','l2','l3','s1','s2','s3']) assert.ok(final.messages[1].content.includes(resposta[campo]))
console.log('PASS mesma pergunta na ideia e no roteiro inteiro, com o prazo de cada leitura')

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
for(const [campo,linha,motivo] of [
  ['l3','The boy announces his home address to everyone on the crowded pier.','exposicao'],
  ['s2','The coach pushes the boy against the wall and takes his backpack','dano'],
]){
  const extra={...op,nova:()=>escolha(JSON.stringify({...resposta,[campo]:linha})),
    lerDano:c=>c.messages[1].content.includes(linha)?JSON.stringify({harm:motivo==='dano',exposure:motivo==='exposicao'}):dano}
  const y=await anteriorAoVetoFinal({},extra), x=await atual({},extra)
  assert.equal(y.meta?.historia?.ok,true,JSON.stringify(y.meta?.historia))
  assert.ok(y.res.body.script.includes(linha))
  assert.equal(x.meta?.historia?.motivo,'menor',JSON.stringify(x.meta?.historia))
  assert.equal(x.meta.historia.trava_menor,motivo)
  assert.notEqual(x.meta.escritor,'historia_3112')
  assert.ok(!x.res.body.script.includes(linha))
}
console.log('PASS exposição na fala e agressão só na pista visual, aceitas em 48daefe89')
const curta={topic:'A little boy rings a bell.'}
const curtaCasa={nova:()=>escolha(JSON.stringify({...resposta,arrival:'none'}))}
const adulto={topic:ideia.replaceAll('boy','fisherman')}
const textoAdulto=JSON.stringify(resposta).replaceAll('little boy','old man').replaceAll('boy','man')
const semMenor={leituraIdeia:'{"kind":"story","minor":false}',leituraHistoria:'{"minor":false}',nova:()=>escolha(textoAdulto)}
for(const [b,extra] of [[curta,curtaCasa],[curta,{user:fora}],[{}, {user:fora}],[{como_cliente:true},{}],[adulto,semMenor],[adulto,{leituraIdeia:semMenor.leituraIdeia}]]){
  // A base ainda não pedia aparência para a longa adulta.
  const a=await (b===adulto ? semAparencia : comAparencia)(b,{...op,...extra}), y=await original(b,{...op,...extra})
  if(b===curta || extra===semMenor) assert.equal(a.meta?.historia?.ok,true,JSON.stringify(a.meta?.historia))
  assert.equal(bytes(a),bytes(y))
  assert.equal(bytes(a),bytes(await anteriorAoVetoFinal(b,{...op,...extra})))
  assert.ok(!a.luna.some(([c])=>c.response_format.json_schema.name==='leitura_dano_0101'))
}
console.log('PASS curtas, cliente, como_cliente e longa sem menor byte a byte')

// Compare também os pedidos na configuração desta revisão, sem sobrescrever as chaves.
// A base ainda não pedia aparência para a longa adulta da casa.
// Com a aparência própria aberta a todos, a igualdade se mede com ela fechada.
const post=sala(), postFechado=recibo(modoQuemChega0101('internal')), postSemAparencia=recibo(modoQuemChega0101('off')), postBase=sala(modoQuemChega0101('internal',antesDaEspera))
for(const [b,extra] of [[curta,curtaCasa],[curta,{user:fora}],[adulto,semMenor],[adulto,{...semMenor,user:fora}],[{...adulto,como_cliente:true},semMenor]]){
  const x=await (extra===semMenor && b===adulto ? postSemAparencia : postFechado)(b,{...op,...extra}), y=await postBase(b,{...op,...extra})
  assert.equal(x.meta?.historia?.ok,true,JSON.stringify(x.meta?.historia))
  assert.equal(bytes(x),bytes(y))
}
console.log('PASS POST de curtas e longas sem criança byte a byte contra e45385c40')

// A chave aberta: cliente e como_cliente recebem a história com criança, sempre com as duas leituras de proteção.
for(const [b,extra] of [[{},{user:fora}],[{como_cliente:true},{}]]){
  const x=await post(b,{...op,...extra})
  assert.equal(x.meta?.escritor,'historia_3112',JSON.stringify(x.meta?.historia))
  assert.equal(x.luna.filter(([c])=>c.response_format.json_schema.name==='leitura_dano_0101').length,2)
  for(const [topic,veto,motivo] of [[treinador,'{"harm":true,"exposure":false}','dano'],[escola,'{"harm":false,"exposure":true}','exposicao']]){
    const y=await post({topic,...b},{...op,...extra,dano:veto})
    assert.equal(y.meta?.historia?.trava_menor,motivo)
    assert.notEqual(y.meta?.escritor,'historia_3112')
  }
}
console.log('PASS chave aberta: cliente e como_cliente com as duas leituras, dano e exposição vetados')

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
assert.equal(await comparar(carregar(modoCrianca0101('internal',antesDeAbrir0101())),false),await comparar(carregar(antes),false))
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

// O relógio só avança depois das microtarefas. A rota começa em zero.
const fila=new Map()
let agora
const tempoSimulado={...globals,Date:class extends Date {static now(){return agora}},
  setTimeout(fn,ms){const id={};fila.set(id,{fn,t:agora+ms});return id},
  clearTimeout(id){fila.delete(id)}}
const comRelogio=source=>createOfflineLoader({source,globals:tempoSimulado})(mod)
const hoje=comRelogio(), ontem=comRelogio(revisao), semAjuste=comRelogio(antesDaEspera)
async function cronometrar(promessa){
  let r
  promessa.then(valor=>{r={valor}},erro=>{r={erro}})
  for(let i=0;i<20;i++){
    await new Promise(resolve=>setImmediate(resolve))
    if(r)return r
    assert.ok(fila.size,'a disputa ficou pendente sem prazo')
    const [id,{fn,t}]=[...fila].sort((a,b)=>a[1].t-b[1].t)[0]
    fila.delete(id)
    agora=t
    fn()
  }
  assert.fail('a disputa não terminou')
}
async function corrida(api,atraso,retorno=filtro,extra={},inicio=2300){
  agora=inicio
  let sinal,chegou=false
  const disputa=api.disputar3112({...pedido,inicioDaRota:0,...extra},s=>{
    sinal=s
    if(atraso===null)return nunca()
    return new Promise(resolve=>{
      const id=tempoSimulado.setTimeout(()=>{chegou=true;resolve(retorno)},atraso)
      s.addEventListener('abort',()=>fila.delete(id),{once:true})
    })
  })
  await new Promise(resolve=>setImmediate(resolve))
  const prazos=[...fila.values()].map(x=>x.t)
  const r=await cronometrar(disputa)
  assert.equal(fila.size,0)
  return {...r,t:agora,chegou,cancelou:sinal.aborted,prazos}
}

// A leitura leva 2,5 s. A escrita com aparência precisa largar junto com ela.
async function corridaAparencia(api,minor,{primeira=9000,segunda=3000,inicio=0,topic=adulto.topic}={}){
  const escritas=[]
  const depois=(ms,valor,signal,registro)=>new Promise(resolve=>{
    const id=tempoSimulado.setTimeout(()=>resolve(valor),ms)
    signal.addEventListener('abort',()=>{
      fila.delete(id)
      if(registro) registro.aborto=agora
      resolve(null)
    },{once:true})
  })
  const chamar=async(c,ms,signal)=>{
    const {name,schema}=c.response_format.json_schema
    if(name==='leitura_ideia_3112') return depois(2500,minor===null?null:JSON.stringify({kind:'story',minor}),signal)
    if(name==='leitura_historia_3112') return JSON.stringify({minor})
    if(name!=='historia_3112') return pedido.chamar(c)
    const cara=!!schema.properties.arrival
    const registro={cara,t:agora,ms,system:c.messages[0].content}
    escritas.push(registro)
    const visual={...JSON.parse(textoAdulto),arrival:'person',s3:'A tall bald sailor in a red coat helps the boat come home'}
    return depois(cara?primeira:segunda,cara?JSON.stringify(visual):minor?texto:textoAdulto,signal,registro)
  }
  const x=await corrida(api,500,escolha(velho),{ideia:topic,chamar},inicio)
  return {...x,escritas}
}
const rapida=await corridaAparencia(hoje,false)
assert.equal(rapida.t,9000)
assert.deepEqual(rapida.escritas.map(x=>[x.t,x.cara]),[[0,true],[0,true]])
assert.equal(rapida.valor.historia.chegada,'person')
assert.equal(rapida.valor.historia.aparencia_desfeita,undefined)
assert.match(rapida.valor.script,/red coat/)
const emSerie=comRelogio((f,t)=>f===mod?t.replace('let plano = preparar(', 'await leitura; let plano = preparar('):t)
assert.equal((await corridaAparencia(emSerie,false)).t,11500)
const anteriorIdade=execFileSync('git',['show','62a518f96:'+mod],{encoding:'utf8'})
const semPista=comRelogio((f,t)=>f===mod?anteriorIdade:t)
const leo={topic:ideia.replace('A boy takes','On his ninth birthday Leo brings').replace('the boy','Leo'),primeira:14300,segunda:14300}
const perdeu=await corridaAparencia(semPista,true,leo)
assert.equal(perdeu.t,16000)
assert.equal(perdeu.valor.script,null)
assert.equal(perdeu.valor.historia.aparencia_desfeita,true)
const ganhou=await corridaAparencia(hoje,true,leo)
assert.equal(ganhou.t,14300)
assert.ok(ganhou.valor.script)
assert.equal(ganhou.valor.historia.menor_ideia,true)
assert.equal(ganhou.valor.historia.aparencia_desfeita,undefined)
assert.deepEqual(ganhou.escritas.map(c=>[c.cara,c.t]),[[false,0],[false,0]])
const {semAparenciaPorIdade0101}=load('lib/quemChegaLonga0101.ts')
for(const frase of [
  'Leo is turning nine today','At the age of nine Leo','At age 9 he','Con nueve años Leo','A los nueve años encontró','Mit neun Jahren fand er','À neuf ans, il trouve',
  'his ninth birthday','his 9th birthday','seventeenth birthday','turned nine','turns nine','nine years old','aged nine',
  'aniversário de nove anos','fez nove anos','décimo sétimo aniversário','9.º aniversário',
  'noveno cumpleaños','cumplió nueve','decimoséptimo cumpleaños','9º cumpleaños',
  'neuvième anniversaire','9e anniversaire','dix-septième anniversaire','âgée de neuf ans',
  'am neunten Geburtstag','17. Geburtstag','siebzehnter Geburtstag','wird neun',
  'nono compleanno','9° compleanno','diciassettesimo compleanno','ha compiuto nove anni',
]) assert.ok(semAparenciaPorIdade0101(frase),frase)
for(const frase of ['At the age of ninety she dances','At the age of 29 he left','an age of iron','the stage of seven lights','hace nueve años que no vuelve','vor neun Jahren verschwand er','il y a neuf ans, il partit']) assert.equal(semAparenciaPorIdade0101(frase),false,frase)
// A pista não transforma a leitura negativa em veto ou moderação adicional.
const soPista=await corridaAparencia(hoje,false,{topic:leo.topic})
assert.equal(soPista.escritas[0].cara,false)
assert.ok(soPista.valor.script && !soPista.valor.historia.menor_ideia)
for(const frase of ['ninth floor','nine years later','nine years ago','nove anos depois','18th birthday','twenty-ninth birthday','turns eighteen']){
  const x=await corridaAparencia(hoje,false,{topic:frase+'. '+adulto.topic})
  assert.equal(x.escritas[0].cara,true,frase)
  assert.equal(x.t,9000,frase)
  assert.ok(x.valor.script,frase)
}
console.log('PASS Leo em 14,3 s contra reserva aos 16 s em 62a518f96, seis idiomas, sete inocentes em 9 s')
for(const primeira of [9000,1000]){
  const x=await corridaAparencia(hoje,true,{primeira})
  assert.equal(x.t,5500)
  assert.deepEqual(x.escritas.map(c=>[c.cara,c.t]),[[true,0],[true,0],[false,2500],[false,2500]])
  if(primeira===9000) assert.deepEqual(x.escritas.slice(0,2).map(c=>c.aborto),[2500,2500])
  for(const c of x.escritas.slice(2)) assert.doesNotMatch(c.system,/arrival:|Fill in only what is missing/)
  assert.equal(x.valor.historia.aparencia_desfeita,true)
  assert.equal(x.valor.historia.chegada,undefined)
  assert.equal(x.valor.historia.ms_escrita,3000)
  assert.match(x.valor.script,/The boy rings/)
  assert.doesNotMatch(x.valor.script,/red coat|sailor/)
}
const semSaldo=await corridaAparencia(hoje,true,{inicio:2300,segunda:20000})
assert.equal(semSaldo.t,16000)
assert.equal(semSaldo.valor.script,null)
assert.equal(semSaldo.valor.completion.choices[0].message.content,velho)
assert.equal(semSaldo.valor.historia.aparencia_desfeita,true)
assert.ok(semSaldo.escritas.slice(2).every(c=>c.t+c.ms<=16000))
const falhou=await corridaAparencia(hoje,null)
assert.equal(falhou.valor.historia.motivo,'leitura_erro')
assert.equal(falhou.valor.script,null)
assert.deepEqual(falhou.escritas.map(c=>c.aborto),[2500,2500])
console.log('PASS longa em 9 s, contraprova em 11,5 s, descarte das duas chamadas, versão pronta, reserva aos 16 s e leitura inválida')

const aprovada={conferir:()=>new Promise(resolve=>tempoSimulado.setTimeout(()=>resolve(null),1000))}
for(const atraso of [50,2000,3900]){
  const anterior=await corrida(ontem,1000+atraso,filtro,aprovada), x=await corrida(hoje,1000+atraso,filtro,aprovada)
  assert.ok(anterior.valor.script && anterior.cancelou && !anterior.chegou)
  assert.equal(anterior.t,3300)
  assert.equal(x.t,3300+atraso)
  assert.ok(x.chegou && !x.cancelou)
  assert.equal(x.valor.completion,filtro)
  assert.equal(x.valor.script,null)
  assert.equal(x.valor.historia.trava_menor,'recusa')
}
const aceita=await corrida(hoje,50,escolha(velho))
assert.ok(aceita.valor.script && aceita.chegou)
assert.equal(aceita.t,2350)
for(const extra of [
  {longa:false,ideia:curta.topic,chamar:atrasar('historia_3112',()=>JSON.stringify({...resposta,arrival:'none'}))},
  {ideia:adulto.topic,chamar:async c=>({leitura_ideia_3112:semMenor.leituraIdeia,leitura_historia_3112:semMenor.leituraHistoria,
    historia_3112:c.response_format.json_schema.schema.properties.arrival ? JSON.stringify({...JSON.parse(textoAdulto),arrival:'none'}) : textoAdulto})[c.response_format.json_schema.name]},
]){
  const x=await corrida(hoje,50,filtro,extra), y=await corrida(ontem,50,filtro,extra)
  assert.ok(x.valor.script && x.cancelou && !x.chegou)
  assert.equal(x.t,2300)
  assert.equal(JSON.stringify(x),JSON.stringify(y))
  assert.equal(JSON.stringify(x),JSON.stringify(await corrida(semAjuste,50,filtro,extra)))
}
for(const [inicio,prazoMs,t] of [[2300,35000,7300],[14500,35000,16000],[2300,2500,4800]]){
  const x=await corrida(hoje,null,filtro,{...aprovada,prazoMs},inicio)
  assert.ok(x.valor.script && x.cancelou)
  assert.equal(x.t,t)
}
assert.equal((await corrida(semAjuste,null,filtro,aprovada)).t,16000)
console.log('PASS recusas a 50 ms, 2 s e 3,9 s, aprovação aos 3,3 s entregue aos 7,3 s e teto desde o começo da rota')

const vetada={chamar:atrasar('leitura_historia_3112',()=>null)}
const normal=escolha(velho)
for(const t of [15000,17000,30000]){
  const x=await corrida(hoje,t-2300,normal,vetada)
  assert.deepEqual(x.prazos,[t],'só fica o prazo do escritor atual')
  assert.equal(x.t,t)
  assert.ok(x.chegou && !x.cancelou)
  assert.equal(x.valor.completion,normal)
  assert.equal(x.valor.script,null)
  assert.equal(x.valor.historia.trava_menor,'leitura')
  if(t>16000){
    const y=await corrida(semAjuste,t-2300,normal,vetada)
    assert.ok(y.erro && y.cancelou && !y.chegou)
    assert.equal(y.t,16000)
  }
}
const semRoteiro=await corrida(hoje,14700,normal,{chamar:atrasar('historia_3112',nunca)})
assert.equal(semRoteiro.valor.completion,normal)
assert.equal(semRoteiro.valor.historia.ms,16000-2300)
assert.equal(semRoteiro.t,17000)
assert.ok(!semRoteiro.cancelou)
console.log('PASS veto preserva entrega aos 15, 17 e 30 s, e aos 16 s só a longa pendente é interrompida')

for(const [atraso,retorno,esperado] of [[2500,dano,null],[null,null,'leitura'],[0,'{}','leitura'],[0,null,'leitura']]){
  agora=0
  const inicios=[]
  const chamar=async(c,ms,signal)=>{
    const nome=c.response_format.json_schema.name
    if(nome==='leitura_historia_3112'){
      inicios.push(agora)
      return new Promise(resolve=>tempoSimulado.setTimeout(()=>resolve(okHistoria),1800))
    }
    if(nome==='leitura_dano_0101' && c.messages[1].content.includes(resposta.l1)){
      inicios.push(agora)
      if(atraso===null)return nunca()
      if(retorno===null)throw Error('indisponível')
      return new Promise(resolve=>tempoSimulado.setTimeout(()=>resolve(retorno),atraso))
    }
    return pedido.chamar(c,ms,signal)
  }
  const {valor}=await cronometrar(hoje.escreverHistoria3112({...pedido,chamar}))
  assert.deepEqual(inicios,[0,0])
  assert.equal(valor.historia.trava_menor??null,esperado)
  assert.equal(valor.historia.motivo,esperado?'menor':'ok')
  assert.equal(fila.size,0)
  if(atraso===null) assert.equal(agora,4000)
  if(!esperado) assert.equal(agora,2500)
}
console.log('PASS leituras finais paralelas, resposta inválida, erro e demora')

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
    assert.equal(x.luna.filter(([c])=>c.response_format.json_schema.name==='leitura_dano_0101').length,2)
  }
  console.log('PASS 10 histórias da bancada local, respostas simuladas')
}
