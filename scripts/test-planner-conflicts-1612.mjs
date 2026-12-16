// Offline. Use invented scenes only. Check the final prompt as well as the
// rules that must never override a storyboard, literal script or first frame.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load=createOfflineLoader({globals:{ AbortController, setTimeout, clearTimeout }})
const {parseUserScript}=load('lib/scriptParser.ts')
const {cartoonShotPolicy,matchPlannerFact}=load('lib/cinematic/cartoonShotContinuity.ts')
const {geminiDoGratis0212}=load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarOmni15Nota95_0812:direct}=load('lib/cinematic/omni15Nota95_0812.ts')
const {captionWordsForNarrated15:captions}=load('lib/cinematic/speechContract.ts')
let passed=0
function shot(id,look,speech,proposed,ok,brief=speech,explicit=false,modos)  {
 const lines=['Morning light.',speech,'The sun sets.']
 const shots=['A wide shot of a path.',proposed,'The camera pulls back.']
 const source=geminiDoGratis0212('on','kling/v4/image-to-video',{resolution:'720p',aspect_ratio:'9:16',duration:15,start_image_url:'https://example.invalid/path.jpg',multi_prompt:shots.map(prompt=>({prompt,duration:5}))}).entrada
 const policy=cartoonShotPolicy(brief,undefined,explicit,[])
 const result=direct(source.prompt,{casaExata:false,look,modos,plannerShots:policy,falas:lines})
 const phrase=result.split('\n').find(line=>line.includes('(shot 2, hard cut)'))??''
 assert.ok(phrase.length>0)
 assert.ok(ok(phrase,result),id+' '+phrase)
 passed++
}
shot('g1-duo','animated3d','A cat and a fox cross the bridge.','Two cats cross the bridge.',s=>!/two cats/i.test(s)&&/fox/i.test(s))
shot('g2-insert','animated3d','Only a golden key.','A hand holds the golden key on the table.',s=>!/a hand holds/i.test(s)&&/key/i.test(s))
shot('g3-exchange','realistic','Ana gives the key to Bruno.','Bruno gives the key to Ana.',s=>!s.includes('Bruno gives')&&s.includes('Ana gives the key to Bruno.'))
shot('g4-period','realistic','Time jump to 1920. The car changes.','A 1920s car appears in the street.',(s,r)=>s.includes('1920s car')&&!r.includes('Set every shot in'),'A modern car travels back in time to the 1920s.')
shot('g5-edits','anime','The mage replaces the knight.','The mage appears at the door.',s=>s.includes('The mage appears at the door.'),'Replace the knight with a mage.',true)
const speak=parseUserScript('Hook: [Pexels: Low-angle shot of the runner.] ¡Corre!\nStory: [Pexels: A path.] Sigue el camino.\nFinal: [Pexels: A house.] Ya llegamos.')
assert.equal(speak.narration,'¡Corre! Sigue el camino. Ya llegamos.')
passed++
shot('g7-place','animated3d','A porta azul fica no chão do jardim.','A blue door in the tree trunk.',s=>s.includes('door in the ground')&&!s.includes('tree trunk'))
const proposed=['Parque','do','Jão'].map((word,i)=>({start:i*0.2,end:i*0.2+0.2,word}))
const clean=captions(proposed,'Parque do João.',1.3)
assert.ok(!clean || clean[2].word==='João.')
passed++
const pair='A cat and a fox cross the bridge.'
const pairShot='Two cats cross the bridge.'
const prop='Only a golden key.'
const held='A hand holds the golden key on the table.'
const give='Ana gives the key to Bruno.'
const reversed='Bruno gives the key to Ana.'
for (const mode of ['identidade','continuidade','fiel']) {
  shot('switch off '+mode,'animated3d',pair,pairShot,s=>s.includes(pairShot),pair,false,{[mode]:'off'})
}
shot('literal','animated3d',pair,pairShot,s=>s.includes(pairShot),pair,true)
shot('translation','animated3d','Um gato e uma raposa atravessam a ponte.',pairShot,
  s=>s.includes('The cat and the fox cross the bridge.'),pair)
shot('translation ES','realistic','Ana entrega la llave a Bruno.',reversed,
  s=>s.includes('Ana gives the key to Bruno.'),give)
shot('accented PT','animated3d','Ana dá a chave para Bruno.',reversed,
  s=>s.includes(give)&&!s.includes(reversed),'Ana entrega a chave a Bruno.')
function preserve(brief, line, visual, {original, plan=[], literal=false, first=false, lines=[line]}={}) {
  const policy=cartoonShotPolicy(brief,original,literal,plan)
  const shots=[visual]
  matchPlannerFact(shots,lines,policy,first)
  assert.deepEqual(shots,[visual],brief+' / '+visual)
  passed++
}
// Exceptions suggested independently during review.
preserve('A raposa enfeitiçada vira gato.','Disfarce perfeito!','Two cats walking side by side on a bridge.')
preserve('Un lobo disfrazado de oveja.','Dos ovejas cruzan el puente.','Two sheep cross the bridge.')
preserve('Uma mão rouba a chave.','Só a chave dourada.','Close-up of a brass key as a gloved hand snatches it.')
preserve('La mano de un maniquí sostiene la llave.','Solo la llave.',held)
preserve('Ana recusa. Bruno devolve a chave.','Ana entrega a chave a Bruno.',reversed)
preserve(give,give,'Bruno hands the silver key to Ana in a sepia flashback.')
for (const [brief, visual] of [[pair,pairShot],[give,reversed],[prop,held]]) {
  preserve(brief,brief,visual,{original:'Another story.'})
  preserve(brief,brief,visual,{plan:[{visual}]})
  preserve(brief,brief,visual,{literal:true})
  preserve(brief,brief,visual,{first:true})
  preserve(brief,brief,visual,{lines:[brief,brief]})
  preserve(brief,'Not that.',visual)
  preserve(brief,brief,visual+' Later they return.')
  const a=[visual,visual]
  matchPlannerFact(a,[brief,brief],cartoonShotPolicy(brief,brief,false,[]),false)
  assert.deepEqual(a,[visual,visual])
  passed++
}
preserve(pair,pair,'Two cats run together.')
preserve(pair,pair,'Two dogs cross the bridge.')
preserve(prop,prop,'A hand holds a key on the table.')
preserve(give,give,'Bruno gives the book to Ana.')
preserve('Ana dá a chave para Bruno.', 'Ana não dá a chave para Bruno.', reversed)
preserve('Ana dá a chave para Bruno.', 'Ana dá a chave para Bruno.', reversed, {literal:true})
preserve(give,give,'Bruno gives the key to Ava.')
preserve('She gives the key to Ada.','She gives the key to Ada.','Ada gives the key to She.')
preserve('A cat and a fox cross the bridge? ',pair,pairShot)
preserve(pair,pair,'Two cats cross the bridge. Two cats cross the bridge.')
console.log(passed+' offline planner checks passed')
