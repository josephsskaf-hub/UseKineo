import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const hash=s=>createHash('sha256').update(s).digest('hex')
const tag='lib/cinematic/continuityPilot1412.ts'
const story='Toda vez que chovia, Cora, a capivara de bolsa azul, levava um barquinho de papel vermelho até o lago. E Mia, a pequena esquila dourada, corria pela margem para ver até onde ele ia. Na curva, ele sumia. Naquela tarde, o barco parou. A ponta ficou presa num galho, bem no meio da água. Mia esticou a patinha, mas até a sua cauda enorme era curta demais para alcançar o barquinho. Então Cora entrou na água devagar, sem fazer uma onda sequer. Mia subiu nas costas da amiga e, com muito cuidado, soltou a ponta do papel. Só que, dessa vez, nenhuma das duas quis voltar para a margem. Quando o sol se escondeu atrás das árvores, o barquinho vermelho ainda flutuava. E bem atrás dele, com Mia nas costas e a bolsa azul a tiracolo, Cora nadava. Pela primeira vez, as duas faziam parte da viagem.'
let calls=0, stores=0
function fixture(ended=false){
  return createOfflineLoader({
    globals:{AbortSignal},
    source:(rel,t)=>rel!==tag?t:t.replace(/const expires = .*/, 'const expires = '+(ended?0:9e15))
      .replace(/const requestId = .*/, "const requestId = '"+hash('test-id')+"'"),
    mocks:{'@/lib/openai':{openai:{audio:{speech:{create:async (args,opts)=>{
      assert.equal(opts.maxRetries,0);assert.ok(args.input.length<1000)
      assert.equal(args.model,'tts-1-hd');calls++
      return {arrayBuffer:async()=>new Uint8Array(2).buffer}
    }}}}}}
  })
}
const load=fixture(),p=load(tag)
assert.equal(fixture(true)(tag).isRiverFilm(true,60,story),false)
for(const args of [[false,60,story],[true,35,story],[true,60,story+'!']])assert.equal(p.isRiverFilm(...args),false)
assert.equal(p.directRiverFilm(true,60,story,[15,15,15]),null)
const {despacharOmniMultiBloco0612:dispatch}=load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const cenas=story.match(/[^.]+\./g).map(s=>({prompt:'At the lake, Cora and Mia.',voiceover:s.trim(),seconds:5}))
const run=async(narracaoCompleta,fail=false)=>{
 const inputs=[]
 const result=await dispatch({casaExata:true,ehStandard:true,estrelaAtiva:false,segundosAlvo:60,aspecto:'9:16',
  cenas,narracaoCompleta,referencias:[{url:'https://example.com/cora.jpg',tipo:'animal',descricao:'Cora'}],
  submit:async(input,model)=>{inputs.push([input,model]); if(fail) throw Object.assign(new Error('422'),{status:422})
    return {requestId:'fake'+inputs.length,model,submittedAt:'2026-12-14T00:00:00Z'}}})
 assert.equal(inputs.length,4)
 assert.equal(result.ok,!fail)
 return inputs
}
const plan=await run(story)
for(const [input,model] of plan){
 assert.match(model,/google\/gemini-omni-flash/)
 assert.equal(input.duration,15);assert.equal(input.resolution,'720p')
 assert.match(input.prompt,/Cora.*capybara.*blue.*Mia.*golden squirrel.*red paper boat/)
}
assert.match(plan[1][0].prompt,/remains caught/)
assert.match(plan[2][0].prompt,/drifts free/)
assert.match(plan[3][0].prompt,/No twig or return/)
assert.doesNotMatch((await run(story+'!'))[0][0].prompt,/crossbody satchel/)
await run(story,true)
const db=key=>({from:()=>({select(){return this},eq(){return this},abortSignal(){return this},maybeSingle:()=>({data:{idempotency_key:key}})}),
 storage:{from:bucket=>({upload:async (path,data,opts)=>{assert.equal(bucket,'voiceovers');assert.equal(path,p.dubPath('gen'));assert.equal(opts.upsert,false);stores++;return {}}})}})
await p.companionVoice(db('wrong'),'owner','gen')
assert.equal(calls,0)
await p.companionVoice(db('test-id'),'owner','gen')
assert.equal(calls,1);assert.equal(stores,1)
console.log('OK restricted pilot, four Gemini blocks, state order, no paid retry, secondary TTS gated')
