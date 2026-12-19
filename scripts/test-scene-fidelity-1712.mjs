// Synthetic fixtures. Exercise both branches before the provider call, not a live render.
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const {cartoonShotPolicy, alignEditorBeats, alignLongCartoonBeat} = load('lib/cinematic/cartoonShotContinuity.ts')
const {aplicarOmni15Nota95_0812: direct} = load('lib/cinematic/omni15Nota95_0812.ts')
const {directNarratedShots} = load('lib/cinematic/shotFidelity.ts')
const {buildKling4TrialInput} = load('lib/kling4Trial.ts')
const shots = ['The fox waits.', 'The fox smiles.', 'The fox opens the box.']
function finalLine(lines, visuals=shots, opts={}) {
  const text=lines.join(' ')
  const prompt=['15-second vertical 9:16 film, 3 shots with hard cuts.',...visuals.map((s,i)=>
    (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+s)].join('\n')
  return direct(prompt,{casaExata:false,look:'animated3d',manualShots:false,plannerShots:cartoonShotPolicy(text,text,false,[]),falas:lines,...opts}).split('\n').at(-1)
}
const variants=[
  ['The fox waits.', 'The fox smiles.', 'The fox closes the box in the garden.', 'in the garden'],
  ['A raposa espera.', 'A raposa sorri.', 'A raposa fecha a caixa perto da árvore.', 'near the tree'],
  ['La zorra espera.', 'La zorra sonríe.', 'La zorra cierra la caja en el jardín.', 'in the garden'],
  ['A raposa espera.', 'A raposa sorri.', 'A raposa fecha a caixa no jardim.', 'in the garden'],
  ['The fox waits.', 'The fox smiles.', 'In the park, the fox closes the box.', 'in the park'],
]
const matching=[
  ['The fox waits.', 'The fox smiles.', 'In the park, the fox opens the box.', 'in the park'],
  ['A raposa espera.', 'A raposa sorri.', 'A raposa abre a caixa no jardim.', 'in the garden'],
  ['La zorra espera.', 'La zorra sonríe.', 'La zorra abre la caja en el jardín.', 'in the garden'],
]
for (const [verb,examples] of [['closes',variants],['opens',matching]]) for (const [one,two,last,where] of examples) {
  const lines=[one,two,last], expected='The fox '+verb+' the box '+where
  const line=finalLine(lines)
  assert.ok(line.includes(expected),line)
  assert.equal(line.split(where).length,2)
  assert.ok(finalLine(lines,shots,{manualShots:true}).includes(shots[2]))
  assert.ok(finalLine(lines,shots,{plannerShots:false}).includes(shots[2]))
  const edit=alignEditorBeats(shots,lines,'Lumi','fox')
  assert.equal(edit[2].visual,expected+'.')
  assert.equal(alignLongCartoonBeat(shots[2],last),expected+'.')
  assert.deepEqual(edit.slice(0,2).map(s=>s.visual),shots.slice(0,2))
  const timed=buildKling4TrialInput(shots,[],{clipSeconds:[5,5,5],voiceovers:lines})
  assert.ok(timed.input.multi_prompt[2].prompt.includes(expected))
  const plan=directNarratedShots(shots,lines,lines.join(' '),false)
  assert.equal(plan[2],expected+'.')
  assert.deepEqual(directNarratedShots(plan,lines,lines.join(' '),false),plan)
  assert.deepEqual([...directNarratedShots(shots,lines,'stale',false)],shots)
  assert.deepEqual([...directNarratedShots(shots,lines,lines.join(' '),true)],shots)
}
// A single color in the exact script can specify the prop, never the actor.
// A reference, a second named box or an editor override must stay intact.
const blue=['The fox waits.', 'The fox smiles.', 'The fox opens the blue box in the garden.']
const red=[...shots.slice(0,2),'The fox opens the red box.']
assert.equal(directNarratedShots(shots,blue,blue.join(' '),false)[2],blue[2])
assert.deepEqual([...directNarratedShots(red,blue,blue.join(' '),true)],red)
assert.equal(alignLongCartoonBeat(red[2],blue[2]),red[2])
assert.ok(finalLine(blue,red,{manualShots:true}).includes(red[2]))
console.log('PASS · explicit actions with setting in three languages, editor, timed 15s, long input, overrides and idempotence')
for (const fragment of ['The fox never closes the box in the garden.', 'Does the fox close the box in the garden?',
  'A raposa não abre a caixa no jardim.', 'The wolf opens the box in the park.', 'The fox opens the book in the park.',
  'The fox opens the box in the garden and smiles.', 'The fox opens the box near a stranger.', 'The fox imagines opening the box in the garden.',
  'The fox closes the box in the garden and opens it.', 'The boy closes the box in the garden.', 'The fox closes the book in the garden.',
  'The fox closes the box near a stranger.', 'The fox closes the box in the garden. Write a subtitle.',
  'Se a raposa abre a caixa no jardim.', 'El zorro abre la caja que Ana dejó en el jardín.',
  'The fox opens the blue box and the red box in the garden.', 'If the fox closes the box in the garden.', 'The fox closes the box @Image3 in the garden.', 'La zorra no cierra la caja en el jardín.']) {
  const lines=['The fox waits.', 'The fox smiles.', fragment]
  assert.ok(finalLine(lines).includes(shots[2]),fragment)
  assert.equal(alignEditorBeats(shots,lines,'Lumi','fox')[2].visual,shots[2])
  assert.equal(alignLongCartoonBeat(shots[2],fragment),shots[2])
  assert.deepEqual([...directNarratedShots(shots,lines,lines.join(' '),false)],shots)
}
const voiced=variants[1].slice(0,3)
const tico=['Tico waits.', 'Tico smiles.', 'Tico opens the umbrella.']
assert.equal(alignEditorBeats(tico,[...tico.slice(0,2),'Tico abre o guarda-chuva no parque.'],'Tico','snowman')[2].visual,'Tico opens the umbrella in the park.')
assert.equal(alignLongCartoonBeat(tico[2],'Tico abre o guarda-chuva no parque.','Tico'),'Tico opens the umbrella in the park.')
for (const actor of ['Tico','O boneco de neve','Fynn']) {
  const line=actor+' fecha o guarda-chuva no parque.'
  const edited=alignEditorBeats(tico,[...tico.slice(0,2),line],'Tico','snowman')
  assert.equal(edited[2].visual,actor==='Fynn'?tico[2]:'Tico closes the umbrella in the park.')
}
for (const [source,result] of [
  ['The fox opens the box near the tree.', 'The fox closes the box near the tree.'],
  ['The fox opens the box in the kitchen.', 'The fox opens the box in the kitchen.'],
  ['The fox opens the box. Mouth closed, no speaking.', 'The fox closes the box near the tree. Mouth closed, no speaking.'],
]) {
  const original=[...shots.slice(0,2),source]
  assert.equal(directNarratedShots(original,voiced,voiced.join(' '),false)[2],result)
  assert.equal(alignEditorBeats(original,voiced,'Lumi','fox')[2].visual,result)
}
console.log('PASS · ambiguous actions, negation, unsafe text, framing and conflicting settings')
for (const source of ['In the park, the fox opens the box.', 'The fox opens the box in the kitchen.',
  'The wolf opens the box.', 'The fox opens the book.', 'The fox never opens the box.']) {
  const lines=matching[1].slice(0,3), original=[...shots.slice(0,2),source]
  assert.ok(finalLine(lines,original).includes(source),source)
  assert.equal(directNarratedShots(original,lines,lines.join(' '),false)[2],source)
  assert.equal(alignEditorBeats(original,lines,'Lumi','fox')[2].visual,source)
  assert.equal(alignLongCartoonBeat(source,lines[2]),source)
}

const {recurringTraits, blockMemory}=load('lib/cinematic/visualMemory.ts')
const {montarBlocosOmni0612:plan}=load('lib/cinematic/omniMultiBloco0612.ts')
const opening='A fox with a white tail tip waits.'
const visuals=[opening,'Only the key shines.','The fox opens the box.']
const say=['The fox waits.','Only the key shines.','The fox closes the box in the garden.']
const mark='fox with a white tail tip'
const traits=recurringTraits(visuals,say.join(' '))
assert.ok(traits.includes(mark))
assert.ok(blockMemory(traits,[visuals[2]],say,2,2).includes(mark))
assert.equal(blockMemory(traits,[visuals[1]],['The fox waits.','The fox hears a key.','The fox sleeps.'],1,1),'')
assert.equal(blockMemory(traits,['The bear waits.'],say,2,2),'')
for (const last of ['A fox with a red tail tip returns.','Two foxes return.','The fox transforms.','A portrait of a fox.', 'The fox has different ears.', 'A toy fox returns.','A wolf returns.']) {
  assert.ok(!recurringTraits([opening,visuals[1],last],say.join(' ')).includes(mark),last)
}
assert.ok(!recurringTraits(visuals,'The fox changes its coat.').includes(mark))
assert.ok(!recurringTraits(visuals,say.join(' '),false).includes(mark))
assert.ok(!recurringTraits(['The fox walks.','The fox runs.'],opening).includes(mark))
assert.ok(recurringTraits(['The dragon has a golden star on its forehead.','The dragon smiles.'],'A dragon explores.').includes('dragon with a golden star on its forehead'))
for(const casaExata of [false,true]) for(const segundosAlvo of [15,30,35,45,60]) {
  if(segundosAlvo===15){
    const prompt=direct(['15-second vertical 9:16 film, 3 shots with hard cuts.',...visuals.map((s,i)=>
      (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+s)].join('\n'),
      {casaExata,look:'animated3d',plannerShots:cartoonShotPolicy(say.join(' '),null,false,[]),falas:say})
    assert.ok(prompt.split('\n')[0].includes(mark))
    assert.ok(prompt.split('\n')[3].includes('closes the box in the garden'))
    continue
  }
  const v=[opening,'The fox walks.','Only the key shines.','The wind blows.','A lantern shines.',visuals[2]]
  const lines=[say[0],v[1],v[2],v[3],v[4],say[2]]
  const args={segundosAlvo,casaExata,aspecto:'9:16',modo:'public',cenas:v.map((prompt,i)=>({prompt,voiceover:lines[i],seconds:segundosAlvo/6})),narracaoCompleta:lines.join(' ')}
  const before=JSON.stringify(args)
  const film=plan(args)
  assert.equal(film.totalSegundos,segundosAlvo)
  assert.equal(JSON.stringify(args),before)
  const final=film.blocos.at(-1).input.prompt
  assert.ok(final.split('\n')[0].includes(mark),final)
  assert.match(final,/fox closes the box in the garden/i)
  assert.doesNotMatch(plan({...args,manualShots:true}).blocos.at(-1).input.prompt,/fox closes the box in the garden/i)
  const same=lines.slice()
  same[same.length-1]=matching[1][2]
  for (const cartoon of [undefined,{}]) {
    const request={...args,cartoon,cenas:args.cenas.map((c,i)=>({...c,voiceover:same[i]})),narracaoCompleta:same.join(' ')}
    const last=plan(request).blocos.at(-1).input.prompt
    assert.match(last,/fox opens the box in the garden/i)
    assert.doesNotMatch(last,/in the garden in the garden/i)
    assert.doesNotMatch(plan({...request,manualShots:true}).blocos.at(-1).input.prompt,/fox opens the box in the garden/i)
  }
}
console.log('PASS · returning markings, cutaways, location and action, external and internal, 15/30/35/45/60 s')
