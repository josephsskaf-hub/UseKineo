// All transports are in memory. Substitute only the signed receipt lookup, never the cast or the writer.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const uid = '11111111-1111-4111-8111-111111111111', parent = '33333333-3333-4333-8333-333333333333'
const email = 'client@example.invalid', perfil = { plan:'creator', has_paid:true, trial_status:null, video_credits:150 }
const videos = [{id:parent,user_id:uid,render_id:'film-one',status:'completed'}]
const topic = 'After Pip mocks Nori, Nori offers a rent discount if Pip can move a heavy box.'
const cards = [['Nori','cat','orange','green scarf'],['Pip','mouse','gray','red cap']].map(([nome,nucleo,color,look],i) =>
  ({nome,nucleo,canonica:nome+', a '+color+' '+nucleo+' with a '+look,tipo:'animal',origem:'autor',protagonista:i===0}))
const photos = cards.map(f=>({nome:f.nome,url:'https://fal.media/files/'+f.nome+'.png'}))
const load = createOfflineLoader()
const versao = load('lib/cinematic/falaDosPersonagens2511').FALA_DOS_PERSONAGENS_2511_VERSAO
const claim = {userId:uid,generationId:'gen-1',status:'settled',quality:'cinematic_ai',falModels:['google/gemini-omni-flash/v1.2/reference-to-video'],
  response:{duration:15,aspect:'9:16',language:'en',kling4_trial:{motor_do_clipe:'gemini_omni_flash',fala_2511:{versao,modo:'falado',falas:[[{ref:'Nori'}],[{ref:'Pip'}]]}},
    quality_snapshot:{version:'film_quality_2910_v1',sourceGenerationId:'gen-1',characters:cards,characterReferences:photos,
      style:{look:'animated3d',suffix:'3D',lookPhrase:'3D cartoon'}}}}
const castFile = 'lib/cinematic/episodeCast.ts', writerFile = 'lib/cinematic/escritorDeDialogo2511.ts'
function sourceFor(mutant, receipt=claim) {
  return (p,s)=>{
    if(p==='lib/cinematic/claim.ts') s=s.replace('if (!args.renderId) return { ok: true, claim: null }',
      "if(args.renderId==='film-one') return {ok:true,claim:"+JSON.stringify(receipt)+"}; $&")
    if(mutant && p===mutant[0]) {
      assert.equal(s.split(mutant[1]).length,2)
      s=s.replace(mutant[1],()=>mutant[2])
    }
    return s
  }
}
const lines=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const actions=['points at the table','shakes its head','steps closer to the box','looks away with a grin']
const answer = {A:{quem_fala:'original'}, B:{quem_fala:'original'}, ...Object.fromEntries(lines.map((text,i)=>['shot'+(i+1),{who:i%2?'A':'B',action:actions[i],text}]))}
async function write(mutant, idea=topic, receipt=claim, look='animated3d', reply=answer) {
  const w=mundoDaRota({usuario:{id:uid,email},tabelas:{profiles:[{id:uid,email,...perfil}],videos},rpc:{},rede:async()=>null,
    source:sourceFor(mutant,receipt),ia:async()=>JSON.stringify(reply)})
  return request(w,idea,look)
}
async function request(w,idea,look='animated3d') {
  const start=w.registro.length
  const body={topic:idea,language:'en',engine:'seedance',look,look_source:'create_film',targetSeconds:15,
    voice_mode:'characters',dialogue_or_ask:true,series_text_parent:parent}
  const res=await w.load('@/app/api/generate-script/route.ts').POST(new w.NextRequest('https://offline.invalid/api/generate-script',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}))
  const result=await res.json(), calls=w.registro.slice(start).filter(x=>x.tipo==='ia').map(x=>x.corpo)
  return {result,calls,w,status:res.status}
}
async function proveWriter(mutant,idea=topic,world) {
  const {result,calls,w,status}=world ? await request(world,idea) : await write(mutant,idea)
  assert.equal(status,200,idea)
  assert.equal(result.speakers,2,idea+' '+JSON.stringify(result))
  assert.match(calls.find(c=>c.response_format?.json_schema?.name==='falas_da_dupla')?.messages[0].content ?? '',/Anyone or anything else .* never speaks/)
  const prompt=calls.find(c=>c.response_format?.json_schema?.name==='falas_da_dupla')?.messages[1].content || ''
  if(!mutant && !result.script) console.log(result, calls.map(c=>c.response_format?.json_schema?.name),w.registro.filter(x=>x.tipo==='erro'))
  for(const f of cards) {
    assert.ok(prompt.includes(f.canonica),prompt)
    assert.ok(result.script?.includes(f.canonica),result.script)
  }
  assert.ok(!prompt.includes('https:') && prompt.includes(idea))
  assert.equal(result.voiceMode,'characters')
  assert.equal(result.targetSeconds,15)
  return result.script
}
async function stories(mutant) {
  const {VERSAO_TEMPORADA, TEMPORADA_EVENT}=load('lib/temporada')
  const episodes=['Rent discount','Missing key','The new lock','Change of plans'].map((title,i)=>({title,anchor:'Pip',seed:i?'Pip brings a new key to Nori '+i:topic}))
  const w=mundoDaRota({usuario:{id:uid,email},tabelas:{profiles:[{id:uid,email,...perfil}],videos,
    events:[{user_id:uid,name:TEMPORADA_EVENT,session_id:parent,created_at:new Date().toISOString(),metadata:{version:VERSAO_TEMPORADA,language:'en',episodes}}]},
    rpc:{},rede:async()=>null,source:sourceFor(mutant),ia:async()=>{throw Error('unexpected model')}})
  const res=await w.load('@/app/api/next-episode/studio/route').POST(new w.NextRequest('https://offline.invalid/api/next-episode/studio',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fromVideoId:parent})}))
  const body=await res.json()
  if (!mutant && res.status!==200) console.log(body,w.registro.filter(x=>x.tipo==='erro'))
  assert.equal(res.status,200)
  const q=new URL(body.studioHref,'https://offline.invalid').searchParams
  assert.deepEqual(['voice_mode','duration','look','series_parent','prompt'].map(k=>q.get(k)),['characters','15','animated3d',parent,topic])
  assert.ok(!w.registro.some(x=>x.tipo==='ia'))
}
await stories()
console.log('PASS Continue your stories → same saved idea')
const script=await proveWriter()
console.log('PASS route → exact cast and species → four lines')
const rentCast = cards.map((f,i)=>({ ...f,nome:i?'Mouse':'Cat',canonica:i?'Mouse, an adult mouse with a red cap':'Cat, an adult cat with a green scarf' }))
const rent = await write(null,"After Mouse mocks Cat's ferocity, Cat offers a rent discount test. Mouse wins by scaring Cat.",
  {...claim,response:{...claim.response,quality_snapshot:{...claim.response.quality_snapshot,characters:rentCast}}})
assert.equal(rent.result.speakers,2,JSON.stringify(rent.result))
for (const f of rentCast) assert.ok(rent.result.script.includes(f.canonica))
console.log('PASS Cat and Mouse rent discount')
const adults=[['Baker','baker','woman'],['Pilot','pilot','man']].map(([name,role,gender])=>({name,role,gender,age:41,look:'a green scarf and boots',quem_fala:'original'}))
const people=adults.map(({name,role,gender},i)=>({nome:name,nucleo:name.toLowerCase(),tipo:'humano',origem:'autor',genero:gender,protagonista:i===0,
  canonica:name+', a 41-year-old '+(i?'male':'female')+' '+role+' with a green scarf and boots'}))
async function proveReal(mutant){
  const real=await write(mutant,'Baker and Pilot argue over the missing box at the airport.',{...claim,response:{...claim.response,
    quality_snapshot:{...claim.response.quality_snapshot,characters:people,style:{look:'photoreal',suffix:'film',lookPhrase:'film'}}}},'photoreal',
    {speakers:adults,shots:lines.map((line,i)=>({cue:adults[i%2].name+' '+actions[i],lines:[{speaker:adults[i%2].name,line}],words:line.split(' ').length}))})
  if (!real.result.script) console.log(real.w.tabelas.events?.map(e=>e.metadata))
  assert.equal(real.result.speakers,2,JSON.stringify(real.result))
  for(const f of people) assert.ok(real.calls.some(c=>JSON.stringify(c.messages).includes(f.canonica)),f.nome)
  assert.ok(real.calls.some(c=>c.messages[0].content.includes('Only the two adults described at the start of the idea speak. Show anyone else silently.')))
}
await proveReal()
console.log('PASS returning adults with roles')
async function render(mutant, {cast,idea,script:text,receipt}={cast:cards,idea:topic,script,receipt:claim}) {
  const r=await pedirFilme({email,perfil,idea,script:text,tabelas:{videos},source:sourceFor(mutant,receipt),
    corpo:{look:'animated3d',look_source:'create_film',series_text_parent:parent},
    iaAntes:t=>{
      if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
      if (/You are the casting director/.test(t)) return JSON.stringify({characters:cast.map(f=>({name:f.nome,description:f.canonica}))})
      if (/these 9 fields/.test(t)) return JSON.stringify({scenes:lines.map((v,k)=>({
        description:'they talk',searchKeywords:['table'],stockSearchQuery:'they talk',negativeVisualPrompt:'text',
        scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][k],visualIntent:'warm animated look',visualCategory:'nature',
        voiceover:cast[k%2?0:1].nome+': '+v,caption:v}))})
    }})
  const job=r.pedidos.find(x=>/gemini-omni/.test(x.url))?.corpo
  if(!mutant) console.log('film',r.status,r.credito,r.fala,job?.image_urls,r.razao)
  assert.equal(r.status,200)
  assert.equal(r.fala,'falado')
  assert.deepEqual(r.credito,[-10])
  assert.equal(r.body.duration,15)
  if(cast!==cards) return
  // The second character speaks first. Sending references in source order would swap their faces.
  assert.deepEqual([...job.image_urls],[photos[1].url,photos[0].url])
}
await render()
const {dialoguePair}=load(castFile)
const cardReceipt=(characters,narrated=false)=>({...claim,response:{...claim.response,
  ...(narrated?{kling4_trial:undefined,voice_mode:'narrator'}:{}),quality_snapshot:{...claim.response.quality_snapshot,characters}}})
// Cards exactly as a finished film signs them: the look is appended by the same function the film uses.
const {travarEstiloDoElenco}=load('lib/cinematic/elencoTrava'), {deriveStyleAnchor}=load('lib/cinematic/sceneStyle')
const cartoon=deriveStyleAnchor('3D animated film',undefined,'animated3d')
const signed=cast=>travarEstiloDoElenco(cast,cartoon,cast.map(f=>f.canonica).join('. ')).elenco
const animal=(nome,nucleo,text,i)=>({nome,nucleo,tipo:'animal',origem:'autor',genero:null,protagonista:i===0,canonica:nome+', '+text})
const finished=[
  ['Cat and Mouse argue about who pays the gas bill.',[animal('Cat','cat','a lazy orange adult cat; appearance anchors: medium, orange with stripes coat',0),animal('Mouse','mouse','a nervous gray adult mouse',1)]],
  ['Hazel and Otto argue about the broken umbrella.',[animal('Hazel','hedgehog','a round brown adult female hedgehog with a yellow raincoat',0),animal('Otto','bear','a huge gray adult male bear with a green sweater',1)]],
]
async function proveFinished(mutant) {
  for(const [idea,cast] of finished) {
    const characters=signed(cast)
    assert.ok(characters.every(f=>/stylized 3D/.test(f.canonica)),'the look is on every card')
    const receipt={...claim,response:{...claim.response,quality_snapshot:{...claim.response.quality_snapshot,characters,
      characterReferences:cast.map(f=>({nome:f.nome,url:'https://fal.media/files/'+f.nome+'.png'}))}}}
    const {result}=await write(mutant,idea,receipt)
    assert.equal(result.speakers,2,idea+' '+JSON.stringify(result))
    assert.doesNotMatch(result.script,/3D|own look|appearance anchors|same character design/)
    for(const f of cast) assert.ok(result.script.includes(f.canonica.split(';')[0]),result.script)
    if(!mutant) await render(null,{cast,idea,script:result.script,receipt})
  }
}
await proveFinished()
console.log('PASS finished cartoon cards → two voices → film accepts the script',finished.length)
const grownUps=['a 35-year-old scout leader','in his 30s, scout leader in a khaki vest','aged 35, scout leader in a khaki vest',
  'scout leader in a khaki vest; appearance anchors: 40-50, short hair','an adult scout leader in a khaki vest',
  'an adult woman, former apprentice in a navy blazer','a retired officer training cadets in a blue jacket',
  'former intern mentor in a navy blazer; appearance anchors: adult, glasses']
const grown=text=>signed([{...people[0],nome:'Alex',nucleo:'leader',canonica:'Alex, '+text},people[1]])
for(const text of grownUps) for(const narrated of [false,true]) assert.notEqual(dialoguePair(cardReceipt(grown(text),narrated),uid),'minor',text)
for(const text of ['a student with an adult cat','a freshman beside a retired officer','a cadet in a blue jacket',
  'an adult barista in an apron; appearance anchors: a college freshman with a backpack'])
  assert.equal(dialoguePair(cardReceipt(grown(text),true),uid),'minor',text)
console.log('PASS adult cards stay adult, uncertain ones do not',grownUps.length)
assert.equal(dialoguePair(claim,'another'),null)
assert.equal(dialoguePair({...claim,status:'pending'},uid),null)
for(const changes of [{kids_cartoon:true},{quality_snapshot:{...claim.response.quality_snapshot,sourceGenerationId:'other'}},
  {kling4_trial:{...claim.response.kling4_trial,gemini_queda:{}}}]) assert.equal(dialoguePair({...claim,response:{...claim.response,...changes}},uid),null)
const alex={...people[0],nome:'Alex',nucleo:'barista',canonica:'Alex, a 17-year-old barista with an apron'}
const baker={...people[0],canonica:'Baker, a 16-year-old baker with an apron'}
const girl={...cards[0],canonica:'Nori, an orange cat with a little girl holding a basket'}
const kitten={...cards[0],nucleo:'kitten',canonica:'Nori, a kitten with a green scarf'}
const catWith=detail=>({...cards[0],canonica:cards[0].canonica+', '+detail})
const ages=[
  [alex,'pareceMenor2511(f)'],
  [{...kitten,nucleo:'cat'},'dizFilhote2412(semTamanhoDeBicho2812(f.canonica))'],
  [{...cards[0],nucleo:'kitten',canonica:'Nori, a fluffy orange cat with a green scarf'},'dizFilhote2412(f.nucleo)'],
  [{...alex,canonica:'Alex, a barista 👶 with an apron'},'emojiDeCrianca2412(text)'],
  [{...alex,canonica:'Alex, a barista born in 2012 with an apron'},'idadePorOutroCaminho2412(text)'],
  [{...alex,nucleo:'freshman',canonica:'Alex, a college freshman with a backpack'},"podeSerMenor2412(adultCard.test(f.canonica) ? f.canonica.split(';').slice(1).join(';') : text)"],
  [{...alex,canonica:'Alex, a six-month-old holding a rattle'},'shortAge.test(text)'],
  [{...alex,canonica:'Alex, a six-week-old holding a rattle'},'shortAge.test(text)'],
  [{...alex,canonica:'Alex, a ten-day-old wrapped in a blanket'},'shortAge.test(text)'],
]
const minorCases=[
  [[alex,people[0]],'The barista and the baker argue over the coffee machine.',false],
  [[baker,people[1]],'The baker and the pilot argue at the gate about the delayed luggage.',false],
  [[people[1],baker],'The baker and the pilot argue at the gate about the delayed luggage.',true],
  [[girl,cards[1]],topic,false], [[kitten,cards[1]],topic,false], [[...cards,alex],topic,true],
  [[alex,people[0]],topic,false,true],
  // F7: even a narrated film must stop references by name and by matching pair.
  ...[...ages.slice(1).map(([card])=>card),{...alex,nucleo:'sophomore',canonica:'Alex, a sophomore with glasses'}]
    .map(card=>card.tipo==='humano'
      ? [[card,people[0]],'The barista and the baker argue over the coffee machine.',true]
      : [[card,cards[1]],topic,true]),
  [[catWith('who is 6 months old'),cards[1]],topic,false],
  [[catWith('in her 10s'),cards[1]],topic,false],
]
const world=(await write(null)).w
for(const [characters,idea,narrated,kids] of minorCases) {
  const receipt=cardReceipt(characters,narrated)
  if(kids) receipt.response.kids_cartoon=true
  assert.equal(dialoguePair(receipt,'another'),null)
  assert.equal(dialoguePair(receipt,uid),'minor',characters[0].canonica)
  assert.equal(dialoguePair(cardReceipt(signed(characters),narrated),uid),'minor','with the look: '+characters[0].canonica)
  world.load('lib/cinematic/claim').loadSettledCinematicClaimForRender=async({renderId})=>({ok:true,claim:renderId==='film-one'?receipt:null})
  world.registro.length=0
  const {result,w,status}=await request(world,idea,characters[0].tipo==='humano'?'photoreal':'animated3d')
  assert.equal(status,200)
  assert.deepEqual(result,{dialogueUnavailable:'minor'})
  assert.equal(w.registro.filter(x=>x.tipo==='ia'||x.tipo==='moderacao').length,0)
  const {writerPair,readEpisodeCast}=w.load(castFile)
  assert.equal(await writerPair(w.db,uid,parent),'minor')
  const names=characters.map(f=>f.nome).join(' and ')
  for(const speakers of [characters.slice(0,2),undefined])
    assert.equal(await readEpisodeCast(w.db,'offline',uid,parent,names,s=>s,speakers),null)
}
for(const card of [catWith('waiting three days'),catWith('owing one month of rent'),catWith('wearing an apprentice badge'),
  {...cards[0],canonica:'Nori, a tiny cat with a scarf'}]) {
  assert.equal(dialoguePair(cardReceipt([card,cards[1]]),uid)?.characters.length,2,card.canonica)
}
console.log('PASS minor before moderation or writing, no named fallback or photos',minorCases.length)
function changed(file,from,to) {
  return createOfflineLoader({source:sourceFor([file,from,to])})(file)
}
for(const [card,rule] of ages) {
  const mutated=changed(castFile,rule,'false')
  assert.notEqual(mutated.dialoguePair(cardReceipt([card,cards[1]]),uid),'minor',rule)
  console.log('KILLED',rule)
}
for(const [from,to,card] of [
  ['semTamanhoDeBicho2812(f.canonica)','f.canonica',{...cards[0],canonica:'Nori, a tiny cat with a scarf'}],
  ["f.tipo === 'humano' && !adultoProvado2511(f) && podeSerMenor2412(adultCard.test(f.canonica) ? f.canonica.split(';').slice(1).join(';') : text)",'podeSerMenor2412(text)',catWith('wearing an apprentice badge')],
  ['shortAge.test(text)','/months?/i.test(text)',catWith('owing one month of rent')],
]) {
  assert.equal(changed(castFile,from,to).dialoguePair(cardReceipt([card,cards[1]]),uid),'minor',from)
  console.log('KILLED',from)
}
// Gemini F11: the adult mark covers the person, not the anchors after it; the species is compared in any case.
assert.notEqual(changed(castFile,"f.canonica.split(';').slice(1).join(';')","''").dialoguePair(cardReceipt(grown('an adult barista in an apron; appearance anchors: a college freshman with a backpack'),true),uid),'minor')
console.log('KILLED anchors after the adult mark')
for(const [file,equal] of [[load(castFile),true],[changed(castFile,'s.nucleo.toLowerCase() === f.nucleo.toLowerCase()','s.nucleo === f.nucleo'),false]]) {
  world.load('lib/cinematic/claim').loadSettledCinematicClaimForRender=async()=>({ok:true,claim:cardReceipt(cards)})
  const read=file===undefined?null:equal?world.load(castFile):null
  if(read) assert.ok(await read.readEpisodeCast(world.db,'offline',uid,parent,'Nori and Pip',s=>s,cards.map(f=>({...f,nucleo:f.nucleo.toUpperCase()}))),'species in capitals')
}
const crowdFile='lib/create/episodeDialogue3012.ts'
const {crowdedDialogue}=load(crowdFile)
const blocked=['A cat named Nori, a mouse called Pip and a dog named Rex talk about rent.',
  'Three characters look at the missing coin.', '4 friends argue about rent.']
const episodes=(await write(null)).w
for(const idea of blocked) {
  assert.equal(crowdedDialogue(idea),true,idea)
  const {result,calls}=await request(episodes,idea)
  assert.deepEqual(result,{dialogueUnavailable:'crowd'},idea)
  assert.equal(calls.length,0)
}
for(const [from,to,index] of [['named.length > 2','named.length > 3',0],['three|four','four',1],['[3-9]','[5-9]',2]]) {
  assert.equal(changed(crowdFile,from,to).crowdedDialogue(blocked[index]),false)
  console.log('KILLED',from)
}
const extras=['A cat, a mouse and a dog argue about the rent.',
  'Nori, Pip, and a big brown bear argue about the rent.',
  'Nori and Pip meet a wise old owl, and the owl warns them about the storm.',
  'The gray street cat, a proud field mouse and a very large brown bear debate rent.',
  'Nori and Pip argue. A wise old owl replies.',
  'Nori speaks, Pip answers, and Rex interrupts.',
  'Nori and Pip and Rex discuss the rent.']
// Gemini F7, 30/12. Keep the sentences verbatim, including the two sounds.
const ordinary=['Nori and Pip argue and refuse to apologize.',
  'Nori and Pip argue and start to shout.',
  'Nori and Pip talk and begin to whisper.',
  'Nori and Pip argue. Nori tries to explain what happened.',
  'Nori and Pip argue. Nori does not want to talk.',
  'Nori and Pip argue. Pip refuses to answer.',
  'Nori and Pip argue. They want to talk about the broken clock.',
  'Nori and Pip argue about the map and decide to talk later.',
  'Nori and Pip argue about who forgot the keys, and Pip keeps complaining.',
  'Next episode: Nori and Pip argue about the roof and decide to call a plumber.',
  'Nori and Pip chat in the kitchen. Suddenly Nori yells about the oven.',
  'Nori and Pip debate the map. First Nori speaks, then Pip replies.',
  'Nori and Pip argue about the cake. One complains and the other apologizes.',
  'A cat named Nori and a mouse named Pip argue about the rain. Nori says it is cold.',
  'Nori and Pip argue about the soup and the dinner bill, and Nori tells a joke.',
  'Nori and Pip argue when the clock chimes.',
  'Nori and Pip talk while the wind whispers outside.']
const guests=['Nori and Pip talk with a grumpy bear about the rent.',
  'Nori and Pip argue with a tall bear over the bridge.',
  'Nori and Pip chat with a wise owl by the river.',
  'Nori talks to Pip and a grumpy bear about the bridge.',
  'Nori and Pip invite a grumpy toad to discuss the broken bridge.',
  'Between Nori, Pip, and Rex, the argument gets loud.',
  'Nori argues with Pip, while Rex argues with both of them.']
for(const idea of [...ordinary,...guests,...extras,'Nori and Pip argue about the rent.','Nori and Pip talk about rent. An owl chimes in.',
  'A cat named Nori and a mouse called Pip talk about rent.',
  'Nori and Pip discuss bread, milk and cheese.',
  'After lunch, Nori and Pip argue about rent.',
  'Nori and Pip meet a wise old owl, and Pip warns Nori about the storm.',
  'Nori asks. Pip replies. Nori answers. Pip laughs.',
  'Nori and Pip argue while the owl watches silently.']) {
  assert.equal(crowdedDialogue(idea),false,idea)
  await proveWriter(null,idea,episodes)
}
console.log('PASS F7 HTTP 200 with original pair',ordinary.length,guests.length)
const settings = load('lib/library/episodeLookServer').settingsFromDelivery(claim)
assert.equal(settings.voiceMode,'characters')
assert.equal(settings.look,'animated3d')
async function season(mutant) {
  const requests=[]
  const db={from(){return {select(){return this},eq(){return this},order(){return this},limit:async()=>({data:[]}),
    maybeSingle:async()=>({data:{render_id:'film-one',script:topic}})}}}
  const m=createOfflineLoader({source:sourceFor(mutant),mocks:{'@/lib/library/episodeLookServer':{settingsForRender:async()=>settings}},
    env:{OPENAI_API_KEY:'offline'},globals:{setTimeout,clearTimeout,AbortSignal,fetch:async(_,o)=>{
      requests.push(JSON.parse(o.body));return {ok:true,json:async()=>({choices:[{message:{content:'{}'}}]})}
    }}})
  const ask = f=>m('lib/temporadaServer').garantirTemporada(db,uid,{id:parent,title:'Rent',...f})
  await ask({})
  await ask({script:topic,language:'en',voiceMode:'characters'})
  assert.equal(requests.length,4)
  for(const c of requests) assert.match(c.messages[0].content,/action.*four short lines of dialogue.*15 seconds.*No narrator/)
  requests.length=0
  await ask({script:topic,language:'en'})
  assert.doesNotMatch(requests[0].messages[0].content,/four short lines/)
}
await season()
console.log('PASS season + weekly prompt, retries, narrator, owner, crowd')
for (const [prove,...mutant] of [
  [m=>proveWriter(m,'Nori and Pip talk about rent. An owl chimes in.'),writerFile,
    'if (crowdedDialogue(textoDaHistoria))',"if (crowdedDialogue(textoDaHistoria) || impedimento3012(textoDaHistoria) === 'muitos')"],
  [m=>proveWriter(m,extras[0]),writerFile,'let lidos = dupla && !args.returning && DUPLA_PELO_CODIGO_3012','let lidos = dupla && DUPLA_PELO_CODIGO_3012'],
  [proveWriter,writerFile,'if (permite && args.returning)', 'if (false && args.returning)'],
  [proveReal,writerFile,'if (args.realisticEpisode)', 'if (false)'],
  [proveWriter,'lib/cinematic/falasDaDupla3012.ts','but never speaks','and speaks'],
  [proveWriter,castFile,'apresentacao: text','apresentacao: f.nome'],
  [proveFinished,castFile,'const f = semMedidaDeEstilo2412(card)','const f = card'],
  [proveFinished,castFile,'const text = who(f)','const text = f.canonica'],
  [proveFinished,castFile,'especieDaFicha2412(who(f), true)','especieDaFicha2412(f.canonica, true)'],
  [render,'app/api/generate-video-cinematic/route.ts',"faladoPedido2511 && elencoFalado2412 && 'elenco' in elencoFalado2412 ? elencoFalado2412.elenco : undefined",'undefined'],
  [render,castFile,'...pair, portraitUrl: null','...pair, characterReferences: pair.characterReferences.slice(0,1), portraitUrl: null'],
  [stories,'app/api/next-episode/studio/route.ts',"original?.voiceMode === 'characters'","false"],
  [season,'lib/temporadaServer.ts','(conversation ?','(false ?'],
]) {
  const src=readFileSync(mutant[0],'utf8')
  assert.equal(src.split(mutant[1]).length,2)
  await assert.rejects(prove(mutant),assert.AssertionError,mutant[1])
  console.log('KILLED',mutant[1])
}
