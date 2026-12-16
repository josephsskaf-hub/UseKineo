import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout } })
const { cartoonShotPolicy: policy } = load('lib/cinematic/cartoonShotContinuity.ts')
const { geminiDoGratis0212 } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { aplicarOmni15Nota95_0812: direct } = load('lib/cinematic/omni15Nota95_0812.ts')
const { captionWordsForNarrated15: captions } = load('lib/cinematic/speechContract.ts')
const make = (shots, falas, request, options={}) => {
  const wire = geminiDoGratis0212('on', 'kling/v4/text-to-video', {
    resolution: '720p', aspect_ratio: '9:16', duration: 15,
    multi_prompt: shots.map(prompt => ({ prompt, duration: 5 })),
  }).entrada
  const rendered = direct(wire.prompt, { casaExata: false, look: 'animated3d', falas,
    plannerShots: policy(request, undefined, false, []), ...options })
  const frames = /^\d+-\d+ s \(shot \d+, hard cut\)/gm
  assert.deepEqual(rendered.match(frames), wire.prompt.match(frames))
  return rendered
}
const story = ['The fox opens the chest.', 'The fox lifts the key.', 'The fox closes the chest.']
const wrong = [story[0], 'The bear lifts the key.', story[2]]
const brief = 'Tell a story about a fox.'
assert.doesNotMatch(make(wrong, story, brief), /bear lifts/)
assert.match(make(wrong, story, brief), /The fox lifts the key/)
for (const alternative of ['The fox and a bear.', 'A fox that turns into a bear.', 'Tell a story.']) {
  assert.match(make(wrong, story, alternative), /bear lifts/)
}
for (const plannerShots of [undefined, policy(brief, undefined, true, []), policy(brief, 'A bear.', false, []),
    policy(brief, undefined, false, [{visual:'A bear.'}])]) {
  assert.match(make(wrong, story, brief, { plannerShots }), /bear lifts/)
}
assert.match(make(wrong, [story[0], 'The bear lifts the key.',story[2]], brief), /bear lifts/)
assert.match(make([wrong[0],wrong[1],'The bear closes the chest.'], story, brief), /bear lifts/)
assert.match(make(wrong, story, brief, {modos:{identidade:'off'}}), /bear lifts/)
assert.match(make(wrong, story, brief, {look:'photoreal'}), /bear lifts/)
const prop = [story[0],'Insert shot. Only the key glitters.',story[2]]
assert.match(make(prop, prop, brief), /Object-only insert/)
assert.doesNotMatch(make(prop, story, brief), /Object-only insert/)
for (const said of ['The fox picked up the key.', 'A raposa pegou a chave.', 'El zorro recogió la llave.']) {
  const shots = [story[0], 'The fox puts down the key.',story[2]]
  const words = [story[0], said, story[2]]
  assert.match(make(shots, words, brief), /fox picks up the key/)
  assert.match(make(shots, words, 'Put down the key.'), /fox puts down the key/)
}
const photoreal = {look:'photoreal'}
for (const setting of ['In ancient Egypt.', 'Em Roma antiga.', 'En Londres victoriana.', 'En Europe médiévale.', 'Im antiken Rom.']) {
  const result = make(story, story, setting+' PRIVATE_TOKEN', photoreal)
  assert.match(result, /period-accurate/)
  assert.doesNotMatch(result,/PRIVATE_TOKEN/)
}
for (const setting of ['Not in ancient Egypt.', 'In ancient Rome in 2020', 'Rome', 'A medieval costume.', 'A smartphone in ancient Egypt.',
    'A portal to ancient Rome.', 'From ancient Egypt to Victorian London.', 'Victorian London in a museum.']) {
  assert.doesNotMatch(make(story, story, setting, photoreal), /period-accurate/)
}
assert.doesNotMatch(make(story, ['A time traveler.', ...story.slice(1)], 'Ancient Rome.', photoreal), /period-accurate/)
assert.doesNotMatch(make(story, story, 'Ancient Rome.', {plannerShots:false}), /period-accurate/)
const spoken = [{word:'mia', start:0, end:0.7}, {word:'chegou', start:0.7, end:1.2}]
const clean = captions(spoken,'Mia chegou!',1.3)
assert.equal(clean.map(w=>w.word).join(' '),'Mia chegou!')
assert.equal(spoken[0].word,'mia')
assert.equal(clean[1].end,1.2)
assert.equal(captions(spoken,'Cora chegou!',1.3),undefined)
assert.equal(captions(spoken,'Mia chegou!',0.6),undefined)
assert.equal(captions(undefined,'Mia chegou!',1.3),undefined)
assert.equal(captions([{word:'ok', start:2,end:2.1}], 'Ok', 2), undefined)
const compose = readFileSync('app/api/compose/route.ts','utf8')
const { buildHollywoodCreatomateSource: render } = load('lib/compose.ts')
for (const samples of [spoken, [{word:'Alice', start:0, end:0.5}], undefined]) {
  const cut = render({ clips: [1,2,3].map(i => ({engine:'support', url:'https://example.invalid/clip'+i+'.mp4', seconds:5,
    caption:'PANNING ACROSS A ROOM'})), requestedDuration:15, watermark:false, endCard:false,
    narrationBlocks: [{time:0, endCap:5, audioDuration:1.3, url:'https://example.invalid/narration.mp3',
      text:'Mia chegou!', words:captions(samples,'Mia chegou!',1.3)}] })
  const strings = cut.elements.filter(e=>e.type==='text').map(e=>e.text).join(' ')
  assert.match(strings,/mia/i)
  assert.match(strings,/chegou/i)
  assert.doesNotMatch(strings,/Alice|PANNING/i)
  assert.equal(cut.elements.filter(e=>e.type==='audio' && e.source?.endsWith('narration.mp3')).length,1)
}
assert.match(compose, /if \(duration === 15\) block.words = captionWordsForNarrated15\(block.words, block.text, block.audioDuration\)/)
const generate = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
assert.equal(generate.split("s.caption ?? shortCaptionFromVoiceover(duration === 15 ? s.voiceover ?? '' : s.description)").length-1,2)
console.log('OK · 15 s · elenco, objetos, narração, edição, época e grafia · somente simulação local.')
