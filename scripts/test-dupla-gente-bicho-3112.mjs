// node scripts/test-dupla-gente-bicho-3112.mjs — rotas reais, transportes locais.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'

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
assert.equal(negativas.length,40)
const linhas=['You said this roll was safe inside the locked oven!', 'It was, until you gave me the only key.', 'Then why did you leave the whole crust behind?', 'That was the spare key.']
function resposta(solo=false){
return JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:solo||i%2?'B':'A',text,action:['raises one paw','wags its tail','Fox baker smiles','raises one paw'][i],reaction:['point','shrug','recoil','freeze'][i]}]))})
}

const papeis = ['baker fox','baker fox','fisherman seagull','gardener snail','keeper owl','chef mouse','knight dragon','wizard cat','farmer rooster','astronaut robot','grandmother parrot','mechanic car','pirate parrot','teacher owl',null,null,'king frog','detective pigeon','policeman raccoon','woman dog','man tree','scientist rat','barista bear',null,'mailman dog','witch crow','sailor whale','dentist crocodile','man cat',null,'ghost lady','waiter goose','cowboy horse',null,'queen spider','shepherd wolf','clown lion','beekeeper bee','tailor mouse']
const boas = ideias.flatMap((t,i)=>papeis[i]?[[t,papeis[i]]]:[]).slice(0,27)
const extras = [
 ['In a quiet studio, a potter and a fox argue about a vase.','potter fox'],
 ['At midnight, a florist and a bee argue about flowers.','florist bee'],
 ['A potter and a fox were arguing about clay.','potter fox'],
 ['A potter meets a fox and they argue about clay.','potter fox'],
 ['A baker confronts a fox about stolen bread.','baker fox'],
 ['Maria, a potter, and a fox argue about clay.','potter fox'],
 ['A potter in a red apron and a fox argue about clay.','potter fox'],
 ['A tiny hamster finds a giant pancake and argues with a parrot about sharing it.','hamster parrot'],
 ['A baby penguin asks an owl for directions.','penguin owl'],
 ['A fox and an owl argue over a 7-year-old barrel of vinegar.','fox owl'],
 ['The oldest wizard and an owl argue about magic.','wizard owl'],
 ['A neighbor and a rooster argue about sunrise.','neighbor rooster'],
 ['A ballerina and a mouse talk about the stage.','ballerina mouse']
]
boas.push(...extras)
const modo = load('@/lib/cinematic/modoLeitor3012')
assert.ok(modo.usarConversa3112(true,true,15))
for(const caso of [[false,true,15],[true,false,15],[true,true,30],[true,true,15,'off']]) assert.ok(!modo.usarConversa3112(...caso))
const leitura = nomes => ({speakers:nomes.split(' ').map(name=>({name,kind:load('@/lib/cinematic/quemFala2512').formaDeGente2512(name)?'adult_being':load('@/lib/cinematic/bichoFala2412').naoHumano2412(name)?'animal_or_thing':'adult_human'})),silent:[],romance:false,famous:false,wants_two:true})
async function escrever(ideia,nomes,tipo='bom',e=E) {
  let leituras=0,escritor=0,legado=0
  const pedidos=[]
  const r=await e.escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla:e.ideiaComDupla2812(ideia)||candidato(ideia),agora:()=>0,movimento:true,ambiente:true,
    leitor:async()=>{legado++;return null},
    conversaLida:tipo==='base'?undefined:async(c,ms)=>{
      leituras++
      pedidos.push(c)
      if(tipo==='fora') throw Error('offline')
      const dados=leitura(nomes)
      if(tipo==='calado') {dados.silent=[dados.speakers.shift().name];dados.wants_two=false}
      if(tipo==='mente')dados.speakers[0].name='invented'
      return JSON.stringify(dados)
    },
    chamar:async c=>{
      escritor++
      pedidos.push(c)
      if(c.response_format.json_schema.name==='falas_da_dupla')return resposta(tipo==='solo')
      const role=nomes.split(' ').at(-1)
      return JSON.stringify({speakers:[{role,name:'',age:45,gender:'unknown',look:'a blue scarf',quem_fala:'original'}],
        shots:linhas.map((line,i)=>({cue:role+' smiles beside the table',words:line.split(' ').length,lines:[{speaker:role,line}]}))})
    }})
  if(tipo!=='base') assert.equal(legado,0,ideia)
  assert.ok(leituras<=1)
  if(leituras){
    const c=pedidos[0]
    assert.equal(c.model,'gpt-6-luna')
    assert.equal(c.reasoning_effort,'none')
    assert.equal(c.response_format.json_schema.strict,true)
  }
  return {r,leituras,escritor,pedidos}
}

const naturais=[
  ...extras.slice(0,7),
  ['At noon a baker and a fox haggle over bread.','baker fox'],
  ['In the forest a ranger and a squirrel discuss the map.','ranger squirrel'],
  ['A florist meets a bee. They talk about flowers.','florist bee'],
  ['A fox and a baker are whispering about a roll.','fox baker'],
  ['After work, a cook and a duck exchange jokes.','cook duck'],
  ['A sailor on the pier and a whale bargain.','sailor whale'],
  ['A baker and a fox, both tired, say goodbye.','baker fox'],
  ['A potter chats with a curious fox about clay.','potter fox']
]
const regressao=[
  extras[10],
  ['A dog with three cats watching talks about his day.','dog'],
  ['A cat speaks about the moon.','cat'],
  ['A dog talks about lunch.','dog'],
  ['A fox and an owl argue about lunch.','fox owl'],
  ['A rabbit and a turtle debate the race.','rabbit turtle'],
  ['Two old dragons argue about a cave.','dragon dragon'],
  ['A chef and a doctor argue about soup.','chef doctor'],
  ['A dog and a cat argue over the sofa.','dog cat'],
  ['A baker and a chef argue about a recipe.','baker chef']
]
const todas = [...new Map([...boas,...naturais,...regressao,...ideias.flatMap((t,i)=>papeis[i]?[[t,papeis[i]]]:[])])]
const base=fonteGit('ecd110c0a')
const site=base?escritor(mundo(base.fonte)):E
let preservadas=0,sem=0
const falhas=[]
if(base){
  for(const nome of ['sol','luna']){
    const pedido=l=>l('@/lib/cinematic/leitorDaDupla3012').pedidoLeitor3012('A dog and a cat talk.',nome)
    assert.equal(JSON.stringify(pedido(load)),JSON.stringify(pedido(mundo(base.fonte))))
  }
}
for(const [t,n] of todas){
  const antes=await escrever(t,n,'base',site)
  const {r,leituras,escritor,pedidos}=await escrever(t,n)
  const igual=regressao.some(([idea])=>idea===t)
  if(igual){
    console.log(t,antes.r.relato.falantes,antes.r.relato.motivo,leituras,r.relato.falantes)
    if(!antes.r.script||leituras||r.script!==antes.r.script||JSON.stringify(antes.pedidos)!==JSON.stringify(pedidos))falhas.push(['site',t])
  }
  if(!igual||boas.some(([x])=>x===t)){
    if(!r.script||r.relato.falantes!==2||escritor!==1)falhas.push([t,leituras,escritor,r.relato])
    if(boas.some(([x])=>x===t)&&leituras===0)sem++
  }
  if(antes.r.script){
    preservadas++
    for(const tipo of ['fora','mente']){
      const atual=await escrever(t,n,tipo)
      if(!atual.r.script)falhas.push([tipo,t,atual.r.relato.motivo])
    }
  }
}
console.log({boas:boas.length,sem,naturais:naturais.length,preservadas},JSON.stringify(falhas))
assert.deepEqual(falhas,[])
const simples=await escrever('A fox with a red scarf talks about the rain.','fox')
assert.deepEqual([simples.leituras,simples.r.relato.falantes],[0,1])
const uma=await escrever('A baker and a fox meet. The fox talks and the baker observes.','baker fox','calado')
assert.equal(uma.r.relato.falantes,1)
for(const t of negativas){
  const antes=await escrever(t,'fox','base',site)
  const agora=await escrever(t,'fox','base')
  assert.equal(JSON.stringify(agora.pedidos),JSON.stringify(antes.pedidos),t)
  assert.equal(agora.r.script,antes.r.script,t)
}
console.log('PASS uma voz e 40 negativas com chave desligada')
