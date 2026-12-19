// Only synthetic scenes and in-memory adapters. Never dispatch or read customer files.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { alignVisualFacts, directNarratedShots, independentBeats, SHOT_DIRECTION } = load('lib/cinematic/shotFidelity.ts')
const { recurringTraits, blockMemory } = load('lib/cinematic/visualMemory.ts')
const { reconcileShots } = load('lib/cinematic/omni15Continuity.ts')
const { aplicarOmni15Nota95_0812: stage } = load('lib/cinematic/omni15Nota95_0812.ts')
const { montarBlocosOmni0612: build } = load('lib/cinematic/omniMultiBloco0612.ts')
const { buildKling4TrialInput: wire } = load('lib/kling4Trial.ts')
const { geminiDoGratis0212: toGemini } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { cartoonShotPolicy } = load('lib/cinematic/cartoonShotContinuity.ts')
const { contactDirection } = load('lib/cinematic/propContact.ts')
const { actionFraming } = load('lib/cinematic/actionFraming.ts')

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
check('color changes only the prop and preserves material, framing and owner',()=>{
  for (const [before, after] of [
    ['the wooden box','the blue wooden box'], ['the red wooden box','the blue wooden box'],
    ['a small wooden box','a small blue wooden box'], ['an old box','an old blue box'],
    ['the little red box','the little blue box'],
    ['the small red wooden box','the small blue wooden box'],
  ]) {
    const pre='Wide shot, the girl in a red dress '
    const voice=['A menina abre a caixa azul no jardim.']
    const result=alignVisualFacts([pre+'watches '+before+'.'],voice)
    assert.equal(result[0],pre+'opens '+after+' in the garden.')
    assert.equal(alignVisualFacts(result,voice)[0],result[0])
  }
  for (const prop of ['silver','brass','blue red','red and blue','painted']) {
    const v='The girl watches the '+prop+' box.'
    assert.equal(alignVisualFacts([v],['The girl opens the blue box.'])[0],v)
  }
})
const card='Identity: A girl in a red dress. '
const picture='The girl in a red dress watches the wooden box.'
const narration=['A menina chega.', 'A menina abre a caixa.', 'A menina sorri.']
function cardFilm(opts={}) {
  const speech=opts.speech??narration
  const idea=opts.idea??speech.join(' ')
  const policy=cartoonShotPolicy(idea,opts.original,!!opts.literal,opts.plan??[])
  const prefix=opts.prefix??'Photoreal film. '
  const v=opts.visual??picture
  const id=opts.card??card
  const parts=opts.parts??[id+'The girl arrives.',id+v,id+'The girl smiles.']
  const prompt=[opts.head??'The provided image is the first frame of shot 1.',...parts.map((p,i)=>
    (i*5)+'-'+(i*5+5)+' s (shot '+(i+1)+', hard cut): '+prefix+p+' Mouth closed, no speaking.')].join('\n')
  const args={look:opts.look??'photoreal',casaExata:false,falas:speech,manualShots:!!opts.manual}
  return [stage(prompt,{...args,plannerShots:policy}),stage(prompt,args)]
}
check('a recurring card cannot hide a confirmed gesture on the second shot',()=>{
  for (const [prefix,look] of [['Photoreal film. ','photoreal'],['3D animated film. ','animated3d']]) {
    const [changed,base]=cardFilm({prefix,look})
    assert.ok(changed.includes(card+picture.replace('watches','opens')+' Mouth closed, no speaking.'))
    assert.equal(changed.split('\n')[1],base.split('\n')[1])
    assert.equal(changed.split('\n')[3],base.split('\n')[3])
    assert.equal(changed.split(card).length,4)
    assert.ok(!changed.includes(narration[1]))
  }
})
check('Portuguese background sound does not imply two actors or override an edit',()=>{
  for (const [prefix,look] of [['Photoreal film. ','photoreal'],['3D animated film. ','animated3d']]) {
    for (const opening of ['A menina escuta o canto dos pássaros.', 'A menina ouve o som dos sinos.']) {
      const speech=[opening,narration[1],narration[2]]
      const [out]=cardFilm({prefix,look,speech})
      assert.ok(out.split('\n')[2].includes('opens the wooden box.'))
      for (const extra of [{manual:true},{literal:true},{original:'Uma história diferente.'}]) {
        const [changed,base]=cardFilm({prefix,look,speech,...extra})
        assert.equal(changed,base)
      }
    }
  }
  for (const opening of ['La niña escucha a dos niñas.', 'A menina escuta o canto dos meninos.',
    'A menina escuta o canto dos pássaros e dos meninos.', 'A menina não ouve o som dos sinos.',
    'A menina nem ouve o canto dos pássaros.', '"A menina escuta o canto dos pássaros."',
    'Se a menina escuta o canto dos pássaros', 'A menina ouve o som dos sinos e o sino toca.']) {
    assert.equal(independentBeats([opening,narration[1]]),false,opening)
  }
  for (const next of ['O pássaro abre a caixa.', 'La niña jamás abre la caja.', 'The bird opens the box.']) {
    assert.equal(independentBeats(['A menina ouve o canto dos pássaros.',next]),false,next)
  }
})
check('a place is not a negation and never overrides an explicit setting or edit',()=>{
  const at = 'A menina abre a caixa no jardim.'
  for (const [prefix,look] of [['Photoreal film. ','photoreal'],['3D animated film. ','animated3d']]) {
    for (const [first,middle,visual,expected] of [
      ['A menina chega no jardim.',narration[1],picture,'opens the wooden box.'],
      [narration[0],at,picture,'opens the wooden box in the garden.'],
      [narration[0],'No jardim, a menina abre a caixa.',picture,'opens the wooden box in the garden.'],
      [narration[0],'La niña abre la caja en el jardín.',picture,'opens the wooden box in the garden.'],
      [narration[0],'The girl opens the box in the garden.',picture.replace('box.', 'box in the garden.'),'opens the wooden box in the garden.'],
    ]) {
      const [out,base]=cardFilm({prefix,look,visual,speech:[first,middle,narration[2]]})
      const scene=out.split('\n')[2]
      assert.ok(scene.includes(card+'The girl in a red dress '+expected+' Mouth closed, no speaking.'),scene)
      assert.equal(out.split('\n')[1],base.split('\n')[1])
      assert.equal(out.split('\n')[3],base.split('\n')[3])
    }
    for (const opts of [
      {manual:true},{literal:true},{original:narration.join(' ')},{plan:[{}]},
      {visual:picture.replace('box.', 'box in the kitchen.')},
      {visual:picture.replace('wooden box.', 'wooden suitcase.')},
      {visual:picture.replace('red dress', 'blue dress')},
      {speech:['A menina não chega no jardim.',at,narration[2]]},
      {speech:[narration[0],'No jardim, a menina não abre a caixa.',narration[2]]},
      {speech:[narration[0],'A menina abre a caixa azul no jardim.',narration[2]]},
    ]) {
      const [out,base]=cardFilm({prefix,look,speech:[narration[0],at,narration[2]],...opts})
      assert.equal(out.split('\n')[2],base.split('\n')[2])
    }
  }
})
check('card and request veto, no cross-shot or first-frame substitutions',()=>{
  for (const opening of ['The girl arrives.', 'The girl in a red dress arrives.',
    'The girl in a blue dress arrives.', 'The girl wearing a green coat arrives.',
    'The girl and a boy arrive.', 'The girl in a red dress and a boy arrive.',
    'The girl with a blue dress arrives.', 'The girl in a dress arrives.']) {
    const [out]=cardFilm({parts:[card+opening,card+picture,card+'The girl smiles.']})
    const certain = opening==='The girl arrives.' || opening==='The girl in a red dress arrives.'
    assert.ok(out.split('\n')[2].includes(certain?'opens the wooden box':'watches the wooden box'),opening)
  }
  for(const opts of [
    {manual:true},{literal:true},{plan:[{}]},{original:'A menina olha para a caixa.'},
    {idea:'A menina fecha a caixa.'},{idea:'A menina não abre a caixa.'},{idea:'Uma menina.'},
    {card:'Identity: A boy. '},{card:'Identity: A girl and a boy. '},{card:'Visible: A girl. '},
    {visual:'The girl in a blue dress watches the wooden box.'},
    {speech:['If','the girl opens the box','an alarm rings.']},
    {speech:['The girl imagines that','the girl opens the box.', 'She wakes.']},
    {speech:['The girl dreams.', 'The girl opens the box.', 'She wakes.']},
    {card:'Identity: A white dog. ',visual:'The black dog watches the ball.',speech:['The dog arrives.','The dog kicks the ball.','The dog waits.']},
    {parts:[card+'Only a key on the table.', card+picture,card+'The girl smiles.']},
    {parts:[card+'The girl arrives.', 'Identity: A different girl. '+picture,card+'The girl smiles.']},
    {visual:'The boy watches the wooden box.'},{visual:'The girl watches the suitcase.'},
    {visual:'The girl closes the wooden box.'},{visual:'The girl watches the wooden box. Do not open it.'},
    {head:'REFERENCES: The first reference image shows a girl.'},{speech:[narration[0],narration[1]]},
    {parts:[card+picture,card+'The girl waits.',card+'The girl smiles.'],speech:[narration[1],narration[0],narration[2]]},
    {speech:[narration[0],'A menina abre a caixa azul.',narration[2]],visual:'The girl watches the red box.'},
    {speech:[narration[0],'A menina não abre a caixa.',narration[2]]}
  ]) {
    const [out,base]=cardFilm(opts)
    assert.equal(out.split('\n').slice(1).join('\n'),base.split('\n').slice(1).join('\n'),JSON.stringify(opts))
  }
})
check('a changed outfit breaks the link to a later gesture, a cutaway does not',()=>{
  for (const withCard of [true,false]) for (const [visual,spoken,allowed] of [
    [picture.replace('red dress','blue dress'),'A menina de vestido azul olha para a caixa.',false],
    ['The girl wearing a green coat waits.','A menina de casaco verde espera.',false],
    ['Wide shot, the girl in a blue dress smiles.','A menina de vestido azul sorri.',false],
    ['The girl wears a blue dress.','A menina usa um vestido azul.',false],
    ['The girl is wearing a green coat.','A menina está de casaco verde.',false],
    ['The girl carries a green coat.','A menina carrega um casaco verde.',true],
    ['The boy wears a blue coat.','O menino usa um casaco azul.',true],
    ['The girl wearing a red dress smiles.','A menina de vestido vermelho sorri.',true],
    ['The girl watches the blue dress.','A menina olha para o vestido azul.',true],
    ['The wooden box sits in a garden.','Uma caixa de madeira está em um jardim.',true],
  ]) {
    const parts=[card+'The girl arrives.',(withCard?card:'')+visual,card+picture]
    const [out,base]=cardFilm({parts,speech:['A menina chega.',spoken,'A menina abre a caixa.']})
    assert.equal(out.split('\n')[2],base.split('\n')[2])
    assert.ok(out.split('\n')[3].includes(allowed?'opens the wooden box':'watches the wooden box'),visual)
  }
})
check('a design trait is neither a gesture nor a camera instruction',()=>{
  const toy='Identity: A girl. The girl has a toy that presses a button.'
  for(const visual of [toy,toy+' The girl waits.']) {
    assert.equal(contactDirection(visual,'The girl presses a button.',2),'')
    assert.equal(actionFraming(visual),null)
  }
  assert.match(contactDirection('Identity: A girl. The girl presses a button. Mouth closed, no speaking.','A menina aperta o botão.',2),/Show the press/)
  const design='Photoreal film. Identity: A girl holding a toy that presses a button. '
  assert.equal(contactDirection(design+'The girl waits.','The girl presses a button.',2),'')
  assert.equal(contactDirection('Identity: A boy with telekinesis. The boy lifts the box.','The boy lifts the box.',2),'')
  assert.equal(actionFraming(design+'The girl waits.'),null)
  assert.equal(actionFraming(design+'The girl runs across the garden.'),'Wide shot')
  assert.match(contactDirection(design+'The girl presses a button.','A menina aperta o botão.',2),/Shot 2: Show the press/)
})
check('long identity stays intact, with the action clearly separated',()=>{
  const id='Identity: A young girl wearing a red linen dress, white socks and brown shoes with a thin golden buckle, short dark curly hair and freckles. '
  for(const look of ['photoreal','animated3d']) {
    const opts={look,prefix:look==='photoreal'?'Photoreal film. ':'3D animated film. ',card:id}
    const [result]=cardFilm(opts)
    assert.equal(result.split(id+'Shot action: ').length,4)
    assert.ok(result.includes(id+'Shot action: '+picture))
    assert.equal(result.split('Mouth closed, no speaking.').length,4)
    assert.doesNotMatch(cardFilm({...opts,manual:true})[0],/Shot action:/)
    assert.doesNotMatch(cardFilm({...opts,card:'Identity: Dr. Lane, a doctor. '})[0],/Shot action:/)
    assert.doesNotMatch(cardFilm({...opts,card:id+id})[0],/Shot action:/)
    const technical='The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame.'
    assert.doesNotMatch(cardFilm({...opts,parts:Array(3).fill(id+technical)})[0],/Shot action:/)
    assert.doesNotMatch(cardFilm({...opts,head:'REFERENCES: The first reference image shows a girl.'})[0],/Shot action:/)
  }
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
