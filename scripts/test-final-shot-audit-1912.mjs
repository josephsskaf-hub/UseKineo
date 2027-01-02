// Offline provider boundary. Every story, reference and job below is synthetic.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'

const load = createOfflineLoader({evaluationTimeoutMs:25000})
const {inspectFinalShots: audit} = load('lib/cinematic/finalShotAudit.ts')
const {directAfterOpening} = load('lib/cinematic/shotFidelity.ts')
const {buildKling4TrialInput} = load('lib/kling4Trial.ts')
const {geminiDoGratis0212} = load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarG2NaPrimeiraLinhaOmni0812} = load('lib/cinematic/motoresGuias0812.ts')
const {aplicarOmni15Nota95_0812: finish} = load('lib/cinematic/omni15Nota95_0812.ts')
const {cartoonShotPolicy} = load('lib/cinematic/cartoonShotContinuity.ts')
const {despacharOmniMultiBloco0612: dispatch} = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const {promptDaCenaKling4} = load('lib/cinematic/cenaKling4.ts')
const {deriveStyleAnchor} = load('lib/cinematic/sceneStyle.ts')
const url = 'https://example.invalid/first.png'
const cases = [
  ['action','The girl opens the red box.','The girl closes the red box.'],
  ['action','The girl closes the blue door.','The girl opens the blue door.'],
  ['action','The girl watches the red ball.','The girl lifts the red ball.'],
  ['actor','The girl lifts the blue book.','The boy lifts the blue book.'],
  ['recipient','The girl gives the book to the boy.','The boy gives the book to the girl.'],
  ['place','The girl waits inside the station.','The girl waits inside the office.'],
  ['color','The girl carries a red umbrella.','The girl carries a blue umbrella.'],
  ['state','The girl keeps the door closed.','The girl opens the door.'],
]
const opening = 'Identity: the girl wears a yellow jacket. The girl arrives.'
function short(lines, picture, look, settings = {}) {
  const timing = {voiceovers:lines, wordsPerSecond:2.5,clipSeconds:15,manualShots:false}
  const wire = buildKling4TrialInput([opening,picture,lines[2]],[url,null,null],timing)
  const {entrada} = geminiDoGratis0212('on',wire.model,wire.input)
  assert.equal(entrada.image_url,url)
  const base = aplicarG2NaPrimeiraLinhaOmni0812(entrada.prompt,{casaExata:false})
  return finish(base,{casaExata:false,look,manualShots:false,
    plannerShots:cartoonShotPolicy(lines.join(' '),null,false,[]),
    noVisualReference:false,openingStillOnly:true,falas:lines,...settings})
}
const action = cases[0][1], inverse = cases[0][2]
const story = text => ['The girl arrives.',text,'The girl smiles.']
for (const look of ['photoreal','animated3d']) {
  let fixed = 0
  for (const [type,right,wrong] of cases) {
    const lines = story(right)
    const before = short(lines,wrong,look,{openingStillOnly:false})
    const after = short(lines,wrong,look)
    const control = short(lines,right,look)
    assert.ok(before.includes(wrong),type)
    assert.ok(after.includes(opening))
    assert.equal(audit(before,lines)?.[type],1,type)
    assert.equal(audit(before,lines)?.mismatched,1,type)
    assert.equal(audit(control,lines)?.mismatched,0,type)
    assert.equal(control,short(lines,right,look,{openingStillOnly:false}))
    // Rebuilding the subject can also restore the correct identity pointer in the header.
    assert.equal(after,control,type)
    if (type === 'action') assert.equal(after,before.replace(wrong,right))
    assert.equal(audit(after,lines)?.mismatched,0)
    fixed++
  }
  console.log(look,'15 s: 8 conflicts observed,',fixed,'safe corrections, 8 controls unchanged')
  for (const settings of [
    {manualShots:true},{manualShots:undefined},{preserveEditorMotion:true},{plannerShots:false},
    {plannerShots:cartoonShotPolicy(story(action).join(' '),story(inverse).join(' '),false,[])},
    {plannerShots:cartoonShotPolicy('[Pexels: girl] '+story(action).join(' '),null,false,[])},
  ]) assert.equal(short(story(action),inverse,look,settings),short(story(action),inverse,look,{...settings,openingStillOnly:false}))
}

// A label with a correct voice-over must never hide a wrong visual.
const one = s => 'Header\n0-15 s (shot 1, hard cut): '+s
for (const line of ['A menina abre a caixa vermelha.', 'La niña abre la caja roja.']) {
  assert.equal(audit(one(action),[line]).checked,1)
  assert.equal(audit(one(action),[line]).mismatched,0)
  const score = audit(one(inverse+' Story beat (voice-over added later): "'+line+'"'),[line])
  assert.equal(score.action,1)
  assert.ok(Object.values(score).every(v=>Number.isSafeInteger(v)))
}
assert.equal(audit(one('The girl gives the book to the boy.'),['A menina entrega o livro ao menino.']).checked,1)
assert.equal(audit(one('The fox lifts the key.'),['A raposa levanta a bola.']).object,1)
assert.equal(audit(one('The girl waits at the station.'),['Na estação, a menina espera.']).mismatched,0)
for (const text of ['The girl never opens the box.', 'The girl opens it?', 'A menina talvez abre a caixa.',
  'The girl closes the red box and opens it again.', 'The girl opens the red box. It was a lie.',
  'Identity: the girl opens the box.', 'The girl @Image1 opens the red box.', '']) {
  assert.equal(audit(one(inverse),[text]).skipped,1,text)
}
assert.equal(audit(one(action+' '+inverse),[action]).skipped,1)
for (const marker of ['','Shot action: ']) {
  const portrait='Identity: a boy with brown eyes and a red shirt. '+marker
  const shot=portrait+'The boy smiles.'
  assert.equal(audit(one(shot),['A menina sorri.']).actor,1)
  assert.equal(audit(one(shot),['El niño sonríe.']).checked,1)
  for (const suspect of [portrait+'The girl smiles.',shot.replace('brown eyes','brown eyes and a girl'),
    shot.replace('red shirt','red shirt with @Image1'),shot.replace('boy with','boy opens a box with'),
    portrait+shot,shot+' He looks back.']) assert.equal(audit(one(suspect),['The girl smiles.']).skipped,1)
}
assert.equal(audit(one(action),['The girl opens the door.',action]),undefined)
assert.equal(audit(one(action).replace('shot 1','shot 2'),[action]),undefined)
assert.equal(audit(one(action).replace('0-15','1-15'),[action]),undefined)
assert.equal(audit(one(action),[action],10),undefined)
assert.equal(audit(one(action),[null]),undefined)
assert.equal(audit('x'.repeat(22000),[action]),undefined)
for (const [shots,lines] of [
  [[inverse,action],[action,action]],
  [story(inverse),story('The girl never opens the red box.')],
  [story(inverse),story('The girl opens the blue box.')],
  [story(inverse),story('The boy opens the red box.')],
  [story(inverse),story('The girl opens the red book.')],
  [story(inverse),[inverse,action,'The girl smiles.']],
  [story(inverse),[action,'It was a lie.','The girl smiles.']],
  [story(inverse),['The girl arrives.',action,'It was a lie.']],
  [story('The girl @Image1 closes the red box.'),story(action)],
]) {
  const original = [...shots]
  assert.equal(directAfterOpening(shots,lines).size,0)
  assert.deepEqual(shots,original)
}

// Both independent reviews pointed to nonlocal dependencies. A superficially
// correct second shot must not erase a deliberate change or break a later one.
const [,handoff,reverse] = cases[4]
const [,umbrella,wrongHue] = cases[6]
const [,closed,opens] = cases[7]
const refused = [
  [story(reverse), story('The book is given to the boy by the girl.')],
  [[opening,reverse,'She thanks him.'], ['The girl arrives.',handoff,'She thanks him.']],
  [story(reverse), story('The girl gives the book to the fox.')],
  [story(reverse), story('The girl gives the key to the boy.')],
  [story(wrongHue), story('The girl trades a red umbrella for a blue one.')],
  [story(wrongHue), story('The girl carries a red umbrella and a blue coat.')],
  [story(wrongHue), story('The girl carries a red kite.')],
  [story(wrongHue), story('A girl carries a red umbrella.')],
  [[wrongHue,wrongHue,'The girl smiles.'], [wrongHue,umbrella,'The girl smiles.']],
  [[opening,wrongHue,wrongHue], ['The girl arrives.',umbrella,umbrella]],
  [story(cases[5][2]), story('The girl leaves the station and enters the office.')],
  [story(opens), story('The girl opens doors to a new life.')],
  [story(opens), story('The girl never opens the door.')],
  [story(opens), story('The girl opens the door and walks in.')],
  [story(opens), story('The girl keeps the box closed.')],
  [[opening,opens,'The girl walks in.'], ['The girl arrives.',closed,'The girl walks in.']],
  [story('The boy lifts the red book.'), story(cases[3][1])],
  [story('The boy in a red coat lifts the blue book.'), story(cases[3][1])],
  [story(cases[3][2]), story('The girl named Lia lifts the blue book.')],
  [story(reverse), story('A menina devolve o livro ao menino na estação. A porta segue trancada.')],
  [story('The boy gives the book to the girl.'), story('La niña no entrega el libro al niño.')],
  [[opening.replace('the girl','the boy'),wrongHue,'The girl smiles.'],story(umbrella)],
]
for (const [visuals,words] of refused) {
  const saved = [...visuals]
  assert.equal(directAfterOpening(visuals,words).size,0,words.join(' '))
  assert.deepEqual(visuals,saved)
}
const translated = [
  ['A menina levanta o livro azul.', 'La niña levanta el libro azul.'],
  ['A menina entrega o livro ao menino.', 'La niña entrega el libro al niño.'],
  ['A menina espera na estação.', 'La niña espera en la estación.'],
  ['A menina carrega um guarda-chuva vermelho.', 'La niña lleva un paraguas rojo.'],
  ['A menina mantém a porta fechada.', 'La niña mantiene la puerta cerrada.'],
]
for (const [i,pair] of translated.entries()) {
  const [type,right,wrong] = cases[i+3]
  for (const [j,middle] of pair.entries()) {
    const lines = j ? ['La niña llega.',middle,'La niña sonríe.'] : ['A menina chega.',middle,'A menina sorri.']
    const visuals = [opening,wrong+' Soft daylight.', 'The girl smiles.']
    assert.deepEqual([...directAfterOpening(visuals,lines)],[1],type+' '+middle)
    assert.deepEqual(visuals,[opening,right+' Soft daylight.', 'The girl smiles.'])
    assert.equal(directAfterOpening(visuals,lines).size,0)
  }
  for (const look of ['photoreal','animated3d']) {
    const lines = story(right)
    for (const settings of [{manualShots:true},{manualShots:undefined},{preserveEditorMotion:true},
      {plannerShots:cartoonShotPolicy(lines.join(' '),story(wrong).join(' '),false,[])}]) {
      assert.equal(short(lines,wrong,look,settings),short(lines,wrong,look,{...settings,openingStillOnly:false}))
    }
  }
}
console.log('OK:',refused.length,'ambiguous cases, 10 PT/ES corrections, 40 editor and brief controls')

// Different faces, props and camera cues. The pass can't depend on a
// particular example, and must be idempotent with the exact same input.
const cast = ['fox','dog','cat','rabbit','girl','boy','woman','man','robot','squirrel',
  'bear','bird','capybara','pilot','dragon','wolf','penguin','snowman','owl','puppy']
let varied = 0
for (const [k,who] of cast.entries()) {
  const other = cast[(k+1) % cast.length]
  const words = [
    ['The '+who+' holds the lantern.', 'The '+other+' holds the lantern.'],
    ['The '+who+' hands the key to the '+other+'.','The '+other+' hands the key to the '+who+'.'],
    ['The '+who+' waits in the garden.', 'The '+who+' waits in the park.'],
    ['The '+who+' carries an orange kite.', 'The '+who+' carries a green kite.'],
    ['The '+who+' keeps the chest open.', 'The '+who+' closes the chest.'],
  ]
  const lead = 'The '+who+' arrives.'
  for (const [right,wrong] of words) {
    const visuals = [lead,'3D animated film. '+wrong+' Mouth closed, no speaking.']
    assert.deepEqual([...directAfterOpening(visuals,[lead,right])],[1],right)
    assert.deepEqual(visuals,[lead,'3D animated film. '+right+' Mouth closed, no speaking.'])
    assert.equal(directAfterOpening(visuals,[lead,right]).size,0)
    varied++
  }
}
console.log('OK:',varied,'cross-role variations including non-human subjects')

// One clear mismatch can sit inside a longer, nontrivial sequence. A
// reference to the *same* object in a neighbouring action is not independent.
for (const [kind,right,wrong] of cases.slice(3)) {
  const before = 'The girl lifts the lantern.'
  const after = 'The girl watches the ball.'
  const visuals = [opening,before,wrong,after]
  const lines = ['The girl arrives.',before,right,after]
  assert.deepEqual([...directAfterOpening(visuals,lines)],[2],kind)
  assert.deepEqual(visuals,[opening,before,right,after])
  assert.equal(directAfterOpening(visuals,lines).size,0)
}
for (const [context,right,wrong] of [
  ['The girl holds the blue umbrella.',umbrella,wrongHue],
  ['The girl watches the door.',closed,opens],
  ['The girl carries the book.',handoff,reverse],
  ['The girl waits in the garden.',cases[5][1],cases[5][2]],
  ['The girl waits.','The girl gives the book to a boy.',reverse],
]) {
  const visuals = [opening,context,wrong]
  assert.equal(directAfterOpening(visuals,['The girl arrives.',context,right]).size,0)
  assert.deepEqual(visuals,[opening,context,wrong])
}
console.log('OK: 5 independent beats, 5 dependent or ambiguous contexts')

async function long(duration, cartoon, mode, detail) {
  const [,action,inverse] = detail ?? cases[0]
  const lines = detail ? ['The girl arrives.', 'The girl waits.', action,'The girl smiles.']
    : ['The sun shines on the grass.', 'The girl waits in the garden.', action,'The girl smiles.']
  const prompt = lines.join(' ')
  const style = deriveStyleAnchor(prompt,undefined,cartoon?'animated3d':'photoreal')
  const {confirmsSequence} = cartoonShotPolicy(prompt,null,false,[])
  const cenas = lines.map((voiceover,i) => ({
    voiceover, prompt:promptDaCenaKling4(i===2 ? inverse : voiceover,style,i),
    seconds:duration/lines.length, stillUrl:(!i || mode==='secondStill' && i===2) ? url : null,
  }))
  const snapshot = JSON.stringify(cenas)
  const sent = []
  const result = await dispatch({modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
    segundosAlvo:duration,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:mode==='manual',
    confirmsSequence:mode==='changedBrief' ? () => false : confirmsSequence,
    openingStillOnly:true, cenas,narracaoCompleta:prompt,
    cartoon:cartoon ? {lead:{sheet:'A girl in a yellow jacket.'}} : undefined,
    referencias:mode==='photo' ? [{url,descricao:'The girl'}] : [],
    revisarBlocos1112:async ({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace(action,inverse)),
      narracoes:blocos.map(b=>b.narracaoDoBloco),
    }),
    submit:async(input,model)=>{
      assert.ok(!('audit' in input || 'shotAudit' in input))
      sent.push(input)
      return {requestId:'offline',model}
    }})
  assert.ok(result.ok)
  assert.equal(JSON.stringify(cenas),snapshot)
  assert.equal(result.clipSeconds.reduce((a,b)=>a+b,0),duration)
  assert.equal(result.narracoes.join(' '),prompt)
  assert.equal(sent.length,result.blocosQtd)
  if (mode!=='photo') assert.equal(sent[0].image_url,url)
  if (mode==='manual') assert.equal(result.shotAudit,undefined)
  else {
    const count = sent.reduce((n,p)=>n+p.prompt.split('\n').length-1,0)
    assert.equal(result.shotAudit.checked + result.shotAudit.skipped,count)
  }
  const body = sent.flatMap(x=>x.prompt.split('\n').slice(1)).join('\n')
  const expected = mode==='single' ? action : inverse
  assert.ok(body.includes(expected),JSON.stringify({mode,cartoon,duration,body}))
  assert.ok(!body.includes(mode==='single' ? inverse : action))
  if (detail && action.includes('book')) {
    assert.ok(body.includes('Every page is clean blank paper.'))
    assert.ok(body.includes('Any writing in this shot stays blurred, never legible.'))
  }
}
for (const duration of [30,35,45,60]) {
  for (const cartoon of [false,true]) {
    for (const mode of ['single','secondStill','manual','changedBrief','photo']) await long(duration,cartoon,mode)
  }
}
console.log('OK: 40 long Film and Cartoon cases with a simulated second reviewer')
for (const duration of [30,35,45,60]) {
  for (const cartoon of [false,true]) {
    for (const pair of cases.slice(3)) await long(duration,cartoon,'single',pair)
  }
}
console.log('OK: 40 additional detail cases in timed Film and Cartoon blocks')

// Exercise the actual dispatch code without environment access or any HTTP.
const src = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const start = src.indexOf('const singleOpening =')
const end = src.indexOf('const teto0212 =',start)
assert.ok(start>0 && end>start)
const compile = text => new Script(ts.transpile(text+'\n;tentarGemini2511()', {target:ts.ScriptTarget.ES2022}))
const dispatchSource = src.slice(start,end)
const route = compile(dispatchSource)
class Refused extends Error { http = 422 }
async function send(mode, dispatchRoute=route) {
  const {ordem,mock} = tetoFolgado0201()
  const lines = story(action), sent = [], events = []
  const steps = []
  const request = {
    kling4Timing: {voiceovers:lines,manualShots:mode==='manual',clipSeconds:15,wordsPerSecond:2.5},
    qualidadeHerdada: mode==='inherited' ? {} : null,
    herancaPersonagem0612:null,body:{},privatePair:null,estrelaAtiva:false,filmCompleteId:null,
    seriesParentVideoId0612: mode==='series' ? 'offline' : null,
    kling4ApprovedStills: [url,mode==='secondStill'?url:null,null],
    kling4Prompts:[opening,inverse,lines[2]],
    kling4PorSecao: x=>x, buildKling4TrialInput,
    motorDoFilmeGratis2511: async ()=>'gemini', cinematicAdmin:{},gemini2511:{},
    porta0212:null,retomadaSemH3_1012:false,reservarEnvio0201:mock.reservarEnvio0201,
    KLING4_REFERENCE_MODEL:load('lib/kling4Trial.ts').KLING4_REFERENCE_MODEL,TRIAL_OMNI_0212:'on',
    geminiDoGratis0212, aplicarG2NaPrimeiraLinhaOmni0812, aplicarOmni15Nota95_0812:finish,
    editorCartoon15: mode==='editor'? {preserveMotion:true}:null,styleAnchor:{look:'animated3d'},
    plannerShots:cartoonShotPolicy(lines.join(' '),null,false,[]),process:{env:{}},
    user:{id:'offline'},generationId:'offline',GEMINI_ENVIO_EVENTO:'test',GeminiRecusadoNoEnvio:Refused,
    inspectFinalShots:(text,voice,seconds)=>{steps.push(text);return audit(text,voice,seconds)},
    submitGeminiTrialVideo:async input=>{
      ordem.push('POST')
      sent.push(input)
      if(mode==='rejected') throw new Refused()
      return {requestId:'stub'}
    },
    writeServerEvent:async ({metadata})=>events.push(metadata),
  }
  await dispatchRoute.runInNewContext(request)
  assert.deepEqual(ordem,['inicio','POST'],'sent without reservation')
  assert.equal(sent.length,1)
  assert.equal(events.length,1)
  assert.ok(!('acao_final' in sent[0]))
  if (mode!=='manual') assert.deepEqual(steps,[sent[0].prompt])
  if (mode==='rejected' || mode==='manual') assert.equal(events[0].acao_final,undefined)
  else assert.deepEqual(events[0].acao_final,audit(sent[0].prompt,lines))
  if (mode==='auto') {
    assert.equal(sent[0].image_url,url)
    assert.ok(sent[0].prompt.includes(action))
    assert.equal(events[0].acao_final.mismatched,0)
  } else if (mode!=='rejected') assert.ok(sent[0].prompt.includes(inverse),mode)
}
for(const mode of ['auto','series','inherited','manual','secondStill','editor','rejected']) await send(mode)
const noReserve = dispatchSource.replace('await antesDoEnvio0201(), await submitGeminiTrialVideo(simples0212.entrada,', 'await submitGeminiTrialVideo(simples0212.entrada,')
assert.notEqual(noReserve,dispatchSource)
await assert.rejects(send('auto',compile(noReserve)),/sent without reservation/)
console.log('OK: short automated, inherited, manual, multi-still, editor and rejected requests')

async function inspectBlocks(duration,rejectFirst) {
  const lines = [action,'The girl lifts the blue book.','The girl carries the blue book.','The girl watches the red ball.'].slice(0,Math.ceil(duration/15))
  const requests = []
  const args = {
    modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
    segundosAlvo:duration,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:false,
    cenas: lines.map(voiceover=>({voiceover,prompt:voiceover,seconds:duration/lines.length})),
    narracaoCompleta:lines.join(' '),referencias:rejectFirst ? [{url,descricao:'The girl'}] : [],
    revisarBlocos1112:async ({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replace(action,inverse)),narracoes:blocos.map(b=>b.narracaoDoBloco),
    }),
    submit:async(input,model)=>{
      requests.push(input)
      if (rejectFirst && input.image_urls) throw {http:422}
      return {requestId:'offline',model}
    },
  }
  const result = await dispatch(args)
  // The reviewer injected precisely one inversion. A refused attempt must
  // never count twice, and the model must not get diagnostics or stale photos.
  assert.ok(result.ok)
  assert.equal(result.shotAudit.checked,lines.length)
  assert.equal(result.shotAudit.mismatched,1)
  assert.equal(result.shotAudit.action,1)
  assert.equal(result.fallbacksSemRef,rejectFirst ? lines.length : 0)
  assert.equal(requests.length,rejectFirst ? lines.length*2 : lines.length)
  assert.ok(result.prompts[0].includes(inverse))
  assert.ok(requests.every(p=>!('acao_final' in p || 'audit' in p)))
  for(const input of result.inputs) {
    assert.ok(!input.image_urls)
    assert.doesNotMatch(input.prompt,/<IMAGE_REF_|@Image|reference image/i)
  }
}
for(const duration of [30,35,45,60]) for (const reject of [false,true]) await inspectBlocks(duration,reject)

for (const natural of [false,true]) {
  const lines = ['Lia gives the key to Nico.', 'Nico gives the book to Lia.']
  const requests = []
  const result = await dispatch({
    modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,
    segundosAlvo:30,aspecto:'9:16',palavrasPorSegundo:2.4,manualShots:false,
    guias0812:natural, narracaoCompleta:lines.join(' '),
    cenas:lines.map(voiceover=>({voiceover,prompt:voiceover,seconds:15})),
    referencias:[{url,descricao:'Lia'},{url:url+'?second',descricao:'Nico'}],
    submit:async(input,model)=>{
      requests.push(input)
      if(input.image_urls) throw {http:422}
      return {requestId:'offline',model}
    },
  })
  assert.ok(result.ok)
  assert.equal(result.fallbacksSemRef,2)
  assert.equal(requests.length,4)
  for (const [i,input] of result.inputs.entries()) {
    assert.ok(input.prompt.includes(lines[i]))
    assert.doesNotMatch(input.prompt,/<IMAGE_REF_|@Image|reference image|the main character/i)
    assert.match(input.prompt,/Both Lia and Nico clearly visible together/)
  }
}
console.log('OK: final observation after review and rejected references, including paired cast')
