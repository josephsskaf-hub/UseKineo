// node scripts/test-dupla-gente-bicho-3112.mjs — rotas reais, transportes locais.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const ideias = `A baker and a stray fox talk about the last warm bread roll in a tiny bakery at night.
A baker and a fox argue about the last bread roll.
A fisherman and a seagull argue over a silver fish on the pier.
A gardener and a snail discuss who owns the lettuce.
A lighthouse keeper talks to an owl about the storm.
A chef and a mouse argue in the kitchen about the missing cheese.
A knight and a dragon talk about giving up fighting.
A wizard and his cat argue about a broken spell.
A farmer and a rooster argue about waking up too early.
An astronaut and a robot talk about going home.
A grandmother and her parrot gossip about the neighbor.
A mechanic and a talking car argue about the bill.
A pirate and a parrot argue about where the treasure is.
A teacher and an owl talk about a lost book.
A dog and a cat argue over the sofa.
Two penguins fight over an umbrella.
A king and a frog talk about a promise.
A detective and a pigeon talk about a stolen pie.
A policeman and a raccoon argue about a trash can.
A woman and her dog argue about going out in the rain.
A man and a talking tree talk about loneliness.
A scientist and a lab rat argue about the last experiment.
A barista and a sleepy bear talk about coffee.
A cat tells a mouse that the fridge is empty.
A mailman and a dog finally make peace.
A witch asks a crow for directions.
A sailor and a whale say goodbye.
A dentist and a crocodile talk about brushing teeth.
An old man and a stray cat share a bench and talk.
A tortoise and a hare talk after the race.
A ghost and a cleaning lady argue about noise.
A tired waiter and an angry goose argue about a table.
A cowboy and his horse argue about which way to go.
A snowman and a sun talk about spring.
A queen and a spider make a deal.
A shepherd and a wolf talk about trust.
A clown and a lion backstage argue about who is scarier.
A beekeeper and a bee argue about honey.
A tailor and a mouse argue about a missing button.
A monkey and a crocodile cross a river and argue.`.split('\n')
const negativas = `A baker kneads dough at dawn.
A fox watches a baker.
A baker with a photo of his dog.
A fox hums a tune alone.
A dog listens to a radio.
A baker talks to the camera about a fox.
A baker talks about a dog and a cat.
A fox thinks about the baker.
A rabbit tells a story about a wolf.
A baker wears a fox costume.
A fox baker smiles at the camera.
A talking car drives past a mechanic.
A mechanic fixes a talking car.
A knight stands beside a dragon.
A gardener and a snail watch the rain.
A fox and a baker sleep.
A cowboy and his horse cross a river.
A queen and a spider sit in silence.
A cat and a dog nap together.
A shepherd and a wolf stare at the moon.
A robot and a woman walk to town.
A fox and a baker bake bread without speaking.
A fox and a baker exchange glances.
A baker and a fox wave at each other silently.
A cat and a dog chase a ball.
Two penguins sleep on the ice.
Two owls watch a baker.
A woman with a picture of her cat speaks.
A baker talks while a fox only listens.
A fox talks to a silent baker.
A baker and a fox argue but only the fox speaks.
Three foxes argue over dinner.
A crowd of dogs and bakers debate lunch.
A fox, a wolf and a baker talk.
A baker and a fox and a dog argue.
Four penguins discuss the weather.
A narrator describes a baker and a fox.
A narrator talks about a cat and a dog.
A fox and a baker walk as a narrator speaks.
Voice-over tells the story of a dog and a cat.`.split('\n')
const mundo = source => createOfflineLoader({ source, globals: {AbortController,setTimeout,clearTimeout}, evaluationTimeoutMs:90000 })
const load = mundo()
const escritor = l => l('@/lib/cinematic/escritorDeDialogo2511')
const E = escritor(load)
const candidato = load('@/lib/cinematic/leitorDaDupla3012').candidatoLeitor3012
const tema = ideias[0]
assert.equal(new Set([...ideias,...negativas]).size,80)
assert.equal(ideias.length,40)
const faltam = ideias.filter(t => !E.ideiaComDupla2812(t))
console.log('Duplas',40-faltam.length,'/40',faltam)
assert.deepEqual(faltam,[])
for (const verbo of ['whisper','bargain','joke','say goodbye','debate','negotiate','reassure each other']) {
  assert.ok(E.ideiaComDupla2812('A baker and a fox '+verbo+' over bread.'),verbo)
}

const linhas=['You said this roll was safe inside the locked oven!', 'It was, until you gave me the only key.', 'Then why did you leave the whole crust behind?', 'That was the spare key.']
function resposta(solo=false){
return JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:solo||i%2?'B':'A',text,action:['raises one paw','wags its tail','Fox baker smiles','raises one paw'][i],reaction:['point','shrug','recoil','freeze'][i]}]))})
}

function escrever(e,ideia,{leitura='nao_dito',solo=false}={}) {
  const pedidos=[]
  const leitor = async c => {
    pedidos.push(c)
    if (leitura==='fora') throw Error('offline')
    const {papel} = JSON.parse(c.messages[1].content)
    return JSON.stringify({papel:leitura==='troca'?'inventado':papel,humano:true,idade:leitura==='troca'?'adulto':leitura})
  }
  return e.escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla:true,agora:()=>0,movimento:true,ambiente:true,leitor,
    chamar:async c=>{pedidos.push(c);return resposta(solo)}
  }).then(r=>({...r,pedidos}))
}
const falhas=[]
for (const t of ideias) {
  const r=await escrever(E,t)
  if (!r.script || r.relato.cast!=='code' || r.relato.falantes!==2 || r.pedidos.at(-1)?.response_format.json_schema.name!=='falas_da_dupla')
    falhas.push([t,r.relato.motivo,r.relato.cast])
}
console.log('Elenco fixo e dois falantes',40-falhas.length,'/40',falhas)
assert.deepEqual(falhas,[])

async function idade(e) {
  const papel='A potter and a fox talk about bread.'
  for(const leitura of ['adulto','nao_dito','menor','fora','troca','invalida']) {
    const r=await escrever(e,papel,{leitura})
    const formato=r.pedidos[0].response_format.json_schema
    assert.equal(formato.name,'idade_do_papel')
    assert.equal(formato.strict,true)
    assert.equal(formato.schema.additionalProperties,false)
    if (leitura==='adulto'||leitura==='nao_dito') assert.match(r.script,/45-year-old potter/)
    else {
      assert.equal(r.script,null)
      assert.equal(r.pedidos.length,1)
      assert.equal(r.relato.motivo,leitura==='menor'?'menor':'sem_adulto')
    }
  }
  for (const sujeito of ['A 12-year-old baker','A teenage baker','A child','A tyke','A b0y','An apprentice','A baker aged 14']) {
    const r=await escrever(e,sujeito+' and a fox talk about bread.',{leitura:'adulto'})
    assert.equal(r.script,null,sujeito)
    assert.equal(r.relato.motivo,'menor',sujeito)
    assert.equal(r.pedidos.length,0,sujeito)
  }
}
await idade(E)
for(const [quem,idadeDada,genero] of [['A 53-year-old female baker',53,'woman'],['An old man',68,'man'],['A grandmother',68,'woman'],['A woman',45,'woman'],['A baker',45,null]]){
  const {script}=await escrever(E,quem+' and a fox talk about bread.')
  assert.ok(script?.includes(idadeDada+'-year-old'),quem)
  const seg=load('@/lib/scriptParser').parseUserScript(script).segments
  const {elenco}=load('@/lib/cinematic/dialogoVira2412').elencoDoDialogo2412(seg,script,{estilizado:true},true,true)
  assert.equal(elenco[0].genero,genero)
  const vozes=load('@/lib/cinematic/falaDosPersonagens2511').vozesDaDupla2812(elenco)
  assert.ok(vozes[0].includes(genero?genero+"'s voice":'adult cartoon voice'))
}
async function dupla(e) {
  const r=await escrever(e,tema,{leitura:'fora'})
  assert.equal(r.relato.cast,'code')
  assert.equal(r.pedidos.length,1)
  assert.match(r.script,/Baker, a 45-year-old baker with a white apron/)
  assert.doesNotMatch(r.script,/Fox baker|baker fox|Baker raises one paw/i)
  assert.match(r.script,/Fox wags its tail/)
  assert.match(r.script,/Fox raises one paw/)
  const falhou=await escrever(e,tema,{solo:true})
  assert.equal(falhou.relato.tentativas,3)
  assert.equal(falhou.script,null)
  assert.equal(falhou.relato.motivo,'single')
}
await dupla(E)
// Nome sem artigo não vira papel de adulto. O personagem conhecido continua barrado por ser conhecido.
assert.equal(load('@/lib/cinematic/duplaGenteBicho3112').duplaMista3112('Minnie and a turtle argue about lunch.',/baker/),null)
assert.ok(load('@/lib/cinematic/duplaGenteBicho3112').duplaMista3112('A minnie and a turtle argue about lunch.',/baker/)?.consultar)
const nomeado = await escrever(E,'A baker aged 57 and a fox named Pip talk about a photo of a dog.')
assert.match(nomeado.script,/57-year-old baker/)
assert.match(nomeado.script,/Pip, an adult fox/)
assert.ok(E.ideiaComDupla2812('A baker and a fox talk about a photo of a dog.'))
const chave="DUPLA_GENTE_BICHO_3112: 'public' | 'off' = 'public'"
const off=escritor(mundo((p,s)=>s.replace(chave,chave.replace("= 'public'","= 'off'"))))
// A regra só soma: nada entra das histórias sem conversa, e nada do que já era dupla sai.
const semTroca=['A crowd and a fox argue about dinner.','A narrator and a fox talk about the rain.','A baker and a fox argue but only the fox speaks.']
const negativa=async e=>assert.deepEqual([...negativas,...semTroca].filter(t=>e.ideiaComDupla2812(t)&&!off.ideiaComDupla2812(t)),[])
await negativa(E)
const lotes=fs.readdirSync('scripts/test-support').filter(f=>/^dupla-lote-.*\.json$/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync('scripts/test-support/'+f,'utf8')).map(x=>x.ideia??x)).filter(x=>typeof x==='string')
assert.ok(lotes.length>=100,'lotes '+lotes.length)
const perdidas=[...lotes,...ideias,...negativas].filter(t=>off.ideiaComDupla2812(t)&&!E.ideiaComDupla2812(t))
assert.deepEqual(perdidas,[])
console.log('Nada sai:',lotes.length+80,'histórias')
const base=fonteGit('8fc5fee5617e331d102093414b811ba356e71cc0')
if(base){
  const antes=escritor(mundo(base.fonte))
  for(const t of [...ideias,...negativas]) assert.equal(off.ideiaComDupla2812(t),antes.ideiaComDupla2812(t),t)
  for(const t of [tema,ideias[3],ideias[14],ideias[37],'Two bakers talk about flour.']){
    const original=JSON.stringify(await escrever(antes,t))
    assert.equal(JSON.stringify(await escrever(off,t)),original,t)
    if (t.startsWith('Two')) assert.equal(JSON.stringify(await escrever(E,t)),original)
  }
  console.log('Chave off igual a',base.sha)
}
for(const idioma of ['en','es','de','fr','it','nl','pl','ru','he']){
  const frase=JSON.parse(fs.readFileSync('lib/ui/criacao/'+idioma+'.json','utf8')).roteiro.falaSoUm
  assert.ok(frase?.trim())
  assert.equal(frase==='Only one person speaks in this story. Add who answers.',idioma==='en')
}
const mutantes=[
 ['escritorDeDialogo2511','mista ? mista.par','false ? mista.par',dupla],
 ['escritorDeDialogo2511','return mista && !semConversa3112(historia) &&','return mista &&',negativa],
 ['escritorDeDialogo2511',"['um', 'muitos'].includes(impedimento3012(historia) ?? '')","['nada'].includes(impedimento3012(historia) ?? '')",negativa],
 ['escritorDeDialogo2511',"p.motivo === 'falantes'","false",dupla],
 ['acao3112','mista === a && apoioAnimal3112(s)','false',dupla],
 ['leitorDaDupla3012','r.papel !== papel','false',idade],
 ['escritorDeDialogo2511','sinalDeMenor3112(args.ideia, menorNaIdeiaDoCliente2412)','false',idade],
]
for(const [arquivo,de,para,teste] of mutantes){
  let alterou=false
  const e=escritor(mundo((p,s)=>{
    if(!p.endsWith('/'+arquivo+'.ts'))return s
    alterou=s.includes(de)
    return s.replace(de,para)
  }))
  assert.ok(alterou,de)
  await assert.rejects(teste(e),{code:'ERR_ASSERTION'},de)
}
console.log('Mutantes detectados',mutantes.length)
// Quem escreveu que o outro fica calado continua com uma voz, e ninguém pergunta a idade do espantalho.
{
  const calado='A grasshopper tells a long story to a scarecrow. The scarecrow just stands there and never says a word.'
  const r=await escrever(E,calado), h=await escrever(off,calado)
  assert.equal(JSON.stringify(r),JSON.stringify(h))
}
const email=load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]

async function roteiro(solo=false) {
const m=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas:{},rpc:{},rede:async()=>null,ia:async c=>resposta(solo)})
const r=await m.load('@/app/api/generate-script/route.ts').POST(new m.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:tema,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,como_cliente:true})}))
return await r.json()
}
async function filme(script,dry_run){
return pedirFilme({email,script,idea:tema,corpo:{...(dry_run?{dry_run}:{}),como_cliente:true,look:'animated3d',script_mode:'verbatim'},iaAntes:t=>{
if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
if (/You are the casting director/.test(t)) return JSON.stringify({characters:[{name:'Baker',description:'a 45-year-old baker with a white apron'},{name:'Fox',description:'a stray adult fox'}]})
if (/these 9 fields/.test(t)) return JSON.stringify({scenes:load('@/lib/scriptParser').parseUserScript(script).segments.map(({voiceover,pexelsQuery},i)=>({description:pexelsQuery,searchKeywords:['bread','oven'],stockSearchQuery:pexelsQuery,negativeVisualPrompt:'text',scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'food',voiceover,caption:linhas[i]}))})
}})
}
const {script,speakers}=await roteiro()
assert.equal(speakers,2)
assert.equal((await roteiro(true)).dialogueUnavailable,'single')
const dry=await filme(script,true)
assert.equal(dry.status,200)
assert.equal(dry.json.charged,false)
assert.equal(dry.credito.length,0)
assert.equal(dry.envios.length,0)
const ensaio=dry.json.fala_2511
assert.equal(ensaio.veredito,'PASS')
assert.deepEqual(ensaio.falantes,['Baker','Fox'])
assert.deepEqual(ensaio.fichas.map(f=>f.tipo),['humano','animal'])
assert.equal(new Set(ensaio.vozes).size,2)
assert.equal(ensaio.falas.length,4)
const envio=await filme(script,false)
assert.equal(envio.status,200)
assert.equal(envio.fala,'falado')
assert.deepEqual(envio.credito,[-10])
const motores=envio.pedidos.filter(p=>/gemini-omni/.test(p.url)&&p.corpo?.prompt)
assert.equal(motores.length,1)
const {prompt,image_urls}=motores[0].corpo
assert.equal(new Set(image_urls).size,2)
for(const t of [ensaio.planos.join('\n'),prompt]){
  assert.match(t,/Baker, a 45-year-old baker with a white apron/)
  assert.match(t,/Fox, a stray adult fox/)
  assert.doesNotMatch(t,/Fox baker|baker fox|Baker raises one paw/i)
  assert.match(t,/Fox wags its tail/)
  assert.match(t,/Fox raises one paw/)
  assert.match(t,/rain taps the window/)
  for(const line of linhas) assert.ok(t.includes(line),line)
}
assert.match(prompt,/Baker speaks in a .*adult cartoon voice.*Fox speaks in a .*adult cartoon voice/)
assert.match(prompt,/first reference image shows Baker.*second reference image shows Fox/)
console.log('PASS padeiro, raposa, duas vozes, duas referências, dry_run sem débito, envio com um débito simulado')
