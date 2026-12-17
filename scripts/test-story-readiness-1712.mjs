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
console.log('PASS · 5 fixtures, polarity, identity, owner, edits, references, pre-debit choice and 5 delivery floors')
