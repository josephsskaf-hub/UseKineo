// Synthetic. Real builders, inert provider transport, no photos or account data.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({globals:{AbortController,setTimeout,clearTimeout}})
const {geminiDoGratis0212:single,geminiDoKling4:named}=load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarOmni15Nota95_0812:stage}=load('lib/cinematic/omni15Nota95_0812.ts')
const {montarBlocosOmni0612:plan}=load('lib/cinematic/omniMultiBloco0612.ts')
const {photoContinuity,propMemory}=load('lib/cinematic/visualMemory.ts')
const images=['https://example.invalid/a.jpg','https://example.invalid/b.jpg']
const voice=['Um amigo espera.', 'A chave gira.', 'Ele volta.']
const shots=['The fox wearing a red coat waits.', 'Close-up of a silver key.', 'The fox wearing a red coat smiles.']
const multi_prompt=shots.map(prompt=>({duration:5,prompt}))
const base={multi_prompt,duration:15,resolution:'720p',aspect_ratio:'9:16'}
const start=single('on','kling/v4/image-to-video',{...base,start_image_url:images[0]}).entrada
const text=single('on','kling/v4/text-to-video',base).entrada
const names=['Lumi','Tico']
const two=named({...base,image_urls:images},names,{referenciaNatural:true,tipos:['animal','criatura']})
const one=named({...base,image_urls:images.slice(0,1)},names,{referenciaNatural:true,tipos:['animal']})
const times=p=>p.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm)
let short=0,long=0
for (const casaExata of [false,true]) for (const look of ['animated3d','anime','illustration','photoreal']) {
 const ctx={casaExata,look,falas:voice}
 for (const request of [start,one,two,text]) {
  const result=stage(request.prompt,ctx)
  const header=result.split('\n')[0]
  assert.deepEqual(times(result),times(request.prompt))
  assert.ok(result.length<=20000)
  assert.doesNotMatch(result.split('\n')[2],/\bfox\b|red coat|Lumi|Tico/)
  if(request===start)assert.match(header,/fox in shot 3\b/)
  if(request===two)assert.match(header,/each photo paired with its own subject/)
  if(request===one)assert.match(header,/photo for its subject only/)
  if(request===text)assert.doesNotMatch(header,/photo|opening image/)
  else assert.doesNotMatch(header,/red coat|GENDER LOCK/)
  for(const control of [{manualShots:true},{modos:{identidade:'off'}},{modos:{continuidade:'off'}}])
   assert.doesNotMatch(stage(request.prompt,{...ctx,...control}),/fox in shot 3|photo paired|photo for its subject/)
  short++
 }
}
assert.equal(start.image_url,images[0])
assert.deepEqual([...two.image_urls],images)
assert.equal(photoContinuity([],1,''),'')
assert.deepEqual([...propMemory(['red coat','fox wearing red coat','silver key','white wolf'])],['silver key'])
for(const next of ['Nina the fox waits.', 'A second fox appears.', 'The fox transforms into a bird.', 'No fox here.', 'A photo of a fox.', 'The fox removes the coat.', 'Two foxes play with a fox.']) {
 const s=photoContinuity(['Milo the fox waits.',shots[1],next],0,'')
 assert.doesNotMatch(s,/fox in shot|Milo|Nina/)
}
const bad=start.prompt.replace('5-10 s','7-10 s')
assert.equal(stage(bad,{casaExata:false,look:'animated3d',falas:voice}),bad)
const huge=start.prompt.replace('silver key','silver key'+' '.repeat(19900)+'x')
assert.doesNotMatch(stage(huge,{casaExata:false,look:'animated3d',falas:voice}),/fox in shot 3/)
for (const segundosAlvo of [30,35,45,60]) for (const casaExata of [false,true])
for (const aspecto of ['9:16','16:9']) for (const cartoon of [false,true]) {
 const args={segundosAlvo,casaExata,aspecto,modo:'public',...(cartoon?{cartoon:{}}:{}),narracaoCompleta:[...voice,...voice].join(' '),
  cenas:[...shots,...shots].map((prompt,i)=>({prompt,voiceover:voice[i%3],seconds:segundosAlvo/6})),
  referencias:images.map((url,i)=>({url,descricao:names[i],tipo:'animal'}))}
 const parts=plan(args).blocos
 assert.equal(parts.reduce((s,b)=>s+b.duration,0),segundosAlvo)
 for(const b of parts){
  assert.deepEqual([...b.input.image_urls],images)
  assert.equal(times(b.input.prompt).length,b.planosCurtos.length)
  assert.ok(b.input.prompt.length<=20000)
  assert.match(b.input.prompt,/each photo paired with its own subject/)
  if(cartoon){
   assert.ok(b.input.prompt.includes(b.cartoon.references))
   assert.doesNotMatch(b.input.prompt.replace(b.cartoon.references,''),/photo paired/)
  }
 }
 for(const change of [{manualShots:true},{narracaoCompleta:'Mudou completamente.'},{referencias:[]}]){
  for(const b of plan({...args,...change}).blocos) assert.doesNotMatch(b.input.prompt,/photo paired/)
 }
 long++
}
console.log('PASS photo continuity, short',short,'long',long,'plus exclusions and reference removal')
