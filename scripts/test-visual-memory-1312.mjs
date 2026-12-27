// Offline: use real 15s and multi-block builders with synthetic narration.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { recurringTraits, memoryForShots } = load('lib/cinematic/visualMemory.ts')
const { montarBlocosOmni0612: plan } = load('lib/cinematic/omniMultiBloco0612.ts')
const { aplicarOmni15Nota95_0812: stage, falaSemRotuloLigada0812 } = load('lib/cinematic/omni15Nota95_0812.ts')
const looks = ['photoreal','anime','animated3d']
// Time is not a second actor. Test both the narrative and shot descriptions.
const foxShots = ['A red fox waits at the station.', 'The fox lifts its head.']
const elapsed = [
  'A red fox waits for a second.', 'Wait a second!', 'For a second I froze.',
  'For one second, she stood still.', 'The fox pauses for a second and listens.',
  'FOR A SECOND', 'The fox waited a second. It blinked for a second.',
  'The fox rests for two seconds.', 'A raposa espera um segundo.',
]
const ordinalOrChange = [
  'A second fox arrives.', 'The fox waits for a second fox.', 'For a second, smaller fox.',
  'For a second chance.', 'Wait a second. A second fox enters.',
  'The fox looks for a second-hand coat.', 'The fox turns blue for a second.',
  'A second, much smaller fox waits.', 'The fox waits for a second red fox.',
  'Another fox leaves for a second.', 'For a second the fox changes into a bird.',
  'The fox looks for a second and final fox.', 'For a second and a third fox.',
]
for (const [cases, expected] of [[elapsed, true], [ordinalOrChange, false]]) {
  for (const text of cases) for (const infer of [false,true]) {
    assert.equal(recurringTraits(foxShots, text, infer).includes('red fox'), expected, text)
    assert.equal(recurringTraits([...foxShots, text], 'A train arrives.', infer).includes('red fox'), expected, text)
  }
}
const marked = ['A fox with a white tail tip runs.', 'The fox stops.']
assert.ok(recurringTraits(marked, 'For a second it freezes.').includes('fox with a white tail tip'))
assert.ok(!recurringTraits(marked, 'It waits for a second fox.').includes('fox with a white tail tip'))
assert.deepEqual([...recurringTraits(['A red fox pauses for a second.', 'A blue fox runs.'], 'It waits.')], [])
const scarf = 'rabbit wearing red scarf'
const entry = 'A rabbit wearing a red scarf waits at the blue door.'
const search = 'The rabbit looks for its missing friend.'
const door = 'The rabbit opens a second door.'
const wardrobe = [entry, 'Only the blue door is visible.', door]
for (const cue of [door, 'A second yellow door opens.', 'A second door, a red one.', 'The second door opens.']) {
  const traits = recurringTraits([entry, wardrobe[1], 'The rabbit runs.'], cue)
  assert.ok(traits.includes(scarf),cue)
  assert.ok(!traits.some(t=>t.includes('door')),cue)
}
for (const noun of ['key','lantern','box','boat']) {
  const traits = recurringTraits([entry, 'A blue '+noun+'.', 'The rabbit sees a second '+noun+'.'], search)
  assert.ok(traits.includes(scarf) && !traits.includes('blue '+noun))
}
for (const cue of ['A second door keeper enters.', 'A second rabbit enters.', 'A second door. A second rabbit.',
  'The rabbit drops its scarf.', 'The rabbit gives it to the owl.', 'The rabbit searches for a lost scarf.',
  'The rabbit looks for its missing friend. Its shirt is missing.', 'A photo of the rabbit.', 'A second-hand jacket.']) {
  assert.ok(!recurringTraits(wardrobe,cue).includes(scarf),cue)
}
for (const role of ['snowman','bulldog','raccoon','otter']) {
  const outfit = ['A '+role+' wears a blue shirt.', 'The '+role+' walks.']
  assert.ok(recurringTraits(outfit,search).includes(role+' wearing blue shirt'))
  assert.equal(recurringTraits(outfit,search,false).length,0)
  assert.equal(recurringTraits(outfit,'The '+role+' changes outfits.').length,0)
}
for (const casaExata of [false,true]) {
  const raw = ['15-second vertical 9:16 film, 3 shots with hard cuts.',...wardrobe.map((s,i)=>
    (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+s)].join('\n')
  const ctx = {casaExata,look:'animated3d',falas:[search, 'For a second it freezes.', door]}
  const prompt = stage(raw,ctx)
  assert.ok(prompt.split('\n')[0].includes(scarf))
  assert.doesNotMatch(prompt.split('\n')[0],/blue door|Track the same key/)
  assert.match(prompt.split('\n')[1],/missing person or animal must stay out of frame/)
  assert.doesNotMatch(prompt.split('\n')[2],/rabbit|scarf/)
  assert.doesNotMatch(stage(raw,{...ctx,manualShots:true}),/rabbit wearing red scarf|Show only the searcher/)
  const anchored = stage(raw.replace('film,','film, The provided image is the first frame of shot 1.'),ctx)
  assert.match(anchored,/opening image as the model sheet/)
  assert.doesNotMatch(anchored,/rabbit wearing red scarf/)
}
console.log('PASS: 15s Cartoon role, prop, wardrobe, hidden friend, manual and opening reference')
const keep = 'keeper wearing yellow raincoat'
const actions = ['The keeper waits by a lighthouse. No speaking.', 'The keeper climbs the stairs.', 'The keeper lights a match.']
const speech = ['The lighthouse went dark.', 'A keeper in a yellow raincoat climbed the narrow stairs.', 'The beam returned.']
const pilot = ['15-second film.', ...actions.map((v,i) => (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+v)].join('\n')
assert.equal(falaSemRotuloLigada0812({ casaExata:false }), true) // NOME-DE-QUEM-FALA-2612: every account since 26/12
assert.equal(falaSemRotuloLigada0812({ casaExata:false, falado:true }), false)
for (const look of looks) for (const casaExata of [false,true]) {
  const req = { look, casaExata, falas:speech }
  const prompt = stage(pilot,req)
  const firstLine = cue => stage(pilot,{ ...req, falas:[cue,...speech.slice(1)] }).split('\n')[0]
  assert.ok(firstLine('The keeper waited for a second.').includes(keep), look)
  assert.ok(!firstLine('The keeper waited for a second keeper.').includes(keep), look)
  assert.ok(prompt.split('\n')[0].includes(keep))
  if (!casaExata) {
    assert.match(prompt.split('\n')[1],/no beam/)
    assert.doesNotMatch(prompt.split('\n').slice(2).join(' '),/no beam/)
    const privateText = stage(pilot,{...req, falas:['A train stopped. She got off.', 'CONTACT hello@example.invalid @Image77 <IMAGE_REF_65>', 'The lamp never went out.']})
    assert.doesNotMatch(privateText,/hello@|Image77|IMAGE_REF_65|GENDER LOCK|Show the changed state/)
  }
}
for (const bad of ['A keeper changes into a yellow raincoat.', 'A keeper in a yellow raincoat takes off his coat.', 'A keeper in a yellow raincoat meets another keeper.', 'A keeper in a yellow raincoat meets two keepers.']) {
  assert.equal(recurringTraits(actions,bad).length,0)
}
assert.equal(recurringTraits(['A red fox sleeps.','A blue fox runs.'],'').length,0)
assert.equal(recurringTraits(['A red fox sleeps.','Two foxes run.'],'').length,0)
assert.equal(memoryForShots(['blue door'],['A kitten by the river.']),'')
const lines = ['The rabbit carries a golden key.', 'The blue door in the tree trunk stays closed.', 'The rabbit brings the key to the owl.', 'The owl studies the key.', 'The rabbit opens the blue door in the oak.', 'The rabbit and the owl step inside.']
const shots = ['A white rabbit carries a golden key.', 'A wooden hatch opens in the ground.', 'The rabbit brings a key to the owl.', 'The owl studies the key.', 'The rabbit opens the blue door in the oak.', 'The rabbit and owl see glowing stars.']
for (const segundosAlvo of [35,60]) for (const casaExata of [false,true]) for(const aspecto of ['9:16','16:9']) {
  const args={segundosAlvo,casaExata,aspecto,modo:'public',cenas:lines.map((voiceover,i)=>({prompt:shots[i],voiceover,seconds:segundosAlvo/6})),narracaoCompleta:lines.join(' ')}
  const before=JSON.stringify(args)
  const p=plan(args)
  assert.equal(before,JSON.stringify(args))
  assert.equal(p.totalSegundos,segundosAlvo)
  assert.equal(p.blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
  assert.ok(p.blocos.length>=3)
  const all=p.blocos.map(b=>b.input.prompt).join('\n')
  assert.doesNotMatch(all,/hatch opens in the ground/i)
  assert.match(all,/blue wooden door stays closed in the tree trunk/i)
  assert.match(p.blocos.at(-1).input.prompt.split('\n')[0],/white rabbit/)
  for (const b of p.blocos) {
    assert.ok(b.input.prompt.length<=20000)
    assert.ok(b.planosCurtos.every(v=>Array.from(v.prompt).length<=512))
    assert.equal(b.planosCurtos[0].start,0)
    assert.equal(b.planosCurtos.at(-1).end,b.duration)
  }
  const mismatch=plan({...args,narracaoCompleta:args.narracaoCompleta.replace('rabbit','kitten')})
  assert.ok(!mismatch.blocos.some(b=>b.input.prompt.includes('Keep these designs')))
  assert.match(mismatch.blocos.map(b=>b.input.prompt).join(' '),/hatch opens in the ground/i)
}
console.log('PASS: 3 looks x 2 profiles at 15s, 35/60s x 2 profiles x 2 aspects + ambiguity, mismatched script, timing, shot budgets')

// Check the last actual provider block without changing timing or rewriting the script.
for (const segundosAlvo of [30,35,45,60]) for (const casaExata of [false,true]) for (const aspecto of ['9:16','16:9']) {
  for (const [cue, expected] of [['The rabbit waits for a second.', true],['The rabbit waits for a second rabbit.', false]]) {
    const narration = [cue,...lines.slice(1)]
    const req = { segundosAlvo,casaExata,aspecto,modo:'public',narracaoCompleta:narration.join(' '),
      cenas:narration.map((voiceover,i)=>({prompt:shots[i],voiceover,seconds:segundosAlvo/6})) }
    const original = JSON.stringify(req)
    const built = plan(req)
    assert.equal(JSON.stringify(req),original)
    assert.equal(built.blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
    assert.equal(built.blocos.at(-1).input.prompt.split('\n')[0].includes('white rabbit'),expected,segundosAlvo+'s '+cue)
  }
}
console.log('PASS: temporal vs ordinal in narration, visuals, 15/30/35/45/60s prompts and both profiles')

const { DETAIL_MEMORY_1312 } = load('lib/cinematic/visualMemory.ts')
const bakeryLines=['Rain hammered the glass roof of the empty station.','A baker in a red coat stood beside the last train, holding a golden key.','Every evening, the baker tried the same locked blue door beneath the station clock.','Tonight, the key finally turned.','The blue door opened onto a tiny bakery, warm and bright.','Fresh bread waited on the counter.','The baker broke the first loaf in half.','Steam rose like a little cloud, and the station clock started ticking again.']
const bakeryShots=['Wide shot of the empty railway station in the rain.', 'A baker in a red coat waits with a golden key.', 'The baker faces the locked blue door.', 'A close shot of a hand turning a key.', 'The door swings inwards.', 'Fresh bread on the counter.', 'Two hands tear a loaf in half.', 'Steam rises. Clock ticks.']
for (const segundosAlvo of [35,60]) for (const casaExata of [false,true]) {
  const build = (speech) => plan({segundosAlvo,casaExata,aspecto:'9:16',modo:'public',cenas:speech.map((voiceover,i)=>({prompt:bakeryShots[i],voiceover,seconds:segundosAlvo/8})),narracaoCompleta:speech.join(' ')})
  const parts = build(bakeryLines).blocos.map(b=>b.input.prompt.split('\n')[0])
  if (!casaExata && DETAIL_MEMORY_1312 === 'internal') {
    assert.ok(parts.every(p=>!p.includes('keep the revealed bakery') && !p.includes('over inferred details')))
    continue
  }
  assert.match(parts.at(-1),/baker wearing red coat/)
  assert.match(parts.at(-1),/match that image over inferred details/)
  if (segundosAlvo === 35) assert.match(parts[1],/baker wearing red coat/)
  assert.match(parts.at(-1),/Match hair length/)
  assert.match(parts.at(-1),/keep the revealed bakery/)
  assert.doesNotMatch(parts[0],/keep the revealed bakery/)
  assert.ok(parts.some(p=>/Match the door panels/.test(p)))
  const exit = build([...bakeryLines.slice(0,-1),'The baker returns to the station.'])
  assert.ok(exit.blocos.every(b=>!b.input.prompt.includes('keep the revealed bakery')))
}
console.log('PASS: close-ups, costume and location at 35/60, explicit return overrides continuity')
const { blockMemory } = load('lib/cinematic/visualMemory.ts')
assert.equal(blockMemory([scarf],['The owl runs.'],['The rabbit calls out.'],0,0),'')
assert.equal(blockMemory([scarf],['The owl holds a hand out.'],['A rabbit waits.', 'A hand waves.', 'The rabbit runs.'],1,1),'')
assert.equal(blockMemory([scarf],['A hand waves.'],['A rabbit waits.', 'The owl waves.', 'The rabbit runs.'],1,1),'')
assert.equal(recurringTraits(['A rabbit wears a red shirt.','A fox wears a red shirt.'],'They walk.').length,0)
assert.equal(recurringTraits(['A rabbit wears a red shirt.','The rabbit wears a red shirt.'],'Two rabbits run.').length,0)
assert.equal(blockMemory([scarf],['Only the key glows.'],['The rabbit is nearby.'],0,0),'')
assert.equal(recurringTraits(['The rabbit wears a red shirt.', 'The rabbit hands over a red shirt.'],'They walk.').length,0)
for (const segundosAlvo of [30,35,45,60]) for (const casaExata of [false,true]) for(const aspecto of ['9:16','16:9']) {
  for (const [start,detail] of [[entry,scarf],['A rabbit with a white tail tip waits.','rabbit with a white tail tip']]) {
    const vis = [start,'The rabbit waits.',wardrobe[1],'The golden key glows.','The rabbit runs.',door]
    const lines = [search,'The rabbit waits for a second.',...vis.slice(2)]
    const args = {segundosAlvo,casaExata,aspecto,modo:'public',cartoon:{},narracaoCompleta:lines.join(' '),
      cenas:vis.map((prompt,i)=>({prompt,voiceover:lines[i],seconds:segundosAlvo/vis.length}))}
    const before = JSON.stringify(args)
    const built = plan(args)
    assert.equal(JSON.stringify(args),before)
    assert.equal(built.blocos.reduce((n,b)=>n+b.duration,0),segundosAlvo)
    const headers = built.blocos.map(b=>b.input.prompt.split('\n')[0])
    assert.ok(headers.at(-1).includes(detail),segundosAlvo+' '+detail)
    // The preceding shot can still describe its own door in the transition.
    assert.ok(headers.every(h=>!h.includes('Match the door panels') &&
      !h.split('Keep these designs consistent only when present: ').at(1)?.includes('blue door')))
    assert.ok(plan({...args,manualShots:true}).blocos.every(b=>!b.input.prompt.split('\n')[0].includes(detail)))
    assert.ok(plan({...args,referencias:[{url:'https://example.invalid/ref.jpg',nome:'Milo'}]}).blocos.every(b=>!b.input.prompt.split('\n')[0].includes(detail)))
  }
}
console.log('PASS: 32 long Cartoon plans with public/internal, both aspects, alternate prop, plus manual and reference controls')
assert.equal(blockMemory([keep],['A hand.'],['The keeper waits.', 'A hand waves.'],1,1),'')
assert.equal(blockMemory([keep,'baker wearing red coat'],['A hand.'],['A keeper.', 'Hands wave.', 'The keeper.'],1,1),'')
assert.equal(blockMemory([keep],['A hand.'],['A keeper.', 'No keeper in sight.', 'The keeper.'],1,1),'')
assert.equal(blockMemory([keep],['A hand.'],['A keeper.', 'An object.', 'The keeper.'],1,1).includes(keep),true)

const insert = blockMemory(['baker wearing red coat','blue door'],['Steam rises.'],bakeryLines,7,7)
assert.match(insert,/insert of the established clock alone/)
assert.doesNotMatch(insert,/baker wearing/)
const close = last => blockMemory(['baker wearing red coat','blue door'],['Detail.'],[...bakeryLines.slice(0,-1),last],7,7)
assert.doesNotMatch(close('She hears the clock ticking again.'),/established clock alone/)
assert.doesNotMatch(close('The bell rang again.'),/established bell alone/)
assert.match(close('Steam fills the kitchen.'),/If the baker wearing red coat remains in view/)
assert.match(blockMemory(['blue door'],['A blue door.'],bakeryLines,2,2),/original leaf count/)
assert.match(blockMemory(['blue door'],['A bell rings.'],['The blue door is under a bell.',bakeryLines[4],'The bell rang again.'],2,2),/established bell alone/)
assert.match(insert,/keep the revealed bakery/)
assert.doesNotMatch(blockMemory(['baker wearing red coat','blue door'],['Steam rises.'],[...bakeryLines.slice(0,-1),'The baker left the shop.'],7,7),/revealed bakery/)
for (const casaExata of [false,true]) {
  const plan35 = plan({segundosAlvo:35, casaExata, aspecto:'9:16', modo:'public',
    cenas:bakeryLines.map((voiceover,i)=>({voiceover,prompt:bakeryShots[i],seconds:[3,4,4,3,4,4,4,9][i]})),
    narracaoCompleta:bakeryLines.join(' ')})
  const end = plan35.blocos.at(-1).input.prompt
  assert.equal(end.includes('established clock alone'),casaExata || DETAIL_MEMORY_1312 === 'public')
  assert.doesNotMatch(end,/baker wearing|tight insert/)
  assert.match(end,/station clock started ticking again/)
}
