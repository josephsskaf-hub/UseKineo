// Exercises the production policies, the actual dispatch fragment and JSX, without provider calls.
import assert from 'node:assert/strict'
import ts from 'typescript'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const load = offlineModules({ globals: { setTimeout, clearTimeout } })
const { shortNarrationGuide } = load('lib/shortNarrationGuide.ts')
const { palavrasNoRitmo } = load('lib/create/falaDoFilmeGratis.ts')
const { narrationWordCount } = load('lib/textLanguage.ts')
const { approvedShortPace, medirFalaDoKling4Trial, faixaDoKling4NoEscritor } = load('lib/kling4TrialScript.ts')
const { cartoonPlans, cartoonGoals, cartoonCheckout } = load('lib/kidsCartoon/cartoonPlans.ts')
const { kidsStoryWriterPrompt } = load('lib/kidsCartoon/kidsCartoon.ts')
const { ShortSpeechHint } = load('components/kidsCartoon/ShortSpeechHint.tsx')
const { parseVideoQualityFailure, shortNarrationExit } = load('lib/cinematic/qualityFailureUi.ts')
const { maxWordsForShortFilm } = load('lib/durationByEngine.ts')
const durations = [15, 30, 35, 45, 60]
const languages = ['en', 'pt', 'es', 'de', 'fr', 'it']
const voice = { voice: 'onyx', vertical: null, speedFactor: 1, defaultSpeed: 1 }
const words = n => Array(n).fill('paper').join(' ')
const base = {seconds: 15, clipLimit: 15, language: 'pt', voice, speed: null, text: words(36), dialogue: false}
const writerRoute = 'app/api/kids-cartoon/story/route.ts'
const writer = source(writerRoute)
const fragment = writer.slice(writer.indexOf('function kidsStoryWordBand'), writer.indexOf('export async function POST'))
const { kidsStoryWordBand } = offlineModules({ replacements: { [writerRoute]:
  "import { shortNarrationGuide } from '@/lib/shortNarrationGuide'\n" +
  "import { isMultiBlockDuration } from '@/lib/standardDurations'\n" +
  "import { cartoonVoiceBand35 } from '@/lib/kidsCartoon/cartoonVoiceBand35'\n" +
  "import { minWordsFor, maxWordsFor, writerRateFor } from '@/lib/scriptWriterRate'\n" +
  "import { maxWordsForShortFilm, SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine'\nexport " + fragment
} })(writerRoute)
const longBand = load('lib/kidsCartoon/cartoonVoiceBand35.ts').cartoonVoiceBand35
const idea = 'A fox finds a lost lantern'
for (const language of [...languages, 'ja', 'zh', 'pl', 'el', 'ar']) {
  const expected = faixaDoKling4NoEscritor(language)
  const band = kidsStoryWordBand(15, language, idea)
  assert.equal(band.min, expected.min)
  assert.equal(band.max, expected.max)
  assert.equal(band.aceita, maxWordsForShortFilm(15, language))
  assert.ok(band.min > 0 && band.min <= band.max && band.max <= band.aceita)
  assert.equal(approvedShortPace({...base, language, text: words(band.min)}), null)
}
assert.deepEqual({...shortNarrationGuide('pt')}, {min:30, max:31})
assert.deepEqual({...shortNarrationGuide('en')}, {min:31, max:32})
assert.equal(approvedShortPace(base), 1.08)
assert.equal(approvedShortPace({...base, text: words(32)}), 1.04)
for (const patch of [{speed:1}, {speed:0.85}, {speed:1.2}, {dialogue:true}, {clipLimit:20}, {voice:null}, {text:''}, {text:words(200)}]) {
  assert.equal(approvedShortPace({...base, ...patch}), null)
}
for (const duration of durations) {
  const request = {character:'fynn', language:'en', idea, duration}
  const write = item => kidsStoryWriterPrompt({request:item, minWords:31, maxWords:32}).system
  assert.equal(write(request).includes('One small turn'), duration === 15)
  assert.match(write({...request,idea:'Fynn follows a tiny trail of golden feathers to a very old door. The dragon knocks twice and his friend opens it.'}), /Keep the supplied plot/)
  if (duration !== 15) {
    assert.equal(approvedShortPace({...base,seconds:duration}), null)
    assert.deepEqual({...kidsStoryWordBand(duration,'en',idea)}, {...longBand(idea,'en',duration)})
  }
  for (const ui of languages) {
    const props = { duration, ui, language:'pt', script:words(36), onEdit(){} }
    const html = renderToStaticMarkup(React.createElement(ShortSpeechHint, props))
    assert.equal(html.includes('role="status"'), duration === 15)
    if (duration === 15) { assert.match(html, /36/); assert.match(html, /31/); assert.match(html, /type="button"/) }
    assert.equal(renderToStaticMarkup(React.createElement(ShortSpeechHint, {...props,script:words(31)})), '')
  }
  for (const currency of ['usd','brl']) {
    const plans = cartoonPlans(duration,currency)
    const goals = cartoonGoals(plans)
    for (const n of [1,3,7,15]) {
      const item = goals.find(x=>x.count === n)
      const first = plans.find(p=>p.cost*n <= p.credits)
      assert.equal(item?.tier,first?.tier)
      if (!first) continue
      assert.equal(item.spent, first.cost*n)
      assert.equal(item.remaining,first.credits-item.spent)
      assert.ok(item.remaining >= 0)
      assert.match(cartoonCheckout(item.tier), /billing=monthly&intent_campaign=cartoon_series$/)
    }
  }
}
assert.deepEqual([...cartoonGoals([])], [])
const src = source('app/api/generate-video-cinematic/route.ts')
const start = src.indexOf('    const approvedPace = ')
const end = src.indexOf('\n    }',src.indexOf('ctxDespacho().shortVoice =',start))+6
assert.ok(start>0 && end>start)
// A voz começa antes das fotos e termina depois delas. Execute os dois trechos reais.
const launched = src.indexOf('void vozEmCurso2912.catch(() => null)', start)
const joined = src.indexOf('const alteradas2912 = new Set<number>()', launched)
assert.ok(start < launched && launched < joined && joined < end)
const code = ts.transpileModule(src.slice(start,launched) + src.slice(joined,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const run = new Function('ctx', 'return (async()=>{const kling4Encaixe={r:null};const {ensaioDaFala2912=false,kling4TrialCandidate,seedanceShortFilm,verbatim,verbatimDoCliente2011,approvedShortPace,palavrasNoRitmo,narrationWordCount,duration,k4GratisMaxSeconds,parsedScript,narrationLanguage,vozCurta,faladoPedido2511,scenes,medirFalaDoKling4Trial,claimQuality,generationId,ritmoFatia16s0612,ctxDespacho}=ctx;'+code+';return kling4Fala})()')
for (const [seconds,eligible,manual,dialogue] of [[14.8,true,null,false],[15.5,true,null,false],[15.51,true,null,false],[null,true,null,false],[14.8,true,1,false],[14.8,true,null,true],[14.8,false,null,false]]) {
  const log={}, pace={speed:null}, parsedScript={narration:base.text,speed:manual}
  const calls=[]
  const result=await run({
    palavrasNoRitmo, narrationWordCount,
    kling4TrialCandidate:eligible,seedanceShortFilm:true,verbatim:true,verbatimDoCliente2011:true,approvedShortPace,duration:15,k4GratisMaxSeconds:15,
    parsedScript,narrationLanguage:{language:'pt'},vozCurta:voice,faladoPedido2511:dialogue,scenes:[6,7,8].map(clipSeconds=>({clipSeconds})),
    claimQuality:'standard',generationId:'test_voice_19',ritmoFatia16s0612:pace,ctxDespacho:()=>log,
    medirFalaDoKling4Trial:args=>medirFalaDoKling4Trial(args,{
      aquecivel: data=>{calls.push(data);return {chave:'fixture',produzir:async()=>true}},
      lookup: async()=>seconds==null ? null : {audioDuration:seconds}
    })
  })
  assert.equal(calls.length,eligible?1:0)
  if(!eligible){assert.equal(result,null);continue}
  const adjusted=!manual&&!dialogue
  assert.equal(calls[0].speed,adjusted?1.08:1)
  assert.equal(calls[0].script,base.text)
  assert.equal(parsedScript.narration,base.text)
  assert.equal(result.cabe,!!seconds && seconds<=15.5)
  assert.equal(pace.speed,adjusted&&result.cabe?1.08:null)
  assert.equal(log.shortVoice.paced,adjusted)
  // O número vem do ritmo medido desta fala, só quando ela não coube, e é sempre menor que o texto enviado.
  const enviadas=narrationWordCount(base.text,'pt'), sugeridas=log.shortVoice.suggestedWords
  assert.equal(sugeridas,adjusted&&seconds>15.5?Math.floor(enviadas*15.5/(seconds*1.08)):undefined)
  if(sugeridas!==undefined)assert.ok(sugeridas<enviadas)
  assert.ok(!JSON.stringify(log).includes('paper'))
}
const failure={generationId:'example_1901',qualityCheckFailed:true,refunded:true,claimReleased:true,refundConfirmed:true,reason:'narration_over_short_clip',narrationSeconds:16.78}
const exit=(patch={},id=failure.generationId)=>shortNarrationExit(parseVideoQualityFailure({...failure,...patch},id),'pt')
assert.match(exit().title,/16,8 s/)
assert.match(exit({suggestedWords:31}).detail,/31 palavras no total/)
for(const bad of [-1,0,100,31.5,'31'])assert.equal(exit({suggestedWords:bad}).detail,exit().detail)
assert.equal(exit({suggestedWords:31,refundConfirmed:false}),null)
assert.equal(exit({refundConfirmed:false}),null)
assert.equal(exit({},'another_1901'),null)
for(const invalid of [0,15,Infinity,NaN,'17',{},800])assert.ok(!exit({narrationSeconds:invalid}).title.includes('('))
console.log('OK • 11 writer locales, 5 durations, 6 UI languages, 2 currencies, 7 voice dispatch fixtures and settlement guards')
