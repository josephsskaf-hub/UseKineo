// Offline provider boundary. Every story, reference and job below is synthetic.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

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
  for (const [i,[type,right,wrong]] of cases.entries()) {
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
    if (i < 3) {
      assert.equal(after,before.replace(wrong,right))
      assert.equal(audit(after,lines)?.mismatched,0)
      fixed++
    } else {
      assert.equal(after,before)
      assert.equal(audit(after,lines)?.[type],1)
    }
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

async function long(duration, cartoon, mode) {
  const lines = ['The sun shines on the grass.', 'The girl waits in the garden.', action,'The girl smiles.']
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
}
for (const duration of [30,35,45,60]) {
  for (const cartoon of [false,true]) {
    for (const mode of ['single','secondStill','manual','changedBrief','photo']) await long(duration,cartoon,mode)
  }
}
console.log('OK: 40 long Film and Cartoon cases with a simulated second reviewer')

// Exercise the actual dispatch code without environment access or any HTTP.
const src = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const start = src.indexOf('const singleOpening =')
const end = src.indexOf('const teto0212 =',start)
assert.ok(start>0 && end>start)
const route = new Script(ts.transpile(src.slice(start,end)+'\n;tentarGemini2511()', {target:ts.ScriptTarget.ES2022}))
class Refused extends Error { http = 422 }
async function send(mode) {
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
    KLING4_REFERENCE_MODEL:load('lib/kling4Trial.ts').KLING4_REFERENCE_MODEL,TRIAL_OMNI_0212:'on',
    geminiDoGratis0212, aplicarG2NaPrimeiraLinhaOmni0812, aplicarOmni15Nota95_0812:finish,
    editorCartoon15: mode==='editor'? {preserveMotion:true}:null,styleAnchor:{look:'animated3d'},
    plannerShots:cartoonShotPolicy(lines.join(' '),null,false,[]),process:{env:{}},
    user:{id:'offline'},generationId:'offline',GEMINI_ENVIO_EVENTO:'test',GeminiRecusadoNoEnvio:Refused,
    inspectFinalShots:(text,voice,seconds)=>{steps.push(text);return audit(text,voice,seconds)},
    submitGeminiTrialVideo:async input=>{
      sent.push(input)
      if(mode==='rejected') throw new Refused()
      return {requestId:'stub'}
    },
    writeServerEvent:async ({metadata})=>events.push(metadata),
  }
  await route.runInNewContext(request)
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
