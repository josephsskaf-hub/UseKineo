// Offline. No account, provider, billing or network.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/cinematic/finalNarrationCheck.ts'
const { narrationEndCheck: check } = createOfflineLoader()(file)
const voice = { type: 'audio', track: 4, time: 0, duration: 16 }
const script = 'Mia encontrou a chave.'
const words = [
  { word: 'encontrou', start: 13, end: 14 },
  { word: 'a', start: 14, end: 14.2 },
  { word: 'chave.', start: 15.2, end: 15.6 },
]
const timeline = { duration: 15, elements: [voice] }
const run = (w = words, s = script, t = timeline, duration = 16) => check(t, duration, w, s)
for (const cut of [15, 34.52, 59.04]) {
  const t = { duration: cut, elements: [{ ...voice, duration: cut + 1 }] }
  const at = delta => words.map(w => ({ ...w, start: w.start + cut - 15 + delta, end: w.end + cut - 15 + delta }))
  assert.equal(run(at(0), script, t, cut + 1),'missing_word')
  assert.equal(run(at(-0.3), script, t, cut + 1),'at_risk')
  assert.equal(run(at(-0.7), script, t, cut + 1),'fits')
}
assert.equal(run([...words, { word: '!', start: 16, end: 16 }]), 'missing_word')
assert.equal(run(words, 'Mia encontrou a porta'), 'at_risk')
assert.equal(run([],script,timeline,15),'fits')
assert.equal(run([]),'unverified')
assert.equal(run([words[1], words[0], words[2]]),'unverified')
assert.equal(run(words,script,timeline,15.1),'unverified')
assert.equal(run(words,script,{ duration: 18, elements: [{ ...voice, duration: 15 }] }),'missing_word')
for (const bad of [NaN, Infinity, -1, 0]) {
  assert.equal(run(words, script, timeline, bad), 'unverified')
  assert.equal(run(words, script, { ...timeline, duration: bad }), 'unverified')
}
for (const elements of [[], [voice,voice], [{...voice,time:1}], [{...voice,speed:1.2}], [{...voice,track:8}]]) {
  assert.equal(run(words, script, { ...timeline, elements }), 'unverified')
}
const route = fs.readFileSync('app/api/compose/route.ts','utf8')
const capture = route.indexOf('const originalTtsWords = whisperWords')
const { restoreNarrationTail: restore } = createOfflineLoader()(file)
for (const duration of [15, 35, 60]) {
  const clip = { ...voice, duration: duration - 1 }
  const t = { duration, elements: [clip] }
  const timed = words.map(w => ({ ...w, start: w.start + duration - 16, end: w.end + duration - 16 }))
  assert.equal(check(t,duration,timed,script),'missing_word')
  for (const patch of [{time:1},{speed:1.2},{trim_duration:2},{fade_out:1},{trim_start:1},{loop:true}]) {
    assert.equal(restore({duration,elements:[{...clip,...patch}]},duration,timed,script),false)
  }
  assert.equal(restore(t,duration+0.1,timed,script),false)
  assert.equal(restore(t,duration,[],script),false)
  assert.equal(restore(t,duration,timed,script),true)
  assert.equal(clip.duration,duration)
  assert.equal(check(t,duration,timed,script),'fits')
  assert.equal(restore(t,duration,timed,script),false)
}
const guard = route.indexOf('const ending = narrationEndCheck(source, realAudioDuration, originalTtsWords, scaledScript)')
assert.ok(capture > 0 && capture < route.indexOf('whisperWords = restaurarNumeros'))
assert.ok(guard > route.indexOf('source = captionSelection.source') && guard < route.indexOf('renderId = await submitCreatomateOnce(source'))
assert.ok(route.lastIndexOf('restoreNarrationTail(source, realAudioDuration, originalTtsWords, scaledScript)',guard)>capture)
assert.match(route.slice(guard-420,guard), /cinematicBirthClaim && !avatarMode && !hasUserVoice &&\s*!isServiceFinish && !composeInputs.falaDoMotor/)
assert.match(route.slice(guard,guard+500),/if \(ending === 'missing_word'\) \{\s*return rejectBeforeProviderSubmission/)

const mix = 'lib/filmes/faceless15.ts'
const mocks = { '@/lib/compose': {}, '@/lib/openai': {}, '@/lib/hookFirstFrame': {}, '@/lib/textLanguage': {} }
const load = createOfflineLoader({ mocks })
const { aplicarF3Faceless15: apply, SFX_FACELESS15 } = load(mix)
const music = { type:'audio', track:8, time:0, duration:15, source:'music.mp3' }
const settings = { total:15, falaFim:13, frases:[], payoff:10 }
for (const time of [0,0.6,1.199,1.2,2,undefined]) {
  const v = { ...voice, time, duration:13, source:'voice.mp3', volume:'100%' }
  const {els,relato} = apply([music,v],settings,[5,10])
  assert.equal(relato.sfx.riser, (time ?? 0) >= 1.2)
  assert.equal(els.some(e=>e.source===SFX_FACELESS15.riser.url),relato.sfx.riser)
  assert.equal(els.find(e=>e.track===4).volume,'100%')
  assert.equal(els.find(e=>e.track===8).volume,'14%')
  assert.equal(relato.sfx.whoosh,2)
}
assert.equal(apply([music],settings,[5,10]).relato.sfx.riser,true)

for (const [a,b,want] of [
  ['Math.min(duration, audio.duration)','audio.duration','fits'],
  ['tail.slice(-3).join', 'tokens(script).slice(-3).join','missing_word'],
  ["return 'missing_word'", "return 'fits'",'fits'],
]) {
  const mutant = createOfflineLoader({source: (_,s)=>s.replace(a,b)})(file)
  const text = a.includes('tail.') ? 'Mia encontrou a porta.' : script
  const value = mutant.narrationEndCheck(timeline,16,words,text)
  assert.notEqual(value,run(words,text))
  assert.equal(value,want)
}
console.log('PASS · Standard voice end, 15/35/60, route order, F3 opening, 3 mutants')
