// No production data, model, credential, or external request. Exercise the actual
// planners and capture the final payloads in memory, including the review pass.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs: 20000, globals:{AbortSignal, AbortController, setTimeout, clearTimeout}})
const { STANDARD_DURATIONS } = load('lib/standardDurations.ts')
const { reconcileShots } = load('lib/cinematic/omni15Continuity.ts')
const { cartoonShotPolicy } = load('lib/cinematic/cartoonShotContinuity.ts')
const { aplicarOmni15Nota95_0812: direct } = load('lib/cinematic/omni15Nota95_0812.ts')
const { buildKling4TrialInput: wire } = load('lib/kling4Trial.ts')
const { geminiDoGratis0212: adapt } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { NO_READABLE_TEXT_SUFFIX: noText } = load('lib/cinematic/sceneStyle.ts')
const { FRASE_ACAO_ATE_O_FIM: motion } = load('lib/acaoAteOFim3011.ts')
const { montarBlocosOmni0612: plan } = load('lib/cinematic/omniMultiBloco0612.ts')
const { despacharOmniMultiBloco0612: dispatch } = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const { julgarEConsertarBlocos1112: judge } = load('lib/cinematic/juizMultiBloco1112.ts')
const { planejarFalaPorBloco0912: time } = load('lib/cinematic/falaXImagemBlocos0912.ts')
const tail = noText + ' Mouth closed, no speaking.'
const closed = 'A porta azul no tronco continua fechada.'
const hatch = 'A wooden hatch opens in the ground'
const fixed = 'A blue wooden door stays closed in the tree trunk'
const crowd = 'Three kittens play in the park'
const kids = 'Four kittens play in the park'
let cases = 0, failures = 0
async function check(id, run) {
  cases++
  try { await run() } catch(e) {
    if (++failures <= 7) console.error(id, e.message.slice(0,180), e.stack.split('\n').find(s=>s.includes('1612.mjs')))
  }
}

const ordered = ['The fox opens the chest.', 'The fox picks up the key.', 'The fox closes the chest.']
await check('editor directions survive the actual dispatch paths',()=>{
  const route=readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
  const copy=route.match(/if \(q && typeof a\.timing\.manualShots === 'boolean'\) Object\.assign\(r\.timing, \{ manualShots: a\.timing\.manualShots \}\)/)?.[0]
  assert.ok(copy)
  for(const manualShots of [true,false,undefined]) {
    const r={timing:{}}
    runInNewContext(copy,{q:true,a:{timing:{manualShots}},r},{timeout:1000})
    assert.deepEqual(r.timing,manualShots===undefined?{}:{manualShots})
  }
  assert.equal((route.match(/despacharOmniMultiBloco0612\(\{\s*manualShots,/g)??[]).length,2)
  assert.match(route,/juizDoMultiBloco1112\(\{\s*\.\.\.e,/)
  const reviewer=readFileSync('lib/cinematic/juizMultiBloco1112.ts','utf8')
  assert.match(reviewer,/julgarEConsertarBlocos1112\(\{[^}]*manualShots:\s*args\.manualShots/)
  assert.equal((route.match(/confirmsSequence: plannerShots \? plannerShots\.confirmsSequence : undefined/g)??[]).length,2)
  assert.equal((route.match(/manualShots: e\.timing\?\.manualShots, plannerShots, noVisualReference, falas:/g)??[]).length,1)
  assert.equal((route.match(/manualShots: e\.timing\?\.manualShots, plannerShots, noVisualReference, openingStillOnly: typeof openingStillOnly !== 'undefined' && openingStillOnly, falas:/g)??[]).length,1)
  const gate=route.match(/const noVisualReference = [^\n]+\n\s+![^\n]+/)?.[0]
  assert.ok(gate)
  const stills=[null,'https://example.invalid/second.jpg',null]
  const allow=(timing={},kling4Timing={},approvedStills=[],kling4ApprovedStills=[]) =>
    runInNewContext(gate+'\nnoVisualReference',{ru:timing.referenciaUnica,e:{timing,approvedStills},kling4Timing,kling4ApprovedStills},{timeout:1000})
  assert.equal(allow(),true)
  assert.equal(allow({},{},stills),false)
  assert.equal(allow({},{},[],stills),false)
  for (const timing of [{fixedCharacter:{}},{referenciaUnica:{}}]) {
    assert.equal(allow(timing),false)
    assert.equal(allow({},timing),false)
  }
})
function short(shots, lines, opts={}) {
  const timing={voiceovers:lines,wordsPerSecond:2.4,clipSeconds:15,manualShots:opts.manual}
  const {model,input}=wire(shots,opts.photo?['https://example.invalid/start.jpg']:[],timing)
  const base=adapt('on',model,input).entrada.prompt
  const policy=cartoonShotPolicy(opts.brief??lines.join(' '),opts.original,!!opts.literal,opts.plan??[])
  const result=direct(base,{look:opts.look??'animated3d',casaExata:false,plannerShots:policy,falas:lines,modos:opts.modes,manualShots:opts.manual,noVisualReference:opts.noVisualReference})
  assert.deepEqual(result.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm),base.match(/^\d+-\d+ s \(shot \d+, hard cut\)/gm))
  return opts.header ? result : result.split('\n').slice(1)
}
for (const look of ['animated3d','photoreal','anime']) {
  await check('15 s keep observation distinct from handling '+look,()=>{
    const run=(line,options={},opening='The girl arrives.',last='A bell rings.')=>
      short([opening,'The girl lifts the box. Soft daylight.','A bell rings.'],
        ['The girl arrives.',line,last],{look,manual:false,noVisualReference:true,...options})[1]
    for(const line of ['The girl watches the box.','A menina observa a caixa.','La niña observa la caja.']) {
      assert.match(run(line),/The girl watches the box\. Soft daylight\./)
    }
    for(const line of ['The boy watches the box.','The girl watches the key.','She watches the box.',
      'The girl watches the box and then lifts it.','The girl watches the blue box.','The girl watches the box?']) {
      assert.match(run(line),/lifts the box/)
    }
    const text='The girl watches the box.'
    for(const opt of [{manual:true},{manual:undefined},{noVisualReference:false},{noVisualReference:undefined},
      {literal:true},{photo:true},{plan:[{}]},{original:'Lift the box.'}]) assert.match(run(text,opt),/lifts the box/)
    // An unbound media marker can be rejected before provider adaptation.
    // Exercise the direction guard itself without pretending a valid upload.
    const marked=['@Image1 The girl arrives.','The girl lifts the box.','A bell rings.']
    load('lib/cinematic/shotFidelity.ts').restoreObservations(marked,['The girl arrives.',text,'A bell rings.'])
    assert.match(marked[1],/lifts the box/)
    assert.match(run(text,{},undefined,'The previous statement is false.'),/lifts the box/)
    const {independentBeats}=load('lib/cinematic/shotFidelity.ts')
    for(const ambient of ['The leaves rustle.', 'The morning light turns gold on the garden wall.',
      'Autumn leaves fall. The light turns golden.']) {
      assert.equal(independentBeats([text,ambient]),false)
      assert.match(run(text,{},undefined,ambient),/watches the box/)
      assert.match(run(text,{manual:true},undefined,ambient),/lifts the box/)
    }
    for(const veto of ['The girl leaves.', 'The girl turns blue.', 'The light turns the box gold.',
      'The leaves rustle as she lifts it.', 'The leaves rustle. The girl leaves.', 'The leaves rustle. The report is false.']) {
      assert.match(run(text,{},undefined,veto),/lifts the box/)
    }
  })
  await check('15 s verify the whole instruction, including continuity and contact '+look,()=>{
    for(const [speech,visual,hint] of [
      ['the girl opens the door and looks inside','The girl watches a closed door.',/Open the door exactly once/],
      ['the girl looks for the missing dog','The girl sits with a dog.',/Show only the searcher/],
      ['the lighthouse went dark','The lighthouse stands, its beam sweeping across the sea.',/lantern dark and still|Show the changed state/],
      ['the girl presses the button','The girl presses the button.',/press in contact/],
    ]){
      const shots=['A quiet shore.',visual,'A boat passes.']
      const run=(lines,opt={})=>short(shots,lines,{look,manual:false,header:true,...opt})
      assert.match(run(['The sun sets.',speech+'.','Dawn breaks.']),hint)
      for(const opt of [{},{photo:true},{manual:true}]) {
        for(const lines of [['The rumor that',speech,'is false.'],['Is it true that',speech,'tonight?']]){
          const result=run(lines,opt)
          assert.doesNotMatch(result,hint)
          assert.ok(result.includes(visual))
        }
      }
    }
    const speech=['The rumor about the weather was false.','The girl opens the door.','A bird flies through the door.']
    assert.match(short(['A cloud passes.',speech[1],speech[2]],speech,{look,manual:false,header:true}),/Open the door exactly once/)
  })
  await check('15 s reject retracted actions and speculative state changes '+look,()=>{
    const plan=['The girl arrives.','The girl watches the wooden box.','The girl smiles.']
    const action=lines=>short(plan,lines,{look,manual:false})[1]
    for(const lines of [['The rumor that','the girl opens the box','is false.'],
      ['A ideia de que','a menina abre a caixa','é falsa.'],['El rumor de que','la niña abre la caja','es falso.']]){
      assert.ok(action(lines).includes('watches the wooden box.'))
    }
    assert.ok(action(['“Who is there?”','The girl opens the box.','She smiles.']).includes('opens the wooden box.'))
    for(const end of ['Era mentira.', 'Era uma mentira.', 'Fue mentira.', 'Fue una mentira.', 'It was a lie.']) {
      assert.ok(action(['A menina chega.','A menina abre a caixa.',end]).includes('watches the wooden box.'))
    }
    assert.ok(action(['A menina chega.','A menina abre a caixa.','Where is the key?']).includes('opens the wooden box.'))
    const light=lines=>short(['A quiet shore.','The lighthouse shines.','A boat passes.'],lines,{look,manual:false})[1]
    for(const lines of [['It rains.','The lighthouse went dark?','It stays lit.'],
      ['The rumor that','the lighthouse went dark','is false.'],
      ['What if','the keeper was gone','tonight?'],
      ['Será que','o farol apagou','mesmo?'],
      ['La noche cae.','Quizás el faro se apagó.','Una ola.']]){
      assert.doesNotMatch(light(lines),/Show the changed state|Show the absence through clues/)
    }
    for(const lines of [['“Quem está aí?”','O farol se apagou.','Silêncio.'],
      ['It rains.','The lighthouse went dark. Did you hear that?','A wave.'],
      ['Chovia.','O farol apagou, talvez por causa da chuva.','Silêncio.'],
      ['Chovia.','O farol piscou e se apagou.','Silêncio.']]){
      assert.ok(light(lines).includes('Show the changed state'))
    }
    assert.doesNotMatch(light(['It rains.','A wave rose, perhaps because the lighthouse went dark.','A wave.']),/Show the changed state/)
  })
  await check('15 s observation requires the same outfit, actor and setting '+look,()=>{
    const label='Identity: A girl in a red dress. '
    const base='The girl in a red dress lifts the box.'
    const watch='A menina observa a caixa no jardim.'
    const run=(spoken=watch,visual=base,opt={},intro='A menina chega.',first=label+'The girl arrives.')=>
      short([first,label+visual,label+'The girl smiles.'],[intro,spoken,'A menina sorri.'],
        {look,manual:false,noVisualReference:true,...opt})[1]
    assert.ok(run().includes(label+'The girl in a red dress watches the box in the garden.'))
    assert.ok(run('La niña mira la caja.',base,{},'La niña llega.').includes('watches the box.'))
    for(const phrase of ['Uma menina observa a caixa.','A girl watches the box.','Una niña mira la caja.',
      'She watches the box.','The girl watches the book.','The girl watches the box and lifts it.']){
      assert.ok(run(phrase).includes('lifts the box.'))
    }
    for(const visual of [base.replace('red','blue'),base.replace('The girl','A girl'),base.replace('box.','box in the park.')]){
      assert.ok(run(watch,visual).includes(visual))
    }
    assert.ok(run(watch,base,{},'A menina de vestido azul chega.').includes(base))
    assert.ok(run(watch,base,{},'A menina chega.',label+'The girl arrives with her sister.').includes(base))
    for(const opt of [{manual:true},{manual:undefined},{noVisualReference:false},{literal:true},
      {original:'A menina levanta a caixa.'},{plan:[{}]}]) assert.ok(run(watch,base,opt).includes(base))
  })
  await check('15 s only supply a missing prop color on a confirmed clean plan '+look,()=>{
    const card='Identity: A girl in a red dress. '
    const run=(overrides={},item='wooden box',end='A menina sorri.')=>short([
      card+'The girl arrives.',card+'The girl in a red dress watches the '+item+'.',card+'The girl smiles.'
    ],['A menina chega.','A menina abre a caixa azul.',end],{look,manual:false,noVisualReference:true,...overrides})[1]
    assert.ok(run().includes('The girl in a red dress opens the blue wooden box.'))
    for (const opts of [{noVisualReference:undefined},{noVisualReference:false},{manual:true},{manual:undefined},
      {literal:true},{brief:'Uma ideia diferente.'},{original:'A menina não abre a caixa azul.'}]) {
      assert.ok(run(opts).includes('watches the wooden box.'))
    }
    for (const prop of ['red wooden box','wooden chest']) assert.ok(run({},prop).includes('watches the '+prop+'.'))
    assert.ok(run({},undefined,'A caixinha vermelha cai.').includes('watches the wooden box.'))
  })
  await check('15 s explicit introduction survives the final adapter '+look,()=>{
    const card='Identity: A girl in a red dress. '
    const shots=[card+'The girl arrives.',card+'The girl in a red dress watches the wooden box.',card+'The girl smiles.']
    for(const [intro,next,allow] of [
      ['Ana, a menina, chega.','Ana abre a caixa.',true],
      ['Ana, a menina de vestido vermelho, chega.','Ela abre a caixa.',true],
      ['A menina chega de vestido vermelho.','Ela abre a caixa.',true],
      ['A menina com uma chave chega.','A menina abre a caixa.',true],
      ['Mia, the girl in a red dress, waits.','She opens the box.',true],
      ['Eva, la niña del vestido rojo, llega.','Eva abre la caja.',true],
      ['Eva, la niña, llega.','La nin\u0303a abre la caja.',true],
      ['Nina, a menina, chega.','Nina abre a caixa.',true],
      ['Ana, a menina, chega.','Nina abre a caixa.',false],
      ['Ana chega.','Ana abre a caixa.',false],
      ['Ana, a menina, chega.','Bia abre a caixa.',false],
      ['Ana, a menina, chega com Bia.','Ela abre a caixa.',false],
      ['A menina vê a irmã.','Ela abre a caixa.',false],
      ['O menino chega.','A menina abre a caixa.',false],
      ['A menina chega.','Ele abre a caixa.',false],
      ['A menina chega.','Ela abre a porta.',false],
      ['A menina chega.','Ela não abre a caixa.',false],
      ['A menina de vestido azul chega.','A menina abre a caixa.',false],
      ['A menina chega de vestido azul.','A menina abre a caixa.',false],
    ]){
      const speech=[intro,next,'A menina sorri.']
      const lines=short(shots,speech,{look,manual:false})
      assert.ok(lines[1].includes(allow?'opens the wooden box':'watches the wooden box'),lines[1])
      if (!allow) continue
      for(const opt of [{manual:true},{literal:true},{plan:[{}]},{original:'A menina fecha a caixa.'},
        {brief:'A menina fecha a caixa.'}]) {
        assert.ok(short(shots,speech,{look,manual:false,...opt})[1].includes('watches the wooden box'))
      }
    }
    for (const end of ['Era mentira.', 'Foi mentira.', 'It was a lie.']) {
      const out=short(shots,['A menina chega.','Ela abre a caixa.',end],{look,manual:false})
      assert.ok(out[1].includes('watches the wooden box'),out[1])
    }
    const lines=['A menina chega.','Ela abre a caixa.','Ela sorri.']
    const others=[card+'The girl arrives with her friend.',...shots.slice(1)]
    assert.ok(short(others,lines,{look,manual:false})[1].includes('watches the wooden box'))
  })
  await check('wrapped 15 '+look,()=>{
    const result=short([crowd+tail,hatch+tail,'The fox opens the door.'+tail],
      ['Cuatro gatitos juegan en el parque.',closed,'A raposa abre a porta.'],{look})
    assert.ok(result[0].includes(kids+tail))
    assert.ok(result[1].includes(fixed+tail))
    assert.ok(result[2].includes('opens the blue door'))
    assert.ok(!result.join('').includes('gatitos'))
  })
}
for(const suffix of [tail,'. Mouth closed, no speaking.','. '+motion+' '+tail.slice(2)]) {
  await check('suffix '+suffix.slice(0,18),()=>{
    const corrected = reconcileShots([hatch+suffix,crowd+suffix],[closed,'Four kittens play.'])
    assert.deepEqual([...corrected],[fixed+suffix,kids+suffix])
    assert.deepEqual([...reconcileShots(corrected,[closed,'Four kittens play.'])],[...corrected])
  })
}
for(const [v,s] of [['No other door in the ground',closed],['A second door opens in the ground',closed],
  ['The hatch is not in the ground',closed],[hatch,'Is the blue door in the tree shut?'],
  [crowd,'If four kittens play.'],[crowd,'Only four kittens play.'],[crowd,'Never show four kittens.'],
  [crowd,'Three kittens arrive and four kittens leave.'],['One of three kittens plays','Four kittens play.'],
  ['Three kittens play, no other pets','Four kittens play.'],['Three kittens play, no readable text on the banner','Four kittens play.']]) {
  await check('preserve '+s,()=>assert.equal(reconcileShots([v+tail],[s])[0],v+tail))
}
for (const marker of ['@Image1', '<IMAGE_REF_0>', '@video2', '@Audio3']) {
  await check('preserve reference '+marker,()=>{
    const shot = marker+' opens a wooden hatch in the ground'+tail
    assert.equal(reconcileShots([shot],[closed])[0],shot)
    assert.notEqual(reconcileShots([shot.slice(marker.length+1)],[closed])[0],shot.slice(marker.length+1))
  })
}
await check('Portuguese location',()=>{
  assert.equal(reconcileShots(['Two dogs run.'+tail],['Três cachorras brincam no parque.'])[0],'Three dogs run.'+tail)
})
for(const manual of [false,true]) await check('preserve storyboard and safety '+manual,()=>{
  const passive='The fox looks at the chest'
  const result=short([passive+tail,crowd+tail,hatch+tail],
    [ordered[0],'Four kittens play.',closed],{manual})
  assert.ok(result[0].includes((manual?passive:'The fox opens the chest')+tail))
  assert.ok(result[1].includes((manual?crowd:kids)+tail))
  assert.ok(result[2].includes((manual?hatch:fixed)+tail))
})
const wrong = [ordered[0],ordered[1],ordered[0]]
const pt = ['A raposa abre o baú.', 'A raposa pega a chave.', 'A raposa fecha o baú.']
const es = ['El zorro abre el cofre.', 'El zorro recoge la llave.', 'El zorro cierra el cofre.']
for(const lines of [ordered,pt,es]) await check('return '+lines[0],()=>{
  const result=short(wrong,lines,{original:ordered.join(' '),photo:true})
  assert.match(result[0],/opens the chest/)
  assert.match(result[2],/closes the chest/)
})
for (const opt of [{literal:true},{plan:[{}]},{brief:'Open and close the chest.'},{original:'The fox opens the chest.'},
  {look:'photoreal'},{look:'anime'},{modes:{fiel:'off'}},{modes:{identidade:'off'}},{modes:{continuidade:'off'}}]) {
  await check('preserve '+JSON.stringify(opt),()=>assert.match(short(wrong,ordered,opt)[2],/opens the chest/))
}
for(const last of ['The fox closes the chest?', 'The fox closes the box.', 'The rabbit closes the chest.',
  'The fox closes the red chest.', 'The fox closes the chest in a dream.', 'The fox never closes the chest.']) {
  await check('deny '+last,()=>assert.match(short(wrong,[...ordered.slice(0,2),last],{brief:ordered.join(' ')})[2],/opens the chest/))
}
await check('word-for-word',()=>{
  const speech=Array.from({length:2},()=>Array(30).fill('voice').join(' ')).join(' ')
  const a={cenas:Array.from({length:2},()=>({voiceover:Array(30).fill('voice').join(' ')})),narracaoCompleta:speech,
    duracoes:[15,15],palavrasPorSegundo:2.1,frasesDaCena:s=>[s]}
  assert.ok(time(a))
  assert.equal(time({...a,narracaoCompleta:speech.replace('voice','other')}),null)
  assert.equal(time({...a,frasesDaCena:s=>[s.replace('voice','other')]}),null)
})
for(const seconds of STANDARD_DURATIONS.filter(s=>s>15)) for(const aspecto of ['9:16','16:9']) for(const cartoon of [undefined,{lead:{sheet:'Green dragon with orange wings'}}]) {
  const label=[seconds,aspecto,cartoon?'cartoon':'film'].join(' ')
  const voice=['Four kittens play in the park.',closed,'The fox opens the blue door.',
    'Inside the room a candle glows softly.', 'The small lantern brightens the room.', 'The candle illuminates the entire room.']
  const args={modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto,cartoon,
    cenas:voice.map((voiceover,i)=>({voiceover,prompt:([crowd+tail,hatch+tail][i]??voiceover),seconds:seconds/6})),
    narracaoCompleta:voice.join(' '),guias0812:true}
  const submit=async (_input,model)=>({requestId:'offline',model})
  const original=await dispatch({...args,submit})
  await check('manual '+label,()=>{
    const manual=plan({...args,manualShots:true})
    assert.ok(manual.blocos.some(b=>b.input.prompt.includes(hatch)))
    assert.ok(manual.blocos.some(b=>b.input.prompt.includes(crowd)))
    assert.equal(manual.blocos.map(b=>b.narracaoDoBloco).join(' '),args.narracaoCompleta)
  })
  await check('alignment '+label,()=>{
    assert.equal(original.ok,true)
    assert.equal(original.clipSeconds.reduce((n,s)=>n+s,0),seconds)
    assert.equal(original.posts,Math.ceil(seconds/15))
    assert.ok(original.prompts.join('').includes(fixed))
    assert.ok(original.prompts.join('').includes(kids))
    assert.equal(original.narracoes.join(' '),args.narracaoCompleta)
  })
  await check('same length different script '+label,()=>{
    const old=args.cenas.map(c=>({...c,voiceover:c.voiceover.replace(/^\S+/, 'Stale')}))
    const frozen=JSON.stringify(old)
    const next=plan({...args,cenas:old,modosGuias0812:{g3:'public'}})
    assert.equal(next.blocos.map(b=>b.narracaoDoBloco).join(' '),args.narracaoCompleta)
    assert.ok(!next.blocos.some(b=>b.input.prompt.includes('Stale')))
    assert.equal(JSON.stringify(old),frozen)
  })
  await check('obsolete directions '+label,()=>{
    const current = 'The rain starts falling in the valley. The friends run home before the storm.'
    const old = 'Stale instructions sent to an earlier storyboard. Stale instructions never belonged in the movie.'
    const scenes = Array.from({length:Math.ceil(seconds/15)},()=>({prompt:'Two friends walk home.',voiceover:old}))
    const finalText = scenes.map(()=>current).join(' ')
    const next=plan({...args,cenas:scenes,narracaoCompleta:finalText})
    assert.ok(!next.blocos.some(b=>b.input.prompt.includes('Stale')))
    assert.equal(next.blocos.map(b=>b.narracaoDoBloco).join(' '),finalText)
  })
  await check('review '+label,async()=>{
    const reviewed=await dispatch({...args,submit,revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map((b,i)=>i?b.prompt.replace(/\n0-/, '\n1-'):b.prompt.split('\n').slice(0,-1).join('\n')),
      narracoes:blocos.map(()=> 'Invented narration.')
    })})
    assert.deepEqual(reviewed.prompts,original.prompts)
    assert.deepEqual(reviewed.narracoes,original.narracoes)
    assert.equal(reviewed.posts,original.posts)
  })
  await check('safe visual correction '+label,async()=>{
    const revised=await dispatch({...args,submit,revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace('play in the park','play in the sunny park')),
      narracoes:blocos.map(b=>b.narracaoDoBloco)
    })})
    assert.ok(revised.prompts.some(p=>p.includes('sunny park')))
    assert.deepEqual(revised.clipSeconds,original.clipSeconds)
    assert.deepEqual(revised.narracoes,original.narracoes)
    assert.equal(revised.posts,original.posts)
  })
}
for (const seconds of STANDARD_DURATIONS.filter(s=>s>15)) {
  await check('stock camera and confirmed final observation '+seconds,async()=>{
    const {promptDaCenaKling4,eixoCurtoKling4}=load('lib/cinematic/cenaKling4.ts')
    const {deriveStyleAnchor}=load('lib/cinematic/sceneStyle.ts')
    const n=Math.ceil(seconds/15)
    const lines=Array(n-1).fill('The girl smiles.').concat('A menina observa a caixa.')
    const story=lines.join(' ')
    const style=deriveStyleAnchor(story,undefined,'photoreal')
    const scenes=lines.map((voiceover,i)=>({voiceover,seconds:seconds/n,
      prompt:promptDaCenaKling4(i===n-1?'The girl opens the box.':'The girl smiles.',style,i)}))
    const captured=[]
    const r=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,
      aspecto:'9:16',manualShots:false,cenas:scenes,narracaoCompleta:story,confirmsSequence:cartoonShotPolicy(story,null,false,[]).confirmsSequence,
      submit:async(input,model)=>{captured.push(input.prompt);return {requestId:'offline',model}},
      revisarBlocos1112:async({blocos})=>({
        prompts:blocos.map(b=>b.prompt.replaceAll('watches the box','opens the box')),
        narracoes:blocos.map(b=>b.narracaoDoBloco)
      })})
    const last=captured.at(-1).split('\n').at(-1)
    // The stock axis stays only when it fits the action (KINEO-ENQUADRAMENTO-CABE-2612); the corrected action always stays.
    const fits=load('lib/cinematic/enquadramento2612.ts').enquadramentoCabe2612(eixoCurtoKling4(n-1),'The girl opens the box.')
    assert.ok(last.includes((fits?eixoCurtoKling4(n-1)+'. ':'film. ')+'The girl watches the box.'))
    assert.doesNotMatch(last,/opens the box|Final shot, medium-wide/)
    assert.equal(r.narracoes.join(' '),story)
    assert.equal(r.clipSeconds.reduce((a,b)=>a+b,0),seconds)
    const {restoreObservations}=load('lib/cinematic/shotFidelity.ts')
    const framing={axis:eixoCurtoKling4,limit:load('lib/cinematic/omniMultiBloco0612.ts').OMNI_SHOT_MAX_CODEPOINTS}
    for(const [text,prompt] of [
      ['A menina observa o farol.','The girl lifts the lantern.'],
      ['A menina observa a caixa.',eixoCurtoKling4(n)+'. The girl lifts the box.'],
    ]){
      const original=scenes.map(s=>s.prompt)
      original[n-1]='Photoreal film. '+prompt
      const shots=original.slice()
      restoreObservations(shots,[...lines.slice(0,-1),text],framing)
      assert.deepEqual(shots,original)
    }
    const full=scenes.map(s=>s.prompt)
    const tail=' Mouth closed, no speaking.'
    const extra=' Warm light.'.repeat(Math.floor((framing.limit-full[n-1].length)/' Warm light.'.length))
    full[n-1]=full[n-1].replace(tail,extra+tail)
    restoreObservations(full,[...lines.slice(0,-1),'A menina observa a caixa no jardim.'],framing)
    assert.ok(full[n-1].includes('The girl watches the box in the garden.'))
    assert.ok(full[n-1].endsWith(tail))
    assert.ok(full[n-1].length<=framing.limit)
  })
}
for (const seconds of STANDARD_DURATIONS.filter(s=>s>15)) for (const cartoon of [undefined,{lead:{name:'Ana',sheet:'A girl in a red dress'}}]) {
  await check('confirmed observation survives card reordering and length cap '+seconds+' '+!!cartoon,async()=>{
    const label='Identity: A girl in a red dress. '
    const lines=['A menina chega.','A menina observa a caixa no jardim.','A menina sorri.']
    const story=lines.join(' ')
    const {confirmsSequence}=cartoonShotPolicy(story,null,false,[])
    for (const tail of ['', ' Warm light.'.repeat(45)]) {
      const scenes=['The girl arrives.', 'The girl in a red dress lifts the box.'+tail, 'The girl smiles.']
        .map((v,i)=>({prompt:label+v,voiceover:lines[i],seconds:seconds/3}))
      const submitted=[]
      const r=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,
        aspecto:'9:16',cartoon,manualShots:false,cenas:scenes,narracaoCompleta:story,confirmsSequence,
        submit:async(input,model)=>{submitted.push(input.prompt);return {requestId:'offline',model}},
        revisarBlocos1112:async({blocos})=>({
          prompts:blocos.map(b=>b.prompt.split('\n').map((s,i)=>i?s.replace('watches the box','lifts the box'):s).join('\n')),
          narracoes:blocos.map(b=>b.narracaoDoBloco)
        })})
      const shots=submitted.flatMap(p=>p.split('\n').slice(1))
      assert.ok(shots.some(s=>s.includes('The girl in a red dress watches the box in the garden.')))
      assert.ok(!shots.some(s=>s.includes('lifts the box')))
      assert.ok(scenes[1].prompt.includes('lifts the box.'))
      assert.equal(r.narracoes.join(' '),story)
      assert.equal(r.clipSeconds.reduce((n,t)=>n+t,0),seconds)
    }
  })
  await check('protect observation and keep the short ending separate '+seconds+' '+!!cartoon,async()=>{
    const run=async (prior,ending,revise=false)=>{
      const lines=Array(Math.ceil(seconds/15)-2).fill('The girl arrives in a garden.').concat(prior,ending)
      const scenes=lines.map((voiceover,i)=>({voiceover,prompt:i===lines.length-1?'A light glows.':
        voiceover.replace('watches','lifts'),seconds:seconds/lines.length}))
      const story=lines.join(' ')
      const r=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,
        aspecto:'9:16',cartoon,manualShots:false,cenas:scenes,narracaoCompleta:story,
        confirmsSequence:cartoonShotPolicy(story,null,false,[]).confirmsSequence,
        submit:async(_,model)=>({requestId:'offline',model}),
        revisarBlocos1112:revise?async({blocos})=>({
          prompts:blocos.map(b=>b.prompt.replaceAll('watches the wooden box','lifts the wooden box').replace('A light glows.','A light glows softly.')),
          narracoes:blocos.map(b=>b.narracaoDoBloco)
        }):undefined})
      assert.equal(r.narracoes.join(' '),story)
      assert.equal(r.clipSeconds.reduce((n,t)=>n+t,0),seconds)
      return r.prompts.flatMap(p=>p.split('\n').slice(1))
    }
    const first='The girl watches the wooden box.'
    for(const ending of ['A light glows.','The leaves rustle.']) {
      const shots=await run(first,ending,true)
      assert.ok(shots.some(s=>s.includes(first)))
      assert.ok(!shots.some(s=>s.includes('lifts the wooden box')))
      assert.ok(!shots.at(-1).includes(first))
      assert.ok(shots.at(-1).includes('A light glows softly.'))
    }
    assert.ok(!(await run('The girl opens locker B.','She smiles.')).at(-1).includes('opens locker B'))
    for(const [before,after] of [['The girl gives a letter to Dr.','Brown.'],
      ['Her friend Ben Jr.','waves goodbye.'],['The girl nods to J.','Brown.']]) {
      assert.ok((await run(before,after)).at(-1).includes(before))
    }
  })
  await check('do not carry an invented action to the next part '+seconds+' '+!!cartoon,async()=>{
    const lines=['The girl watches the wooden box.', 'The girl smiles in the garden.', 'The girl opens the book.', 'The girl walks home.'].slice(0,Math.ceil(seconds/15))
    const scenes=lines.map((voiceover,i)=>({voiceover,prompt:i?voiceover:'The girl lifts the wooden box.',seconds:seconds/lines.length}))
    const story=lines.join(' ')
    const {confirmsSequence}=cartoonShotPolicy(story,null,false,[])
    for(const [over,keep] of [[{},false],[{manualShots:true},true],[{confirmsSequence:undefined},true],
      [{cenas:scenes.map((c,i)=>i===1?{...c,stillUrl:'https://example.invalid/approved.jpg'}:c)},true]]) {
      const r=await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
        cartoon,manualShots:false,cenas:scenes,narracaoCompleta:story,confirmsSequence,...over,
        submit:async(_,model)=>({requestId:'offline',model}),revisarBlocos1112:async e=>judge({...e,protagonista:null,rubricaNaFala:false})})
      assert.equal(r.prompts.some(p=>p.includes('lifts the wooden box')),keep)
      if(!keep)assert.ok(r.prompts[0].includes(lines[0]))
      assert.equal(r.narracoes.join(' '),story)
      assert.equal(scenes[0].prompt,'The girl lifts the wooden box.')
    }
  })
  await check('recurring card in '+seconds+'s '+(cartoon?'Cartoon':'Film'),async()=>{
    const lines=['A menina chega.', 'A menina abre a caixa no jardim.', 'Ela sorri.', 'Uma luz brilha.', 'O sol surge.', 'A menina acena.']
    const card='Identity: A girl in a red dress. '
    const actions=['The girl arrives.', 'The girl in a red dress watches the wooden box.', 'The girl smiles.', 'A light glows.', 'The sun rises.', 'The girl waves.']
    const scenes=actions.map((v,i)=>({voiceover:lines[i],prompt:card+v,seconds:seconds/6}))
    const story=lines.join(' ')
    const {confirmsSequence}=cartoonShotPolicy(story,null,false,[])
    const args={modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
      estiloVisual:cartoon?'3D animated film':'Photoreal film',cartoon,manualShots:false,cenas:scenes,
      narracaoCompleta:story,confirmsSequence,submit:async (_,model)=>({requestId:'offline',model})}
    const initial=JSON.stringify(scenes)
    const bodies=r=>r.prompts.flatMap(p=>p.split('\n').slice(1))
    const run=await dispatch(args)
    const gesture='The girl in a red dress opens the wooden box in the garden.'
    assert.equal(bodies(run).filter(s=>s.includes(gesture)).length,1)
    const blueStory=story.replace('caixa','caixa azul')
    const blueScenes=scenes.map(c=>({...c,voiceover:c.voiceover.replace('caixa','caixa azul')}))
    const blueArgs={...args,cenas:blueScenes,narracaoCompleta:blueStory,confirmsSequence:cartoonShotPolicy(blueStory,null,false,[]).confirmsSequence}
    const blueGesture='The girl in a red dress opens the blue wooden box in the garden.'
    assert.equal(bodies(await dispatch(blueArgs)).filter(s=>s.includes(blueGesture)).length,1)
    const withPhoto=await dispatch({...blueArgs,cenas:blueScenes.map((c,i)=>i===1?{...c,stillUrl:'https://example.invalid/frame.jpg'}:c)})
    assert.ok(bodies(withPhoto).every(s=>!s.includes(blueGesture)))
    const revised=await dispatch({...args,revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace('opens the wooden box','closes the wooden box').replace('A light glows.', 'A light glows softly.')),
      narracoes:blocos.map(b=>b.narracaoDoBloco)
    })})
    assert.equal(bodies(revised).filter(s=>s.includes(gesture)).length,1)
    assert.ok(bodies(revised).some(s=>s.includes('A light glows softly.')))
    assert.deepEqual(run.clipSeconds,revised.clipSeconds)
    assert.deepEqual(run.narracoes,revised.narracoes)
    const alreadyRight=scenes.map((c,i)=>i===1?{...c,prompt:card+gesture}:c)
    const active=await dispatch({...args,cenas:alreadyRight,revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace('opens the wooden box','closes the wooden box')),
      narracoes:blocos.map(b=>b.narracaoDoBloco)
    })})
    assert.equal(bodies(active).filter(s=>s.includes(gesture)).length,1)
    for(const opts of [{manualShots:true},{manualShots:undefined},{confirmsSequence:undefined},
      {confirmsSequence:()=>false},{narracaoCompleta:story+' Mudou.'},
      {cenas:scenes.map((c,i)=>i?c:{...c,stillUrl:'https://example.invalid/frame.jpg'})},
      {referencias:[{nome:'Ana',url:'https://example.invalid/ref.jpg'}]}]) {
      const other=await dispatch({...args,...opts})
      assert.ok(bodies(other).some(s=>s.includes('watches the wooden box')))
      assert.ok(bodies(other).every(s=>!s.includes(gesture)))
    }
    assert.equal(JSON.stringify(scenes),initial)
  })
}
for (const seconds of STANDARD_DURATIONS.filter(s=>s>15)) for (const cartoon of [undefined,{lead:{name:'Ana',sheet:'A girl in a red dress'}}]) {
  await check('review keeps authored cutaways '+seconds+(cartoon?' Cartoon':' Film'),async()=>{
    const n=Math.ceil(seconds/15)
    const lines=['The girl opens the wooden box.', 'A rose lies on the floor.',
      'The girl walks into the room.', 'A small butterfly escapes the garden.'].slice(0,n)
    lines[n-1]+=' Fade to black.'
    const scenes=['Empty room. Mouth closed, no speaking.', 'A red rose lies on the floor. A big red title appears.',
      'The girl in a red dress walks into the room.', 'A small butterfly escapes the garden.'].slice(0,n)
      .map((prompt,i)=>({prompt,voiceover:lines[i],seconds:seconds/n}))
    for (const manualShots of [true,false]) {
      let calls=0,reviewed
      const args={modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,
        aspecto:'9:16',cartoon,manualShots,cenas:scenes,narracaoCompleta:lines.join(' '),
        submit:async (_,model)=>{calls++;return {requestId:'offline',model}}}
      const original=await dispatch(args)
      const count=calls
      const result=await dispatch({...args,revisarBlocos1112:async e=>{
        reviewed=judge({...e,protagonista:null,rubricaNaFala:false})
        return reviewed
      }})
      assert.equal(calls-count,count)
      assert.deepEqual(result.clipSeconds,original.clipSeconds)
      assert.deepEqual(result.narracoes,original.narracoes)
      assert.ok(result.narracoes.join(' ').includes('Fade to black.'))
      assert.ok(original.prompts.join(' ').includes('red title'))
      assert.ok(!result.prompts.join(' ').includes('red title'))
      assert.equal(reviewed.consertos.some(c=>c.tipo==='cena_sem_acao'),!manualShots)
      const first=r=>r.prompts[0].split('\n')[1]
      if (manualShots) assert.equal(first(result),first(original))
      else {
        assert.ok(first(result).includes('Depict this exact action and setting: The girl opens the wooden box. Empty room.'))
        const qScenes=scenes.map((c,i)=>i?c:{...c,voiceover:'The girl opens the wooden box?'})
        const question=await dispatch({...args,cenas:qScenes,narracaoCompleta:qScenes.map(c=>c.voiceover).join(' '),
          revisarBlocos1112:async e=>judge({...e,protagonista:null,rubricaNaFala:false})})
        assert.ok(question.narracoes.join(' ').includes('The girl opens the wooden box?'))
        assert.ok(first(question).includes('Empty room.'))
        assert.ok(!first(question).includes('Depict this exact action'))
        assert.deepEqual(question.clipSeconds,original.clipSeconds)
        const factThenQuestion=scenes.map((c,i)=>i?c:{...c,voiceover:'The girl opens the box. Why?'})
        const fact=await dispatch({...args,cenas:factThenQuestion,narracaoCompleta:factThenQuestion.map(c=>c.voiceover).join(' '),
          revisarBlocos1112:async e=>judge({...e,protagonista:null,rubricaNaFala:false})})
        assert.ok(first(fact).includes('Depict this exact action and setting: The girl opens the box. Empty room.'))
        assert.ok(fact.narracoes.join(' ').includes('The girl opens the box. Why?'))
        for (const joined of [false,true]) {
          const split=scenes.map((c,i)=>i!==0||!joined?c:{...c,voiceover:c.voiceover.slice(0,-1)})
          const altered=await dispatch({...args,cenas:split,
            narracaoCompleta:joined?split.map(c=>c.voiceover).join(' '):'Different story. '+lines.join(' '),
            revisarBlocos1112:async e=>judge({...e,protagonista:null,rubricaNaFala:false})})
          assert.ok(!first(altered).includes('Depict this exact action and setting:'))
        }
      }
    }
  })
}
for (const seconds of STANDARD_DURATIONS.filter(s=>s>15)) for(const animated of [true,false]) {
  await check('keep the final scene when a closing report is denied '+seconds+' '+animated,async()=>{
    const n=Math.ceil(seconds/15)
    const garden='The girl walks through the garden.'
    const box='The girl watches the locked wooden box.'
    for (const [voiceover,visual,forbidden] of [
      ['It is false that '+'near the garden, '.repeat(32)+'the girl opens the wooden box.',box,/girl opens the wooden box/],
      ['The girl opens the wooden box？',box,/girl opens the wooden box/],
      ['Does she open the box?',box,/Final shot, medium-wide framing[^:]*: The girl walks/],
      ['The rumor that the girl presses the button is false.','The girl presses the button.',/press in contact|is false/],
    ]) {
      const cenas=Array.from({length:n},(_,i)=>({prompt:i===n-1?visual:garden,voiceover:i===n-1?voiceover:garden,seconds:seconds/n}))
      const narracaoCompleta=cenas.map(c=>c.voiceover).join(' ')
      const args={modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
        manualShots:false,cartoon:animated?{lead:{name:'Ana',sheet:'A girl in a red dress'}}:undefined,cenas,narracaoCompleta}
      const result=await dispatch({...args,submit:async(_,model)=>({requestId:'offline',model}),
        revisarBlocos1112:async e=>judge({...e,protagonista:null,rubricaNaFala:false})})
      assert.equal(result.narracoes.join(' '),narracaoCompleta)
      assert.doesNotMatch(result.prompts.join('\n'),forbidden)
      assert.ok(result.prompts.at(-1).includes(visual))
      const edited=plan({...args,narracaoCompleta:garden+' What happens next?'})
      assert.ok(!edited.blocos.at(-1).input.prompt.includes('Final shot, medium-wide framing'))
    }
  })
  await check('questions stay in the voice across sentence cuts '+seconds+' '+animated,()=>{
    const n=Math.ceil(seconds/15)
    const lines=Array.from({length:n},(_,i)=>i
      ? 'A quiet summer breeze gently carries leaves across the garden. '.repeat(Math.ceil((seconds*2.79-12)/((n-1)*10))).trim()
      : 'The girl opens the wooden box? No, she leaves the box locked.')
    const cenas=lines.map((voiceover,i)=>({prompt:i?'Leaves float above the garden.':'The girl watches the locked wooden box.',voiceover,seconds:seconds/n}))
    for (const mode of ['public','off']) {
      const r=plan({modo:'public',casaExata:false,segundosAlvo:seconds,aspecto:'9:16',manualShots:false,
        estiloVisual:animated?'3D animated film':'Photoreal film',cartoon:animated?{lead:{name:'Ana',sheet:'A girl in a red dress'}}:undefined,
        cenas,narracaoCompleta:lines.join(' '),modoFalaXImagem0912:mode,palavrasPorSegundo:2.79})
      assert.equal(!!r.falaXImagem0912,mode==='public')
      const body=r.blocos.flatMap(b=>b.input.prompt.split('\n').slice(1))
      assert.ok(body[0].includes('watches the locked wooden box.'))
      assert.ok(!body.some(s=>s.includes('Depict this exact action')&&s.includes('?')))
      assert.equal(r.blocos.map(b=>b.narracaoDoBloco).join(' '),lines.join(' '))
    }
  })
}
async function checkSplitReview(args,original,gesture,state) {
  let sent=0
  const revised=await dispatch({...args,submit:async (_,model)=>{sent++;return {requestId:'offline',model}},
    revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map(b=>b.prompt.split('\n').map((line,i)=>!i?line:line
        .replace(gesture+' the wooden box',(gesture==='opens'?'closes':'opens')+' the wooden box')
        .replace('keeps the wooden box '+state+' in','keeps the wooden box '+(state==='open'?'closed':'open')+' in')
        .replace('The girl arrives.', 'The girl arrives slowly.')).join('\n')),
      narracoes:blocos.map(b=>b.narracaoDoBloco)
    })
  })
  assert.equal(sent,original.prompts.length)
  assert.deepEqual(revised.narracoes,original.narracoes)
  assert.deepEqual(revised.clipSeconds,original.clipSeconds)
  const bodies=r=>r.prompts.flatMap(p=>p.split('\n').slice(1))
  assert.ok(bodies(revised).some(s=>s.includes('The girl arrives slowly.')))
  assert.deepEqual(bodies(revised),bodies(original).map(s=>s.replace('The girl arrives.', 'The girl arrives slowly.')))
}
for (const cartoon of [undefined,{lead:{name:'Ana',sheet:'A girl in a red dress'}}]) {
  await check('spoken cut holds the result through the final shot '+(cartoon?'Cartoon':'Film'),async()=>{
    const opening='A menina caminha pelo jardim e escuta o canto dos pássaros entre as árvores perto da casa pela manhã.'
    for (const [verb,gesture,state] of [['abre','opens','open'],['fecha','closes','closed']]) {
      const lines=[opening,'A menina '+verb+' a caixa no jardim.']
      const story=lines.join(' ')
      const scenes=['The girl arrives.','The girl in a red dress watches the wooden box. Mouth closed, no speaking.']
        .map((prompt,i)=>({prompt,voiceover:lines[i],seconds:15}))
      const args={modo:'public',casaExata:true,ehStandard:true,estrelaAtiva:false,segundosAlvo:30,aspecto:'9:16',
        palavrasPorSegundo:1.5,cartoon,manualShots:false,cenas:scenes,narracaoCompleta:story,
        submit:async (_,model)=>({requestId:'offline',model}),confirmsSequence:cartoonShotPolicy(story,null,false,[]).confirmsSequence}
      const timeline=p=>p.blocos.map(b=>[b.narracaoDoBloco,b.planosCurtos.map(s=>[s.cenaIndice,s.start,s.end])])
      const planned=plan(args)
      const control=plan({...args,confirmsSequence:undefined})
      assert.ok(planned.falaXImagem0912)
      assert.deepEqual(timeline(planned),timeline(control))
      assert.ok(!control.blocos.at(-1).planosCurtos.at(-1).prompt.includes('keeps the wooden box'))
      const result=await dispatch(args)
      const beats=result.prompts.flatMap(s=>s.split('\n').slice(1))
      assert.equal(beats.filter(s=>s.includes(gesture+' the wooden box')).length,1)
      assert.ok(beats.at(-1).includes('keeps the wooden box '+state+' in the garden. Mouth closed, no speaking.'))
      assert.ok(!beats.at(-1).includes(lines[1]))
      await checkSplitReview(args,result,gesture,state)
    }
  })
  await check('hold the result of a split beat '+(cartoon?'Cartoon':'Film'),async()=>{
    const role='The girl in a red dress'
    const card='Identity: A girl in a red dress. '
    for (const [spoken,gesture,state] of [['abre','opens','open'],['fecha','closes','closed']]) {
      const lines=['A menina chega.', 'A menina '+spoken+' a caixa no jardim.', 'Ela sorri.']
      const story=lines.join(' ')
      const scenes=['The girl arrives.', role+' watches the wooden box.', 'The girl smiles.'].map((prompt,i)=>
        ({prompt,voiceover:lines[i],seconds:[12,36,12][i]}))
      const args={modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:60,aspecto:'9:16',
        cartoon,manualShots:false,cenas:scenes,narracaoCompleta:story,submit:async (_,model)=>({requestId:'offline',model}),
        confirmsSequence:cartoonShotPolicy(story,null,false,[]).confirmsSequence}
      const planned=plan(args).blocos.flatMap(b=>b.planosCurtos)
      assert.equal(planned.map(p=>p.cenaIndice).join(','),'0,1,1,2')
      assert.ok(planned.every(p=>!p.confirmedAction))
      assert.deepEqual(Array.from(planned,p=>!!p.confirmedSequenceBeat),[false,true,true,false])
      const result=await dispatch(args)
      const beats=result.prompts.flatMap(s=>s.split('\n').slice(1))
      assert.ok(beats[1].includes(role+' '+gesture+' the wooden box in the garden.'))
      assert.ok(beats[2].includes(role+' keeps the wooden box '+state+' in the garden.'))
      await checkSplitReview(args,result,gesture,state)
      assert.equal(beats.filter(s=>s.includes(gesture+' the wooden box')).length,1)
      for (const opts of [{manualShots:true},{confirmsSequence:undefined},
        {cenas:scenes.map(c=>({...c,prompt:card+c.prompt}))},
        {referencias:[{nome:'Ana',url:'https://example.invalid/offline.jpg'}]}]) {
        const control=plan({...args,...opts}).blocos.flatMap(b=>b.planosCurtos)
        assert.ok(control.every(p=>!p.confirmedAction && !p.confirmedSequenceBeat && !p.prompt.includes('keeps the wooden box')))
      }
      const parts=['Se','a menina '+spoken+' a caixa no jardim','ela sorri.']
      const conditional=parts.join(' ')
      for (const verb of ['watches',gesture]) {
        const guarded=plan({...args,narracaoCompleta:conditional,
          cenas:scenes.map((s,i)=>({...s,voiceover:parts[i],prompt:s.prompt.replace('watches',verb)})),
          confirmsSequence:cartoonShotPolicy(conditional,null,false,[]).confirmsSequence})
          .blocos.flatMap(b=>b.planosCurtos).filter(p=>p.cenaIndice===1)
        assert.equal(guarded.length,2)
        assert.ok(guarded.every(p=>p.prompt.includes(verb+' the wooden box') && !p.confirmedAction))
      }
    }
  })
}
console.log(cases+' offline checks, '+failures+' failures')
if(failures) process.exitCode=1
