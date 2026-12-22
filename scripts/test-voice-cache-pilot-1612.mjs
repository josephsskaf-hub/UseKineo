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
  'if (cachedVoiceover && rejectVoiceForReuse(cachedVoiceover.words, cachedVoiceover.audioDuration)) {',
  'discardedVoiceCache = true','cachedVoiceover = null',
  'audioBuffer = await generateTTS(scaledScript, explicitSpeed',
  'const recovery = await recoverPilotNarration(',
  "if (recovery.kind === 'stop')", 'audioBuffer = recovery.audio',
  'realAudioDuration = recovery.seconds', 'whisperWords = recovery.words',
  'voiceoverUrl = await uploadVoiceoverToSupabase(user.id, audioBuffer)',
  '!rejectVoiceForReuse(whisperWords, realAudioDuration)', 'await storeCachedVoiceover(voiceoverCacheKey, audioBuffer',
  'const captionEvidenceLida2212 = assessOwnTtsCaptionEvidence({'].map(s=>code.indexOf(s))
assert.ok(indices.every((n,i)=>n>=0 && (!i || n>indices[i-1])),String(indices))
assert.match(code,/const ownPilotTts = !avatarMode && !hasUserVoice && !faladoPrevisto2611/)
assert.match(code,/const voicePilot = quality === 'cinematic_ai' && duration === 15 && ownPilotTts &&[^;]{0,170}contaDaCasaExata\(user.email\) &&\s*\(!isServiceFinish \|\| await/)
assert.match(code,/voicePilot && quarantineCachedNarration\(pilotEvidence\(words\), true\)/)
assert.match(code,/if \(recovery.kind === 'stop'\)[^;]{1,220}cinematic_narration_unverified/)
const {canTryPortugueseVoice: allowed,verifiedPilotTake: verified}=load('lib/captionEvidenceGuard.ts')
const now=Date.parse('2026-12-16T18:40:00-03:00')
assert.equal(allowed(test,true,'fynn',now),true)
assert.equal(allowed(test,false,'fynn',now),false)
for (const character of ['lumi','leo',undefined,'Fynn']) assert.equal(allowed(test,true,character,now),false)
for (const badTime of [NaN,0,Date.parse('2026-12-16T20:00:00-03:00')]) assert.equal(allowed(test,true,'fynn',badTime),false)
for (const override of [{language:'en'},{language:'es'},{language:'pt-PT'},{quality:'fast'},{ownTts:false},
  {script:'   '},{script:'x'.repeat(301)},...[30,35,45,60].map(duration=>({duration}))])
  assert.equal(allowed({...test,...override},true,'fynn',now),false)
assert.equal(verified({...test,words:ok.words},ok.seconds),true)
assert.equal(verified({...test,words:words(script.replace('raposa','raposinha'))},ok.seconds),true)
assert.equal(verified({...test,words:[null]},ok.seconds),false)
let tries=0
const reserve=async()=>{tries++;return ok}
assert.equal((await recover({...test,words:ok.words},true,null,reserve,ok.seconds)).kind,'keep')
assert.equal(tries,0)
assert.equal((await recover({...test,words:[]},true,null,reserve,10)).kind,'replace')
assert.equal((await recover({...test,words:ok.words},true,null,reserve,17)).kind,'replace')
assert.equal(tries,2)
assert.equal((await recover({...test,words:ok.words},true,ok.seconds,reserve,ok.seconds)).kind,'keep')
assert.equal((await recover(test,true,10,reserve,10)).kind,'stop')
assert.equal(tries,2)
assert.match(code,/portuguesePilot = voicePilot && cinematicBirthClaim\?\.userId === authenticatedUserId &&\s+canTryPortugueseVoice\(pilotEvidence\(undefined\), isServiceFinish \? verifiedServiceFounder : isConfirmedFounder\(user\),\s+desenhoDoClaim\(cinematicBirthClaim.response\)\?\.character, Date.now\(\)\)/)
assert.match(code,/verifiedServiceFounder = !error && data\?\.user\?\.id === authenticatedUserId && isConfirmedFounder\(data.user\)/)
assert.match(code,/if \(discardedVoiceCache && portuguesePilot\) audioBuffer = await recordReplacement\(\)/)
assert.match(code,/const audio = await recordReplacement\(\)[\s\S]{0,360}portuguesePilot \? realAudioDuration : undefined/)
assert.match(code,/synthesizeElevenVoice\(scaledScript, 'Aria', \{ userId: authenticatedUserId \}, 'pt'\)/)
const calls=[]
const offline = createOfflineLoader({
  env:{FAL_KEY:'offline-test'},
  mocks:{
    '@fal-ai/client':{fal:{config(){},subscribe:async(model,request)=>{
      calls.push({model,input:request.input})
      return {data:{audio:{url:'https://offline.invalid/audio.mp3'}}}
    }}},
    '@/lib/scriptParser':{stripScriptMarkers:s=>s},
    '@/lib/serverEvents':{},'@/lib/openaiAlert':{},'@/lib/llmFallback':{},'@/lib/falAlert':{},'@/lib/textLanguage':{},
  },
  globals:{AbortSignal:{timeout(){return undefined}},fetch:async url=>{
    assert.equal(url,'https://offline.invalid/audio.mp3')
    return {ok:true,arrayBuffer:async()=>Uint8Array.of(3,4,5).buffer}
  }}
})
const {synthesizeElevenVoice:speak}=offline('lib/ttsFallback.ts')
assert.equal((await speak(script,'Aria',{},'pt')).length,3)
await speak(script,'Aria')
assert.equal(calls.length,2)
assert.equal(calls[0].model,'fal-ai/elevenlabs/tts/eleven-v3')
assert.deepEqual({...calls[0].input},{text:script,voice:'Aria',stability:0.5,language_code:'pt'})
assert.deepEqual({...calls[1].input},{text:script,voice:'Aria',stability:0.5})
await assert.rejects(()=>speak(script,'Not a listed voice',{},'pt'))
assert.equal(calls.length,2)
console.log('PASS · isolated speech pilot, one retry, new timing and audio, failed retry, cache quarantine and ordering')
