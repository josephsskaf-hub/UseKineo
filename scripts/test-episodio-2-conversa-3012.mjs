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
  const body={topic:idea,language:'en',engine:'seedance',look,look_source:'create_film',targetSeconds:15,
    voice_mode:'characters',dialogue_or_ask:true,series_text_parent:parent}
  const res=await w.load('@/app/api/generate-script/route.ts').POST(new w.NextRequest('https://offline.invalid/api/generate-script',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}))
  const result=await res.json(), calls=w.registro.filter(x=>x.tipo==='ia').map(x=>x.corpo)
  return {result,calls,w}
}
async function proveWriter(mutant) {
  const {result,calls,w}=await write(mutant)
  const prompt=calls.find(c=>c.response_format?.json_schema?.name==='falas_da_dupla')?.messages[1].content || ''
  if(!mutant && !result.script) console.log(result, calls.map(c=>c.response_format?.json_schema?.name),w.registro.filter(x=>x.tipo==='erro'))
  for(const f of cards) {
    assert.ok(prompt.includes(f.canonica),prompt)
    assert.ok(result.script?.includes(f.canonica),result.script)
  }
  assert.ok(!prompt.includes('https:') && prompt.includes(topic))
  assert.equal(result.speakers,2)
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
const real=await write(null,'Baker and Pilot argue over the missing box at the airport.',{...claim,response:{...claim.response,
  quality_snapshot:{...claim.response.quality_snapshot,characters:people,style:{look:'photoreal',suffix:'film',lookPhrase:'film'}}}},'photoreal',
  {speakers:adults,shots:lines.map((line,i)=>({cue:adults[i%2].name+' '+actions[i],lines:[{speaker:adults[i%2].name,line}],words:line.split(' ').length}))})
if (!real.result.script) console.log(real.w.tabelas.events?.map(e=>e.metadata))
assert.equal(real.result.speakers,2,JSON.stringify(real.result))
for(const f of people) assert.ok(real.calls.some(c=>JSON.stringify(c.messages).includes(f.canonica)),f.nome)
console.log('PASS returning adults with roles')
async function render(mutant) {
  const r=await pedirFilme({email,perfil,idea:topic,script,tabelas:{videos},source:sourceFor(mutant),
    corpo:{look:'animated3d',look_source:'create_film',series_text_parent:parent},
    iaAntes:t=>{
      if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
      if (/You are the casting director/.test(t)) return JSON.stringify({characters:cards.map(f=>({name:f.nome,description:f.canonica}))})
      if (/these 9 fields/.test(t)) return JSON.stringify({scenes:lines.map((v,k)=>({
        description:'they talk',searchKeywords:['table'],stockSearchQuery:'they talk',negativeVisualPrompt:'text',
        scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][k],visualIntent:'warm animated look',visualCategory:'nature',
        voiceover:(k%2?'Nori':'Pip')+': '+v,caption:v}))})
    }})
  const job=r.pedidos.find(x=>/gemini-omni/.test(x.url))?.corpo
  if(!mutant) console.log('film',r.status,r.credito,r.fala,job?.image_urls,r.razao)
  assert.equal(r.status,200)
  assert.equal(r.fala,'falado')
  assert.deepEqual(r.credito,[-10])
  assert.equal(r.body.duration,15)
  // The second character speaks first. Sending references in source order would swap their faces.
  assert.deepEqual([...job.image_urls],[photos[1].url,photos[0].url])
}
await render()
const {dialoguePair}=load(castFile)
assert.equal(dialoguePair(claim,'another'),null)
assert.equal(dialoguePair({...claim,status:'pending'},uid),null)
for(const changes of [{kids_cartoon:true},{quality_snapshot:{...claim.response.quality_snapshot,sourceGenerationId:'other'}},
  {kling4_trial:{...claim.response.kling4_trial,gemini_queda:{}}}]) assert.equal(dialoguePair({...claim,response:{...claim.response,...changes}},uid),null)
const alex={...people[0],nome:'Alex',nucleo:'barista',canonica:'Alex, a 17-year-old barista with an apron'}
const baker={...people[0],canonica:'Baker, a 16-year-old baker with an apron'}
const girl={...cards[0],canonica:'Nori, an orange cat with a little girl holding a basket'}
const kitten={...cards[0],nucleo:'kitten',canonica:'Nori, a kitten with a green scarf'}
for(const [characters,idea,narrated] of [
  [[alex,people[0]],'The barista and the baker argue over the coffee machine.',false],
  [[baker,people[1]],'The baker and the pilot argue at the gate about the delayed luggage.',false],
  [[people[1],baker],'The baker and the pilot argue at the gate about the delayed luggage.',true],
  [[girl,cards[1]],topic,false], [[kitten,cards[1]],topic,false], [[...cards,alex],topic,true],
]) {
  const receipt={...claim,response:{...claim.response,...(narrated?{kling4_trial:undefined,voice_mode:'narrator'}:{}),
    quality_snapshot:{...claim.response.quality_snapshot,characters}}}
  assert.equal(dialoguePair(receipt,'another'),null)
  assert.equal(dialoguePair(receipt,uid),'minor')
  const {result,w}=await write(null,idea,receipt,characters[0].tipo==='humano'?'photoreal':'animated3d')
  assert.deepEqual(result,{dialogueUnavailable:'minor'})
  assert.equal(w.registro.filter(x=>x.tipo==='ia'||x.tipo==='moderacao').length,0)
  const {writerPair,readEpisodeCast}=w.load(castFile)
  assert.equal(await writerPair(w.db,uid,parent),'minor')
  const names=characters.map(f=>f.nome).join(' and ')
  for(const speakers of [characters.slice(0,2),undefined])
    assert.equal(await readEpisodeCast(w.db,'offline',uid,parent,names,s=>s,speakers),null)
}
console.log('PASS minor before moderation or writing, no named fallback or photos')
const {crowdedDialogue}=load('lib/create/episodeDialogue3012')
for(const idea of ['A cat, a mouse and a dog argue about the rent.',
  'Nori, Pip, and a big brown bear argue about the rent.',
  'Nori and Pip meet a wise old owl, and the owl warns them about the storm.',
  'The gray street cat, a proud field mouse and a very large brown bear debate rent.',
  'Nori and Pip argue. A wise old owl replies.',
  'Nori speaks, Pip answers, and Rex interrupts.',
  'Nori and Pip and Rex discuss the rent.']) {
  assert.equal(crowdedDialogue(idea),true,idea)
  const {result,calls}=await write(null,idea)
  assert.deepEqual(result,{dialogueUnavailable:'crowd'},idea)
  assert.equal(calls.length,0)
}
for(const idea of [topic,'Nori and Pip discuss bread, milk and cheese.',
  'After lunch, Nori and Pip argue about rent.',
  'Nori and Pip meet a wise old owl, and Pip warns Nori about the storm.',
  'Nori asks. Pip replies. Nori answers. Pip laughs.',
  'Nori and Pip argue while the owl watches silently.']) assert.equal(crowdedDialogue(idea),false,idea)
console.log('PASS compound subjects and separate speakers, repeated names and objects')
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
  [proveWriter,writerFile,'if (permite && args.returning && lidos', 'if (false && args.returning && lidos'],
  [proveWriter,castFile,'apresentacao: f.canonica','apresentacao: f.nome'],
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
