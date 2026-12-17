// Only synthetic scenes and in-memory adapters. Never dispatch or read customer files.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { alignVisualFacts, directNarratedShots, SHOT_DIRECTION } = load('lib/cinematic/shotFidelity.ts')
const { recurringTraits, blockMemory } = load('lib/cinematic/visualMemory.ts')
const { reconcileShots } = load('lib/cinematic/omni15Continuity.ts')
const { aplicarOmni15Nota95_0812: stage } = load('lib/cinematic/omni15Nota95_0812.ts')
const { montarBlocosOmni0612: build } = load('lib/cinematic/omniMultiBloco0612.ts')
const { buildKling4TrialInput: wire } = load('lib/kling4Trial.ts')
const { geminiDoGratis0212: toGemini } = load('lib/cinematic/geminiNaEsteira2511.ts')

const lines = ['A raposa abre o baú.', 'Uma chave dourada brilha.', 'A raposa pega a chave dourada.']
const shots = ['The fox in a red scarf looks at the wooden chest.', 'A golden key glows.', 'The fox watches the golden key.']
const looks = ['animated3d','photoreal','anime']
const tests = []
function check(name, test) { tests.push({name,test}) }
function render15(shots, lines, look, casaExata, manualShots = false) {
  const timing = {voiceovers:lines, wordsPerSecond:2.4, clipSeconds:15, manualShots}
  const {model,input} = wire(shots, [], timing)
  const raw = toGemini('on',model,input).entrada.prompt
  const final = stage(raw,{look,casaExata,falas:lines,manualShots})
  assert.deepEqual(final.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm),raw.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm))
  return final
}
const fixed = 'The fox in a red scarf opens the wooden chest.'
const owner = 'fox wearing red scarf'
check('costume + action',()=>{
  assert.match(SHOT_DIRECTION,/who acts, who receives.*preceding result.*distinctive visible trait.*stillness/)
  for (const speech of [lines[0],'El zorro abre el cofre.','The fox opens the chest.']) {
    const result = directNarratedShots([shots[0]], [speech], speech,false)
    assert.equal(result[0],fixed)
    assert.equal(alignVisualFacts(result,[speech])[0],fixed)
    assert.equal(directNarratedShots([shots[0]],[speech],speech,true)[0],shots[0])
  }
  assert.equal(alignVisualFacts(['A woman wearing a blue coat watches the suitcase.'],['A mulher abriu a mala.'])[0], 'A woman wearing a blue coat opens the suitcase.')
  assert.equal(alignVisualFacts(['The girl in a red dress watches the red box.'],['La niña abre la caja azul.'])[0], 'The girl in a red dress opens the blue box.')
})
check('technical directions and real negations',()=>{
  const tail=' The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame., no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.'
  const camera='3D animated film. Medium shot, subject centered and clearly readable. '
  assert.equal(alignVisualFacts([camera+shots[0]+tail],[lines[0]])[0],camera+fixed+tail)
  const original=shots[0]+' Do not open it.'+tail
  assert.equal(alignVisualFacts([original],[lines[0]])[0],original)
})
check('memory on re-entry',()=>{
  const traits = recurringTraits(shots,lines.join(' '))
  assert.ok(traits.includes(owner))
  assert.doesNotMatch(blockMemory(traits,[shots[1]],lines,1,1),/fox wearing/)
  assert.match(blockMemory(traits,[shots[2]],lines,2,2),/fox wearing red scarf/)
  assert.ok(recurringTraits(['A girl wears a green jacket.','The girl waves.'],'A girl smiles. She waves.').includes('girl wearing green jacket'))
  const pair=recurringTraits(['A fox wears a red scarf. An owl wears a blue scarf.','The fox turns.','The owl waits.'],'Two friends meet.')
  assert.ok(pair.includes(owner) && pair.includes('owl wearing blue scarf'))
  assert.ok(!recurringTraits(['A puppy in a blue backpack.', 'The puppy smiles.'],'A puppy goes for a ride.').includes('puppy wearing blue backpack'))
  assert.equal(recurringTraits(['A fox in a red scarf and a bird in a blue scarf.','The bird meets the fox.'],'Two foxes run.').length,0)
  for (const [role, plural] of [['puppy','puppies'], ['child','children'], ['woman','women'], ['fox','foxes'], ['wolf','wolves']]) {
    assert.equal(recurringTraits(['A '+role+' wears a red hat.','The '+role+' smiles.'],'Two '+plural+' play.').length,0)
  }
})
check('preserve ambiguous intent',()=>{
  for(const line of ['A raposa não abre o baú.','A raposa quer abrir o baú.','The fox opens the door.', 'The bear opens the chest.', '“The fox opens the chest.”']) {
    assert.equal(alignVisualFacts([shots[0]],[line])[0],shots[0])
  }
  for(const scene of ['@Image1 '+shots[0], 'The fox in a red scarf looks at the chest and waits.', 'The fox and the rabbit stare at the chest.', 'A fox in a red scarf watches the chest before sunrise.']) {
    assert.equal(alignVisualFacts([scene],[lines[0]])[0],scene)
  }
  for (const other of ['A fox in a blue scarf walks.', 'The fox takes off the scarf.', 'The fox gives her scarf to the owl.', 'The fox runs without a scarf.', 'Another fox arrives.', 'Two foxes appear.', 'The fox leaves the scarf behind.', 'The fox is missing.', 'The fox hands over the scarf.']) {
    assert.ok(!recurringTraits([shots[0],other],lines.join(' ')).includes(owner),other)
  }
  for (const change of ['A raposa tira o cachecol.', 'La zorra se quita la bufanda.', 'A raposa entrega o cachecol.', 'The fox swaps scarves.','The fox no longer wears it.', 'A raposa usa cachecol azul.', 'El zorro lleva una bufanda verde.']) {
    assert.ok(!recurringTraits(shots,change).includes(owner),change)
  }
})
check('storyboard stays authoritative',()=>{
  const original = render15(shots,lines,'animated3d',false,true)
  assert.ok(original.includes(shots[0]))
  const story=['Ela abre uma portinha no tronco.','Um pássaro sai pela porta.', 'A raposa procura o menino perdido.']
  assert.doesNotMatch(render15(shots,story,'animated3d',false,true),/Keep it open across cuts|Show only the searcher/)
})
const landing="A yellow butterfly lands on a child's nose."
const lead=['A green baby dragon waits.','A butterfly flies.',landing]
const spoken=['Fynn espera.','Uma borboleta voa.','A borboleta pousa no nariz do dragãozinho.']
const matched="A yellow butterfly lands on the same dragon's nose."
check('resolve only the returning animal',()=>{
  assert.equal(reconcileShots(lead,spoken,true).at(-1),matched)
  assert.equal(reconcileShots(lead,spoken,false).at(-1),landing)
  assert.equal(reconcileShots(['A dog waits.',landing],['The dog waits.',"The butterfly lands on the dog's nose."],true).at(-1),"A yellow butterfly lands on the same dog's nose.")
  assert.equal(reconcileShots(['The fox waits.',landing],['El zorro espera.','Se posa en la nariz del zorro.'],true).at(-1),"A yellow butterfly lands on the same fox's nose.")
  for (const replacement of ['O menino espera.', 'O dragão virou um menino.', 'Os dois esperam.', 'Fynn sonha.']) {
    assert.equal(reconcileShots(lead,[replacement,...spoken.slice(1)],true).at(-1),landing)
  }
  for (const end of ['A borboleta pousa no nariz da menina.','Ela pousa no nariz dele.', 'A borboleta não pousa no nariz do dragãozinho.','A borboleta pousa no nariz do Fynn.']) {
    assert.equal(reconcileShots(lead,[...spoken.slice(0,2),end],true).at(-1),landing)
  }
  for (const opening of ['A seal swims.','@Image1 the dragon.', 'Two dragons.', 'A dragon and a child.']) {
    assert.equal(reconcileShots([opening,...lead.slice(1)],spoken,true).at(-1),landing)
  }
})
for (const duration of [15,30,35,45,60]) {
  function direct(video,text,manualShots=false) {
    // The 15s wire accepts at most five shots. Longer films exercise all six.
    if (duration===15) {
      const fit = list => list.length>5 ? [list[0],list[1],list.at(-1)] : list
      return [render15(fit(video),fit(text),'animated3d',false,manualShots)]
    }
    return build({segundosAlvo:duration,modo:'public',casaExata:false,manualShots,aspecto:'9:16',estiloVisual:'animated3d',
      cenas:text.map((voiceover,i)=>({voiceover,prompt:video[i],seconds:duration/text.length})),narracaoCompleta:text.join(' ')}).blocos.map(b=>b.input.prompt)
  }
  check('last animal close-up '+duration,()=>{
    assert.ok(direct(lead,spoken).at(-1).includes(matched))
    assert.ok(direct(lead,spoken,true).at(-1).includes(landing))
  })
  check('crossing '+duration,()=>{
    const text=['A raposa espera.','Ela abre uma portinha azul no tronco.','Um sino toca.','Uma luz brilha.','A chave cai.','Um passarinho sai pela porta.']
    const visuals=['The fox waits.','A door opens.','A bell rings.','A light shines.','The key falls.','A bird emerges through the door.']
    const blocks=direct(visuals,text)
    assert.match(blocks.at(-1),/clear gap/)
    assert.ok(blocks.slice(0,-1).every(p=>!p.includes('clear gap')))
    assert.ok(direct(visuals,text,true).every(p=>!p.includes('clear gap')))
    assert.ok(direct(visuals,[...text.slice(0,5),'O passarinho não sai pela porta.']).every(p=>!p.includes('clear gap')))
  })
}
for (const look of looks) for (const home of [false,true]) {
  check('15 '+look+' home='+home,()=>{
    const final=render15(shots,lines,look,home)
    assert.ok(final.includes(fixed),'15s lost the action')
    assert.ok(final.split('\n')[0].includes(owner),'15s lost the costume')
    if (!home) assert.ok(!final.includes(lines[0]))
  })
}
for (const duration of [30,35,45,60]) for (const look of looks) for (const home of [false,true]) {
  check(duration+' '+look+' home='+home,()=>{
    const speech = [lines[0],lines[1],'Uma folha cai.','O céu escurece.','A luz volta.',lines[2]]
    const visuals = [shots[0],shots[1],'A leaf falls.','The sky goes dark.','Light returns.',shots[2]]
    const args={segundosAlvo:duration,casaExata:home,modo:'public',aspecto:'9:16',estiloVisual:look,
      cenas:speech.map((voiceover,i)=>({voiceover,prompt:visuals[i],seconds:duration/6})),narracaoCompleta:speech.join(' ')}
    const before=JSON.stringify(args)
    const plan=build(args)
    assert.equal(JSON.stringify(args),before)
    assert.equal(plan.blocos.reduce((n,b)=>n+b.duration,0),duration)
    const payloads=plan.blocos.map(b=>b.input.prompt)
    assert.ok(payloads[0].includes(fixed),'lost first action')
    assert.ok(payloads.at(-1).split('\n')[0].includes(owner),'lost costume in last block')
    for (const b of plan.blocos) {
      assert.ok(b.input.prompt.length<=20000 && b.planosCurtos.every(s=>Array.from(s.prompt).length<=512))
      assert.equal(b.planosCurtos.at(-1).end,b.duration)
      if(!b.planosCurtos.some(s=>/\bfox\b/i.test(s.prompt))) assert.ok(!b.input.prompt.includes(owner))
    }
    assert.ok(build({...args,manualShots:true}).blocos[0].input.prompt.includes(shots[0]))
    assert.ok(build({...args,narracaoCompleta:'A different narration.'}).blocos.every(b=>!b.input.prompt.includes(owner)))
  })
}
let failed=0
for(const {name,test} of tests) {
  try { test() } catch(e) { if (++failed<=5) console.error(name,e.message.slice(0,220),e.stack.split('\n').find(l=>l.includes('1712.mjs'))) }
}
console.log('Story direction: '+(tests.length-failed)+'/'+tests.length+' (synthetic, offline)')
if (failed) process.exitCode=1
