// node scripts/test-historia-3112.mjs — rede e armazenamento proibidos pelo carregador.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const mod = 'lib/historia3112.ts', rota = 'app/api/generate-script/route.ts'
const fonte = readFileSync(mod, 'utf8').replaceAll('\r','')
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const carregar = (codigo = fonte) => createOfflineLoader({ globals, source: (f,t) => f === mod ? codigo : t })(mod)
const ideia = 'Why does a baker leave a loaf by the door every night?'
const boa = {
  kind: 'story', why: 'His neighbor comes home hungry.', object: 'loaf',
  l1: 'The baker leaves a loaf by the door each night and walks away.',
  l2: 'He ties the bag to the knob so it swings in the wind.',
  l3: 'At dawn the old man next door pulls it in with his cane.',
  s1: 'A baker leaves a loaf on the step in the moonlight.',
  s2: 'The baker ties the bag to a brass knob at dusk.',
  s3: 'An old man hooks the bag with a cane at dawn.',
}
const texto = JSON.stringify(boa)
const velho = 'HOOK: [Pexels: baker at night] A quiet baker leaves one warm loaf outside every night.\nMICRO REWARD 1: [Pexels: empty basket] One morning the basket holds only an old iron key.\nPAYOFF: [Pexels: shop door] The key opens the empty shop next door, and it is hers.'
const base = { ideia, lingua:'en', faixa:{min:30,max:45}, prazoMs:5000, chamar:async()=>texto }
const ligado = { historia_3112:true }
const adiar = () => { let resolve; const promise = new Promise(r => { resolve = r }); return {resolve,promise} }
const nunca = () => new Promise(()=>{})
const pausa = () => new Promise(r=>setImmediate(r))

async function regras(h) {
  const entra = (t=ideia, b={}, s=15, casa=true, colado=false, modo) => h.entraHistoria3112({...ligado,...b},t,s,casa,colado,modo)
  assert.equal(h.HISTORIA_3112,'internal')
  assert.ok(entra() && entra('a'.repeat(160)) && entra('the '.repeat(30).trim()))
  assert.ok(entra(ideia,{},15,false,false,'public'))
  assert.ok(!entra(ideia,{},15,false) && !entra(ideia,{},15,true,true) && !entra(ideia,{},35) && !entra(ideia,{},15,true,false,'off'))
  for (const b of [{historia_3112:1},{historia_3112:false},{forceAuthoring:true},{returning:true},{series_text_parent:'a'},
    {voice_mode:'characters'},{script_mode:'verbatim'},{revisao_3012:'colado'},{news_topic:'today'}]) assert.equal(entra(ideia,b),false,JSON.stringify(b))
  for (const t of ['a'.repeat(161),'the '.repeat(31).trim(),'[Pexels: a loaf] A man','HOOK: The man','Ana: Hi\nBob: Bye','ana: Hi! bob: Bye.',
    '3 mistakes that kill your houseplants','1. coffee\n2. milk','• a walk','A woman says “good night”', "She says 'hello there'",'Ana: Hello.',
    'Use my words for this film','Use minhas palavras','Read this word for word','Breaking news in London','Notícias de hoje']) assert.equal(entra(t),false,t)
  const pedidos = []
  const r = await h.escreverHistoria3112({...base,chamar:async c=>{pedidos.push(c);return texto}})
  assert.equal(r.historia.motivo,'ok',JSON.stringify(r.historia))
  assert.equal(r.script,'HOOK: [Pexels: '+boa.s1+'] '+boa.l1+'\nMICRO REWARD 1: [Pexels: '+boa.s2+'] '+boa.l2+'\nPAYOFF: [Pexels: '+boa.s3+'] '+boa.l3)
  assert.equal(pedidos.length,1)
  const [p] = pedidos
  assert.deepEqual([p.model,p.reasoning_effort,p.max_completion_tokens,p.response_format.type,p.response_format.json_schema.strict],['gpt-6-luna','none',900,'json_schema',true])
  assert.equal(p.messages[1].content,'LANGUAGE: English\nIDEA: '+ideia)
  const schema = p.response_format.json_schema.schema
  assert.equal(schema.additionalProperties,false)
  assert.equal(schema.required.join(','),Object.keys(boa).join(','))
  const tentar = (dados, extra={})=>h.escreverHistoria3112({...base,chamar:async()=>JSON.stringify({...boa,...dados}),...extra})
  for (const k of Object.keys(boa)) assert.equal((await tentar({[k]:undefined})).script,null,k)
  for (const [patch,motivo] of [[{kind:'other'},'other'],[{why:''},'json'],[{s2:1},'json'],[{x:1},'json'],[{s1:'foo]\nHOOK: ['},'formato'],
    [{l1:'The man sets the bag down here.'},'linha'],[{l3:'He puts it in a bag and he sits in the sun by the fire as he eats it all.'},'linha'],
    [{s2:'A teenage girl walks by.'},'menor'],[{l1:'The child leaves a loaf by the door each night and walks away.'},'menor'],
    [{s1:'A naked woman standing outside.'},'sexual'],[{s1:'A man in a Mickey Mouse shirt.'},'figura'],
    [{l2:"I'm sorry, but I can't assist with that request."},'recusa'],
    [{l3:'Ele pega o saco com a mão e o leva para casa.'},'lingua']]) {
    const x = await tentar(patch,{faixa:{min:24,max:56}})
    assert.equal(x.historia.motivo,motivo,JSON.stringify([patch,x.historia]))
    assert.equal(x.script,null)
  }
  assert.equal((await tentar({},{lingua:'pt'})).historia.motivo,'lingua')
  const pt = await tentar({l1:'O padeiro põe um pão na porta de casa toda noite.',
    l2:'Ele pendura o saco na porta e vai embora sem olhar.',
    l3:'O velho da casa ao lado puxa o pão com a bengala.'},{lingua:'pt'})
  assert.equal(pt.historia.motivo,'ok')
  const ja = await tentar({l1:'パン屋は毎晩パンを置く。',l2:'彼は袋をドアに結びつける。',l3:'隣の老人が杖で袋を取る。'},{lingua:'ja',faixa:{min:1,max:56}})
  assert.equal(ja.historia.motivo,'ok')
  const proibida = await tentar({l2:'He ties the bag to the knob with eternal love and hope.'})
  assert.ok(proibida.script && proibida.historia.proibidas===3)
  assert.equal((await tentar({},{chamar:async()=>'{'})).historia.motivo,'json')
  const longa = {l1:'The baker carries extraordinarily beautiful impossibly extraordinary magnificent spectacular unbelievable enormous delicious loaves outside tonight.'}
  for (const [faixa,patch] of [[{min:42,max:46},{}],[{min:28,max:35},{}],[base.faixa,longa]]) {
    const x = await tentar(patch,{faixa})
    assert.deepEqual([x.historia.motivo,x.historia.tentativas,x.script],['tamanho',2,null])
  }
  const vezes=[]
  const ajustada = await tentar({}, {chamar:async c=>{vezes.push(c);return vezes.length===1?JSON.stringify({...boa,...longa}):texto}})
  assert.equal(ajustada.historia.ok,true)
  assert.match(vezes[1].messages.at(-1).content,/wrote \d+ words.*30 to 45 words/)
  assert.equal((await tentar(longa,{prazoMs:1000})).historia.tentativas,1)
  for (const titulo of ['HOOK','MICRO REWARD 1','MICRO REWARD 2','ESCALATION','PAYOFF','RHYTHM','HOOK (0-3s)']) {
    const t = titulo+': [empty train station at night] A night [aside] is here.'
    const certo = t.replace('[empty','[Pexels: empty')
    assert.equal(h.marcarCenas3112(t),certo)
    assert.equal(h.marcarCenas3112(certo),certo)
  }
  const intacto='I say HOOK: [no] out loud.\r\nMe: [hello]\nPAYOFF: He walks [away].\nHOOK: [pExElS: door] It shuts.'
  assert.equal(h.marcarCenas3112(intacto),intacto)
}

const H=carregar()
await regras(H)
console.log('OK entrada, pedido, formato, saída, línguas, tamanho, cenas')
async function corrida() {
  assert.ok((await H.disputar3112(base,async()=>{throw Error('offline')})).script)
  for (const caso of ['antes','logo depois','depois','nunca','erro','prazo','other','moderacao','moderacao lenta']) {
    const hoje=adiar(), novo=adiar(), veredicto=adiar()
    let antigo, nova
    const r=H.disputar3112({...base,prazoMs:caso==='prazo'?12:5000,
      chamar:async (_p,_ms,s)=>{nova=s;if(caso==='erro') throw Error('falha');return novo.promise},
      conferir:()=>veredicto.promise},s=>{antigo=s;return hoje.promise},caso==='logo depois'?2000:20)
    assert.ok(antigo && nova)
    if (!['logo depois','depois','nunca','prazo'].includes(caso)) novo.resolve(caso==='other'?JSON.stringify({...boa,kind:'other'}):texto)
    await pausa()
    assert.equal(antigo.aborted,false)
    if (caso!=='moderacao lenta') veredicto.resolve(caso==='moderacao'?'moderacao':null)
    if (caso==='prazo') {await new Promise(resolve=>setTimeout(resolve,25));novo.resolve(texto)}
    await pausa()
    if (caso!=='antes') hoje.resolve(velho)
    if (caso==='logo depois') {await pausa();novo.resolve(texto)}
    const x=await r
    if(caso==='depois') novo.resolve(texto)
    if(caso==='moderacao lenta') veredicto.resolve(null)
    await pausa()
    assert.equal(antigo.aborted,caso==='antes',caso)
    assert.ok(x.script || x.completion===velho,caso)
    assert.equal(x.historia.ok,['antes','logo depois'].includes(caso),caso)
    if(caso==='logo depois') assert.ok(x.script && x.completion===null)
    if(caso==='prazo') assert.equal(x.historia.motivo,'prazo')
    if(['nunca','depois'].includes(caso)) assert.equal(nova.aborted,true)
  }
}
await corrida()
console.log('OK corrida e cancelamento')

const antigoGit = execFileSync('git',['show','b71dc59af:'+rota],{encoding:'utf8'}).replaceAll('\r','')
const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const contaSol='11111111-1111-4111-8111-111111111111'
const devolver = content => ({choices:[{finish_reason:'stop',message:{content}}]})
function sala(modo) {
  let a
  const cliente = {chat:{completions:{create:async (c,op)=>{
    if(c.model==='gpt-6-luna') {
      assert.ok(a.moderou)
      a.luna.push([c,op])
      return a.nova()
    }
    if(!c.messages.some(m=>m.content.includes('Write a viral YouTube Short'))) return devolver('{"hook_promises_answer":false,"ends_with_concrete_answer":true}')
    a.atuais.push([c,op])
    if (a.esperar) await pausa()
    if (op.signal?.aborted) throw Error('abort')
    return devolver(a.antiga)
  }}}}
  const q={maybeSingle:async()=>({data:{plan:'free',has_paid:false}}),then:ok=>ok({data:[],count:0})}
  for (const k of ['select','eq','neq','like','is','gte','order','limit']) q[k]=()=>q
  const load=createOfflineLoader({globals:{...globals,console:{log(){},warn(){},error:console.error}},evaluationTimeoutMs:60000,
    source:(f,t)=>f===rota && modo==='base'?antigoGit:f===mod && modo==='off'?t.replace("= 'internal'\n","= 'off'\n"):t,
    mocks:{
      'next/server':{NextResponse:{json:(body,i)=>({body,status:i?.status??200})}},
      '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:a.user}})},from:()=>q})},
      '@/app/api/admin/_shared/mrr':{isPayingPlan:()=>false},
      '@/lib/serverEvents':{writeServerEvent:async e=>{a.eventos.push(e);return true}},
      '@/lib/openai':{openai:cliente,OPENAI_SCRIPT_TIMEOUT_MS:35000},'@/lib/openaiDireto2512':{openaiDireto2512:()=>cliente},
      '@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false,looksOpenAiHanging:()=>false},
      '@/lib/safety/topicModeration':{moderateTopic:async()=>{a.moderou=true;return a.tema??{ok:true,mode:'enforce',wouldBlock:[]}}},
      '@/lib/safety/contentModeration':{moderateContent:async m=>{a.saidas.push(m);if(a.aviso)m.onWarning();return {ok:!a.barra}}},
      '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({maxDurationSeconds:null}),isTrialActive:()=>false,TRIAL_ENTITLEMENT_COLUMNS:'plan'}
    }})
  const post=load(rota).POST
  return async (b={},op={})=>{
    a={user:{id:'u-guardiao',email:casa},eventos:[],atuais:[],luna:[],saidas:[],nova:()=>devolver(texto),esperar:true,antiga:velho,...op}
    const res=await post({json:async()=>({topic:ideia,language:'en',language_chosen:true,engine:'cinematic_ai',targetSeconds:15,align_short_plan:true,...ligado,...b}),headers:new Headers()})
    const meta=a.eventos.find(x=>x.name==='script_written')?.metadata
    const prova=a.eventos.find(x=>x.name==='script_proof_2212')?.metadata
    if(prova) assert.equal(prova.sha256,load('lib/cinematic/falaLongaGratis2212.ts').impressaoDoRoteiro2212(res.body.script))
    return {...a,res,meta,prova}
  }
}
const post=sala('internal')
for(const id of ['u-guardiao',contaSol]){
  const x=await post({},{user:{id,email:casa}})
  assert.equal(x.res.status,200)
  assert.equal(x.meta?.escritor,'historia_3112',JSON.stringify(x.meta?.historia))
  assert.ok(x.prova && x.res.body.script.includes(boa.l3))
  assert.equal(x.meta.escritor_grupo,undefined)
  assert.equal(x.luna.length,1)
  assert.ok(x.atuais.length && x.atuais.every(([,op])=>op.signal.aborted))
  assert.equal(x.saidas[0].text,x.res.body.script)
  assert.ok(x.saidas[0].omitEvidenceText)
}
for(const op of [{barra:true},{aviso:true},{nova:()=>devolver('{}')},{nova:()=>devolver(JSON.stringify({...boa,kind:'other'}))},
  {nova:()=>({choices:[{finish_reason:'length',message:{content:texto}}]})},{nova:()=>nunca(),esperar:false}]){
  const x=await post({},op)
  assert.ok(x.res.body.script.includes('quiet baker') && x.prova)
  assert.equal(x.meta.escritor_grupo,'atual')
  assert.equal(x.meta.historia.ok,false)
  assert.equal(Object.keys(x.meta.historia).sort().join(','),'letras,motivo,ms,ok,palavras,proibidas,tentativas')
  assert.ok(!JSON.stringify(x.meta.historia).includes(ideia))
  assert.ok(x.atuais.every(([,o])=>!o.signal.aborted))
}
for(const [b,o] of [[{historia_3112:false},{}],[{como_cliente:true},{}],[{},{user:{id:'u-guardiao',email:'outside@example.org'}}],
  [{},{tema:{ok:true,unavailable:true}}],[{},{tema:{ok:false,status:422,reason:'blocked'}}]]){
  assert.equal((await post(b,o)).luna.length,0)
}
const mal=velho.replaceAll('[Pexels: ','[')
const corrigido=await post({historia_3112:false},{antiga:mal})
assert.ok(corrigido.prova && corrigido.res.body.script.includes('[Pexels: baker at night]'),corrigido.res.body.script)
const pessoa = mal.replace('PAYOFF:', 'MICRO REWARD 2: [a] The man opens a door.\nMICRO REWARD 3: [b] He has a key.\nESCALATION: [c] The rain stops.\nRHYTHM: [d] It is dawn.\nPAYOFF:')
const literal=await post({topic:pessoa,script_mode:'verbatim',targetSeconds:35})
assert.equal(literal.res.body.script,pessoa)
assert.equal(literal.luna.length,0)
const off=sala('off'), baseGit=sala('base')
const pedidoLiteral={topic:pessoa,script_mode:'verbatim'}
assert.equal((await post(pedidoLiteral)).res.body.script,(await baseGit(pedidoLiteral)).res.body.script)
for (const id of ['u-guardiao',contaSol]) {
  const comparar=async fn=>{
    const x=await fn({},{user:{id,email:casa}})
    assert.equal(x.luna.length,0)
    return JSON.stringify([x.res,x.atuais,x.eventos],(k,v)=>k==='escritor_ms'?0:v)
  }
  assert.equal(await comparar(off),await comparar(baseGit))
}
console.log('OK POST real, prova, grupos, moderação, texto da pessoa e off contra b71dc59af')
const mutantes=[
  ['casa && body.historia_3112','body.historia_3112'],['segundos !== 15','false'],['> 160','> 161'],['> 30','> 31'],
  ['|| body.returning',''],['|| body.forceAuthoring',''],['!aspas.test(ideia)','true'],['!noticia.test(ideia)','true'],
  ['!ideiaEmLista2512(ideia)','true'],['!falasRotuladas2512(ideia)','true'],['strict: true','strict: false'],
  ['!menor && menorNarrado(script)','false'],['n < 8','n < 7'],['n > 19','n > 20'],['relato.letras > tetoLetras','false'],
  ['i < 2','i < 1'],['relato.palavras < faixa.min','false'],['relato.palavras > faixa.max','false'],
  ['l && l !== lingua','false'],['decideSexualContentRefusal(script).refuse','false'],
  ["'[Pexels: ' + cena.trim()","'[' + cena.trim()"]
]
for(const [de,para] of mutantes) {
  assert.equal(fonte.split(de).length,2,de)
  await assert.rejects(()=>regras(carregar(fonte.replace(de,para))),e=>e.code==='ERR_ASSERTION','sobreviveu '+de)
}
console.log('PASS HISTORIA-3112',mutantes.length,'mutantes mortos')
