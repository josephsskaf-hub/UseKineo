import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const leitor='lib/cinematic/saltoDeTempo0101.ts', montagem='lib/cinematic/cenaDoRoteirista3112.ts'
const rota='app/api/generate-video-cinematic/route.ts', som='lib/cinematic/pedidoSomDeCena0101.ts'
const estilo='lib/cinematic/estiloNoTexto0101.ts', regua='lib/regua95/coherenceV2.ts'
const bancada='scripts/.obra-local/salto'
const salvar=process.argv.includes('--bancada')
if(salvar) mkdirSync(bancada,{recursive:true})
const load=createOfflineLoader()
const casa=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const lugar='in a small music room with a blue rug and tall windows'
const bebe=[
  ['A curly-haired baby in yellow taps a red drum on the rug','A baby finds a little red drum and hits it with one hand.'],
  ['The same child, now an eight-year-old boy with dark curls, plays the drum','Eight years later, the boy still plays that drum in the same room.'],
  ['The boy finishes his rhythm and bows to his smiling aunt','His aunt knows the tune and claps as he takes a bow.'],
]
const partes=bebe.map(([acao,narration],i)=>({part:i+1,shot:acao+', '+lugar,narration}))
const tresEdades=[...partes.slice(0,2),{part:3,shot:'The same drummer, now a white-haired man, taps the red drum with two fingers, '+lugar,narration:'Decades later, he can still play that tune with his eyes closed.'}]
const nome='salto_de_tempo_0101'
async function filmar(resposta,source,email=casa,extra={},dados=partes){
  const script=dados.map(({shot,narration},i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+shot+'] '+narration).join('\n\n')
  const chamadas=[]
  const r=await pedirFilme({email,script,idea:'A child and a drum in the music room',segundosDaVoz:14,source,
    perfil:extra.como_cliente?{plan:'creator',has_paid:true,video_credits:400,trial_status:null}:{},
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...extra},
    iaAntes:(t,p)=>{
      chamadas.push(p)
      const id=p.response_format?.json_schema?.name
      if(id===nome)return JSON.stringify(resposta)
      if(id==='abertura_3112')return '{"main":"A curly-haired baby in yellow","kind":"human","gender":"unknown"}'
      if(/return its CAST/.test(t))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(/props master of a short film/.test(t))return '{"object":null}'
      if(/continuity supervisor/.test(t))return '{"scenes":[]}'
      if(/You are the casting director/.test(t))return '{"characters":[]}'
    }})
  const corpo=r.pedidos.find(p=>/queue\.fal\.run\/google\/gemini/.test(p.url))?.corpo
  const enviado=typeof corpo==='string'?JSON.parse(corpo):corpo
  const recibo=r.claim.find(e=>e.metadata?.response)?.metadata.response?.cena_do_roteirista
  assert.ok(r.status===200 && enviado?.prompt && recibo,JSON.stringify([r.status,recibo,r.json?.reason,chamadas.map(c=>c.response_format?.json_schema?.name)]))
  return {enviado,recibo,chamadas}
}
const marcas=(j2,j3,a2,a3)=>({jump_before_2:j2,jump_before_3:j3,other_age_in_2:a2,other_age_in_3:a3})
const troca=marcas(true,false,true,false), dupla=marcas(true,true,true,true)
// As falas e as pistas são dados separados, inclusive quando só a fala indica o salto.
const casos=[]
function incluir(dados,expected,after,ages,quantos=after?1:0){
  casos.push({input:JSON.stringify(dados),expected,resumo:{after,ages,quantos}})
}
function numerar(pares){
  return pares.map((p,i)=>{const [shot,narration]=p.split('|');return {part:i+1,shot,narration}})
}
function caso(after,ages,...pares){
  incluir(numerar(pares),marcas(after===2,after===3,ages&&after===2,ages&&after===3),after,ages)
}
incluir(partes,troca,2,true)
caso(2,true,'A black puppy paws the dock.|Pip could barely stand up.','A full-grown black dog runs along the dock.|Two summers later Pip knew every boat.','The dog leaps aboard.|His favorite boat had come home.')
caso(2,true,'A gray-haired dancer stands by the barre.|Nell remembered her first lesson.','Young Nell in a cotton skirt grips the same barre.|She was nine that winter.','The girl points her toes.|She was afraid to let go.')
caso(2,true,'A teenage potter presses a thumb into wet clay.|He made a promise to his teacher.','The same potter with white hair turns a wheel.|He has kept it for fifty years.','He sets a cup aside.|The first cup still goes to her.')
caso(2,false,'A baker covers a bowl at dusk.|The dough needs its rest.','Morning sun falls on the swollen dough.|The next morning it fills the bowl.','The baker lifts the cloth.|There is enough for two loaves.')
caso(2,false,'A gardener ties a ribbon to a bare branch.|She marks a branch in winter.','The tree is covered in blossom.|Spring has come to the orchard.','The gardener finds the ribbon.|She knows where to look.')
caso(2,false,'An empty ferry rocks at noon.|The crossing closes for repairs.','The same ferry rocks under moonlight.|By midnight the crew is back.','A deckhand unties the rope.|The first crossing is free.')
caso(2,false,'A tailor hangs a torn coat on the door.|Nobody claims it.','The tailor checks the coat again.|Thirty days pass before the owner returns.','A hand takes the coat.|The missing sleeve is back.')
caso(3,true,'A girl draws a ship on the pier.|She wants to cross the bay.','She signs her name below the sketch.|She signs it Captain.','The same girl as an adult in uniform docks a ship.|Twenty years later she earns that title.')
caso(3,true,'A foal stands beside a fence.|The little mare watches the gate.','The foal tries to jump a puddle.|She lands in the middle.','The grown mare clears the fence.|Three years later she can fly.')
caso(3,true,'An elderly cook opens a tin.|The smell reminds him of his father.','He raises a cinnamon stick.|He shuts his eyes.','A young version of the cook kneels at the stove.|We see his first lesson as a boy.')
caso(3,true,'A kitten in a basket yawns.|Fern is new here.','She hooks one claw in the straw.|She fits inside a hat.','An adult tabby spills over the basket rim.|A year later Fern still sleeps there.')
caso(3,false,'A watchman turns a key at night.|The hall is empty.','He hangs the key on a nail.|His shift is over.','The watchman takes it down in daylight.|He opens the doors again at dawn.')
caso(3,false,'A florist cuts a rose.|She sets aside the best one.','She presses it in a book.|She closes the book gently.','She lifts a dry flower from its pages.|A month later the red has faded.')
caso(3,false,'An empty cinema seat folds up.|The final show is over.','A cleaner sweeps the aisle.|One ticket lies under the seat.','The same seat is full again.|At the next evening show nobody notices it.')
caso(3,false,'A skater crosses a frozen pond.|He checks the ice.','He scratches a star in the snow.|His sister takes a picture.','A boat floats on the pond in July.|In summer they row over that spot.')
caso(0,false,'A woman grips the stair rail.|Her fear grows.','Her fingers tighten.|The dark makes it worse.','She takes one more step.|Courage grows too.')
caso(0,false,'A busker starts a tune.|One stranger stops.','Passersby gather behind him.|The crowd grows.','The busker bows.|The last note hangs in the air.')
caso(0,false,'A gull perches on a pier at dusk.|The sky begins to dim.','The sky slowly deepens to blue.|Night falls gently as the gull watches.','The gull lifts one wing.|The last light catches a feather.')
caso(0,false,'An old man sits on a porch.|He talks about the summer he turned ten.','The old man gestures to the road.|He says he once rode a pony there.','He smiles at his listener.|Nobody sees the pony today.')
caso(0,false,'A small plant sits in a clay pot.|This is the smallest plant here.','The same tiny leaves barely move.|One day it might grow tall.','A hand shades the pot.|For now it fits in a palm.')
caso(0,false,'A baby sits on a quilt.|Her brother has a surprise.','An older boy enters carrying a toy.|Here is her brother.','The baby reaches for it.|They share a laugh.')
caso(0,false,'A woman opens an album.|She found her childhood photos.','An old print lies flat in her palm.|She was six in that picture.','The woman turns the page.|Her hand stays on the album.')
caso(0,false,'A chef lifts a lid.|The soup has simmered all morning.','Steam spills over his fingers.|He has just arrived.','He tastes the broth.|It needs salt.')
caso(0,false,'A lamp swings above a table.|The shadows grow longer.','The lamp swings closer.|A shadow covers the table.','It swings back.|The shadow shrinks.')
caso(0,false,'A boy looks up at a pilot.|He dreams of flying one day.','He puts on a cap.|When he grows up he wants to be a pilot.','The boy salutes.|The pilot salutes back.')
caso(0,false,'A woman picks up a clock.|Someone set it wrong.','She spins the hands forward twelve hours.|She fixes the time.','She puts the clock down.|It ticks again.')
caso(0,false,'A runner stops beside an old oak.|This tree is two hundred years old.','She touches the bark.|Her father planted the next one.','She jogs away.|That was his favorite story.')
caso(0,false,'Snow falls on a shop window.|Winter has only just begun.','A child draws a sun in the mist.|He wants summer back.','His sleeve erases the sun.|Snow keeps falling.')
caso(0,false,'A performer puts on a white wig.|He plays a king.','He bends over a cane.|He pretends to be ancient.','He pulls off the wig.|The audience laughs.')
caso(0,false,'A woman waits beside a kennel.|She has waited a year for this.','A brown dog runs out.|At last he is here.','She hugs the dog.|He recognizes her.')
caso(0,false,'A candle burns beside a mirror.|Midnight is close.','A bell rings as the hand reaches twelve.|The new year begins.','The woman blows out the candle.|Her wish is ready.')
caso(0,false,'A woman kneels beside a sleeping cat.|The cat is nearly eighteen.','A kitten peeks out from behind it.|A tiny visitor wakes him.','Both cats look up.|She offers a treat.')
caso(0,false,'A painter holds a winter landscape.|It took her three months to finish.','She turns it to the wall.|She wants to start again.','She reaches for a blank canvas.|She picks up a brush.')
caso(0,false,'A child blows into a pink balloon.|The balloon grows.','The balloon grows bigger.|The child holds tight.','It slips away.|The child is surprised.')
caso(0,false,'A woman steps out of a dark tunnel.|Everything is black at first.','Her face enters bright daylight.|The sun is just outside.','She shields her eyes.|The road is clear.')

incluir(tresEdades,dupla,2,true,2)
function doisSaltos(a2,a3,...pares){
  incluir(numerar(pares),marcas(true,true,a2,a3),2,a2||a3,2)
}
doisSaltos(false,false,'At dawn a vendor opens the kiosk.|Mara puts out her first paper.','Afternoon shadows cross the kiosk.|By three she has sold half the stack.','At night Mara shuts the kiosk.|She saves the last copy for herself.')
doisSaltos(true,true,'A farmer plants a rye seed.|The last seed went into the soil in autumn.','A green seedling pokes through snow.|In winter the little shoot survived the frost.','Ripe rye sways in golden sunlight.|The following summer the grain was ready.')
doisSaltos(true,true,'A striped caterpillar eats a leaf.|It eats all morning.','A chrysalis hangs under the leaf.|A week later the branch is still.','A butterfly opens its wings.|Two weeks later the garden has a new visitor.')
doisSaltos(false,false,'A rower ties a scarf to a gate.|On Friday she left a signal.','A cyclist unties the scarf.|On Sunday her brother found it.','The rower finds a new scarf on the gate.|She returned the next Friday.')
doisSaltos(true,false,'A brown puppy sniffs a wooden sled.|Fern was too small to pull it.','The adult brown dog pulls the sled.|Three winters later Fern led the pack.','The grown dog sleeps beside the sled.|That night she dreamed of snow.')
const lembranca=numerar([
  'At dawn an elderly woman unlocks a toy shop.|Rose is opening the shop for the last time.',
  'In the afternoon Rose winds a tin bird.|After lunch she finds her first toy.',
  'Young Rose as a little girl catches the tin bird in the shop.|We see the day her father gave it to her.',
])
incluir(lembranca,marcas(true,true,false,true),2,true,2)
caso(0,false,'A violinist begins a long note.|The concert starts.','The stage lights slowly fade as her bow moves.|She holds the same note.','Her bow reaches the end of the string.|The room falls silent.')

const base=new Map([montagem,rota,som,estilo,regua].map(f=>[f,execFileSync('git',['show','58023b901:'+f],{encoding:'utf8',maxBuffer:5e6})]))
const original=(f,t)=>base.get(f)??t
const antiga=createOfflineLoader({source:original})(montagem)
const texto=f=>readFileSync(f,'utf8').replaceAll('\r','')
const mutar=(f,de,para)=>{
  const t=texto(f)
  assert.equal(t.split(de).length,2,de)
  return (arquivo,s)=>arquivo===f?t.replace(de,()=>para):s
}

function sala(source){
  let agora=0,alarme,op,req,resolver,n=0
  const globals={AbortController,Date:{now:()=>agora},setTimeout(fn,ms){alarme={fn,ms};return 1},clearTimeout(){alarme=null}}
  const mocks={'../openaiDireto2512':{openaiDireto2512:()=>({chat:{completions:{create(c,o){
    n++;op=o;req=c;return new Promise(r=>{resolver=r})
  }}}})}}
  const api=createOfflineLoader({source,globals,mocks})(leitor)
  return {api,iniciar:(p,casa=true,cliente=false,modo)=>api.iniciarSalto0101(p.map(x=>x.shot),p.map(x=>x.narration),casa,cliente,modo),
    async obter(p,esperado,ms=25,opcao=''){
      const fechar=this.iniciar(p)
      assert.equal(req.model,'gpt-6-luna')
      assert.equal(req.reasoning_effort,'none')
      assert.ok(req.messages[0].content.includes('another time of day (dawn and then afternoon, evening and then night), another day, season or year'))
      assert.ok(req.messages[0].content.includes('even if the light slowly fades or it gets louder or more crowded within the same minutes'))
      assert.equal(op.timeout,3000)
      assert.equal(op.maxRetries,0)
      assert.equal(alarme.ms,3000)
      assert.equal(req.messages[1].content,JSON.stringify(p))
      assert.equal(req.response_format.json_schema.strict,true)
      assert.equal(req.response_format.json_schema.schema.additionalProperties,false)
      const schema=req.response_format.json_schema.schema
      assert.equal(JSON.stringify(schema.required),JSON.stringify(Object.keys(troca)))
      assert.deepEqual(JSON.parse(JSON.stringify(schema.properties)),Object.fromEntries(Object.keys(troca).map(k=>[k,{type:'boolean'}])))
      agora+=ms
      if(opcao==='timeout')alarme.fn()
      if(opcao==='pendente')assert.equal(fechar().lido,false)
      resolver({choices:[{finish_reason:opcao==='corte'?'length':'stop',message:{refusal:opcao==='recusa'?'no':null,content:JSON.stringify(esperado)}}]})
      await new Promise(r=>setImmediate(r))
      const fim=fechar()
      assert.equal(alarme,null)
      assert.equal(op.signal.aborted,true)
      return fim
    },total:()=>n,pedido:()=>req}
}

const grupos=Object.groupBy(casos.filter(c=>c.resumo.quantos<2),c=>c.resumo.after)
assert.equal(casos.filter(c=>c.resumo.quantos===2).length,7)
assert.deepEqual(Object.values(grupos).map(g=>g.length),[21,8,8])
for(const i of [2,3])assert.equal(grupos[i].filter(c=>c.resumo.ages).length,4)
const passa=sala()
assert.equal(passa.api.SALTO_DE_TEMPO_0101,'internal')
for(const c of casos){
  const p=JSON.parse(c.input)
  assert.equal(p.length,3)
  assert.ok(p.every((x,i)=>x.part===i+1 && x.shot && x.narration))
  const resposta=await passa.obter(p,c.expected)
  assert.equal(JSON.stringify(resposta),JSON.stringify({...c.resumo,ms:25,lido:true}))
}
assert.equal(passa.total(),casos.length)
const pedido=passa.pedido()
if(salvar) writeFileSync(bancada+'/casos.json',JSON.stringify({system:pedido.messages[0].content,schema:pedido.response_format.json_schema.schema,itens:casos.map(({input,expected})=>({input,expected}))},null,2)+'\n')
async function provaLeitor(source){
  const s=sala(source)
  for(const [casa,cliente,modo] of [[true,false,'off'],[false,false,'internal'],[true,true,'internal'],[true,true,'public']])
    assert.equal(s.iniciar(partes,casa,cliente,modo),null)
  assert.equal(s.total(),0)
  const publico=s.iniciar(partes,false,false,'public')
  assert.equal(typeof publico,'function')
  assert.equal(publico().lido,false)
  const leitura=await s.obter(partes,troca,2999)
  assert.ok(leitura.lido && leitura.ages && leitura.after===2)
  for(let i=0;i<16;i++){
    const d=marcas(!!(i&1),!!(i&2),!!(i&4),!!(i&8))
    const r=await s.obter(partes,d)
    assert.equal(r.lido,true)
    assert.equal(r.after, [0,2,3,2,2,2,2,2,3,2,3,2,2,2,2,2][i])
    assert.equal(r.ages,i>=4)
    assert.equal(r.quantos,[0,1,1,2,1,1,2,2,1,2,1,2,1,1,2,2][i],JSON.stringify(d))
  }
  for(const [d,ms,op] of [[troca,3000],[troca,3000,'timeout'],[troca,10,'pendente'],[troca,10,'corte'],[troca,10,'recusa'],[{after:2,ages:true}],[{...troca,extra:1}],[{...troca,other_age_in_2:'false'}],[{...troca,jump_before_3:null}],[{}],[null]]){
    const r=await s.obter(partes,d,ms,op)
    assert.equal(JSON.stringify([r.lido,r.after,r.ages,r.quantos]),'[false,0,false,0]')
  }
}
await provaLeitor()
for(const [de,para] of [["modo === 'internal' && casa","modo === 'internal'"],['if (comoCliente ||','if (false ||'],["modo === 'public'","false"],['ms >= 3000','ms > 3000'],['setTimeout(fechar, 3000)','setTimeout(fechar, 5000)'],['controle.signal.aborted || ',''],[' || a.message.refusal',''],
  ["raw.split(':').length !== campos.length + 1 || ",''],["typeof d?.[k] !== 'boolean'","false"],
  ['dawn and then afternoon','dawn'],['the light slowly fades','it gets darker'],
  ['part: i + 1','part: i'],['corte2 && corte3','d.jump_before_2 && d.jump_before_3'],
  ['d.jump_before_2 || d.other_age_in_2','d.jump_before_2'],[' || (d.other_age_in_3 && !d.other_age_in_2)',''],
  [' && !d.other_age_in_2',''],['d.jump_before_3 || ',''],
  ['const ages = d.other_age_in_2 || d.other_age_in_3','const ages = d.other_age_in_2'],
  ["reasoning_effort: 'none'","reasoning_effort: 'low'"],['narration: falas[i]','narration: falas[0]']]){
  await assert.rejects(()=>provaLeitor(mutar(leitor,de,para)),{code:'ERR_ASSERTION'},de)
}
console.log('PASS',casos.length,'leituras simuladas, três modos, erro, atraso, leitura ainda em curso e mutantes')

function provaMontagem(api,amostra=casos){
  const intervalos=['0-4','4-11','11-15']
  for(const {input,resumo:expected} of amostra){
    const dados=JSON.parse(input)
    for(const p of dados)p.shot=p.shot.replace(', '+lugar,'').replace(/\.$/,'')
    const pistas=dados.map(p=>p.shot+', '+lugar)
    const cena={pistas,lugar,inicio:dados[0].shot,fala:dados[0].narration}
    for(const foto of [false,true]){
      const cabeca='15-second widescreen 16:9 film, 3 shots with hard cuts. '+(foto?'The provided image is the first frame.':'REFERENCES: <IMAGE_REF_0> is the baby.')
      const original=[cabeca,...pistas.map((p,i)=>intervalos[i]+' s (shot '+(i+1)+', hard cut): Photoreal film. Identity: The baby in yellow. '+p+'.')].join('\n')
      const montar=(x,ler)=>api.umaTomada3112(original,cena,'baby',false,ler,false,x)
      const antes=antiga.umaTomada3112(original,cena,'baby')
      assert.equal(montar({...expected,lido:false}),antes)
      let resultado
      const nova=montar({...expected,lido:true},x=>{resultado=x})
      if(!expected.after){assert.equal(nova,antes);continue}
      const n=expected.after===2?4:11
      const linhas=nova.split('\n')
      if(expected.quantos===2){
        assert.equal(resultado,'tres')
        assert.ok(linhas[0].includes('film in THREE continuous shots, with hard cuts at 4 s and 11 s.'))
        assert.ok(linhas[3].startsWith('11-15 s: hard cut: '))
      }else{
        assert.equal(resultado,'duas')
        assert.ok(linhas[0].includes('film in TWO continuous shots, with exactly one hard cut at '+n+' s.'))
      }
      assert.ok(linhas[expected.after].startsWith(intervalos[expected.after-1]+' s: hard cut: '))
      assert.equal(nova.match(/hard cut:/g)?.length,expected.quantos)
      assert.equal((nova.match(/still the same shot/g)??[]).length,2-expected.quantos)
      assert.match(nova,/Within each shot, never cut or jump/)
      assert.match(nova,/stays where it lands until moved/)
      assert.match(nova,/Keep absent characters off screen/)
      assert.match(nova,/Change the light only if the shot specifies a different time/)
      assert.match(nova,/Keep the same location unless/)
      assert.match(nova,foto?/first frame of shot one only/:/Shot one only: REFERENCES/)
      const chegada=tipo=>api.umaTomada3112(original,cena,'baby',true,undefined,tipo,{...expected,lido:true})
      assert.match(chegada('person'),/hair, build and clothes/)
      assert.match(chegada('animal'),/colour, size and markings/)
      assert.doesNotMatch(nova,/ONE single|never cuts and never jumps/)
      for(const [i,d] of dados.entries())assert.ok(linhas[i+1].includes(d.shot),JSON.stringify([linhas[i+1],d.shot]))
      if(expected.ages){
        assert.match(nova,/same face traits and colouring/)
        assert.match(nova,/Keep everyone else’s face and clothing unchanged/)
        assert.doesNotMatch(nova,/Keep the same appearance, proportions/)
        assert.doesNotMatch(linhas.slice(expected.after).join(' '),/Identity: The baby/)
      }else assert.match(nova,/Keep the same appearance, proportions/)
    }
  }
}
provaMontagem(load(montagem))
// A leitura pode indicar a nova idade sem marcar o salto, ou repetir a idade da parte 2.
for(const [dados,flags,after,quantos] of [
  [lembranca,marcas(true,false,false,true),2,2],
  [partes,marcas(true,false,true,true),2,1],
  [tresEdades,marcas(false,true,true,true),2,2],
]){
  const resumo=await sala().obter(dados,flags)
  assert.deepEqual([resumo.after,resumo.quantos,resumo.ages,resumo.lido],[after,quantos,true,true])
  provaMontagem(load(montagem),[{input:JSON.stringify(dados),resumo}])
}
for(const [de,para] of [['hard cut: ','cut: '],['salto?.lido ? salto.after','salto ? salto.after'],['i + 1 === depois','i === depois'],['cortes.push(m[1])','cortes.push(m[2])'],['salto?.quantos === 2','false'],['cortes[1]','cortes[0]'],['first frame of shot one only','first frame'],['same face traits and colouring','new face'],['Keep everyone else','Change everyone else'],['Change the light only if','Adjust the light when'],['stays where it lands until moved','is moved'],['i + 1 >= depois','i + 1 > depois'],['never cut or jump','jump'],['Keep the same location unless','Reset unless']]){
  assert.throws(()=>provaMontagem(createOfflineLoader({source:mutar(montagem,de,para)})(montagem)),{code:'ERR_ASSERTION'},de)
}
console.log('PASS saltos na segunda e terceira partes, foto, identidade, luz e continuidade')

const filme=await filmar(troca)
const salto=c=>c.response_format?.json_schema?.name===nome
const enviada=filme.enviado.prompt
const chamada=filme.chamadas.find(salto)
assert.equal(filme.chamadas.filter(salto).length,1)
assert.equal(filme.chamadas[filme.chamadas.indexOf(chamada)-1].response_format.json_schema.name,'abertura_3112')
assert.equal(chamada.messages[1].content,casos[0].input)
assert.equal(filme.recibo.tomada_0101,'duas')
assert.deepEqual(JSON.parse(JSON.stringify(filme.recibo.salto)),{after:2,ages:true,quantos:1,ms:filme.recibo.salto.ms,lido:true})
assert.match(enviada,/exactly one hard cut at 5 s\./)
assert.match(enviada,/\n5-10 s: hard cut: The same child, now an eight-year-old boy/)
assert.match(enviada,/SOUND: only the natural sounds/)
assert.doesNotMatch(enviada,/Keep the same appearance, proportions/)
assert.doesNotMatch(enviada.split('hard cut:')[1],/baby|IMAGE_REF_0|opening image/i)
const estilizado=load(estilo).estiloNosPlanos0101(enviada,'Oil painting')
assert.match(estilizado,/\n5-10 s: hard cut: Oil painting\./)
const correcao=' CORRECTION FROM THE LAST TAKE: The child wears a yellow coat.'
const corrigir=load('lib/cinematic/conferente0101.ts').aplicarCorrecao0101
assert.equal(corrigir(enviada,correcao),enviada)
const linhas=prompt=>load(regua).sceneLinesV2([{scene:1,spoken:'Drum',prompt}])
const grande=enviada.replace('\n',' extra'.repeat(260)+'\n')
assert.match(linhas(grande),/his smiling aunt/)
assert.doesNotMatch(linhas(grande.replace('at 5 s.','at 6 s.')),/his smiling aunt/)
const sem=marcas(false,false,false,false)
const comparar=(a,b,leu)=>{
  assert.equal(a.chamadas.length,b.chamadas.length+Number(leu))
  assert.equal(JSON.stringify(a.chamadas.filter(c=>!salto(c))),JSON.stringify(b.chamadas))
  assert.equal(JSON.stringify(a.enviado),JSON.stringify(b.enviado))
}
const antes=await filmar(sem,original)
assert.notEqual(corrigir(antes.enviado.prompt,correcao),antes.enviado.prompt)
assert.equal(filme.chamadas.length,antes.chamadas.length+1)
const dois=await filmar(dupla,undefined,casa,{},tresEdades)
const final=dois.enviado.prompt
assert.equal(dois.chamadas.length,antes.chamadas.length+1)
assert.equal(dois.chamadas.filter(salto).length,1)
assert.equal(dois.chamadas.find(salto).messages[1].content,JSON.stringify(tresEdades))
assert.equal(dois.recibo.tomada_0101,'tres')
assert.deepEqual(JSON.parse(JSON.stringify(dois.recibo.salto)),{after:2,ages:true,quantos:2,ms:dois.recibo.salto.ms,lido:true})
assert.match(final,/film in THREE continuous shots, with hard cuts at 5 s and 10 s\./)
assert.match(final,/\n5-10 s: hard cut: The same child/)
assert.match(final,/\n10-15 s: hard cut: The same drummer/)
assert.doesNotMatch(final,/still the same shot|Keep the same appearance, proportions/)
assert.match(final,/SOUND: only the natural sounds/)
assert.equal(load(estilo).estiloNosPlanos0101(final,'Oil painting').match(/hard cut: Oil painting\./g)?.length,2)
assert.equal(corrigir(final,correcao),final)
const longo=final.replace('\n',' extra'.repeat(260)+'\n')
assert.match(linhas(longo),/with two fingers/)
assert.doesNotMatch(linhas(longo.replace('and 10 s.','and 11 s.')),/with two fingers/)
assert.doesNotMatch(linhas(longo.replace('hard cut: ','')),/with two fingers/)
if(salvar)writeFileSync(bancada+'/pedido-dois-saltos.txt',final+'\n')
const continuo=await filmar(sem)
comparar(continuo,antes,true)
assert.equal(continuo.recibo.salto.lido,true)
assert.equal(continuo.recibo.salto.quantos,0)
const falhou=await filmar({})
comparar(falhou,antes,true)
assert.equal(falhou.recibo.salto.lido,false)
assert.equal(falhou.recibo.salto.quantos,0)
const off=await filmar(troca,mutar(leitor," = 'internal'\n"," = 'off'\n"))
comparar(off,antes,false)
assert.equal(off.recibo.salto,undefined)
for(const extra of [{como_cliente:true},{filme_calado_0101:{narration:'none',captions:'none',music:'keep'}}]){
  const fora=await filmar(troca,undefined,casa,extra)
  assert.equal(fora.chamadas.some(salto),false)
  assert.equal(fora.recibo.salto,undefined)
}
if(salvar)writeFileSync(bancada+'/pedido-bebe.txt',enviada+'\n')
console.log('PASS rota e recibo contra 58023b901, chamadas, som, estilo, conferente e coerência')
