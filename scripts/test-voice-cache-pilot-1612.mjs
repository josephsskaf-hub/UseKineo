// Entirely offline. No audio is generated or transmitted.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs: 20000})
const {quarantineCachedNarration: quarantine} = load('lib/captionEvidenceGuard.ts')
const words = text => text.split(' ').map((word,i)=>({word,start:i * 0.24,end:i * 0.24 + 0.22}))
const script = 'A raposa vê uma estrela bem pequenina na janela e abre a cortina para iluminar a casa inteira.'
const offTopic = 'Hoje terminou cedo porque todos combinaram fazer os pães para vender amanhã na estação central.'
const test = {quality:'cinematic_ai',duration:15,ownTts:true,language:'pt-BR',script,words:words(offTopic)}
assert.equal(quarantine(test,true),true)
assert.equal(quarantine(test,false),false)
assert.equal(quarantine(test,undefined),false)
// A few recognizable words can split a very bad reading into several small gaps.
// A long omission plus low coverage on both sides remains material.
const fragmented = {
  ...test,
  script: 'Uma menina encontra um velho barquinho vermelho na praia. Ela decide levar o barco de papel até a fonte. Ali, uma pequena estrela azul brilha sob os seus pés e a menina sorri.',
  words: words('Olha menina encontra grave neve lago peixe verde praia. Sorte gelo massa fora dia papel. Mar cheio chuva sol noite estrela céu loja tarde vale luz sorri.'),
}
assert.equal(quarantine(fragmented,true),true)
assert.equal(quarantine(fragmented,false),false)
assert.equal(quarantine({...fragmented,words:words(fragmented.script)},true),false)
for (const override of [
  {words:words(script)}, {words:words(script.replace('raposa','raposinha').replace('estrela','estrelinha'))},
  {words:[]}, {words:undefined}, {words:[{word:'Oi',start:1,end:0}]},
  {duration:35}, {duration:60}, {quality:'cinematic_hollywood'}, {language:'ja'},
  {script:'Fala curta.'}, {ownTts:false}, {script:script+' 2.75'},
]) assert.equal(quarantine({...test,...override},true),false,JSON.stringify(override))
const {recoverPilotNarration: recover} = load('lib/captionEvidenceGuard.ts')
const ok = {audio: Buffer.from('new take'), seconds: 11.2, words:words(script)}
let recordings=0
const retake=async (t=ok)=>{recordings++;return t}
for (const [spec,owner] of [
  [test,false],[{...test,words:ok.words},true],[{...test,words:[]},true],
  [{...test,quality:'fast'},true],[{...test,language:'ja'},true],
  ...[30,35,45,60].map(duration=>[{...test,duration},true]),
  [{...test,ownTts:false},true],
]) assert.equal((await recover(spec,owner,null,retake)).kind,'keep')
assert.equal(recordings,0)
// Fictional noisy transcript. No provider response, personal data, or grading.
const dragon = {
  ...test, script:'O dragão encontra uma chave dourada e abre a porta azul no tronco da árvore. Lá dentro, uma borboleta amarela abre as asas e voa pela porta ainda aberta.',
  words: words('Ontem dragao vale novo som fita laranja abre dia morno melhor nada tronco lado sol lua dentro casa rua ave amarela vento dia brisa campo voa chuva gira ainda nova.'),
}
assert.equal(quarantine(dragon,true),true)
assert.equal(quarantine(dragon,false),false)
const fixed=await recover(test,true,null,retake)
assert.equal(fixed.kind,'replace')
assert.equal(fixed.audio,ok.audio)
assert.equal(fixed.words,ok.words)
assert.equal(fixed.seconds,ok.seconds)
assert.equal(recordings,1)
for(const invalid of [{words:[]},{words:test.words},{seconds:16},{words:ok.words.map(w=>({...w,end:w.start}))},{seconds:NaN},{seconds:1},{words:words(script).map(w=>({...w,end:w.end+20}))}]){
  const prev=recordings
  assert.equal((await recover(test,true,null,()=>retake({...ok,...invalid}))).kind,'stop')
  assert.equal(recordings,prev+1)
}
assert.equal((await recover(test,true,null,async()=>{throw Error('unavailable')})).kind,'stop')
const prev=recordings
assert.equal((await recover(test,true,10,retake)).kind,'stop')
assert.equal((await recover({...test,words:ok.words},true,10,retake)).kind,'keep')
assert.equal((await recover({...test,words:[]},true,10,retake)).kind,'stop')
assert.equal((await recover({...test,words:ok.words},true,17,retake)).kind,'stop')
assert.equal(recordings,prev)
const code = readFileSync('app/api/compose/route.ts','utf8')
const indices = ['cachedVoiceover = await lookupCachedVoiceover(voiceoverCacheKey)',
  'cachedVoiceover = await audioDoClique.voz(voiceoverCacheKey)',
  'if (cachedVoiceover && rejectVoiceForReuse(cachedVoiceover.words)) {',
  'discardedVoiceCache = true','cachedVoiceover = null',
  'audioBuffer = await generateTTS(scaledScript, explicitSpeed',
  'const recovery = await recoverPilotNarration(',
  "if (recovery.kind === 'stop')", 'audioBuffer = recovery.audio',
  'realAudioDuration = recovery.seconds', 'whisperWords = recovery.words',
  'voiceoverUrl = await uploadVoiceoverToSupabase(user.id, audioBuffer)',
  '!rejectVoiceForReuse(whisperWords)', 'await storeCachedVoiceover(voiceoverCacheKey, audioBuffer',
  'const captionEvidence = assessOwnTtsCaptionEvidence({'].map(s=>code.indexOf(s))
assert.ok(indices.every((n,i)=>n>=0 && (!i || n>indices[i-1])),String(indices))
assert.match(code,/const ownPilotTts = !avatarMode && !hasUserVoice && !faladoPrevisto2611/)
assert.match(code,/const voicePilot = quality === 'cinematic_ai' && duration === 15 && ownPilotTts &&[^;]{0,170}contaDaCasaExata\(user.email\) &&\s*\(!isServiceFinish \|\| await/)
assert.match(code,/voicePilot && quarantineCachedNarration\(pilotEvidence\(words\), true\)/)
assert.match(code,/if \(recovery.kind === 'stop'\)[^;]{1,220}cinematic_narration_unverified/)
console.log('PASS · isolated speech pilot, one retry, new timing and audio, failed retry, cache quarantine and ordering')
