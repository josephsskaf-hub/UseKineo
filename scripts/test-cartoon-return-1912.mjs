// Real provider adapters, invented scenes and inert image URLs. No network.
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const load=createOfflineLoader({globals:{AbortController,setTimeout,clearTimeout}})
const {cartoonShotPolicy:policy}=load('lib/cinematic/cartoonShotContinuity.ts')
const {photoContinuity:memory}=load('lib/cinematic/visualMemory.ts')
const {geminiDoGratis0212:single,geminiDoKling4:named}=load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarOmni15Nota95_0812:direct}=load('lib/cinematic/omni15Nota95_0812.ts')

const open='The fox opens the box.', cut='Only the key glitters.', close='The fox closes the box.'
const wrong='The wolf closes the box.', voice=[open,cut,close], shots=[open,cut,wrong]
const images=['https://example.invalid/fox.jpg','https://example.invalid/wolf.jpg']
const roles=['Lumi','Nori']
const brief=voice.join(' ')
let cases=0
function run({scenes=shots,lines=voice,idea=brief,original,options={},refs,house=false}={}) {
  const args={duration:15,resolution:'720p',aspect_ratio:'9:16',multi_prompt:scenes.map(prompt=>({duration:5,prompt}))}
  const packet=refs ? named({...args,image_urls:refs.map(i=>images[i])},refs.map(i=>roles[i]),{referenciaNatural:true,tipos:refs.map(()=>'animal')})
    : single('on','kling/v4/image-to-video',{...args,start_image_url:images[0]}).entrada
  const out=direct(packet.prompt,{casaExata:house,look:'animated3d',falas:lines,plannerShots:policy(idea,original,false,[]),...options})
  const timing=s=>s.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm)
  assert.deepEqual(timing(out),timing(packet.prompt))
  assert.ok(out.length<=20000)
  if(refs) {
    assert.deepEqual([...packet.image_urls],refs.map(i=>images[i]))
    assert.ok(out.startsWith(packet.prompt.split('\n')[0]))
    for(const [index,id] of refs.entries()) assert.ok(out.split('\n')[0].includes((index ? 'second' : 'first')+' reference image shows '+roles[id]))
    if(refs.length>1) assert.match(out.split('\n')[0],/Never assign identity by screen position/)
  }
  cases++
  return out.split('\n')
}
for (const house of [false,true]) {
  for (const idea of ['A fox.',brief]) {
    const result=run({house,idea})
    assert.match(result[3],/The fox closes the box\./)
    assert.doesNotMatch(result[3],/wolf/i)
    assert.doesNotMatch(result[2],/\b(?:fox|wolf)\b/i)
    assert.match(result[2],/Object-only insert/)
    assert.match(result[0],/fox in shot 3\b/)
  }
  for(const refs of [[0],[0,1],[1,0]]) assert.match(run({refs,house,idea:'A fox.'})[3],/The wolf closes/)
}
for(const lines of [
  ['A raposa abre a caixa.','Apenas a chave.','A raposa fecha a caixa.'],
  ['El zorro abre la caja.','Solo la llave.','El zorro cierra la caja.'],
  [open,'The fox lifts the key.',close],
]) {
  const middle=lines[1].includes('lifts') ? lines[1] : 'Only the key.'
  const result=run({lines,idea:lines.join(' '),scenes:[open,middle,'3D animated film. Close-up. '+wrong+' Mouth closed, no speaking.']})
  assert.match(result[3],/Close-up\. The fox closes the box\. Mouth closed, no speaking\./)
  assert.doesNotMatch(result[2],/\bwolf\b/i)
}
const inGarden=[open,cut,'A raposa fecha a caixa no jardim.']
assert.match(run({lines:inGarden,idea:inGarden.join(' '),scenes:[open,cut,'In the garden, the wolf closes the box.']})[3],/In the garden, the fox closes/)
// The cutaway can also cause the planner to replay the opening action.
const replay=[open,cut,open]
for (const house of [false,true]) {
  const result=run({scenes:replay,house})
  assert.ok(result[1].includes(open))
  assert.ok(result[2].includes(cut))
  assert.match(result[2],/Object-only insert/)
  assert.ok(result[3].includes(close) && !result[3].includes(open),result[3])
}
const pt=['A raposa abre a caixa.','Apenas a chave.','A raposa fecha a caixa.']
assert.match(run({scenes:[open,'Only the key.','3D animated film. Close-up. '+open+' Mouth closed, no speaking.'],
  lines:pt,idea:pt.join(' ')})[3],/Close-up\. The fox closes the box\. Mouth closed, no speaking\./)
for (const test of [
  {scenes:[open,'Only the ball glitters.',open]}, {scenes:[open,'Only the key falls.',open]},
  {scenes:[open,'The wolf arrives.',open]}, {scenes:[close,cut,open]},
  {lines:inGarden,idea:inGarden.join(' ')}, {lines:[open,cut,'The fox never closes the box.']},
  {lines:[open,cut,'The fox closes the chest.']}, {original:replay.join(' ')}, {refs:[0]}, {refs:[0,1]},
  {options:{manualShots:true}}, {options:{modos:{identidade:'off'}}}, {options:{modos:{continuidade:'off'}}},
  {options:{plannerShots:policy(brief,null,true,[])}}, {options:{look:'photoreal'}},
]) assert.ok(run({scenes:replay,...test})[3].includes(open),JSON.stringify(test))
for (const test of [
  {idea:'The fox turns into a wolf.'},{idea:'A fox and a wolf.'},{original:'The wolf is the hero.'},
  {lines:shots},{lines:[open,cut,'Someone closes the box.']},{lines:[open,cut,'The fox does not close the box.']},
  {lines:[open,cut,'The fox opens the box.']},{lines:[open,'Only the ball glitters.',close]},
  {scenes:[open,'A wolf arrives.',wrong]},{scenes:[open,'Only the ball glitters.',wrong]},
  {scenes:[open,'Only the key falls.',wrong]},{scenes:[wrong,cut,wrong]},
  {scenes:[open,cut,'The wolf closes the box in the park.'],lines:inGarden,idea:inGarden.join(' ')},
  {options:{manualShots:true}},{options:{modos:{identidade:'off'}}},{options:{modos:{continuidade:'off'}}},
  {options:{look:'photoreal'}},{options:{plannerShots:policy(brief,null,true,[])}},
  {options:{plannerShots:policy(brief,null,false,[{prompt:wrong}])}},
]) assert.match(run(test)[3],/The wolf closes/,JSON.stringify(test))

const card='Identity: Pip, a small fox with a white tail. '
const shown=[card+open,cut,card+close]
const cards=run({scenes:[card+open,cut,card+wrong]})
assert.ok(cards[3].includes(card+close))
assert.match(cards[0],/fox in shot 3/)
assert.match(run({scenes:[card+open,cut,card.replace('Pip','Luz')+wrong]})[3],/The wolf closes/)
assert.match(run({scenes:[card+open,cut,card.replace('fox','wolf')+wrong]})[3],/The wolf closes/)
assert.match(run({scenes:[wrong,cut,close]})[1],/The wolf closes/)
assert.match(run({idea:shots.join(' '),lines:shots})[3],/The wolf closes/)
assert.match(memory(shown,0,''),/fox in shot 3\b/)
assert.doesNotMatch(memory(shown,0,''),/Pip|white tail/)
assert.doesNotMatch(memory([open,card+cut,close],0,''),/shot 2|shots 2/)
for (const last of [card.replace('Pip','Luz')+close,card+'Two foxes watch.',card+'A portrait of the fox.',card+'The fox transforms.'])
  assert.doesNotMatch(memory([shown[0],cut,last],0,''),/fox in shot/)
console.log(cases+' synthetic 15s scenarios and identity-card checks passed')
