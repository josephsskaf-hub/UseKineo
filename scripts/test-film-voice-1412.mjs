import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'

const calls=[]
const gemini=[] // VOZ-GEMINI-2212: fora do inglês a Gemini é pedida primeiro; aqui ela nunca responde e vale a voz de antes
let fail=false
const openai={audio:{speech:{create:async input=>{
  if(fail)throw Error('offline failure')
  calls.push(input)
  return {arrayBuffer:async()=>Uint8Array.from([1,2,3])}
}}}}
const load=createOfflineLoader({mocks:{
  '@fal-ai/client':{fal:{}},'@/lib/avatar/veed':{},
  '@/lib/vozGeminiServidor2212':{narrarComGemini2212:async p=>{gemini.push(p);return null}},
  '@/lib/openai':{openai,OPENAI_TTS_TIMEOUT_MS:7500},
  '@/lib/ttsFallback':{synthesizeTtsFallback:()=>assert.fail('retired voice')},
}})
const lang=load('lib/textLanguage.ts')
const {generateTTS,resolveTtsVoiceIdentity,velocidadeDaPersonaNaTts1112}=load('lib/compose.ts')
const {synthesizeHostSpeech}=load('lib/hollywood/hostVoice.ts')
for(const language of lang.NARRATION_LANGUAGE_CODES){
  const text=language==='pt'?'As três amigas voltaram para casa.':language==='es'?'Las tres amigas volvieron a casa.':'The friends returned home.'
  for(const gender of ['male','female']){
    for (const vertical of [undefined,'story']){
      const identity=resolveTtsVoiceIdentity(text,1,vertical,'cinematic',language,'tts-1-hd',gender)
      assert.equal(identity.model,'tts-1-hd')
      assert.equal(velocidadeDaPersonaNaTts1112(text,vertical,'cinematic',language,gender),identity.speed)
      const antes=gemini.length
      await generateTTS(text,1,vertical,'cinematic',language,gender)
      const call=calls.at(-1)
      assert.equal(call.model,'tts-1-hd')
      assert.equal(call.input,text)
      // VOZ-INGLES-TEMPO-2612 — toda língua tenta a Gemini uma vez; sem resposta, a voz da casa grava o mesmo texto
      const pedido=gemini.at(-1), chave=`gemini38:${gender==='female'?'Kore':'Charon'}:${language}:v1`
      assert.equal(gemini.length,antes+1)
      assert.deepEqual([pedido.texto,pedido.lingua,pedido.velocidade],[text,language,1])
      if(language==='en'){
        // no inglês a chave guarda também a voz da casa e o passo dela: duas personas nunca dividem o mesmo áudio guardado
        const [voz,passo]=identity.voice.slice(chave.length+1).split('@')
        assert.equal(identity.voice,`${chave}:${voz}@${passo}`)
        assert.equal(voz,call.voice)
        assert.equal(call.speed,Math.max(0.7,Math.min(1.3,Number(passo))))
      }else assert.equal(identity.voice,chave)
      assert.equal(identity.speed,1)
      assert.equal(call.voice,pedido.vozDaCasa)
      assert.ok(call.speed>=0.7&&call.speed<=1.3)
    }
    const voice=gender==='female'?'nova':'onyx'
    await synthesizeHostSpeech({text,language,voice,speed:1.05})
    assert.equal(calls.at(-1).voice,voice)
    assert.equal(calls.at(-1).speed,1.05)
    assert.equal(calls.at(-1).input,text)
  }
}
fail=true
await assert.rejects(generateTTS('Sem saldo.',1,undefined,'free','pt'),/offline failure/)
const compose=fs.readFileSync('app/api/compose/route.ts','utf8')
assert.doesNotMatch(compose,/synthesizeTtsFallback|synthesizeWithVoice|narrarPeloPlanoB/)
assert.match(compose,/cinematic_voice_unavailable/)
const film=fs.readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const refused=film.indexOf("code: 'requested_voice_unavailable'")
assert.ok(refused>0 && refused<film.indexOf('await ensureCinematicDebit(cost)'))
assert.match(fs.readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8'),/const cinematicPayload = \{[^;]*?\.\.\.\(!myVoiceUrl && useClonedVoice \? \{ use_cloned_voice: true \} : \{\}\),\s*\.\.\.\(myVoiceUrl \? \{ own_voiceover: true \}/)
console.log(lang.NARRATION_LANGUAGE_CODES.length,'languages,',calls.length,'simulated TTS calls. No network.')
