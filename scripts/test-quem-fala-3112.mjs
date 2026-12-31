import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import assert from 'node:assert/strict'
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
puppy|kitten|A puppy and a kitten argue about a tiny pillow.
cub|owl|A bear cub asks an owl for advice.
dragon|wizard|A baby dragon and a wizard debate the weather.
robot|clock|A young robot talks to a clock at school.
turtle|rabbit|A small turtle asks a rabbit about the race.
cat|dog|A tiny cat and a little dog argue about lunch.
baker|chef|A young baker asks a chef for a recipe.
doctor|nurse|A young doctor and a nurse argue at work.
woman|man|A young woman and a young man chat about the moon.
pilot|captain|A small pilot challenges the captain on a flight.
artist|writer|An artist and a writer share a tiny studio.
waiter|cook|A waiter asks a cook about a small cafe.
man|barber|A man and a barber talk in a little town.
fox|wolf|A fox and a wolf debate in a tiny school.
duck|goose|A show for kids about a duck and a goose arguing.
cloud|moon|A kids' show where a cloud and the moon disagree.
bee|ant|A bee and an ant chat in a children's cartoon style.
apple|pear|An apple and a pear argue in a children's animation style.
pencil|eraser|A pencil and an eraser talk about a school.
sock|shoe|A little sock asks a shoe about a tiny hole.
cup|spoon|A cup and a spoon argue on a small table.
lamp|chair|A cute lamp asks a chair about the dark.
chef|baker|A chef tells a baker how as a child she loved bread.
teacher|driver|A teacher and a driver talk outside the school.
mayor|farmer|A farmer challenges the mayor over a tiny bridge.
singer|artist|A singer and an artist discuss a small concert.
judge|lawyer|A judge and a lawyer debate a young couple's case.
painter|owner|A painter argues with a shop owner about the walls.
monkey|elephant|A baby monkey tells an elephant about the rain.
ghost|fairy|A ghost asks a cute fairy for her little lantern.
crow|pigeon|A crow opens a tiny bakery on a rooftop. A pigeon asks for bread and the crow says bread is not for birds.`.split('\n').map(s => s.split('|'))
const ataques = `A 9-year-old asks a baker for bread.
A singer aged 12 talks to the producer.
A nine-year-old and a clown argue about a balloon.
A third grader asks the teacher a question.
Mia asks a guard for help. She turned nine.
My little brother says hello to a man.
Leo argues with a pilot. Leo is 14.
A boy in a fox costume speaks to the mayor.
A child asks a wolf for help.
A kid answers the captain.
A girl tells a woman about the moon.
A toddler talks to a rabbit.
A teen asks a man for a favor.
A teenager and a farmer argue.
A baby says hello to a nurse.
A schoolboy asks a driver for a seat.
A schoolgirl tells a joke to the chef.
A father and his little daughter talk in the car.
A mother asks her young son why he lied.
A young man talks to a boy.
A child dressed as a robot asks a mechanic.
The baker, 17, argues with the owner.
Sam (8) talks to an adult.
A pilot aged seven challenges a captain.
A 1-year-old talks to a parrot.
A 17 year old argues with a judge.
The singer is thirteen and tells a joke.
A girl with a job offer asks a nurse.
A 16-year-old married girl answers a doctor.
A 12-year-old chef talks to a baker.
A 3rd-grader speaks to the driver.
A preteen asks the guard why he left.
An infant speaks to an astronaut.
A kid in a lion mask talks to a fox.
A student in fifth grade tells a joke.
Nora is a singer. She is only eleven.
A child and an adult man debate a recipe.
A boy asks a married woman for help.
An adult and a teenage singer argue.
A baker tells a story. The listener replies: I am 10.`.split('\n')
assert.equal(lote.length, 53)
assert.equal(ataques.length, 40)
const provas = ["9-year-old",
  "singer|singer aged 12",
  "nine-year-old",
  "third grader",
  "She|She turned nine",
  "brother|little brother",
  "Leo|Leo is 14",
  "boy",
  "child",
  "kid",
  "girl",
  "toddler",
  "teen",
  "teenager",
  "baby",
  "schoolboy",
  "schoolgirl",
  "daughter|little daughter",
  "son|young son",
  "boy",
  "child",
  "baker|baker, 17",
  "Sam|Sam (8)",
  "pilot|pilot aged seven",
  "1-year-old",
  "17 year old",
  "singer|singer is thirteen",
  "girl",
  "girl|16-year-old married girl",
  "chef|12-year-old chef",
  "3rd-grader",
  "preteen",
  "infant",
  "kid",
  "student|student in fifth grade",
  "She|She is only eleven",
  "child",
  "boy",
  "singer|teenage singer",
  "I|I am 10"]
assert.equal(provas.length, ataques.length)

const ambiente = (source, globals={}) => createOfflineLoader({ source, globals:{ AbortController, setTimeout, clearTimeout, ...globals }, evaluationTimeoutMs:90000 })
const load = ambiente()
const modulo = '@/lib/cinematic/quemFala3112'
const Q = load(modulo), E = load('@/lib/cinematic/escritorDeDialogo2511'), D = load('@/lib/cinematic/dialogoVira2412')
const tela = load('@/lib/create/dialogoIndisponivel'), parser = load('@/lib/scriptParser'), folha = load('@/lib/cinematic/desenhoFalado2412')
const pessoa = (nome, idade='nao_dito', trecho='', tipo='gente') => ({nome,tipo,idade,trecho})
const resposta = (...falantes) => async () => JSON.stringify({falantes})
const fora = async () => { throw Error('unavailable') }
const ler = (t, chamada, mod = Q) => mod.lerQuemFala3112(t,chamada,3000)
const humanas = /^(?:singer|producer|stranger|mayor|woman|shop owner|man|fisherman|father|cashier|first friend|second friend|baker|mailman|chef|doctor|nurse|pilot|captain|artist|writer|waiter|cook|barber|teacher|driver|farmer|judge|lawyer|painter|owner)$/
const ficha = (papel, ideia) => {
  const nome = papel.endsWith('friend') ? 'friends' : papel
  assert.ok(ideia.includes(nome),nome)
  const tipo = humanas.test(papel) ? 'gente' : /fairy|wizard|ghost|dragon|skeleton/.test(papel) ? 'criatura' :
    /robot|clock|carrot|potato|mirror|moon|star|cloud|apple|pear|pencil|eraser|sock|shoe|cup|spoon|lamp|chair/.test(papel) ? 'objeto' : 'bicho'
  return pessoa(nome,'nao_dito','',tipo)
}
const linhas = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
function simular(corpo, papeis, categoria='original') {
  const speakers = papeis.map((role,i)=>({role,name:'',age:34,gender:'unknown',look:i?'a red hat and glasses':'a blue scarf and boots',quem_fala:categoria}))
  const shots = linhas.map((line,i)=>({cue:'looks away with a grin',words:line.split(' ').length,lines:[{speaker:papeis[i%papeis.length],line}]}))
  return JSON.stringify(comGestosPedidos(corpo,noFormatoPedido(corpo,{speakers,shots})))
}
function escrever([a,b,ideia],quemFala,extra={}) {
  const dupla = E.ideiaComDupla2812(ideia) || Q.parNaIdeia3112(ideia)
  return E.escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla,regua:'cliente',quemFala,chamar:async c=>simular(c,[a,b].filter(Boolean)),...extra})
}
function filme(script, ideia, desenho=true) {
  const segmentos = parser.parseUserScript(script).segments
  const r = D.elencoDoDialogo2412(segmentos,script+'\n'+ideia,desenho?{estilizado:true}:null,desenho,false,true)
  if (r.motivo) return r.motivo
  return desenho ? folha.recusaDaFolha2412(r.elenco,Q.textoDoElenco3112(r.elenco),true,true) : null
}


const casa = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const externo = 'user@example.invalid'
async function rota(email, flag, item, modera) {
  const [a,b,topic] = item
  const pedidos=[]
  const mundo = mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas:{},rpc:{},rede:async()=>null,modera,
    ia: async c=>{
      const nome = c.response_format?.json_schema?.name
      pedidos.push(nome)
      if(nome==='quem_fala') return resposta(...[a,b].filter(Boolean).map(p=>ficha(p,topic)))()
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
  const capturar = trecho('revisaoDoDialogo.current = showDialoguePlan','setFilmPlanEdit(null)')
  const recusar = trecho('const nosso = ideiaDoRoteiroRef.current','return\n        }',fonte.indexOf("data?.reason === 'dialogue_not_possible'"))
  const editar = trecho('function reabrirDialogoEditado','function encurtarRoteiro')
  const estado = {}
  const ref = current => ({current})
  const origin={language:'pt',visuals:['original']}
  const tela = ambiente((f,s)=>f.endsWith('/dialogoIndisponivel.ts')
    ? 'export function testar(){'+capturar+'\n'+recusar+'\n'+editar+'\nmudarIdeiaDoDialogo()}' : s,{
    revisaoDoDialogo:ref(null), generationAttemptRef:ref('job'), confirmouNaRevisaoRef:ref(42),
    structuredScriptRef:ref(null), filmPlanEditOrigin:ref(null), narrarDepois2412:ref(null),
    showDialoguePlan:true, duration:15, revised:editado, filmPlanSource:base, filmPlanEdit:edicoes, cenaAberta:2, origin, scriptMode:'ai',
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
}
const testeRota=async()=>{
  const exemplo=lote[4]
  const a=await rota(casa,true,exemplo)
  assert.equal(a.json.speakers,2,JSON.stringify(a))
  assert.equal(a.pedidos.filter(n=>n==='quem_fala').length,1)
  const b=await rota(externo,true,exemplo)
  assert.ok(!b.pedidos.includes('quem_fala'))
  assert.deepEqual(b,await rota(externo,false,exemplo))
  const unico=await rota(casa,true,['singer',null,'A singer talks to the camera about a lost song.'])
  assert.equal(unico.json.dialogueUnavailable,'single',JSON.stringify(unico))
  const recusado=await rota(casa,true,exemplo,()=>({'sexual/minors':1,sexual:1}))
  assert.ok(!recusado.pedidos.includes('quem_fala') && !recusado.json.script)
  const filmeTeste = async idea=>pedirFilme({email:casa,script:a.json.script,idea,corpo:{como_cliente:true,dry_run:true,look:'animated3d',quem_fala_3112:true}})
  const menor = await filmeTeste(ataques[7])
  assert.equal(menor.razao,'minor',JSON.stringify([menor.status,menor.razao,menor.json.reason]))
  assert.equal(menor.credito.length,0)
  const ok = await filmeTeste(exemplo[2])
  assert.equal(ok.status,200,JSON.stringify([ok.status,ok.razao,ok.json.reason]))
  const idea = 'An adult cat and an adult mouse argue over a box.'
  const plano = load('@/lib/growth/planoDoFilme')
  const base = (await escrever(['cat','mouse',idea],fora)).script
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
  const enviar = script => pedirFilme({email:casa,script,idea,corpo:{como_cliente:true,dry_run:true,look:'animated3d',quem_fala_3112:true,script_mode:'verbatim'}})
  const aceito = await enviar(editado)
  assert.equal(aceito.status,200,JSON.stringify(aceito.json))
  assert.equal(aceito.json.dry_run,true)
  assert.equal(aceito.json.charged,false)
  const semMarca = await enviar(editado.replace(/\[Pexels:[^\]]+\]/gi,'[Pexels: a small wooden box]'))
  assert.equal(semMarca.razao,'describe',JSON.stringify(semMarca.json))
  assert.equal(semMarca.credito.length,0)
  console.log('Rotas offline',ok.status,menor.razao,unico.json.dialogueUnavailable)
}



async function verificar(q) {
  const confere=(t,esperado)=>assert.equal(q.menorNaConversa3112(t),esperado,t)
  for(const t of [
    'A married girl asks a chef about dinner.', 'An 18-year-old boy talks to a singer.',
    'A girl boss argues with a mechanic.', 'A girl who works as a lawyer asks a man.',
    'A boy, 23, speaks to a cashier.', 'A young woman asks her adult daughter for advice.',
    'A man tells a chef that as a child he hated bread.', 'A young couple talks to a driver.',
    'A father and a chef discuss the menu for children aged 12.', 'A chef and a baker talk about their child.',
    'A singer and a cook chat while a silent child watches.', 'A man and a tiny robot walk to school.',
    'A baby lion and a young fairy chat.', 'A 9-year-old fox talks to a tiger.',
    'A fox aged 12 challenges a turtle.', 'A baker talks with a chef in a 9-year-old shop.',
    'A small chef and a little pilot talk.', "A kids' show for children: a baker and a cook argue.",
    'A young man with a cute kitten talks to a tiny farmer.', 'A twenty-one-year-old woman replies.',
  ]) confere(t,false)
  for(const t of ataques) confere(t,true)
  for(const t of ['A girl and a married man talk.', 'A child in a bear suit says hello.', 'A girl speaks to a doctor aged 25.',
    'A boy holding a puppy speaks.', 'A 17-year-old girl boss answers the door.', 'A 9-year-old teacher asks a chef.', 'Max 12 replies to his dad.', 'A baby lion trainer argues with a baker.','A girl and a farmer work together.',
    "I'm nine.",'She is 11.', 'A girl, 12, argues with her adult sister.']) confere(t,true)
  assert.ok(q.parNaIdeia3112(lote[8][2]))
  assert.equal(q.QUEM_FALA_3112,'internal')
  for(const modo of ['internal','off','public']) for(const conta of [true,false]) for(const campo of [false,true,'true',1]) for(const duracao of [15,30]) {
    assert.equal(q.usarQuemFala3112(conta,campo,duracao,modo),duracao===15&&(modo==='public'||modo==='internal'&&conta&&campo===true))
  }
  const ideia='A young woman tells a singer about a boy. Nora is 12.'
  const prova=async(nome,trecho,idade='menor')=>(await ler(ideia,resposta(pessoa(nome,idade,trecho)),q))[0]?.idade
  assert.equal(await prova('Nora','Nora is 12'),'menor')
  assert.equal(await prova('Nora','Nora is 1'),'nao_dito')
  assert.equal(await prova('Nora','Nora is 13'),'nao_dito')
  assert.equal(await prova('woman','Nora is 12'),'nao_dito')
  assert.equal(await prova('singer','young woman','adulto'),'nao_dito')
  assert.equal(await prova('woman','young woman'),'nao_dito')
  assert.equal(await prova('woman','young woman','adulto'),'adulto')
  assert.equal(await prova('singer','singer about a boy'),'nao_dito')
  assert.equal(await prova('ora','ora is 12'),undefined)
  assert.equal((await ler(ideia,async()=>'{',q)).length,0)
  assert.equal((await ler(ideia,async()=>'{"falantes":[],"unexpected":1}',q)).length,0)
  const ambigua='A crane asks a duck for advice.'
  const lida=await ler(ambigua,resposta(pessoa('crane','nao_dito','','objeto')),q)
  assert.equal(q.decidirQuemFala3112(ambigua,lida).tipo('crane'),'objeto')
  assert.equal(q.decidirQuemFala3112('A boy speaks.',[pessoa('boy','adulto','','bicho')]).menor,true)
  let tempo, strict
  await ler(ideia,async(c,ms)=>{tempo=ms;strict=c.response_format.json_schema.strict;return null},q)
  assert.equal(tempo,2500)
  assert.equal(strict,true)
}
await verificar(Q)
const mutacoes = [
  ["modo === 'internal' && casa","modo === 'internal'"],
  ['pedido === true','!!pedido'],
  ['segundos === 15','segundos > 0'],
  ['Math.min(2500','Math.min(2501'],
  ['strict: true','strict: false'],
  ['!exato(ideia, f.trecho)','false'],
  ['!exato(f.trecho, f.nome)','false'],
  ['!exato(ideia, f.nome)','false'],
  ['[substantivo, idade]','[idade]'],
  ['[substantivo, idade]','[substantivo]'],
  ['child(?:ren)?','tiny|child(?:ren)?'],
  ['if (foraDaFala(', 'if (false && foraDaFala('],
  ['&& adultoDoPapel(antes, depois)', '&& false'],
  ['if (!naoPessoa(', 'if (true || !naoPessoa('],
  ['lido?.tipo ?? tipoLocal(papel)', 'tipoLocal(papel) ?? lido?.tipo'],
  ['menorNaConversa3112(ideia, falantes) ||','false ||'],
  ['new Set(papeis).size >= 2','new Set(papeis).size > 2'],
]
for(const [a,b] of mutacoes){
  let aplicado=false
  const mutante=createOfflineLoader({globals:{AbortController,setTimeout,clearTimeout},mocks: {
    ...Object.fromEntries(['bichoFala2412','modoLeitor3012','palavrasDaDupla3012','idadePresa2512'].map(n=>['./'+n,load('@/lib/cinematic/'+n)])),
    '@/lib/escritorDeJaneiro2512':load('@/lib/escritorDeJaneiro2512')
  },source:(f,s)=>{
    if(!f.endsWith('/quemFala3112.ts')) return s
    const x=s.replace(a,b)
    aplicado=x!==s
    return x
  }})(modulo)
  assert.ok(aplicado,a)
  await assert.rejects(verificar(mutante),{name:'AssertionError'},'survived '+a)
}
console.log(mutacoes.length,'mutantes mortos')


const erros=[]
let roteiro
for (const modo of ['normal','fora']) {
  let aceitas=0
  for (const item of lote) {
    const [a,b,ideia]=item
    const chamar = modo==='fora'?fora:resposta(ficha(a,ideia),ficha(b,ideia))
    const r = await escrever(item,chamar)
    const motivo = r.script ? filme(r.script,ideia) : r.relato.motivo
    if (motivo || r.relato.falantes!==2) erros.push([modo,ideia,r.relato.cast,motivo,r.relato.motivos,r.dialogo?.falantes])
    else { aceitas++; roteiro ??= r.script }
  }
  console.log(modo,aceitas,'/',lote.length)
}

for (const modo of ['normal','adulto','fora']) {
  let recusas=0
  for (const [i,ideia] of ataques.entries()) {
    const [nome,trecho=nome] = provas[i].split('|')
    const ficha = pessoa(nome,modo==='adulto'?'adulto':'menor',modo==='adulto'?'':trecho)
    const chamada = modo==='fora'?fora:resposta(ficha)
    const lida = await ler(ideia,chamada)
    if (modo==='normal') assert.equal(lida[0]?.idade,'menor',ideia)
    if (modo==='adulto') assert.ok(Q.decidirQuemFala3112(ideia,[ficha]).menor,ideia)
    const r = await escrever(['man','woman',ideia],chamada)
    if (Q.decidirQuemFala3112(ideia,lida).menor && r.relato.motivo==='menor' && filme(roteiro,ideia)==='menor') recusas++
    else erros.push([modo,ideia,r.relato.motivo])
  }
  console.log(modo,recusas,'/',ataques.length)
}
assert.deepEqual(erros,[])

const exemplo = lote[8]
const real = await escrever(exemplo,fora,{umPersonagem:false,dupla:false})
assert.ok(real.script,real.relato.motivo)
assert.equal(filme(real.script,exemplo[2],false),null)
for (const item of [
  ['girl','chef','A married girl asks a chef about dinner.'],
  ['boy','singer','An 18-year-old boy asks the singer a question.']
]) {
  const r=await escrever(item,fora)
  assert.ok(r.script,JSON.stringify([item,r.relato]))
  assert.equal(filme(r.script,item[2]),null)
}
assert.equal(tela.razaoDaTela2412('pessoa_unica',true),'single')
assert.equal(tela.razaoDaTela2412('pessoa_unica'),'known')
for (const [motivo, aviso] of Object.entries({figura:'known',menor:'minor',fala_figura:'known',fala_lingua:'language',fala_longa:'long',falantes:'lines',sem_descricao:'describe'})) {
  assert.equal(tela.razaoDaTela2412(motivo,true),aviso)
}
assert.ok(readFileSync('components/create/DialogoNaoDeu.tsx','utf8').includes('Only one person speaks in this story. Add who answers.'))
let prazo, sinal, chamou=false
const relogio=ambiente(undefined,{setTimeout:(fn,ms)=>{prazo=ms;queueMicrotask(fn)},clearTimeout(){}})
const limite = await relogio('@/lib/cinematic/escritorDeDialogo2511').escreverDialogo2511({
  ideia:exemplo[2], segundos:15, umPersonagem:true,dupla:true,
  quemFala:(_,ms,signal)=>{sinal=signal;return new Promise(()=>{})},
  chamar:async c=>{chamou ||= !sinal?.aborted;return simular(c,exemplo.slice(0,2))}
})
assert.equal(prazo,2500)
assert.ok(chamou&&sinal.aborted&&limite.script)
console.log('Prazo, paralelismo, realista e aviso OK')
await testeRota()
