// Synthetic action, contract and delivery checks. No media, network, ledger or credentials.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 20000 })
const { directNarratedShots } = load('lib/cinematic/shotFidelity.ts')
const { shortStandardCut } = load('lib/cinematic/deliveryReview.ts')
const { STANDARD_DURATIONS } = load('lib/standardDurations.ts')
const cases = [
  ['O dragão abre a porta azul.', 'The dragon closes the red door.', 'The dragon opens the blue door.'],
  ['La niña cierra la maleta roja.', 'The girl opens the blue suitcase. Warm light.', 'The girl closes the red suitcase. Warm light.'],
  ['The fox closes the chest.', 'The fox in a blue scarf opens the wooden chest.', 'The fox in a blue scarf closes the wooden chest.'],
  ['O pinguim abre o livro.', '3D animated film. The penguin gazes at the book.', '3D animated film. The penguin opens the book.'],
  ['The pilot opens the umbrella.', 'Medium shot, the pilot closes the yellow umbrella.', 'Medium shot, the pilot opens the yellow umbrella.'],
]
const direct = (shot,line,ref=false,narration=line) => directNarratedShots([shot],[line],narration,ref)[0]
for (const [line,shot,target] of cases) {
  assert.equal(direct(shot,line),target)
  assert.equal(direct(target,line),target)
  assert.equal(direct(shot,line,true),shot)
  assert.equal(direct(shot,line,false,line+' Edited.'),shot)
}
for (const [line,shot] of [
  ['The fox opens the door.', 'The girl closes the door.'],
  ['The girl opens the door.', 'The girl closes the chest.'],
  ['The girl opens the chest.', 'The girl closes the chest. @image1'],
  ['The fox opens the book.', 'The fox opens the book, then closes the book.'],
  ['The fox picks up the book.', 'The fox closes the book.'],
  ['A menina não abre a mala.', 'The girl closes the suitcase.'],
  ['O dragão abre a porta e fecha a caixa.', 'The dragon closes the door.'],
]) assert.equal(direct(shot,line),shot)
assert.deepEqual([...directNarratedShots(['The fox closes the red door.','The fox holds the green door.'],
  ['The fox opens the blue door.','The fox holds the same door.'],
  'The fox opens the blue door. The fox holds the same door.',false)],
  ['The fox opens the blue door.','The fox holds the blue door.'])
// Explicit transitions remain unresolved until the automatic director sees
// the whole order. A narration-only guess cannot override a customer's edit.
const {cartoonShotPolicy} = load('lib/cinematic/cartoonShotContinuity.ts')
const {buildKling4TrialInput} = load('lib/kling4Trial.ts')
const {geminiDoGratis0212} = load('lib/cinematic/geminiNaEsteira2511.ts')
const {aplicarOmni15Nota95_0812} = load('lib/cinematic/omni15Nota95_0812.ts')
const transitions = [
 ['Lumi', ['A raposa abre o baú.', 'A raposa pega a chave.', 'A raposa fecha o baú.'],
   ['The fox opens the chest.', 'The fox picks up the key.', 'The fox opens the chest.'],2,'fox closes the chest'],
 ['Tico', ['O boneco de neve abre o guarda-chuva.', 'O boneco de neve pega a bola.', 'O boneco de neve fecha o guarda-chuva.'],
   ['The snowman opens the umbrella.', 'The snowman picks up the ball.', 'The snowman opens the umbrella.'],2,'snowman closes the umbrella'],
 ['Nori', ['El lobo abre la caja.', 'El lobo recoge la llave.', 'El lobo cierra la caja.'],
   ['The wolf opens the box.', 'The wolf picks up the key.', 'The wolf opens the box.'],2,'wolf closes the box'],
 ['Fynn', ['O dragão espera.', 'O dragão abre a porta azul.', 'Uma borboleta passa pela porta.'],
   ['The dragon waits.', 'The dragon closes the red door.', 'A butterfly flies through the door.'],1,'dragon opens the blue door'],
 ['Bibi', ['The rabbit opens the book.', 'The rabbit lifts the lantern.', 'The rabbit closes the book.'],
   ['The rabbit opens the book.', 'The rabbit lifts the lantern.', 'The rabbit opens the book.'],2,'rabbit closes the book'],
]
for (const [name,lines,scenes,index,expected] of transitions) {
  const brief = lines.join(' ')
  const policy = cartoonShotPolicy(brief,brief,false,[])
  if (index===2) assert.deepEqual([...directNarratedShots(scenes,lines,brief,false)],scenes,name)
  for (const image of [true,false]) for (const manualShots of [true,false]) {
    const {model,input} = buildKling4TrialInput(scenes,image?['https://example.invalid/frame.webp']:[],
      {voiceovers:lines,wordsPerSecond:2.4,clipSeconds:15,manualShots})
    const raw = geminiDoGratis0212('on',model,input).entrada.prompt
    for (const casaExata of [true,false]) {
      const run = plannerShots => aplicarOmni15Nota95_0812(raw,
        {look:'animated3d',casaExata,plannerShots,falas:lines,manualShots}).split('\n').slice(1)
      const final = run(policy)
      assert.equal(final.length,3)
      assert.match(final[2],/^\d+-15 s /)
      for (const [i,v] of final.entries()) {
        const correct = i===index && !manualShots ? expected : scenes[i].slice(0,-1).toLowerCase()
        assert.ok(v.toLowerCase().includes(correct),name+' '+v)
      }
      if (index===2) {
        const last = scenes[index].slice(0,-1).toLowerCase()
        for (const missing of [false,cartoonShotPolicy('Open and close.',null,false,[])]) {
          assert.ok(run(missing)[index].toLowerCase().includes(last))
        }
      }
    }
  }
}
const signed = (duration) => ({duration,standard_timing_v1:true})
for (const n of STANDARD_DURATIONS) {
  assert.equal(shortStandardCut(signed(n),n * 0.9 - 0.01),true)
  for (const cut of [n * 0.9,n,n+1,undefined,NaN,0,'3',null]) assert.equal(shortStandardCut(signed(n),cut),false)
  assert.equal(shortStandardCut({duration:n},5),false)
}
assert.equal(shortStandardCut(signed(35),11.834),true)
assert.equal(shortStandardCut(signed(35),33.792),false)
assert.equal(shortStandardCut({...signed(35),requested_duration:60},34),false)
assert.equal(shortStandardCut(signed(90),20),false)
const route = name => readFileSync('app/api/'+name+'/route.ts','utf8')
const gen=route('generate-video-cinematic'), compose=route('compose'), delivery=route('compose/status/[renderId]')
const selection=gen.indexOf('const keepSelection =')
const choiceEnd=gen.indexOf('if (seguir && !keepSelection)',selection)
assert.ok(selection>0 && choiceEnd>selection && choiceEnd<gen.indexOf('const upfrontDebit ='))
const decide = new Function('costQuality','wantsKling','wantsVeo','wantsSora','isMultiBlockDuration','requestedDuration','body',gen.slice(selection,choiceEnd)+'return keepSelection')
for (const n of [30,35,45,60]) for (const allow of [true,false,'true',undefined]) {
  assert.equal(decide('cinematic_ai',false,false,false,load('lib/standardDurations.ts').isMultiBlockDuration,n,{allow_shorter_duration:allow}),allow!==true)
}
assert.match(gen,/ehStandardAssinante0712 && !faladoPedido2511 && \(seedanceShortFilm \|\| despachoMultiBloco0612\?\.ok\)\s*\? \{ standard_timing_v1: true \}/)
const stop=compose.indexOf('shortStandardCut(cinematicBirthClaim.response, source.duration)')
assert.ok(stop>compose.indexOf('source = captionSelection.source') && stop<compose.indexOf('renderId = await submitCreatomateOnce(source'))
assert.match(compose.slice(stop,stop+420),/rejectBeforeProviderSubmission[\s\S]*cinematic_timeline_too_short/)
const check=delivery.indexOf('shortStandardCut(prepaidCinematicClaim.response, actual)')
assert.ok(check>delivery.indexOf('await runFree15Gate') && check<delivery.indexOf('const result = await persistCompletedVideo'))
assert.match(delivery.slice(check-190,check+300),/!free15GateFailure[\s\S]*status === 'settled'[\s\S]*status: 'failed', url: null[\s\S]*break entregaDoArquivo/)
assert.match(delivery.slice(check),/refundRenderCredits\(billingReference\)[\s\S]*shortDelivery \? 'cinematic_timeline_too_short'/)
console.log('PASS · 5 Cartoon transitions with and without opening frames, 5 fixtures, polarity, identity, owner, edits, references, pre-debit choice and 5 delivery floors')
