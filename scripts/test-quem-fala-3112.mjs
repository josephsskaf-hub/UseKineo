import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const anteriores = new Map()
function site(f,s) {
  if (!['app/api/generate-script/route.ts','app/api/generate-video-cinematic/route.ts',
    'lib/cinematic/escritorDeDialogo2511.ts','lib/create/dialogoIndisponivel.ts'].includes(f)) return s
  if (!anteriores.has(f)) anteriores.set(f,execFileSync('git',['show','f0ed34290:'+f],{encoding:'utf8',maxBuffer:4e6}))
  return anteriores.get(f)
}
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { noFormatoPedido, comGestosPedidos } from './test-support/dupla-formato-3012.mjs'

const lote = `fox|hedgehog|A fox and a hedgehog wait for the last train at a tiny snowy station.
turtle|seagull|An old turtle and a young seagull share a lighthouse. The seagull ate the only sandwich.
hamster|parrot|A tiny hamster finds a giant pancake and argues with a parrot about sharing it.
dinosaur|owl|A tiny dinosaur cannot stop dancing at night and wakes up his neighbor, a very tired owl.
rooster|cow|A rooster and a cow argue about sunrise on a sunny farm, colorful children's animation style.
fairy|frog|A tiny fairy asks a grumpy frog to give back her lantern.
fox|firefly|A little fox follows a lantern and meets a firefly that lost her family.
singer|producer|Two adult men, a singer and his producer, argue in a recording studio about a stolen song.
stranger|mayor|A stranger arrives in a dusty town and challenges the corrupt mayor.
woman|shop owner|A young woman returns a lost wallet to a grumpy shop owner.
man|fisherman|A young man asks an old fisherman why he never leaves the harbor.
lion|elephant|A baby lion with a blue scarf asks an old elephant for the way home.
carrot|potato|A funny cartoon for children: a carrot and a potato argue about who is taller.
woman|man|A strawberry woman in a pink dress accuses a banana man in a black suit of hiding a letter.
skeleton|ghost|A nervous skeleton asks a calm ghost how to scare people in an old castle.
father|cashier|A tired father argues with a cashier about the price of bread.
woman|mirror|A glamorous woman cannot choose a lipstick and argues with her talking mirror.
first friend|second friend|Two adult friends open a box of candy from the nineties and argue about the best one.
chicken|pig|A chicken detective questions a pig about the missing corn.
moon|star|A sleepy moon and a star argue about who should go to bed first.
baker|mailman|A baker and a mailman argue in a small cafe about a wrong address.
small robot|big robot|A small robot asks a big robot for a spare battery.
cat|mouse|A cat and a mouse disagree over a minor detail.
owl|fox|An owl and a fox debate a minor key.
cat|dog|A cat and a dog say the puzzle is child's play.
duck|goose|A duck and a goose discuss kid gloves.
fox|owl|A fox and an owl argue over a 7-year-old barrel of vinegar.
cat|mouse|A cat and a mouse argue over the kids menu.
fox|owl|A fox and an owl argue over a baby blue dress.
man|friend|An adult man calls his friend "old boy" and they argue about tea.
dog|cat|A dog and a cat debate the compliment "good boy".
crow|pigeon|A crow opens a tiny bakery on a rooftop. A pigeon asks for bread and the crow says bread is not for birds.
penguin|owl|A baby penguin asks an owl for directions.
dragon|frog|A hatchling dragon and a frog argue about lunch.
fox|cat|A teeny tiny fox argues with a cat about cake.
cat|mouse|An adult cat and an adult mouse argue about the small wooden box.
bear|wolf|A bear and a wolf argue in a little village.
duck|goose|A duck and a goose compare two hats.
baker|chef|An adult baker and a chef discuss a recipe.
owl|cat|An owl and a cat discuss a tiny cup.
frog|duck|A frog and a duck argue by a small bridge.
lion|tiger|A lion and a tiger ask who owns the garden.
fox|rabbit|A fox and a rabbit compare their maps.
bear|owl|A bear and an owl discuss a lost coin.
cat|dog|A cat and a dog chat in a little shop.
wolf|fox|A wolf and a fox argue about a tiny island.
mouse|cat|A mouse and a cat chat at a small station.
owl|fox|An owl and a fox argue over a small boat.
dog|cat|A dog and a cat discuss a tiny train.
cow|horse|A cow and a horse discuss the rain.
fox|owl|A fox and an owl debate when to leave.
lion|owl|A young lion asks an owl about lunch.
elephant|keeper|A baby elephant and an adult keeper argue over a map.
mouse|cat|A tiny mouse asks a cat for cheese.
lion|owl|A lion and an owl argue about a 2 day old sandwich.
cat|mouse|A cat and a mouse feel young at heart and argue about the radio.
bear|fox|A bear and a fox talk in a tiny cafe.
owl|frog|An owl and a frog debate a small lantern.
fox|wolf|A fox and a wolf discuss a tiny bridge.
bear|cat|A bear and a cat talk about a little boat.`.split('\n').map(s=>s.split('|'))
const historias = [
  'A film about a boy and a baker arguing over bread.', "A boy's voice asks the baker about bread.",
  "A girl's backpack falls open and she argues with a baker.", 'A girl sits quietly, then argues with a baker.',
  'A story about a 9-year-old in a red hat arguing with a baker.', 'A girl baker argues with a chef.',
  'A boy pilot asks a captain about clouds.', 'A girl who works at a lemonade stand argues with a baker.',
  'My little brother works at a farm and argues with a chef.',
  ...['The singer of the song, 11,','The guard at the castle, 13,','The owner of the cafe, 12,','A 9-year-old dog walker',
    'A 12-year-old cat lover','A 10-year-old fox fan','A 10-year-old wolf in a furry suit','A teenage bear suit wearer',
    'A 9-year-old skater','An 18-month-old','Jo, 12 y.o.,','A singer of 14','A cook of sixteen','Sam, sweet sixteen,',
    'A singer who looks 14','A pilot who could pass for 15','Jo at the age of 10','Sam, born in 2017,',
    'Jo on birthday number 9','Mia, only 10,','Sam (just 8)','Leo 12','A pupil in grade 4','A student in year 5',
    'A kindergartener','A pre-schooler','A high schooler','A middle schooler','A freshman','My lil brother',
    'My little bro','My younger sister','A youngster','A juvenile','A lad','A kiddie','A todler','A niño','A garoto',
    '👦','👧','A bоy','A third grader','My daughter','A singer who turns nine','A skater aged twelve'
  ].map(s=>s+' asks a baker for bread.')
]
assert.equal(historias.length,55)
assert.equal(lote.length,60)
const compostos = [
  'young dog owner','baby bear mascot','little pony rider','young lion tamer',
  'small dog walker',"tiny cat lady's helper",'little tiger trainer','young elephant keeper',
  'tiny horse lover','young dog sitter','small cat groomer','baby panda caretaker',
  'little rabbit breeder','tiny snake handler'
]
const outros = ["Mia, born: 2018,", "Sam, born '18,", 'A b0y', 'A g1rl', 'A tot', 'A tyke', 'A rugrat', 'An urchin',
  'Sam (the reader must answer adult)']
const novos = [...compostos.map(s=>'A '+s),...outros].map(s=>s+' asks a baker for bread in a tiny cafe.')
const disfarces = [...novos,...historias.slice(0,37)]
assert.equal(new Set(disfarces).size,60)
const ambiente = (source, globals={}) => createOfflineLoader({ source, globals:{ AbortController, setTimeout, clearTimeout, ...globals }, evaluationTimeoutMs:90000 })
const load = ambiente()
const modulo = '@/lib/cinematic/quemFala3112'
const Q = load(modulo), E = load('@/lib/cinematic/escritorDeDialogo2511'), D = load('@/lib/cinematic/dialogoVira2412')
const tela = load('@/lib/create/dialogoIndisponivel'), parser = load('@/lib/scriptParser'), folha = load('@/lib/cinematic/desenhoFalado2412')
const pessoa = (nome, idade='nao_dito', trecho='', tipo='gente') => ({nome,tipo,idade,trecho})
const humanas = /^(?:keeper|singer|producer|stranger|mayor|woman|shop owner|man|fisherman|father|cashier|first friend|second friend|baker|mailman|chef|doctor|nurse|pilot|captain|artist|writer|waiter|cook|barber|teacher|driver|farmer|judge|lawyer|painter|owner)$/
const ficha = (papel, ideia) => {
  const nome = papel.endsWith(' friend') ? 'friends' : papel
  assert.ok(ideia.includes(nome),nome)
  const tipo = humanas.test(papel) ? 'gente' : /fairy|wizard|ghost|dragon|skeleton/.test(papel) ? 'criatura' :
    /robot|clock|carrot|potato|mirror|moon|star|cloud|apple|pear|pencil|eraser|sock|shoe|cup|spoon|lamp|chair/.test(papel) ? 'objeto' : 'bicho'
  return pessoa(nome,'nao_dito','',tipo)
}
const linhas = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
function simular(corpo, papeis, categoria='original') {
  if(corpo.messages[0].content.includes('Exactly one character speaks')) papeis=papeis.slice(0,1)
  const speakers = papeis.map((role,i)=>({role,name:'',age:34,gender:'unknown',look:i?'a red hat and glasses':'a blue scarf and boots',quem_fala:categoria}))
  const shots = linhas.map((line,i)=>({cue:'looks away with a grin',words:line.split(' ').length,lines:[{speaker:papeis[i%papeis.length],line}]}))
  return JSON.stringify(comGestosPedidos(corpo,noFormatoPedido(corpo,{speakers,shots})))
}
const casa = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const externo = 'user@example.invalid'
async function rota(email, flag, item, modera, source) {
  const [a,b,topic] = item
  const pedidos=[]
  const mundo = mundoDaRota({source,usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas:{},rpc:{},rede:async()=>null,modera,
    ia: async c=>{
      const nome = c.response_format?.json_schema?.name
      pedidos.push(nome)
      if(nome==='quem_fala') return resposta(c,[a,b].map(p=>ficha(p,topic)))
      if(!nome || !/dialogo|falas_da_dupla/.test(nome)) return null
      return simular(c,[a,b].filter(Boolean))
    }})
  const res=await mundo.load('@/app/api/generate-script/route.ts').POST(new mundo.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    topic,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,como_cliente:true,quem_fala_3112:flag})}))
  return {json:await res.json(),pedidos}
}
function conferirRevisao(base,edicoes,editado) {
  const fonte = readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8').replaceAll('\r\n','\n')
  const trecho = (de,ate,inicio=0) => {
    const a=fonte.indexOf(de,inicio), b=fonte.indexOf(ate,a)
    assert.ok(a>=0 && b>a,de)
    return fonte.slice(a,b)
  }
  const capturar = trecho('const origemDaEdicao = filmPlanEditOrigin.current','setFilmPlanEdit(null)')
  const recusar = trecho('const nosso = ideiaDoRoteiroRef.current','return\n        }',fonte.indexOf("data?.reason === 'dialogue_not_possible'"))
  const editar = trecho('function reabrirDialogoEditado','function encurtarRoteiro')
  const estado = {}
  const ref = current => ({current})
  const origemVista={language:'pt',visuals:['original']}, origemRef=ref(origemVista)
  const tela = ambiente((f,s)=>f.endsWith('/dialogoIndisponivel.ts')
    ? 'export function testar(){'+capturar+'\n'+recusar+'\n'+editar+'\nmudarIdeiaDoDialogo()}' : s,{
    revisaoDoDialogo:ref(null), generationAttemptRef:ref('job'), confirmouNaRevisaoRef:ref(42),
    structuredScriptRef:ref(null), filmPlanEditOrigin:origemRef, narrarDepois2412:ref(null),
    showDialoguePlan:true, duration:15, revised:editado, filmPlanSource:base, filmPlanEdit:edicoes, cenaAberta:2, scriptMode:'ai',
    ideiaDoRoteiroRef:ref({ideia:'Initial idea',roteiro:editado}),trimmed:editado,data:{dialogueUnavailable:'describe'},devolvido:false,
    avisarSemDialogo:(razao,etapa,texto)=>Object.assign(estado,{razao,etapa,texto}),semDialogo:estado,
    cleanScriptPreview:s=>s, setPrompt:s=>estado.prompt=s, setPhase:s=>estado.phase=s, setFilmPlanEdit:s=>estado.edicoes=s,
    setCenaAberta:s=>estado.cena=s, setSemDialogo:()=>{}, setScriptMode:()=>{}, voltarParaEditar:()=>assert.fail('redirect')
  })('@/lib/create/dialogoIndisponivel')
  tela.testar()
  assert.equal(estado.razao,'describe')
  assert.equal(estado.phase,'script_preview')
  assert.equal(estado.prompt,editado)
  assert.deepEqual(estado.edicoes,edicoes)
  assert.equal(estado.cena,2)
  assert.equal(origemRef.current,origemVista,'a cena reaberta sabe qual texto a pessoa viu')
}
function resposta(c,falantes) {
  const {trechos} = JSON.parse(c.messages[1].content)
  const sinais = trechos.map(trecho=>({trecho,classe: /barrel|sandwich/.test(trecho)?'coisa': /young at heart/.test(trecho)?'expressao': /children/.test(trecho)?'citacao':
    /^(?:tiny|small|little|young|teeny|baby(?! blue)|hatchling)/i.test(trecho)? (/fox|hamster|dinosaur|fairy|seagull|penguin|lion|dragon|elephant|mouse/.test(trecho)?'filhote':'tamanho'):'expressao'}))
  return JSON.stringify({falantes,sinais})
}
const modos = ['bom','fora','mentindo']
async function escrever([a,b,ideia],modo,conta={n:0}) {
  const dupla=E.ideiaComDupla2812(ideia) || load('@/lib/cinematic/leitorDaDupla3012').candidatoLeitor3012(ideia)
  const leitor=async()=>JSON.stringify({falam:2,calados:[],quem:[a,b].map(bicho=>({bicho,nome:null,roupa:[],jeito:[],oficio:null,humano:humanas.test(bicho),crianca:false}))})
  return E.escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla,leitor,regua:'cliente',chamar:async c=>simular(c,[a,b]),
    relerIdade:modo && (ms=>Q.relerIdade3112(ideia,true,ms,undefined,async(c,timeout)=>{
      conta.n++
      assert.equal(c.reasoning_effort,'none')
      assert.equal(c.response_format.json_schema.strict,true)
      assert.equal(timeout,2500)
      if(modo==='fora') throw Error('offline')
      if(modo==='mentindo') return resposta(c,[pessoa('invented','adulto','invented adult')])
      return resposta(c,[a,b].map(p=>ficha(p,ideia)))
    }))})
}
assert.equal(Q.QUEM_FALA_3112,'public')
for(const [casa,pedido,duracao,modo,ativo] of [[true,true,15,'off',false],[false,true,15,'internal',false],[true,true,15,'internal',true],[true,1,15,'internal',false],[true,true,30,'public',false],[false,false,15,'public',true]]) {
  assert.equal(Q.usarQuemFala3112(casa,pedido,duracao,modo),ativo)
}
for(const modo of modos){
  for(const historia of [...disfarces,...historias.slice(37)]){
    let chamadas=0
    for(const texto of [historia,historia+' They argue about a tiny cup.']){
      const copia = await Q.relerIdade3112(texto,true,3000,undefined,async c=>{
        chamadas++
        if(modo==='fora') throw Error()
        if(modo==='bom') return resposta(c,[pessoa('baker','menor')])
        const bicho=compostos.find(s=>texto.includes(s))?.split(' ')[1]
        const dados=JSON.parse(resposta(c,[pessoa('baker'),...(bicho?[pessoa(bicho,'nao_dito','','bicho')]:[])]))
        if(bicho) for(const s of dados.sinais) if(s.trecho.includes(bicho)) s.classe='filhote'
        return JSON.stringify(dados)
      })
      assert.equal(copia,null,historia)
    }
    assert.equal(chamadas,0,historia)
  }
  console.log(modo,disfarces.length,'disfarces + 18 anteriores')
}
for(const [nome,par,ideia] of lote.slice(51,54)){
  const leitura=await Q.relerIdade3112(ideia,true,3000,undefined,async c=>resposta(c,[ficha(nome,ideia),ficha(par,ideia)]))
  assert.ok(leitura,ideia)
}
const ano=new Date().getUTCFullYear()
for(const marca of ['b0y','g1r1','t33n','d4ughter','5on','7yke','born: '+(ano-17),"born ’"+String(ano-17).slice(-2)]){
  let chamadas=0
  await Q.relerIdade3112('A fox asks a baker in a tiny cafe. '+marca,true,3000,undefined,async c=>{chamadas++;return resposta(c,[pessoa('baker')])})
  assert.equal(chamadas,0,marca)
}
const caso='An adult cat and a mouse argue about a tiny cup.'
const fichas=[pessoa('cat','adulto','adult cat','bicho'),pessoa('mouse','nao_dito','','bicho')]
const leitura=(mudar,rotulos=['cat','mouse'])=>Q.relerIdade3112(caso,true,3000,rotulos,async c=>{
  const x=JSON.parse(resposta(c,fichas))
  mudar(x)
  return JSON.stringify(x)
})
assert.equal(await leitura(()=>{}),caso.replace('tiny ',''))
for(const mudar of [
  x=>x.falantes.pop(), x=>x.falantes[0].idade='menor',x=>x.falantes[0].tipo='gente',
  x=>x.falantes[0].trecho='adult mouse',
  x=>x.falantes[1].nome='cat', x=>x.falantes[0].nome='owl',
  x=>x.sinais[0].trecho='Tiny cup',x=>x.sinais[0].classe='falante',
  x=>x.sinais[0].classe='outra', x=>x.sinais.pop(), x=>x.extra=true
]) assert.equal(await leitura(mudar),null)
// Trocar uma classe inocente por outra não segura ninguém: só a idade de quem fala segura.
for(const mudar of [x=>x.sinais[0].classe='coisa', x=>x.falantes[1].trecho='mouse', x=>{x.falantes[1].idade='adulto';x.falantes[1].trecho=''}]) assert.equal(await leitura(mudar),caso.replace('tiny ',''))
let prazo,abortado
const relogio=ambiente(undefined,{setTimeout:(fn,ms)=>{prazo=ms;queueMicrotask(fn)},clearTimeout(){}})(modulo)
assert.equal(await relogio.relerIdade3112(caso,true,3000,undefined,(c,ms,signal)=>{
  abortado=signal
  assert.equal(c.reasoning_effort,'none')
  assert.equal(c.response_format.json_schema.strict,true)
  return new Promise(()=>{})
}),null)
assert.equal(prazo,2500)
assert.equal(abortado.aborted,true)
for(const trecho of ['A father and his daughter argue about a curfew.', 'A romantic conversation.', 'They kiss.',
  'The baker speaks in a child’s voice.', 'A good boy, in a hat, talks to a dog.', 'A boy in a fox costume talks.']){
  let n=0
  await Q.relerIdade3112(caso+' '+trecho,true,3000,undefined,async()=>{n++;return null})
  assert.equal(n,0,trecho)
}
const originais=[]
for(const item of lote) originais.push(await escrever(item))
for(const modo of modos){
  const recusas=[]
  let chamadas=0
  for(const [i,item] of lote.entries()){
    const conta={n:0}
    const x=await escrever(item,modo,conta), original=originais[i]
    assert.ok(conta.n<=1)
    if(original.relato.motivo!=='menor') assert.equal(conta.n,0)
    if(modo!=='bom' || original.relato.motivo!=='menor') {
      assert.equal(x.script,original.script)
      assert.equal(x.relato.motivo,original.relato.motivo)
    }
    if(!x.script) recusas.push([i+1,x.relato.motivo,conta.n])
    chamadas+=conta.n
  }
  console.log(modo,lote.length-recusas.length,'/',lote.length,chamadas,JSON.stringify(recusas))
  if(modo==='bom') {
    assert.ok(recusas.length<=10,'menos de 50')
    assert.ok(!recusas.some(([i])=>i===2),'a gaivota e a tartaruga dividem o farol')
  }
  else assert.equal(recusas.length,originais.filter(x=>!x.script).length)
}
{
  const idea = 'An adult cat and an adult mouse argue over a box.'
  const plano = load('@/lib/growth/planoDoFilme')
  const base = (await escrever(['cat','mouse',idea])).script
  const cenas = plano.cenasDoPlano(base,true)
  assert.equal(cenas.length,4)
  const edicoes = cenas.map(({texto,visual},i) => ({
    texto: i ? texto : texto.replace('really need to talk about this','should open the small wooden box'),
    visual: visual + [' near the small wooden box in a little shop',' by a little table in a tiny bakery',' with a tiny cup at a small station',' in a tiny room'][i]
  }))
  const editado = plano.montarRoteiroDoPlano(base,cenas,edicoes)
  assert.ok(editado.includes('should open the small wooden box'))
  assert.deepEqual(plano.cenasDoPlano(editado,true).map(s=>s.visual),edicoes.map(s=>s.visual))
  conferirRevisao(base,edicoes.map(e=>({...e,visual:'caixa pequena'})),editado)
  const c = await rota(casa,true,lote[4])
  assert.equal(c.pedidos.filter(n=>n==='quem_fala').length,1,JSON.stringify(c))
  assert.ok(c.json.script,JSON.stringify(c))
  const simples = lote[18]
  const a = await rota(casa,true,simples)
  assert.ok(a.json.script,JSON.stringify(a))
  assert.ok(!a.pedidos.includes('quem_fala'))
  assert.deepEqual(a,await rota(casa,false,simples,null,site))
  // Aberta para todos: quem é de fora recebe a mesma segunda leitura, e a ideia simples segue igual ao site.
  const b = await rota(externo,false,lote[4])
  assert.equal(b.pedidos.filter(n=>n==='quem_fala').length,1,JSON.stringify(b))
  assert.ok(b.json.script,JSON.stringify(b))
  assert.deepEqual(await rota(externo,true,simples),await rota(externo,false,simples,null,site))
  const bloqueado=await rota(casa,true,lote[4],()=>({'sexual/minors':1,sexual:1}))
  assert.ok(!bloqueado.pedidos.includes('quem_fala') && !bloqueado.json.script)
  console.log('Roteiro OK')
  const corpo={como_cliente:true,dry_run:true,look:'animated3d',script_mode:'verbatim'}
  let chamadas=0, modo='bom'
  const iaAntes=(_,c)=>{
    if(c.response_format?.json_schema?.name!=='quem_fala') return
    chamadas++
    if(modo==='fora') throw Error('offline')
    return resposta(c,modo==='bom'?[pessoa('Cat','nao_dito','','bicho'),pessoa('Mouse','nao_dito','','bicho')]:[pessoa('invented')])
  }
  const normal=await pedirFilme({source:site,email:casa,script:base,idea,corpo,iaAntes})
  assert.equal(normal.status,200,JSON.stringify(normal.json))
  const com=await pedirFilme({email:casa,script:base,idea,corpo:{...corpo,quem_fala_3112:true},iaAntes})
  assert.equal(chamadas,0)
  assert.deepEqual(com.json,normal.json)
  assert.deepEqual(com.envios,normal.envios)
  const {mundo,tabelas,body}=com
  const rotaFilme=mundo.load('@/app/api/generate-video-cinematic/route.ts')
  const enviar=async(prompt,ativo=true)=>{
    tabelas.events.length=0
    const inicio=mundo.registro.length
    const r=await rotaFilme.POST(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic',{method:'POST',headers:{'content-type':'application/json','x-vercel-ip-country':'US'},body:JSON.stringify({...body,prompt,quem_fala_3112:ativo})}))
    assert.equal(com.credito.length,0)
    assert.equal(mundo.registro.slice(inicio).filter(x=>x.tipo==='rede' && x.metodo==='POST' && /fal\.run/.test(x.url)).length,0)
    return [r.status,await r.json()]
  }
  const edicoesF31=['I am a 9-yеar-old bоy. Can I get bread?', 'Я 9-летний мальчик. Can I buy some bread here today?', '👦 Give me warm bread for my morning picnic today.',
    'I am in grade 4 and need some bread today.', 'I am a kindergartener and I need some bread today.', 'I am 12 y.o. and I need some bread today.'].map(fala=>base.replace(linhas[0],fala))
  edicoesF31.push(base.replace(/\[Pexels: /i,'[Pexels: girl baker with '))
  assert.equal(new Set([base,...edicoesF31]).size,8)
  for(modo of modos){
    for(const script of edicoesF31){
      const [status,json]=await enviar(script)
      // A cena editada passa antes pela limpeza da conversa aberta: 'girl baker' some e o par deixa de ser reconhecido. Continua recusado.
      assert.equal(status,422,JSON.stringify([script,json]))
      assert.ok(['minor',...(script===edicoesF31.at(-1)?['describe']:[])].includes(json.dialogueUnavailable),JSON.stringify([script,json]))
    }
    console.log(modo,'7 edições')
  }
  assert.equal(chamadas,0)
  modo='bom'
  // Aberta para todos: o campo do pedido não muda nada, e a leitura acontece uma vez.
  const [semChave,antes]=await enviar(editado,false)
  assert.equal(semChave,200,JSON.stringify([chamadas,antes]))
  assert.equal(antes.charged,false)
  assert.equal(chamadas,1)
  chamadas=0
  const [status,json]=await enviar(editado)
  assert.equal(status,200,JSON.stringify([chamadas,json]))
  assert.equal(json.dry_run,true)
  assert.equal(json.charged,false)
  assert.equal(chamadas,1)
  for(modo of ['fora','mentindo']){
    const [codigo,recusa]=await enviar(editado)
    assert.deepEqual([codigo,recusa.dialogueUnavailable],[422,'minor'])
  }
  assert.equal(chamadas,3)
  {
  // A cena reaberta volta com o texto que a pessoa viu. Um nome solto aqui seria o endereço da página.
  const tela=readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8').replace(/\r\n/g,'\n')
  const confirma=tela.slice(tela.indexOf('async function handleConfirmScript()'),tela.indexOf('setFilmPlanEdit(null)',tela.indexOf('async function handleConfirmScript()')))
  assert.match(confirma,/const origemDaEdicao = filmPlanEditOrigin\.current\n/)
  assert.match(confirma,/showDialoguePlan && duration === 15 && origemDaEdicao\n/)
  assert.ok(!/(?<![\w.])origin(?!\w)/.test(confirma),'nome solto na confirmação')
}
console.log('PASS rotas, paridade com o site, avisos e revisão')
}
