// Synthetic stories only. Inspect the final adapter text and the numeric
// event separately. No credentials, HTTP requests, rendering or grading.
import { strict as assert } from 'node:assert'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs:25000})
const { propDirections } = load('lib/cinematic/propContinuity.ts')
const { aplicarOmni15Nota95_0812: finish } = load('lib/cinematic/omni15Nota95_0812.ts')
const { cartoonShotPolicy } = load('lib/cinematic/cartoonShotContinuity.ts')
const { inspectFinalShots: inspect, sumShotAudits } = load('lib/cinematic/finalShotAudit.ts')
const cast = [
  ['Ayla','Nilo','a girl in a yellow coat; appearance anchors: green eyes, curly ginger hair',
    'a boy with short black hair; appearance anchors: brown eyes, blue shirt','blue box','red key'],
  ['Lumi','Paco','a fox with orange fur; appearance anchors: green eyes, white tail, blue scarf',
    'a rabbit with white fur; appearance anchors: brown eyes, long ears, purple jacket','green suitcase','yellow ball'],
  ['Zoe','Luna','a girl with blonde hair; appearance anchors: green eyes, long braids',
    'a girl with brown hair; appearance anchors: black eyes, red jacket','purple chest','white lantern'],
]
const setting = 'Setting: where this shot names no place, the same place as the previous shot. '
const head = '15-second vertical 9:16 film, 4 shots with hard cuts. The provided image is the first frame of shot 1. No dialogue.'
const times = ['0-4','4-8','8-12','12-15']
const audits = []
let controls = 0, conflicts = 0
for (const [a,b,first,second,box,object] of cast) {
  const lines = [a+' opens the '+box+'.', b+' holds the '+object+'.', a+' lifts the '+box+'.', b+' lifts the '+object+'.']
  const left = 'Identity: '+a+', '+first+'. ', right = 'Identity: '+b+', '+second+'. '
  const parts = [left, 'Wide shot. '+right+setting, 'Medium shot. '+setting, 'Wide shot. '+right].map((p,i)=>'3D animated film. '+p+lines[i])
  const input = [head,...parts.map((part,i)=>times[i]+' s (shot '+(i+1)+', hard cut): '+part)].join('\n')
  const sections = lines.map(s=>({pexelsQuery:s,descricao:s,voiceover:s}))
  const groups = [[0],[1,2],[3]]
  const shotSources = {sections,groups}
  const ctx = {look:'animated3d',casaExata:false,manualShots:false,openingStillOnly:true,noVisualReference:false,
    falas:lines,plannerShots:cartoonShotPolicy(lines.join(' '),null,false,[]),shotSources}
  const base = finish(input,{...ctx,shotSources:undefined})
  const output = finish(input,ctx)
  const rows = output.split('\n')
  assert.equal(rows.length,5)
  assert.ok(rows[1].includes(lines[0]+' Keep the lid open across the cut.'))
  assert.ok(rows[2].includes(lines[1]+' Maintain the grip at its initial height'))
  assert.ok(rows[3].includes(lines[2]+' Move the whole container with its lid already open.'))
  assert.ok(rows[3].includes('Match the returning subject to shot 1.'))
  assert.ok(rows[4].includes(lines[3]+' Start the lift only now, once'))
  const directions = propDirections(parts,lines,shotSources)
  assert.equal(directions.reduce((s,note)=>s.replace(' '+note,''),output),base)
  assert.equal(inspect(base,lines).missingIdentity,1)
  const result = inspect(output,lines)
  assert.equal(result.checked,4)
  assert.equal(result.missingIdentity,0)
  assert.equal(result.mismatched,0)
  assert.ok(Object.values(result).every(Number.isSafeInteger))
  audits.push(result)
  for (const change of [{manualShots:true},{manualShots:undefined},{openingStillOnly:false},{noVisualReference:true},
    {preserveEditorMotion:true},{modos:{continuidade:'off'}},{modos:{identidade:'off'}},{plannerShots:false},
    {plannerShots:cartoonShotPolicy(lines.join(' '),'Different ending.',false,[])},
    {shotSources:{sections,groups:[[0],[2,1],[3]]}},{shotSources:{groups,sections:sections.slice(1)}},
    ...['voiceover','pexelsQuery','descricao'].map(field=>({shotSources:{groups,sections:sections.map((s,i)=>i===2?{...s,[field]:'Something else.'}:s)}}))
  ]) {
    assert.equal(finish(input,{...ctx,...change}),finish(input,{...ctx,...change,shotSources:undefined}))
    controls++
  }
  for (const [from,to,key] of [
    [lines[2],lines[2].replace(a+' ',b+' '),'actor'],
    [lines[2],lines[2].replace('lifts','closes'),'action'],
    [lines[3],lines[3].replace(object,'black hat'),'object'],
    [lines[2],lines[2].replace(box.split(' ')[0],'golden'),'color'],
    [lines[0],lines[0].replace('opens','closes'),'state'],
    ['Maintain the grip at its initial height until the lifting shot.',
     'Start the lift only now, once, with the same grip.','action'],
    ['Start the lift only now, once, with the same grip.',
     'Maintain the grip at its initial height until the lifting shot.','action'],
    ['Keep the lid open across the cut.',
     'Move the whole container with its lid already open. Do not reopen it.','action'],
    ['Move the whole container with its lid already open. Do not reopen it.',
     'Keep the lid open across the cut.','action'],
    ['Keep the lid open across the cut.', 'Keep the lid closed across the cut.','state'],
    ['Move the whole container with its lid already open. Do not reopen it.',
     'Move the whole container with its lid already closed. Do not close it again.','state'],
    ['Match the returning subject to shot 1.', 'Match the returning subject to shot 2.','actor'],
    [right+lines[3], left+lines[3],'actor'],
  ]) {
    const changed = inspect(output.replace(from,to),lines)
    assert.equal(changed.mismatched,1,key)
    assert.equal(changed[key],1,key)
    conflicts++
  }
  for (const extra of ['Someone else moves.','She lifts it.', 'Then the fox smiles.']) {
    assert.equal(inspect(output.replace(lines[2],lines[2]+' '+extra),lines).skipped,1)
  }
  assert.equal(inspect(output.replace('8-12 s','7-12 s'),lines),undefined)
  assert.equal(inspect(output+'x'.repeat(20000),lines),undefined)
  assert.equal(finish('x'.repeat(20000)+input,ctx),finish('x'.repeat(20000)+input,{...ctx,shotSources:undefined}))
  for (const line of [a+' opens the '+box+'.', b+' lifts the '+box+'.',a+' gives the '+box+' to '+b+'.',
      a+' lifts a '+box+'.',a+' lifts the black '+box.split(' ')[1]+'.', 'She lifts the '+box+'.', a+' does not lift the '+box+'.',
      a+' lifts the '+box+' again.', a+' switches hands.', a+' lifts the '+box+' at the station.',a+' said “lift”.']) {
    const reject = lines.map((v,i)=>i===2?line:v)
    assert.equal(propDirections(parts.map((p,i)=>p.replace(lines[i],reject[i])),reject,null),undefined,line)
    controls++
  }
  assert.equal(propDirections(parts.map((s,i)=>i===3?s.replace(second,first):s),lines,null),undefined)
  assert.equal(inspect(output.replace(lines[2],'The girl lifts the '+box+'.'),lines).skipped,1)
  // An unrelated action is not permission to attach the other pair's directions.
  const different = a+' lifts the red book.'
  const unrelated = propDirections(parts.map(s=>s.replace(lines[2],different)),lines.map((s,i)=>i===2?different:s),null)
  assert.equal(unrelated[2],'')
  assert.match(unrelated[3],/only now/)
  assert.deepEqual(sections,lines.map(s=>({pexelsQuery:s,descricao:s,voiceover:s})))
}
assert.equal(sumShotAudits(audits).checked,cast.length*4)
assert.equal(sumShotAudits(audits).missingIdentity,0)
for (const pair of [
  ['A menina abre a caixa azul.','A menina levanta a caixa azul.'],
  ['La niña abre la caja azul.','La niña levanta la caja azul.'],
  ['The girl opens the blue box.','The girl lifts the blue box.']
]) {
  assert.match(propDirections(pair,pair,null)[1],/already open/)
}
const close = ['The fox closes the green suitcase.','The fox carries the green suitcase.']
assert.match(propDirections(close,close,null)[1],/already closed/)
const hold = ['The boy holds the red key.', 'The boy lifts the red key.']
assert.match(propDirections(hold,hold,null)[1],/only now/)
const plain = hold.map(line=>line.replace('red ',''))
assert.match(propDirections(plain,plain,null)[1],/only now/)
for (const ambiguous of [[hold[0],plain[1]], [hold[0],hold[1].replace('The boy','A boy')]]) {
  assert.equal(propDirections(ambiguous,ambiguous,null),undefined)
}
for (const extra of ['The girl gives the red key to the boy.','The boy lifts the red key.','The boy holds the red key.']) {
  const script = [hold[0],extra,hold[1]]
  assert.equal(propDirections(script,script,null),undefined)
}
console.log('PASS prop continuity', {casts:cast.length, actions:sumShotAudits(audits).checked, controls, conflicts})

// Rehearse the same state change across independent requests. An adversarial
// reviewer tries to advance the key and shut the box. The voice must not move.
const {despacharOmniMultiBloco0612:dispatch} = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const box = 'The girl opens the blue box.'
const raised = 'The girl lifts the blue box.'
const four = [box,hold[0],raised,hold[1]]
async function long(seconds,cartoon,lines,mode) {
  const trace = []
  const original = lines.join(' ')
  const plan = cartoonShotPolicy(original,null,false,[])
  const args = {
    modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
    segundosAlvo:seconds,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:mode==='manual',
    cenas:lines.map((voiceover,i)=>({voiceover,prompt:voiceover,seconds:seconds/lines.length,
      ...(mode==='still' && i===0?{stillUrl:'https://example.invalid/still.png'}:{})})),
    narracaoCompleta:original,referencias:mode==='photo'?[{url:'https://example.invalid/ref.png',descricao:'The girl'}]:[],
    cartoon:cartoon ? {lead:{sheet:'A girl in a yellow jacket.'},editor:mode==='editor'?{matches:()=>true}:undefined} : undefined,
    confirmsSequence:mode==='unconfirmed'?()=>false:plan.confirmsSequence,
    revisarBlocos1112:mode==='attack'?async ({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace(box,'The girl closes the blue box.').replace(hold[0],hold[1])),
      narracoes:blocos.map(b=>b.narracaoDoBloco),
    }):undefined,
    submit:async(input,model)=>{trace.push(input.prompt);return {requestId:'offline',model}},
  }
  const result = await dispatch(args)
  assert.ok(result.ok)
  assert.equal(trace.length,Math.ceil(seconds/15))
  assert.equal(result.narracoes.join(' '),original)
  return {all:trace.join('\n'), audit:result.shotAudit}
}
let defended = 0, safe = 0
for (const seconds of [30,35,45,60]) for (const cartoon of [true,false]) {
  const lines = seconds===35 || seconds===45 ? [box,hold[0],raised] : four
  const base = await long(seconds,cartoon,lines,'normal')
  assert.match(base.all,/already open/)
  assert.equal(base.audit.checked,lines.length)
  assert.equal(base.audit.mismatched,0)
  const control = await long(seconds,cartoon,lines,'attack')
  assert.match(control.all,/The girl opens the blue box\. Keep the lid open across the cut\./)
  assert.doesNotMatch(control.all,/The girl closes the blue box/)
  if (lines===four) assert.ok(control.all.includes(hold[0]+' Maintain the grip'))
  defended++
  for (const mode of ['unconfirmed','manual','photo','still',...(cartoon?['editor']:[])]) {
    const result = await long(seconds,cartoon,lines,mode)
    assert.doesNotMatch(result.all,/Keep the lid|already open|Maintain the grip|Start the lift/)
    safe++
  }
  if (lines!==four) {
    const split = await long(seconds,cartoon,four,'normal')
    assert.ok(split.audit.skipped>0)
    assert.doesNotMatch(split.all,/Keep the lid|already open|Maintain the grip|Start the lift/)
    safe++
  }
}
console.log('PASS long prop continuity', {defended, safe})

const { repeatedMiddleBeat } = load('lib/cinematic/shotFidelity.ts')
for (const prop of ['box','key','book','lantern','ball','suitcase','umbrella']) {
  const transfer = ['The fox holds the blue '+prop+'.','The fox gives the blue '+prop+' to the owl.','The owl carries the blue '+prop+'.']
  for (const wrong of ['The fox gives the red '+prop+' to the owl.', 'The owl gives the blue '+prop+' to the fox.',
    'The fox gives the blue '+prop+' to the dog.']) {
    const repair = repeatedMiddleBeat([transfer[0],wrong,transfer[2]], transfer)
    assert.equal(repair?.index,1)
    assert.equal(repair?.text,transfer[1])
  }
  for (const tricky of ['The fox gives the red '+prop+' to the dog.', 'The fox offers the blue '+prop+' but pulls it back.',
    'The fox gives it to the owl.']) {
    assert.equal(repeatedMiddleBeat([transfer[0],tricky,transfer[2]],transfer),undefined)
  }
  const extra='The dog lifts the red '+prop+'.'
  assert.equal(repeatedMiddleBeat([transfer[0],transfer[1].replace('blue','red'),transfer[2],extra],[...transfer,extra]),undefined)
  const plain = transfer.map(s => s.replace('blue ',''))
  for (const verb of ['hands','gives']) {
    const inverse = 'The owl '+verb+' the '+prop+' to the fox!'
    const result = repeatedMiddleBeat([plain[0],inverse,plain[2]],plain)
    assert.equal(result?.index,1)
    assert.equal(result?.text,'The fox '+verb+' the '+prop+' to the owl!')
    assert.equal(repeatedMiddleBeat([plain[0],inverse,plain[2],extra],[...plain,extra]),undefined)
  }
  for (const uncertain of ['The fox gives the '+prop+' to the cat.', 'The owl hands the red '+prop+' to the fox.',
    'The owl hands the '+prop+' to the cat.', 'The owl never gives the '+prop+' to the fox.',
    'The '+prop+' is handed to the owl by the fox.', 'Pan from the owl to the fox with the '+prop+'.',
    'Later, the owl will take the coin. The fox keeps the '+prop+'.']) {
    assert.equal(repeatedMiddleBeat([plain[0],uncertain,plain[2]],plain),undefined)
  }
  assert.equal(repeatedMiddleBeat([transfer[0],'The owl gives the '+prop+' to the fox.',transfer[2]],transfer),undefined)
}
const colored = ['The fox holds the golden key.','The fox gives the golden key to the rabbit.','The rabbit carries the golden key.']
assert.equal(repeatedMiddleBeat([colored[0],'The rabbit hands the golden key to the fox.',colored[2]],colored)?.text,
  'The fox hands the golden key to the rabbit.')
console.log('PASS handoff, reversal, ambiguity and a second prop of the same type')

for (const prop of ['box','suitcase','book','umbrella']) {
  for (const [verb,opposite] of [['opens','closes'],['closes','opens']]) {
    for (const tint of ['blue ','']) {
      const plan = ['holds',verb,'carries'].map(action=>'The fox '+action+' the '+tint+prop+'.')
      const shot = 'The fox '+opposite+' the '+tint+prop+'!'
      const repair = repeatedMiddleBeat([plan[0],'3D animated film. '+shot,plan[2]],plan)
      assert.equal(repair?.index,1,prop+verb)
      assert.equal(repair.text,'3D animated film. '+plan[1].slice(0,-1)+'!')
      assert.equal(repeatedMiddleBeat(plan,plan),undefined)
    }
  }
}
const scriptBox = ['The fox holds the blue box.', 'The fox opens the blue box.', 'The fox carries the blue box.']
for (const other of ['Camera closes in on the blue box.', 'The fox closes the red door while holding the blue box.',
  'The fox never closes the blue box.', 'Later, the fox will close the blue box.',
  'The fox closes the box.', 'The fox closes the red box.', 'The owl closes the blue box.',
  'The fox closes the blue book.', 'The fox closes a blue box.', 'The fox closed the blue box.',
  'The fox closes the blue box. The fox waits.', 'The fox closes the blue box. @image1']) {
  assert.equal(repeatedMiddleBeat([scriptBox[0],other,scriptBox[2]],scriptBox),undefined,other)
}
const wrongBox = [scriptBox[0], 'The fox closes the blue box.', scriptBox[2]]
for (const doubt of ['The fox carries a blue box.', 'The fox carries the red box.', 'The owl carries the blue box.']) {
  assert.equal(repeatedMiddleBeat([...wrongBox.slice(0,2),doubt], [...scriptBox.slice(0,2),doubt]),undefined)
}
assert.equal(repeatedMiddleBeat([...wrongBox,scriptBox[0]],[...scriptBox,scriptBox[0]]),undefined)
assert.equal(repeatedMiddleBeat(wrongBox,['A raposa segura a caixa azul.','A raposa abre a caixa azul.','A raposa carrega a caixa azul.'])?.text,scriptBox[1])
assert.equal(repeatedMiddleBeat(wrongBox,['El zorro sostiene la caja azul.','El zorro abre la caja azul.','El zorro lleva la caja azul.'])?.text,scriptBox[1])
console.log('PASS exact middle inversion, multilingual evidence and ambiguous camera/props')

for (const [lead,other] of [['woman','man'],['fox','owl']]) {
  const script = ['holds','opens','carries'].map(verb=>'The '+lead+' '+verb+' the blue box.')
  script.push('The '+lead+' smiles.')
  for(const wrong of [script[1].replace(lead,other),script[1].replace('blue','red')]){
    const result = repeatedMiddleBeat([script[0],wrong,...script.slice(2)],script)
    assert.equal(result?.text,script[1])
    const multi = [...script.slice(0,3),'The '+other+' smiles.']
    assert.equal(repeatedMiddleBeat([multi[0],wrong,...multi.slice(2)],multi),undefined)
  }
  for (const wrong of ['The '+lead+' opens the blue book.', 'The '+lead+' opens the box.',
    'The '+other+' opens the red box.', 'The '+other+' closes the blue box.',
    'The '+lead+' almost opens the blue box.', 'The '+lead+' opens the red box in the park.']) {
    assert.equal(repeatedMiddleBeat([script[0],wrong,...script.slice(2)],script),undefined,wrong)
  }
}
console.log('PASS single cast with explicit prop, mixed roles and double discrepancies preserved')

// Realistic 15s, one confirmed adult. Keep the exact framing and suffix.
const adultBook = ['holds','opens','carries'].map(verb=>'The woman '+verb+' the blue book.')
for (const label of ['Close-up', 'Tracking shot', 'Medium shot', 'Wide shot']) {
  for (const article of ['the', 'The']) {
    const camera = 'Photoreal film. '+label+': '+article+' '
    const tail = ' Every page is clean blank paper. Mouth closed, no speaking.'
    for (const wrong of ['woman closes the blue book.', 'man opens the blue book.', 'woman opens the red book.']) {
      const middle = camera+wrong+tail
      const shots = [adultBook[0],middle,adultBook[2]]
      const result = repeatedMiddleBeat(shots,adultBook)
      assert.equal(result?.text,camera+'woman opens the blue book.'+tail)
      assert.equal(repeatedMiddleBeat([shots[0],result.text,shots[2]],adultBook),undefined)
      assert.equal(shots[1], middle)
    }
    const cast = [...adultBook,'The man smiles.']
    assert.equal(repeatedMiddleBeat([cast[0],camera+'man opens the blue book.',...cast.slice(2)],cast),undefined)
  }
}
for (const shot of ['The man closes a blue book beside her.', 'The woman watches another adult close the blue book.',
  'While the woman opens the blue book, the man shuts his notebook.', 'The woman nearly closes the blue book.',
  'The camera closes in on the blue book.', 'The woman closes a blue book.', 'The man closes the red book.',
  'The woman opens the blue book. The man closes the blue box.', 'The woman closes the blue book. @image1']) {
  assert.equal(repeatedMiddleBeat([adultBook[0],'Close-up: '+shot,adultBook[2]],adultBook),undefined,shot)
}
console.log('PASS framing, punctuation, clean pages, alternate actor and ambiguous adult scenes')
