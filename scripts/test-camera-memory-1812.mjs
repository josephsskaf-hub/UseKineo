// Offline contract tests. Exercise the real prompt builders, no model calls.
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { recurringTraits, memoryForShots, blockMemory } = load('lib/cinematic/visualMemory.ts')
const { actionFraming, cameraNotes, matchMovement } = load('lib/cinematic/actionFraming.ts')
const { montarBlocosOmni0612: plan } = load('lib/cinematic/omniMultiBloco0612.ts')
const { aplicarOmni15Nota95_0812: stage } = load('lib/cinematic/omni15Nota95_0812.ts')

const look = 'animated3d'
const spoken = 'Milo ouviu um barulho. Saiu para ver o jardim.'
const starts = [
  'A rabbit with a white tail tip wearing a blue jacket',
  'A rabbit with a white tail tip wears a blue jacket',
  'A rabbit wearing a blue jacket has a white tail tip',
  'A rabbit wears a blue jacket and has a white tail tip',
  'A rabbit has a white tail tip and wears a blue jacket',
  'A rabbit with a white tail tip, wearing a blue jacket',
  'A rabbit wearing a blue jacket, with a white tail tip',
]
const marking = 'rabbit with a white tail tip'
const coat = 'rabbit wearing blue jacket'
const pair = t => t.includes(marking) && t.includes(coat)
const sample = [starts[0]+'.','The rabbit waits.']
let positive = 0
for (const start of starts) for (const actor of ['rabbit','fox','bulldog','raccoon','otter','squirrel','kitten','wolf','puppy','dog']) {
  const visuals = [start.replace('rabbit',actor)+'.', 'The '+actor+' waits.']
  const traits = recurringTraits(visuals,spoken)
  assert.ok(traits.includes(marking.replace('rabbit',actor)), start+' mark')
  assert.ok(traits.includes(coat.replace('rabbit',actor)), start+' costume')
  assert.ok(!traits.join(' ').includes('Milo'))
  assert.equal(memoryForShots(traits,['The key glows.']), '')
  assert.equal(blockMemory(traits,['A key on a desk.'],['A '+actor+' is nearby.'],0,0), '')
  assert.equal(recurringTraits(visuals,spoken,false).length,0)
  positive++
}
const avoid = ['Another rabbit arrives.', 'The rabbit removes the jacket.', 'Two rabbits wait.',
  'Sem casaco.', 'She gives her coat away.', 'He swaps it.', 'A poster of the rabbit.',
  'She dreams of it.', 'Ele troca de roupa.', 'They are twins.', 'A second rabbit waits.',
  'A rabbit in a photograph.', 'A reflection of the rabbit.', 'O coelho tirou a jaqueta.',
  'Not a rabbit.', 'The coat is missing.', 'He trades it for a key.', 'She hands over her jacket.']
for (const extra of avoid) {
  const traits = recurringTraits([...sample,extra],spoken)
  assert.ok(!traits.includes(coat), extra+' '+traits.join())
}
assert.equal(recurringTraits(sample,'').length,0)
assert.ok(!recurringTraits([...sample,'The rabbit has a black tail tip.'], spoken).includes(marking))
assert.ok(!recurringTraits([...sample,'The rabbit wears a red jacket.'], spoken).includes(coat))
assert.ok(!recurringTraits(['A rabbit waits.',...sample],spoken).includes(coat))
assert.ok(!recurringTraits(['A rabbit with a white tail tip sees a fox wearing a blue jacket.', 'The rabbit waits.'], spoken).includes(coat))
assert.ok(!recurringTraits(['A rabbit wearing a blue jacket sees a fox with a white tail tip.', 'The rabbit waits.'], spoken).includes(marking))
assert.ok(!pair(recurringTraits(['A rabbit waits.','The rabbit waits.'],starts[0]+'.')))
assert.ok(!pair(recurringTraits(['A rabbit in a blue backpack has a white tail tip.',sample[1]],spoken)))
for (const visual of ['A rabbit wearing a blue jacket, a fox with a white tail tip.',
  'A rabbit with a white tail tip, a fox wearing a blue jacket.',
  'A rabbit in a blue backpack, with a white tail tip.',
  'A rabbit wearing a blue jacket, without a white tail tip.']) {
  assert.ok(!pair(recurringTraits([visual,sample[1]],spoken)),visual)
}
for (const action of ['pressing the red button','turning a key','inserting a metal key','picking up a coin','tapping a switch']) {
  assert.equal(actionFraming('The rabbit is '+action+'.'),'Close-up')
  assert.equal(actionFraming('The rabbit isn’t '+action+'.'),null)
}
assert.equal(actionFraming('The rabbit runs across the field.'),'Wide shot')
assert.equal(actionFraming('The rabbit turns a silver key.'),'Close-up')
assert.equal(actionFraming('The rabbit blinks.'),'Medium shot')
for (const prefix of ['POV.', 'Camera tracks left.', 'Medium shot.', '40mm.', 'Static.', 'Aerial.', 'Dolly in.', 'Plano fixo.', 'Handheld.', 'Over the shoulder.', 'Fixed lens.', 'Zoom.', 'Close-up.', 'Macro.', 'Drone.']) {
  assert.equal(actionFraming(prefix+' The rabbit turns a key.'),null,prefix)
}
for (const v of ['The rabbit does not turn the key.','The rabbit turns a key and smiles.',
  'The rabbit never smiles.', 'The rabbit dreams that it runs across a field.', 'The key glows.','<IMAGE_REF_1> smiles.']) assert.equal(actionFraming(v),null,v)
assert.equal(cameraNotes(['A door.', 'The rabbit smiles.']), 'Shot 2: medium shot.')
console.log('PASS combined owner cues',positive,'negative stories',avoid.length,'plus scoped owner, ambiguity, camera and authored controls')

const shots = [starts[0]+' smiles.', 'The rabbit turns the key.', 'The rabbit runs across the field.']
const moving = ['Medium shot, subject centered and clearly readable. The rabbit runs along the track.',
  'Wide shot. The rabbit sprints past the tree.', 'The rabbit rests.']
assert.match(matchMovement(moving,spoken),/match screen direction/)
assert.ok(matchMovement(moving,spoken,1,1))
assert.equal(matchMovement(moving,spoken,2,2),'')
assert.equal(matchMovement(moving,'Ele volta para a casa.'),'')
assert.equal(matchMovement([moving[0],'The bear runs along the track.'],spoken),'')
assert.equal(matchMovement([moving[0],'In the painting a rabbit runs along the track.'],spoken),'')
assert.equal(actionFraming('The rabbit turns toward the key.'),null)
assert.equal(actionFraming('Point-of-view. The rabbit smiles.'),null)
// Explicitly named characters seen separately are not interchangeable.
const dogs = [
  'Amora the bulldog with a white tail tip, wearing a blue jacket.',
  'Preta the bulldog runs along the track.',
  'Guilhermina the bulldog runs across the park.',
]
for (const next of [dogs[1], 'Preta, a small bulldog waits.', 'A bulldog called Preta waits.', 'A bulldog named Preta waits.']) {
  const details = recurringTraits([dogs[0],next,'A golden key glows.','The golden key falls.'],spoken)
  assert.ok(!details.some(t=>/bulldog|jacket|tail tip|Preta|Amora/i.test(t)),next)
  assert.ok(details.includes('golden key'))
}
assert.equal(matchMovement(dogs,spoken),'')
const solo = dogs.map(d=>d.replace(/Preta|Guilhermina/g,'Amora'))
assert.ok(matchMovement(solo,spoken))
assert.ok(recurringTraits(solo,spoken).includes('bulldog wearing blue jacket'))
assert.ok(recurringTraits([...solo,'Then the bulldog smiles.'],spoken).includes('bulldog with a white tail tip'))
assert.ok(!recurringTraits(solo,spoken).join(' ').includes('Amora'))
for (const [name,role] of [['Fynn','dragon'],['Tico','snowman'],['Lumi','fox'],['Nori','raccoon']]) {
  const traits=recurringTraits(solo.map(v=>v.replace('bulldog',role).replace('Amora',name).replace('white tail tip','white chest patch')),spoken)
  assert.ok(traits.includes(role+' with a white chest patch') && traits.includes(role+' wearing blue jacket'),name)
  assert.ok(!traits.join(' ').includes(name))
}
const voice = ['Milo encontra uma surpresa.', 'Ele gira a chave.', 'Ele corre pelo campo.']
function raw(vis, aspect) {
  return ['15-second '+aspect+' film, 3 shots with hard cuts.', ...vis.map((v,i) =>
    (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+v)].join('\n')
}
let matrix = 0
for (const casaExata of [false,true]) for (const aspecto of ['9:16','16:9']) for (const style of ['animated3d','anime','photoreal']) {
  const ctx = {casaExata,look:style,falas:voice}
  const movingCtx = {...ctx,falas:['Ele corre pela pista.', 'Ele passa pela árvore.', 'Ele descansa.']}
  assert.doesNotMatch(stage(raw(dogs,aspecto),movingCtx).split('\n')[0],/bulldog wearing blue jacket|bulldog with a white tail tip|match screen direction/)
  const motion = stage(raw(moving,aspecto),movingCtx)
  assert.match(motion,/match screen direction/)
  assert.ok(motion.includes(moving[0]))
  assert.doesNotMatch(stage(raw(moving,aspecto),{...movingCtx,manualShots:true}),/match screen direction/)
  const output = stage(raw(shots,aspecto),ctx).split('\n')
  assert.ok(pair(output[0]),output[0])
  assert.deepEqual(output.slice(1).map(line => line.split(': ')[1].split('. ')[0]), ['Medium shot','Close-up','Wide shot'])
  assert.ok(output.slice(1).every((line,i) => line.includes(shots[i]) && line.startsWith(i*5+'-'+(i*5+5)+' s')))
  assert.ok(!pair(stage(raw(shots,aspecto),{...ctx,manualShots:true}).split('\n')[0]))
  const anchored = raw(shots,aspecto).replace('film,','film. The provided image is the first frame of shot 1.')
  assert.ok(!pair(stage(anchored,ctx).split('\n')[0]))
  const pov = stage(raw(['POV. The rabbit smiles.',...shots.slice(1)],aspecto),ctx)
  assert.ok(pov.split('\n')[1].includes('cut): POV.'))
  matrix++
}
for (const segundosAlvo of [30,35,45,60]) for (const casaExata of [false,true]) for (const aspecto of ['9:16','16:9']) for (const cartoon of [true,false]) {
  const vis = [...shots,'The key rests on the grass.', 'The rabbit grasps a silver coin.', 'The rabbit smiles.']
  const lines = [...voice,'A chave fica na grama.', 'Ele segura a moeda.', 'Ele sorri.']
  const args = {segundosAlvo,casaExata,aspecto,modo:'public',...(cartoon?{cartoon:{}}:{}),narracaoCompleta:lines.join(' '),
    cenas:vis.map((prompt,i)=>({prompt,voiceover:lines[i],seconds:segundosAlvo/vis.length}))}
  const race = [moving[0],moving[1],moving[0],moving[1],moving[0],moving[1]]
  const raceLines = race.map((_,i) => i%2?'Ele passa pela árvore.':'Ele corre pela pista.')
  const timing = {...args, narracaoCompleta:raceLines.join(' '),
    cenas:race.map((prompt,i)=>({prompt,voiceover:raceLines[i],seconds:segundosAlvo/6}))}
  const team = {...timing,cenas:[...dogs,...dogs].map((prompt,i)=>({prompt,voiceover:raceLines[i],seconds:segundosAlvo/6}))}
  const teamBlocks = plan(team).blocos
  assert.ok(teamBlocks.some(b=>b.planosCurtos.some(p=>p.prompt.includes(dogs[0].slice(0,-1)))))
  for (const b of teamBlocks) {
    // A verbatim recap of Amora's last shot is allowed. A generic direction
    // applying her jacket, marking or movement to every bulldog isn't.
    const header = b.input.prompt.split('\n')[0]
    const directions = header.replace('CONTINUING IMMEDIATELY AFTER: '+dogs[0].slice(0,-1),'')
    assert.doesNotMatch(directions,/bulldog wearing blue jacket|bulldog with a white tail tip|match screen direction/)
    for (const p of b.planosCurtos) if (/Preta|Guilhermina/.test(p.prompt) && !p.prompt.includes('Amora')) {
      assert.doesNotMatch(p.prompt,/blue jacket|white tail tip/)
    }
  }
  assert.ok(plan(timing).blocos.at(-1).input.prompt.includes('match screen direction'))
  assert.ok(plan({...timing,manualShots:true}).blocos.every(b=>!b.input.prompt.includes('match screen direction')))
  const before = JSON.stringify(args)
  const {blocos} = plan(args)
  assert.equal(JSON.stringify(args),before)
  assert.equal(blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
  const headers = blocos.map(b=>b.input.prompt.split('\n')[0])
  assert.ok(pair(headers.at(-1)), segundosAlvo+' '+headers.at(-1))
  assert.ok(headers.some(h=>/Shot \d+: (?:medium shot|wide shot|close-up)\./.test(h)), segundosAlvo+' '+blocos[0].planosCurtos[0].prompt)
  for (const b of blocos) {
    assert.ok(b.input.prompt.length<=20000)
    assert.ok(b.planosCurtos.every(p=>Array.from(p.prompt).length<=512))
    for (const [,shot,frame] of b.input.prompt.split('\n')[0].matchAll(/Shot (\d+): (wide shot|medium shot|close-up)\./g)) {
      assert.equal(actionFraming(b.planosCurtos[Number(shot)-1].prompt)?.toLowerCase(),frame)
    }
  }
  for(const control of [{manualShots:true},{referencias:[{url:'https://example.invalid/anchor.jpg',nome:'Milo'}]},
    {narracaoCompleta:'Este é outro roteiro inteiro.'}]) {
    const b = plan({...args,...control}).blocos
    for(const part of b) {
      const h=part.input.prompt.split('\n')[0]
      assert.ok(!pair(h))
      assert.doesNotMatch(h,/Shot \d+: (?:medium shot|wide shot|close-up)\./)
    }
  }
  matrix++
}
console.log('PASS real short and long prompt builders, both account modes and aspect ratios, durations 15/30/35/45/60, primary cases',matrix)
