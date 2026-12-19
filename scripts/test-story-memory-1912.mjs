// Compare the actual short and multi-block prompts. All requests are synthetic.
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({evaluationTimeoutMs:25000})
const {cartoonShotPolicy:policy} = load('lib/cinematic/cartoonShotContinuity.ts')
const {aplicarOmni15Nota95_0812:stage} = load('lib/cinematic/omni15Nota95_0812.ts')
const {buildKling4TrialInput:wire} = load('lib/kling4Trial.ts')
const {geminiDoGratis0212:single,geminiDoKling4:photos} = load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarG2NaPrimeiraLinhaOmni0812:g2} = load('lib/cinematic/motoresGuias0812.ts')
const {inspectFinalShots:audit} = load('lib/cinematic/finalShotAudit.ts')
const {montarBlocosOmni0612:plan} = load('lib/cinematic/omniMultiBloco0612.ts')
const {despacharOmniMultiBloco0612:dispatch} = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const {deriveStyleAnchor:style} = load('lib/cinematic/sceneStyle.ts')
const {promptDaCenaKling4:camera} = load('lib/cinematic/cenaKling4.ts')
const {namedMarkMemory:marks,photoContinuity:continuity} = load('lib/cinematic/visualMemory.ts')
const still='https://example.invalid/frame.png'
const en=['The girl arrives.','The girl lifts the red key.','The girl smiles.']
const pt=['A menina chega.','A menina ergue a chave vermelha.','A menina sorri.']
const es=['La niña llega.','La niña levanta la llave roja.','La niña sonríe.']
const bad='The girl holds the red key.'
const swapped='The boy lifts the red key.'
const approved=policy(pt.join(' '),es.join(' '),false,[])
const pictures=middle=>['Identity: the girl wears a yellow jacket. '+en[0],middle,en[2]]
const short=(visuals,voice,options={})=>{
  const v=wire(visuals,[still,null,null],{voiceovers:voice,wordsPerSecond:2.5,clipSeconds:15,manualShots:false})
  const input=single('on',v.model,v.input).entrada
  assert.equal(input.image_url,still)
  return stage(g2(input.prompt,{casaExata:false}),{casaExata:false,manualShots:false,look:'photoreal',
    openingStillOnly:true,noVisualReference:false,plannerShots:approved,falas:voice,...options})
}
assert.equal(approved.confirmsSequence(en),false,'keep timing and grouping exact')
for (const [request,original,voice] of [[pt,es,en],[es,en,pt],[en,pt,es]]) {
  const plan=policy(request.join(' '),original.join(' '),false,[])
  assert.equal(plan.confirmsSequence(voice,'motion'),true)
  for(const look of ['photoreal','animated3d','anime']) {
    const config={look,plannerShots:plan}
    const control=short(pictures(en[1]),voice,config)
    for(const wrong of [bad,swapped]) {
      const result=short(pictures(wrong),voice,config)
      assert.equal(result,control)
      assert.equal(audit(result,voice).mismatched,0)
      assert.match(result,/The girl lifts the red key\./)
    }
    for(const flag of [{manualShots:true},{manualShots:undefined},{preserveEditorMotion:true},
      {openingStillOnly:false},{plannerShots:false},{modos:{identidade:'off'}}]) {
      assert.ok(short(pictures(bad),voice,{...config,...flag}).includes(bad))
    }
  }
}
assert.ok(approved.confirmsSequence([en[0],'The girl lifts the red key!',en[2]],'motion'))
for (const speech of [
  [en[0],'Then she lifts the red key.','She smiles.'],
  [pt[0],'Em seguida, ela levanta a chave vermelha.','Ela sorri.'],
  [es[0],'Luego ella levanta la llave roja.','Ella sonríe.'],
]) {
  const saved=speech.join(' ')
  assert.ok(approved.confirmsSequence(speech,'motion'))
  assert.equal(policy(saved,null,false,[]).confirmsSequence(en,'motion'),true)
  assert.match(short(pictures(swapped),speech),/The girl lifts the red key\./)
  assert.equal(speech.join(' '),saved)
}
for (const speech of [
  [en[0],'He lifts the red key.',en[2]],
  ['The girl gives the book to the woman.','She lifts the red key.',en[2]],
  ['The girl arrives.','She lifts the red key.','The woman smiles.'],
  ['Lia arrives.','She lifts the red key.',en[2]],
  [pt[0],'Antes, ela ergue a chave vermelha.',pt[2]],
]) {
  assert.equal(approved.confirmsSequence(speech,'motion'),false)
  assert.ok(short(pictures(swapped),speech,{plannerShots:policy(speech.join(' '),null,false,[])}).includes(swapped))
}
console.log('3 unambiguous pronouns, 5 ambiguous or contradictory readings preserved')
for(const [a,b] of [
  ['A menina entrega o livro ao menino.', 'The girl hands the book to the boy.'],
  ['A menina observa a chave.', 'The girl looks at the key.'],
  ['La niña mantiene la puerta cerrada.', 'The girl keeps the door closed.'],
  ['A menina levanta uma bola azul.', 'The girl lifts a blue ball.'],
  ['A menina espera na estação.', 'The girl waits at the station.'],
]) assert.equal(policy(pt[0]+' '+a,null,false,[]).confirmsSequence([en[0],b],'motion'),true,a)

// Independent reviewer cases. An exact script is still required for structural edits.
const adverse=[
  'The red girl lifts the key.','The girl lifts the red door key.','The girl lifts two red keys.',
  'The girl lifts the red key and the box.','The girl picks up the red key.',bad,swapped,
  'The girl lifts a red key.','They lift the red key.','The girl lifted the red key.',
  'The girl lifts the key.','The girl lifts the red key?','The girl never lifts the red key.',
  'The girl lifts the red key in the park.','La niña sostiene la llave roja.',
  'Antes de chegar, a menina ergue a chave.','A menina ergue a chave da porta vermelha.',
  'The girl lifts the blue key.','The girl lifts the red key. The girl waits.',
  'The girl lifts the red box.','Lia lifts the red key.','The girl @Image1 lifts the red key.',
]
for(const text of adverse) {
  const other=[en[0],text,en[2]]
  assert.equal(approved.confirmsSequence(other,'motion'),false,text)
  const conflicting=policy(pt.join(' '),other.join(' '),false,[])
  assert.equal(Boolean(conflicting && conflicting.confirmsSequence(en,'motion')),false,text)
  assert.ok(short(pictures(bad),en,{plannerShots:conflicting}).includes(bad))
}
for(const [idea,reading] of [
  ['The girl gives the key to the boy.','The boy gives the key to the girl.'],
  ['The girl keeps the door closed.','The girl closes the door.'],
  ['The girl opened the door.','The girl opens the door.'],
  ['The girl waits in the park.','The girl waits in the garden.'],
  ['A fox waits.','The fox waits.'],
  ['The girl holds the key.','The girl holds a key.'],
  ['A menina ergue as chaves.','The girl lifts the key.'],
  ['A menina ergue a chave da caixa vermelha.','The girl lifts the red box key.'],
]) assert.equal(policy(en[0]+' '+idea,null,false,[]).confirmsSequence([en[0],reading],'motion'),false,idea)
for (const [first,full,ambiguous] of [
  ['A menina ergue a boneca.','A menina cai.','Ela cai.'],
  ['A menina ergue a bola.','A menina chega.','Ela chega.'],
  ['La niña levanta la pelota.','La niña llega.','Ella llega.'],
]) {
  assert.equal(policy(first+' '+full,null,false,[]).confirmsSequence([first,ambiguous],'motion'),false)
}
assert.equal(approved.confirmsSequence([en[1],en[0],en[2]],'motion'),false)
assert.equal(policy(pt.join(' '),null,true,[]),false)
assert.equal(policy(pt.join(' '),null,false,[{}]),false)
console.log('15s: 18 role/motion repairs in translated scripts, 54 locked controls, 22 conflicts in narration and brief')

async function checkLong(seconds,cartoon,change) {
  const lines=[en[0],'The girl waits.',en[1],en[2]]
  const script=lines.join(' ')
  const {confirmsSequence}=policy([pt[0],'A menina espera.',pt[1],pt[2]].join(' '),null,false,[])
  const look=style(script,undefined,cartoon?'animated3d':'photoreal')
  const scenes=lines.map((voiceover,i)=>({voiceover,seconds:seconds/4,
    prompt:camera(i===2?bad:voiceover,look,i),stillUrl:i===0 || change==='extra'&&i===1 ?still:null}))
  const snapshot=JSON.stringify(scenes)
  const sent=[]
  const result=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
    segundosAlvo:seconds,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:change==='manual',
    openingStillOnly:true,confirmsSequence,cenas:scenes,narracaoCompleta:script,
    cartoon:cartoon?{lead:{sheet:'A girl in a yellow jacket.'}}:undefined,
    referencias:change==='ref'?[{url:still,descricao:'The girl'}]:[],
    revisarBlocos1112:async({blocos})=>({prompts:blocos.map(b=>b.prompt.replace(en[1],bad)),narracoes:blocos.map(b=>b.narracaoDoBloco)}),
    submit:async(input,model)=>{ sent.push(input); return {requestId:'offline',model} }})
  assert.ok(result.ok)
  assert.equal(result.narracoes.join(' '),script)
  assert.equal(JSON.stringify(scenes),snapshot)
  assert.equal(result.clipSeconds.reduce((sum,n)=>sum+n,0),seconds)
  const body=sent.flatMap(x=>x.prompt.split('\n').slice(1)).join(' ')
  assert.ok(body.includes(change?bad:en[1]),body)
  assert.ok(!body.includes(change?en[1]:bad),JSON.stringify({seconds,cartoon,change,body}))
}
for(const seconds of [30,35,45,60]) for(const cartoon of [true,false])
  for(const change of [null,'manual','extra','ref']) await checkLong(seconds,cartoon,change)
console.log('30/35/45/60s: 8 verified hand motions, 24 preserved controls after mock review')

// Two characters of the same species. Their names are evidence, never output.
const animals=['Milo the cat with a white tail tip waits.', 'Lola the cat with a black tail tip arrives.',
  'A key shines.', 'Milo smiles.', 'Lola sits.']
const voices=['Milo espera.', 'Lola chega.', 'A chave brilha.', 'Milo sorri.', 'Lola senta.']
const all=voices.join(' ')
const cuts=animals.map((prompt,cenaIndice)=>({prompt,cenaIndice}))
const cue=marks(animals,all,cuts)
assert.match(cue,/shot 4: cat with a white tail tip/)
assert.match(cue,/shot 5: cat with a black tail tip/)
assert.doesNotMatch(cue,/Milo|Lola|shot [123]/)
assert.equal(marks(animals,all,[cuts[2]]),'')
assert.match(marks(animals,all,[cuts[4]]),/shot 1: cat with a black tail tip/)
const framed=animals.map((text,i)=>camera(text,style(all,undefined,'animated3d'),i))
assert.equal(marks(framed,all,framed.map((prompt,cenaIndice)=>({prompt,cenaIndice}))),cue)
assert.ok(continuity(framed,0,all).includes('opening image in shot 4.'))
const intro=continuity(animals,0,all)
const luna='Luna the puppy with a white tail tip waits.'
for (const prompt of ["A stray puppy plays with Luna's ball.","Luna's puppy sleeps on the rug.",
    'Luna watches a stray puppy jump the fence.', 'Luna waits for Max.', 'Luna watches a horse.']) {
  assert.doesNotMatch(continuity([luna,prompt],0,'Luna waits.'),/shot 2/,prompt)
  assert.equal(marks([luna,prompt],'Luna waits.',[{prompt,cenaIndice:1}]),'',prompt)
}
for (const prompt of ['Luna sleeps.', 'Luna sits at the door.']) {
  assert.match(continuity([luna,prompt],0,'Luna waits.'),/shot 2/,prompt)
  assert.match(marks([luna,prompt],'Luna waits.',[{prompt,cenaIndice:1}]),/white tail tip/,prompt)
}
assert.match(intro,/opening image in shot 4\./)
assert.doesNotMatch(intro,/Milo|Lola|shot [235]\b/)
for(const extra of ['A portrait of Milo.', 'Milo changes into a bird.', 'Milo swaps coats.',
 'Milo the dog runs.', 'Milo has a red tail tip.', 'Another cat enters.',
 'Milo removes the coat.', 'A poster of the cat.', 'Milo is missing.', 'A reflection in the lake.']) {
  assert.equal(marks([...animals,extra],all,cuts),'',extra)
}
for(const prompt of ['Lola sees Milo.', 'Milo and Lola wait.', 'Only the key is visible.', 'No Milo.', 'Milo walks beside Lola.', 'Milo waits for Lola.']) {
  assert.equal(marks(animals,all,[{prompt,cenaIndice:3}]),'',prompt)
}
const role=['the animal in the first reference image waits.', 'the animal in the second reference image arrives.',
  'A key turns.', 'the animal in the first reference image smiles.']
assert.match(continuity(role,2,all),/first photo subject in shots 1, 4/)
assert.doesNotMatch(continuity(role,2,all),/second photo subject/)
assert.doesNotMatch(continuity(role,1,all),/photo subject in shots/)
assert.doesNotMatch(continuity(role,2,'A dream.'),/photo subject in shots/)
assert.doesNotMatch(continuity([role[0], 'A portrait of '+role[3]],2,all),/photo subject in shots/)
assert.doesNotMatch(continuity([role[0], 'No '+role[3]],2,all),/photo subject in shots/)
assert.doesNotMatch(continuity([role[0], 'The dog watches '+role[3]],2,all),/photo subject in shots/)
assert.doesNotMatch(continuity([role[0], 'the animal in the first reference image watches the animal in the second reference image.'],2,all),/photo subject in shots/)
const base={multi_prompt:['@Image1 waits.','@Image2 waits.','@Image1 smiles.'].map(prompt=>({prompt,duration:5})),
  duration:15,resolution:'720p',aspect_ratio:'9:16'}
for(const referenciaNatural of [true,false]){
  const input=photos({...base,image_urls:[still,'https://example.invalid/other.png']},['Milo','Lola'],{referenciaNatural,tipos:['animal','animal']})
  const config={look:'animated3d',casaExata:false,manualShots:false,falas:[voices[0],voices[1],voices[3]]}
  const result=stage(input.prompt,config)
  assert.match(result.split('\n')[0],/first photo subject in shots 1, 3/)
  assert.doesNotMatch(stage(input.prompt,{...config,manualShots:true}),/photo subject in shots/)
  assert.equal(input.image_urls[0],still)
}
const plain=single('on','kling/v4/text-to-video',{...base,multi_prompt:animals.map(prompt=>({prompt,duration:3}))}).entrada
const options={casaExata:false,manualShots:false,noVisualReference:true,falas:voices,look:'animated3d'}
assert.match(stage(plain.prompt,options).split('\n')[0],/shot 4: cat with a white tail tip/)
for(const change of [{manualShots:true},{preserveEditorMotion:true},{modos:{continuidade:'off'}},{noVisualReference:false}]) {
  assert.doesNotMatch(stage(plain.prompt,{...options,...change}),/shot 4: cat with a white tail tip/)
}
for (const seconds of [30,35,45,60]) for (const aspecto of ['16:9','9:16']) {
  const data={segundosAlvo:seconds,modo:'public',aspecto,casaExata:false,manualShots:false,referencias:[],
    cenas:animals.map((prompt,i)=>({prompt,voiceover:voices[i],seconds:seconds/animals.length})),narracaoCompleta:all}
  const blocks=plan(data).blocos
  const headers=blocks.map(x=>x.input.prompt.split('\n')[0])
  assert.ok(headers.some(s=>s.includes('cat with a white tail tip') && s.includes('returning subject distinct')),JSON.stringify(headers))
  for(const block of blocks){
    const [head,...shots]=block.input.prompt.split('\n')
    for(const [,index,color] of head.matchAll(/shot (\d+): cat with a (white|black) tail tip/g)){
      assert.ok(shots[Number(index)-1].includes(color==='white'?'Milo smiles.':'Lola sits.'))
    }
  }
  for(const change of [{manualShots:true},{narracaoCompleta:'A different story.'},{referencias:[{url:still,descricao:'Milo'}]}])
    for(const block of plan({...data,...change}).blocos)assert.doesNotMatch(block.input.prompt,/returning subject distinct/)
}
console.log('Identity: named returns, isolates, camera framing, 2 photo formats and 8 cross-block plans verified')

// The same role is introduced twice. A key insert must not reset the casting.
const outfits = ['Nilo the rabbit wearing a blue scarf waits.', 'Luma the rabbit wearing a red scarf arrives.',
  'Only the golden key shines.', 'Luma smiles.', 'Nilo sits.']
const heard = ['Nilo espera.', 'Luma chega.', 'A chave brilha.', 'Luma sorri.', 'Nilo senta.']
function shortCast(shots, speech, overrides={}) {
  const input=single('on','kling/v4/text-to-video',{...base,multi_prompt:shots.map(prompt=>({prompt,duration:15/shots.length}))}).entrada
  const result=stage(input.prompt,{...options,falas:speech,...overrides})
  assert.deepEqual(result.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm),input.prompt.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm))
  return result.split('\n')[0]
}
const red=/shot 4: rabbit wearing a red scarf/
const blue=/shot 5: rabbit wearing a blue scarf/
for(const look of ['photoreal','animated3d']) {
  const cue=shortCast(outfits,heard,{look})
  assert.match(cue,red)
  assert.match(cue,blue)
  assert.doesNotMatch(cue,/Nilo|Luma|shot [123]: rabbit/)
}
const lock=/Keep outfits with their owners/
const both='Nilo the rabbit wearing a blue scarf and Luma the rabbit wearing a red scarf wait.'
const solo=[both,outfits[2],outfits[3]]
const soloVoice=['Nilo e Luma esperam.',heard[2],heard[3]]
const header=shortCast(solo,soloVoice)
assert.match(header,/shot 3: rabbit wearing a red scarf/)
assert.doesNotMatch(header,/blue scarf|Nilo|Luma/)
for (const options of [{manualShots:true},{preserveEditorMotion:true},{noVisualReference:false},
  {modos:{continuidade:'off'}},{falas:[heard[1],heard[0],...heard.slice(2)]}])
  assert.doesNotMatch(shortCast(outfits,heard,options),lock,JSON.stringify(options))
for (const line of ['Eles trocam os cachecóis.', 'Luma tira o cachecol.', 'They swap clothes.',
  'Nilo gave his scarf to Luma.', 'Intercambiaron sus bufandas.', 'Una foto de Luma con bufanda.',
  'Luma changes outfits.', 'A portrait of Luma.', 'Luma the fox arrives.', 'Luma swaps with Nilo.']) {
  assert.doesNotMatch(shortCast(solo,[soloVoice[0],line,heard[3]]),lock,line)
}
for (const end of ['She smiles.','The rabbit on the right smiles.',"Luma's scarf falls.",
  'Luma waits for Nilo.','Luma looks at Nilo.','Luma and Nilo smile.','Luma smiles in a blue scarf.']) {
  assert.doesNotMatch(shortCast([both,outfits[2],end],soloVoice),lock,end)
}
for (const start of [both.replace('Luma','Nilo'),both.replace('red','blue'),both.replace('Luma the rabbit','Luma the fox'),
  both.replace('Nilo the rabbit','He the rabbit'),both.replace('wearing','holding'),both.replace('blue scarf','blue shirt')]) {
  assert.doesNotMatch(shortCast([start,...solo.slice(1)],soloVoice),lock,start)
}
const {namedCastMemory:cast}=load('lib/cinematic/visualMemory.ts')
const shot=(cenaIndice,prompt=outfits[cenaIndice])=>({cenaIndice,prompt})
const reunion=[both,outfits[2],'Luma and Nilo return.']
const duet=[soloVoice[0],heard[2],'Luma e Nilo voltam.']
assert.match(shortCast(reunion,duet),/shot 3: first named subject = rabbit wearing a red scarf, second named subject = rabbit wearing a blue scarf/)
assert.doesNotMatch(shortCast(reunion,[duet[0],duet[1],'Nilo e Luma voltam.']),lock)
assert.equal(cast(reunion,duet,[shot(2,'Nilo and Luma return.')]),'')
assert.equal(cast(reunion,duet,[shot(2,'Only the key shines.')]),'')
// Opening frame vs two separate references. Never infer costume from a still.
const stillPair=single('on','kling/v4/image-to-video',{...base,start_image_url:still,
  multi_prompt:reunion.map(prompt=>({prompt,duration:5}))}).entrada
const photoHeader=stage(stillPair.prompt,{...options,noVisualReference:false,falas:duet}).split('\n')[0]
assert.match(photoHeader,/shot 3: subject 2 and subject 1/)
assert.doesNotMatch(photoHeader,/scarf|red|blue|Nilo|Luma|shot 2: /)
assert.match(continuity(['Nilo the rabbit and Luma the rabbit wait.',solo[1],solo[2]],0,soloVoice.join(' '),soloVoice),/shot 3: subject 2\b/)
for (const override of [{preserveEditorMotion:true},{manualShots:true},{falas:[]},
  {falas:[...duet.slice(0,2),'Nilo e Luma voltam.']},{falas:[...duet.slice(0,2),'Luma e Nilo sumiram.']}]) {
  assert.doesNotMatch(stage(stillPair.prompt,{...options,noVisualReference:false,falas:duet,...override}),/by name order/)
}
for (const variant of ['Luma waits for Nilo.', 'The rabbit returns.', "Luma's friend smiles.",'Only the key turns.'])
  assert.doesNotMatch(continuity([both,solo[1],variant],0,duet.join(' '),duet),/by name order/)
assert.doesNotMatch(continuity(reunion,2,duet.join(' '),duet),/by name order/)
assert.doesNotMatch(continuity(reunion,0,'They exchange coats.',duet),/by name order/)
assert.equal(cast(outfits,[...heard.slice(0,3),'Luma is gone.',heard[4]],[shot(3)]),'')
assert.equal(cast(outfits,heard,[shot(3,'Luma smiles. A third guest waves.')]),'')
assert.equal(cast(outfits,heard,[shot(3,'Nilo smiles.')]),'')
assert.equal(cast(outfits,heard,[shot(2)]),'')
assert.equal(cast(outfits,heard,[shot(3,'Luma waits for Nilo.')]),'')
assert.equal(cast(outfits,[...heard.slice(0,3),'Nilo sorri.',heard[4]],[shot(3)]),'')
assert.match(cast([both,'A blue flag waves.',solo[2]],soloVoice,[shot(2,solo[2])]),/shot 1: rabbit wearing a red scarf/)
const trio=['Bela the bulldog wearing a yellow collar waits.','Lua the bulldog wearing a blue collar sits.',
  'Kika the bulldog wearing a red collar stands.', 'A key shines.', 'Kika smiles.','Bela arrives.','Lua runs.']
const trioVoice=['Bela espera.', 'Lua senta.', 'Kika levanta.', 'A chave brilha.', 'Kika sorri.', 'Bela chega.', 'Lua corre.']
const back=cast(trio,trioVoice,[4,5,6].map(i=>shot(i,trio[i])))
assert.match(back,/shot 1: bulldog wearing a red collar; shot 2: bulldog wearing a yellow collar; shot 3: bulldog wearing a blue collar/)
assert.doesNotMatch(back,/Kika|Bela|Lua/)
console.log('15s: owner assignment, reverse order, solo return, trio and guarded exceptions')

for (const seconds of [30,35,45,60]) for (const cartoon of [false,true]) {
  const data={segundosAlvo:seconds,modo:'public',aspecto:'9:16',casaExata:false,manualShots:false,referencias:[],
    cartoon:cartoon?{}:undefined,
    cenas:outfits.map((prompt,i)=>({prompt,voiceover:heard[i],seconds:seconds/outfits.length})),narracaoCompleta:heard.join(' ')}
  const snapshot=JSON.stringify(data)
  const sent=[]
  const result=await dispatch({...data,ehStandard:true,estrelaAtiva:false,palavrasPorSegundo:2.4,
    submit:async(input,model)=>{sent.push(input.prompt);return {requestId:'offline',model}}})
  assert.ok(result.ok)
  assert.equal(result.narracoes.join(' '),data.narracaoCompleta)
  assert.equal(JSON.stringify(data),snapshot)
  assert.equal(result.clipSeconds.reduce((sum,n)=>sum+n,0),seconds)
  const finalShot=sent.at(-1).split('\n').at(-1)
  assert.ok(finalShot.includes('Nilo sits.'),finalShot)
  assert.doesNotMatch(finalShot,/Luma|Nilo espera|chave brilha/)
  const found=new Set()
  for(const prompt of sent) {
    const [head,...shots]=prompt.split('\n')
    for(const [,number,color] of head.matchAll(/shot (\d+): rabbit wearing a (red|blue) scarf/g)) {
      assert.ok(shots[Number(number)-1].includes(color==='red'?'Luma smiles.':'Nilo sits.'),prompt)
      found.add(color)
    }
  }
  assert.deepEqual([...found].sort(),['blue','red'],JSON.stringify({seconds,cartoon,sent}))
  for(const override of [{manualShots:true},{narracaoCompleta:'A different story.'},
      {referencias:[{url:still,descricao:'Luma'}]},{cartoon:{lead:{sheet:'A rabbit in a green scarf.'}}}]) {
    for(const block of plan({...data,...override}).blocos) assert.doesNotMatch(block.input.prompt,lock)
  }
}
console.log('30/35/45/60s: 8 final requests with both correct owners, 32 preserved controls')

// The recurring subject is described in a separate generated Identity card.
// Do not attach that design to the reverse angle, an insert or a reflection.
const designCard='Identity: a girl with short ginger hair, brown eyes, a long yellow jacket and a gray backpack. '
const family=[designCard+'The girl waits.', 'The father waves.', designCard+'The girl smiles.']
const familyLines=['A menina espera.', 'O pai acena.', 'A menina sorri.']
const repeatCue=/Repeated Identity in shots 1, 3\b/
for(const look of ['photoreal','animated3d','anime']) {
  const plain=shortCast(family,familyLines,{look})
  assert.match(plain,repeatCue)
  assert.doesNotMatch(plain,/ginger|brown eyes|gray backpack|yellow jacket|A menina/)
  const withFrame=short(family,familyLines,{look,plannerShots:undefined})
  assert.match(withFrame.split('\n')[0],repeatCue)
  assert.equal(withFrame.split(designCard).length-1,2)
  assert.match(withFrame.split('\n')[2],/The father waves\./)
  assert.doesNotMatch(withFrame.split('\n')[2],/ginger|Identity:|yellow jacket/)
  assert.ok(withFrame.length<=20000)
  // A reused planner card is insufficient when the narration changes actor.
  for (const [start,end,same] of [
    ['Lia espera.', 'Lia sorri.', true], ['Lia waits.', 'Sofia smiles.', false],
    ['A Lia espera.', 'A Sofia sorri.', false], ['Lia espera.', 'Sofia sonríe.', false],
    ['A menina Lia espera.', 'A menina Sofia sorri.', false],
    ['The girl waits.', 'The boy smiles.', false], ['A menina espera.', 'O pai sorri.', false],
    ['La niña espera.', 'El niño sonríe.', false], ['La niña espera.', 'La niña sonríe.', true],
    ['Lia espera.', 'Ela sorri.', false], ['Lia espera.', 'Lia e Sofia voltam.', false],
    ['In the park, Lia waits.', 'In the park, Sofia smiles.', false],
    ['A menina de azul espera.', 'A menina de verde sorri.', false],
    ['The girl in red waits.', 'The girl in blue smiles.', false],
    ['En el parque, Lia espera.', 'En el parque, Sofia sonríe.', false],
    ['No lago, Lia espera.', 'No lago, Sofia sorri.', false],
    ['Lia espera.', 'Lia troca de casaco.', false], ['Lia waits.', 'Lia is gone.', false],
  ]) {
    const lines=[start,familyLines[1],end]
    const framed=short(family,lines,{look,plannerShots:undefined})
    assert.equal(framed.split(designCard).length-1,2)
    for (const header of [shortCast(family,lines,{look}),framed.split('\n')[0]]) {
      assert.equal(repeatCue.test(header),same,look+' / '+start+' / '+end)
      assert.doesNotMatch(header,/\b(?:Lia|Sofia)\b/)
      if (end.includes('Sofia')) assert.doesNotMatch(header,/yellow jacket|gray backpack/)
    }
    assert.doesNotMatch(shortCast(family,lines,{look,manualShots:true}),/Repeated Identity/)
  }
}
assert.match(shortCast([family[0],'The key shines.',family[2]],familyLines),repeatCue)
assert.match(shortCast(family.map(x=>x.replace('gray backpack','red key')),familyLines),/red key/)
assert.match(shortCast(['The father waves.',family[0],family[2]],[familyLines[1],familyLines[0],familyLines[2]]),/Repeated Identity in shots 2, 3\b/)
for(const override of [{manualShots:true},{manualShots:undefined},{noVisualReference:false},{preserveEditorMotion:true},
  {modos:{continuidade:'off'}},{modos:{identidade:'off'}},{modos:{fiel:'off'}},{falas:[]},{falas:['','',familyLines[2]]}])
  assert.doesNotMatch(shortCast(family,familyLines,override),/Repeated Identity/)
for(const change of ['Ela muda de roupa.', 'A foto mostra a menina.', 'She sees her twin.', 'They trade clothes.',
  'She gives her jacket to him.', 'Ela entrega a jaqueta ao pai.', 'La niña deja el abrigo.',
  'The girl is missing.', 'A menina desaparece.', 'She remembers a dream.', 'Un retrato de las dos.'])
  assert.doesNotMatch(shortCast(family,[familyLines[0],change,familyLines[2]]),/Repeated Identity/,change)
for(const variant of [family[2].replace('ginger','black'), 'The girl smiles.', 'Identity: a child. The girl smiles.',
  'Identity: clipped', designCard+family[2], 'Visible: a boy. The boy runs.', 'Identity: a girl. The girl smiles.',
  designCard+'The photo hangs on the wall.', designCard+'The mirror reflects a smile.', designCard+'The father waves.'])
  assert.doesNotMatch(shortCast([family[0],family[1],variant],familyLines),/Repeated Identity/,variant)
for (const own of ['two children with brown hair', 'the twins with red hair', 'the girl and boy with gray eyes', 'a visitor'])
  assert.doesNotMatch(shortCast(family.map(x=>x.replace(designCard,'Identity: '+own+'. ')),familyLines),/Repeated Identity/,own)
console.log('Identity cards: isolated reverse angles and inserts, first-frame and text-only, three looks, guarded edits and conflicts')

// An automatic close-up can accidentally reuse the first actor and card.
// The independent audit must see that conflict even if repair is disabled.
const otherCard='Identity: a boy with curly black hair, a red shirt and blue shoes. '
const returningLines=[
  ['The girl waits.', 'The boy arrives.', 'The boy smiles.'],
  ['A menina espera.', 'O menino chega.', 'O menino sorri.'],
  ['La niña espera.', 'El niño llega.', 'El niño sonríe.'],
]
function returnPrompt(scenes,lines,overrides={}) {
  const input=single('on','kling/v4/text-to-video',{...base,multi_prompt:scenes.map(prompt=>({prompt,duration:5}))}).entrada
  const config={...options,falas:lines,plannerShots:policy(lines.join(' '),lines.join(' '),false,[])}
  const result=stage(input.prompt,{...config,...overrides})
  assert.deepEqual(result.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm),input.prompt.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm))
  return result
}
for (const look of ['photoreal','animated3d','anime']) for (const lines of returningLines) for (const prior of [otherCard,'']) {
  const shots=[family[0],prior+'The boy arrives.',family[2]]
  const corrected=[...shots.slice(0,2),prior+'The boy smiles.']
  const result=returnPrompt(shots,lines,{look})
  assert.equal(result,returnPrompt(corrected,lines,{look}))
  assert.doesNotMatch(result.split('\n')[0],/red shirt|yellow jacket|gray backpack/)
  assert.match(result.split('\n').at(-1),/The boy smiles\./)
  assert.doesNotMatch(result.split('\n').at(-1),/ginger|yellow jacket/)
  assert.equal(audit(result,lines).checked,3)
  assert.equal(audit(result,lines).mismatched,0)
  const control=returnPrompt(shots,lines,{look,plannerShots:undefined})
  assert.equal(audit(control,lines).checked,3)
  assert.equal(audit(control,lines).actor,1)
}
const copied=[family[0],otherCard+'The boy arrives.',family[2]]
const leads=returningLines[0]
for (const protectedOptions of [{manualShots:true},{manualShots:undefined},{preserveEditorMotion:true},
  {noVisualReference:false},{modos:{identidade:'off'}},{modos:{fiel:'off'}},{modos:{continuidade:'off'}},
  {plannerShots:policy(leads.join(' '),'The girl smiles.',false,[])}]) {
  assert.match(returnPrompt(copied,leads,protectedOptions).split('\n').at(-1),/The girl smiles\./)
}
assert.match(short(copied,leads,{plannerShots:policy(leads.join(' '),null,false,[])}).split('\n').at(-1),/The girl smiles\./)
for (const last of ['He smiles.', 'The man smiles.', 'The boy waits.', 'A boy smiles.', 'The boy smiles at the station.']) {
  assert.match(returnPrompt(copied,[leads[0],leads[1],last]).split('\n').at(-1),/The girl smiles\./)
}
assert.match(returnPrompt(copied,leads.map(line=>line.slice(0,-1))).split('\n').at(-1),/The girl smiles\./)
const swappedBack=[copied[1],copied[0],otherCard+'The boy smiles.']
const switched=returnPrompt(swappedBack,['The boy arrives.','The girl waits.','The girl smiles.'])
assert.match(switched.split('\n').at(-1),/ginger hair.*The girl smiles\./)
assert.doesNotMatch(switched.split('\n')[0],/red shirt|yellow jacket|gray backpack/)
for (const last of [family[2].replace('ginger','black'),family[2].replace('hair','hair and a boy'),
  family[2].replace('hair','hair and Nina'), family[2]+' A mirror shines.', 'The girl smiles.']) {
  assert.match(returnPrompt([...copied.slice(0,2),last],leads).split('\n').at(-1),/The girl smiles\./)
}
console.log('18 returning-actor repairs, 18 audit controls and protected card, script, photo and motion cases')
