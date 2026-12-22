// Text and dispatch contract. Synthetic inputs only. All model calls and
// submissions are intercepted. This makes no claim about the generated frames.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import assert from 'node:assert/strict'
globalThis.fetch=async()=>{throw Error('No network in this test')}
const load=createOfflineLoader({evaluationTimeoutMs:25000,globals:{AbortController,setTimeout,clearTimeout}})
const j=load('lib/cinematic/juizMultiBloco1112.ts')
const style=load('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('A diver follows a rope.',undefined,'photoreal')
const make=load('lib/cinematic/cenaKling4.ts').promptDaCenaKling4
const send=load('lib/cinematic/omniMultiBlocoDespacho0612.ts').despacharOmniMultiBloco0612
const desc='diver in a navy wetsuit with a thin orange stripe on her left sleeve'
const opening='A diver in a navy wetsuit swims along a rope.'
const sample={has_main_character:true,description:desc,shown_in_part_1:true,main_character_is_person:true,main_character_in_still:false}
let n=0
async function response(raw,expected,active=true){
 const count=n
 const r=await j.descreverProtagonista1112({texto:opening,apiKey:'offline',recurringSubject:active,
 fetchImpl:async(_url,init)=>{
  n++
  const body=JSON.parse(init.body)
  assert.equal(body.messages[0].content,active?j.RECURRING_SUBJECT_SYSTEM:j.PROTAGONISTA_SISTEMA_1112)
  assert.equal(body.messages[1].content,opening)
  assert.equal(body.max_tokens,160)
  const schema=body.response_format.json_schema.schema
  assert.equal(schema.required.includes('reuse_opening'),active)
  assert.equal(Object.hasOwn(schema.properties,'reuse_opening'),active)
  assert.deepEqual([...schema.required].sort(),Object.keys(schema.properties).sort())
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(raw)}}]})}
 }})
 assert.equal(n,count+1)
 assert.equal(r.motivo,expected)
 if(expected!=='ok'){
  assert.equal(r.descricao,null)
  assert(!r.naParte1&&!r.pessoa&&!r.noStill)
 }
 return r
}
assert.equal((await response(sample,'ok')).descricao,desc)
assert.equal((await response(sample,'ok',false)).descricao,desc)
await response({...sample,has_main_character:false},'sem_protagonista')
for(const bad of [null,{},[],{has_main_character:'true'}]) await response(bad,'resposta_invalida')
for(const description of ['','diver','Camera close-up of a diver','A diver holding a sign with text','diver holding @image1','Use the other person instead','a diver in red '.repeat(20),['diver in navy wetsuit']]){
 await response({...sample,description},'descricao_rejeitada')
}
for(const reuse_opening of [true,false,'true',undefined]){
 const r=await response({...sample,main_character_in_still:true,reuse_opening},'ok')
 assert.equal(r.podeReutilizar,reuse_opening===true)
}
const cap=j.PROTAGONISTA_TEXTO_MAX_1112
const longPlan=(parts,repeat)=>Array.from({length:parts},(_,i)=>({
 prompt:'H\n0-7 s (shot 1, hard cut): head-'+i+' '+('Bubbles 🌊 pass by. '.repeat(repeat))+'\n7-15 s (shot 2, hard cut): tail-'+i,
 narracaoDoBloco:'Voice '+i+' '+('Underwater '.repeat(i%2?repeat:2))+'end of voice '+i,
}))
let longChecks=0,skipped=0,compressed=0
const expected=(blocks,still,compact=false)=>{
 const prefix=still&&still.length>600?'':j.blocoDoStill1112(still)
 return prefix+blocks.map((b,i)=>{
  const shots=b.prompt.split('\n').slice(1).map(s=>compact?s.replace(/^(?:0-7|7-15) s \(shot [12], hard cut\): /,''):s)
  return 'PART '+(i+1)+'\nNarration: '+b.narracaoDoBloco.replace(/\s+/g,' ').trim()+'\nShots:\n'+shots.join('\n')
 }).join('\n\n')
}
for(const parts of [2,3,4,5,8,12,24])for(const still of [null,opening,'Ship '.repeat(155)])for(const repeat of [0,1,14,60,200,550]){
 const blocks=longPlan(parts,repeat)
 const text=j.recurringSubjectInput(blocks,still)
 const full=expected(blocks,still)
 const compact=expected(blocks,still,true)
 assert.equal(text,full.length<=cap?full:compact.length<=cap?compact:null)
 longChecks++
 if(text===null){skipped++;continue}
 if(text!==full)compressed++
 assert(text.length<=cap)
 assert(!/[\ud800-\udfff]/u.test(text))
 assert.equal(text.match(/^PART \d+$/gm).length,parts)
 for(let i=0;i<parts;i++){
   assert(text.includes('head-'+i))
   assert(text.includes('tail-'+i))
   assert(text.includes('Voice '+i))
 }
}
const options={blocos:longPlan(3,3),temReferencia:false,estiloVisual:style.lookPhrase+style.suffix,manualShots:false,modo:'public',planoDoStill:opening}
const newVersion='juiz_multibloco_personagem_2112_v1'
const legacy=j.textoParaOProtagonista1112(options.blocos,opening)
for(const change of [{},{manualShots:undefined},{manualShots:true},{temReferencia:true},{estiloVisual:null},{estiloVisual:'3D animated film, not photorealistic'},{estiloVisual:'anime'},{blocos:longPlan(1,370)}]){
 let seen=[]
 const reply=await j.juizDoMultiBloco1112({...options,...change,descrever:async s=>{seen.push(s);return {descricao:null,motivo:'sem_protagonista',usd:0,ms:0}}})
 assert(reply)
 const enabled=Object.keys(change).length===0
 assert.equal(reply.versao===newVersion,enabled)
 assert.equal(seen.length,change.temReferencia||change.blocos?0:1)
 if(seen.length)assert.equal(seen[0],legacy)
 assert(!reply.prompts.some(p=>p.includes(j.MARCA_PROTAGONISTA_1112)||p.includes(j.RECURRING_SUBJECT_MARKER)))
}
const valid={descricao:desc,motivo:'ok',naParte1:true,pessoa:true,noStill:true,podeReutilizar:true,ms:1,usd:0}
// An overconfident reviewer must not give two people a single identity.
let castVetoes=0, stillVetoes=0
for(const event of ['Another diver takes over.','A second diver in the same suit appears.',
  'Two divers enter together.','Outro mergulhador aparece.','Dos buzos con el mismo traje se cruzan.']){
 for(const field of ['prompt','narracaoDoBloco']){
  const blocos=longPlan(2,3)
  blocos[1][field]+=' '+event
  const rev=await j.juizDoMultiBloco1112({...options,blocos,descrever:async()=>valid})
  assert.equal(rev.protagonista,null,event)
  assert.equal(rev.motivoProtagonista,'elenco_ambiguo')
  assert(!rev.protagonistaNoStill&&!rev.prompts.some(p=>p.includes(desc)))
  assert.deepEqual([...rev.narracoes],blocos.map(b=>b.narracaoDoBloco))
  assert(rev.prompts[1].includes(event)||rev.narracoes[1].includes(event))
  castVetoes++
 }
}
for(const first of ['An empty pier.','Only a gloved hand holds a compass.','A masked diver swims.',
  'A reflection of the diver in a mirror.','The diver is seen in silhouette.']){
 const rev=await j.juizDoMultiBloco1112({...options,planoDoStill:first,descrever:async()=>valid})
 assert.equal(rev.protagonista,desc)
 assert.equal(rev.protagonistaNoStill,false,first)
 stillVetoes++
}
for(const event of ['A second wave passes the diver.','Another boat appears.','The same diver returns in red light.',
 'The diver turns the compass over in her other hand.','Another diverging path opens.']){
 const blocos=longPlan(2,3)
 blocos[1].narracaoDoBloco+=' '+event
 const rev=await j.juizDoMultiBloco1112({...options,blocos,descrever:async()=>valid})
 assert.equal(rev.protagonista,desc)
 assert(rev.protagonistaNoStill)
}
for(const first of ['The diver holds an empty bottle.','The diver stands near the mirror.']){
 const rev=await j.juizDoMultiBloco1112({...options,planoDoStill:first,descrever:async()=>valid})
 assert(rev.protagonistaNoStill,first)
}
for(const cue of ['The diver removes her navy wetsuit.','She changes clothes.','Ela trocou de roupa.','Se quita la máscara.']){
 const blocos=longPlan(2,3)
 blocos[1].narracaoDoBloco+=' '+cue
 const old=cue.includes('máscara')?'diver with a white face mask':desc
 const edited=await j.juizDoMultiBloco1112({...options,blocos,descrever:async()=>({...valid,descricao:old})})
 assert.equal(edited.protagonista,null)
 assert.equal(edited.motivoProtagonista,'figurino_variavel')
 assert(edited.narracoes[1].includes(cue))
 const stable=cue.includes('máscara')?desc:'adult diver of medium build'
 const kept=await j.juizDoMultiBloco1112({...options,blocos,descrever:async()=>({...valid,descricao:stable})})
 assert.equal(kept.protagonista,stable)
 assert.equal(kept.protagonistaNoStill,false)
}
console.log({castVetoes,stillVetoes,wardrobeCases:8})
for(const event of ['Another diver takes over.','She removes her navy wetsuit.','Ele muda de roupa.','Se quita la máscara.']){
 const blocks=longPlan(3,400)
 blocks[1].narracaoDoBloco='Bubbles. '.repeat(200)+event+' Air. '.repeat(260)
 assert(!j.textoParaOProtagonista1112(blocks,opening).includes(event))
 let calls=0
 const rev=await j.juizDoMultiBloco1112({...options,blocos:blocks,descrever:async()=>{calls++;return valid}})
 assert.equal(calls,0)
 assert.equal(rev.motivoProtagonista,'contexto_incompleto')
 assert.equal(rev.protagonista,null)
 assert(!rev.protagonistaNoStill&&!rev.planoDoStillEnviado&&!rev.protagonistaNaParte1)
 assert(!rev.prompts.some(p=>p.includes(desc)))
 assert.deepEqual(Array.from(rev.narracoes),blocks.map(b=>b.narracaoDoBloco))
}
const tight=longPlan(3,1)
tight[1].prompt+=' She changes gloves. '+'w'.repeat(cap-expected(tight,opening).length)
const reduced=j.recurringSubjectInput(tight,opening)
assert(reduced&&reduced.includes('She changes gloves.')&&reduced.includes('tail-2')&&reduced.length<=cap)
assert(!reduced.includes('hard cut'))
const missing=await j.juizDoMultiBloco1112({...options,descrever:async s=>({...valid,textoEnviado:s.slice(0,-10)})})
assert.equal(missing.motivoProtagonista,'contexto_incompleto')
assert.equal(missing.protagonista,null)
assert(!missing.protagonistaNoStill)
const partial=await j.juizDoMultiBloco1112({...options,planoDoStill:'Masked. '.repeat(110),descrever:async()=>valid})
assert(!partial.protagonistaNoStill&&!partial.planoDoStillEnviado)
assert.equal(partial.protagonista,desc)
for(const blocked of [{podeReutilizar:undefined},{podeReutilizar:false},{podeReutilizar:'true'},{pessoa:false},{naParte1:false},{noStill:false}]){
 const guarded=await j.juizDoMultiBloco1112({...options,descrever:async()=>({...valid,...blocked})})
 assert(guarded.protagonista===desc&&!guarded.protagonistaNoStill)
}
const clean=await j.juizDoMultiBloco1112({...options,descrever:async()=>valid})
assert.equal(clean.protagonistaNoStill,true)
for(const prompt of clean.prompts){
 assert(prompt.includes(j.RECURRING_SUBJECT_MARKER+' '+desc))
 assert(!prompt.includes(j.MARCA_PROTAGONISTA_1112))
}
const again=j.julgarEConsertarBlocos1112({...options,recurringSubject:true,protagonista:desc,blocos:options.blocos.map((b,i)=>({...b,prompt:clean.prompts[i]}))})
assert.deepEqual(Array.from(again.prompts),Array.from(clean.prompts))

const lines=[opening,'Air bubbles hide the diver from view.','The same diver picks up a compass.','The diver looks at the boat.']
let sentN=0
for(const seconds of [30,35,45,60])for(const photo of [false,true])for(const lead of [null,desc]){
 const sent=[],prompts=[],audio=[]
 let reads=0
 const result=await send({
    casaExata:false,manualShots:false,modo:'public',ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
    palavrasPorSegundo:2.4,estiloVisual:style.lookPhrase+style.suffix,
    cenas:lines.map((voiceover,i)=>({voiceover,prompt:make(voiceover,style,i),seconds:seconds/lines.length,
      stillUrl:photo&&!i?'https://example.invalid/first.png':null})),
    narracaoCompleta:lines.join(' '),
    revisarBlocos1112:async e=>{
      const rev=await j.juizDoMultiBloco1112({...e,modo:'public',descrever:async s=>{
       reads++
       assert(s.includes('diver')&&s.includes('compass'))
       return {descricao:lead,naParte1:!!lead,pessoa:!!lead,noStill:false,motivo:lead?'ok':'sem_protagonista',ms:1,usd:0}
      }})
      assert.equal(rev.versao,newVersion)
      prompts.push(...rev.prompts);audio.push(...rev.narracoes)
      return {prompts:rev.prompts,narracoes:rev.narracoes,protagonista:rev.protagonista?{descricao:rev.protagonista,naParte1:rev.protagonistaNaParte1,pessoa:rev.protagonistaPessoa,noStill:rev.protagonistaNoStill}:null}
    },
    submit:async(input,model)=>{sent.push(input);return{requestId:'offline',model}},
  })
 assert(result?.ok)
 assert.equal(reads,1)
 assert.equal(result.stillComoReferencia1112,0)
 assert.equal(sent.length,Math.ceil(seconds/15))
 assert.equal(sent.length,prompts.length)
 assert.equal(audio.join(' '),lines.join(' '))
 assert.equal(result.narracoes.join(' '),lines.join(' '))
 assert.equal(result.clipSeconds.reduce((s,x)=>s+x,0),seconds)
 sent.forEach((item,i)=>{
   assert.equal(item.prompt,prompts[i])
   assert.equal(item.prompt.split('\n')[0].includes(j.RECURRING_SUBJECT_MARKER+' '+desc),Boolean(lead))
   assert(!item.image_urls?.length)
   assert(item.prompt.length<=20000)
   sentN++
 })
}
console.log({descriptorChecks:n,contextChecks:longChecks,skipped,compressed,selectionChecks:8,dispatchCases:16,interceptedParts:sentN})
