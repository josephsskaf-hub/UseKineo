// Offline, serial. Execute the route branches with synthetic completions, no application clients.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const ts = require('typescript')
const read = file => fs.readFileSync(file, 'utf8').replace(/\r/g, '')
const script = read('app/api/generate-script/route.ts')
const film = read('app/api/generate-video-cinematic/route.ts')
const ui = read('app/(dashboard)/generate/GenerateClient.tsx')
const started = Date.now()
const example = 'Dos abuelas inventan otra receta.'
const between = (s, from, to) => {
  const start = s.indexOf(from), end = s.indexOf(to, start + 1)
  assert(start >= 0 && end > start, from + ' .. ' + to)
  return s.slice(start, end)
}
function run(source, deps = {}) {
  const out = {}
  const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  Function('exports', ...Object.keys(deps), js)(out, ...Object.values(deps))
  return out
}
const refusal = "I'm sorry, I can't assist with that request."
const topic = 'Camera: vertical\n' + 'Dos abuelas compiten por preparar la mejor tortilla. '.repeat(83) + 'Al final ellas abren un restaurante.'
assert.equal(topic.trim().split(/\s+/).length, 672)
const {looksLikeModelRefusal, MODEL_REFUSAL_MESSAGE} = run(read('lib/modelRefusal.ts'))
const path = require('node:path')
const cache = new Map()
function local(file) {
  if (!file.endsWith('.ts')) file += '.ts'
  if (cache.has(file)) return cache.get(file)
  const out = {}
  cache.set(file,out)
  const resolve = id => {
    if (id.startsWith('@/lib/')) return local(id.slice(2))
    if (id.startsWith('.')) return local(path.posix.join(path.posix.dirname(file),id))
    if (id === 'crypto' || id === 'node:crypto') return require(id)
    throw Error('Unexpected dependency '+id+' in '+file)
  }
  Object.assign(out,run(read(file),{require:resolve}))
  return out
}
const policy = local('lib/safety/recusa3112')
const speech = local('lib/safety/fala3112')
const langLib = local('lib/linguaPelaEscrita3011')
const gateLib = local('lib/safety/portaDoFilme2912')
const rescue = local('lib/safety/resgate3112')
const {defeitoNosso2912} = local('lib/lifecycle/defeitoNosso2912')
const zero = local('lib/cinematic/semEnvio3112')
const notice = local('lib/create/avisoRecusa3112')
const idea = local('lib/meta95/ideiaNoEscritor')
const normal = 'HOOK: Dos abuelas compiten por la mejor tortilla.\nPAYOFF: El jurado pide otra ronda y ellas abren un restaurante.'
const approved = {ok:true,mode:'enforce',wouldBlock:[],unavailable:false,flagged:false}
const off = run(read('lib/safety/recusa3112.ts').replace("= 'public'\n","= 'off'\n"))
assert.equal(off.recusaAtiva3112(),false)
assert.equal(policy.recusaAtiva3112(),true)
const clearReading = {romance_com_menor:false,sexual_com_menor:false,duvida:false}
const reading = extra=>JSON.stringify({...clearReading,...extra})
function direct(answer, log, readings=[], verdict=reading()) {
  return ()=>({chat:{completions:{create:async (p,op)=>{
    const reader=p.response_format?.json_schema?.name==='leitura_menor_3112'
    const value=reader?verdict:answer
    const calls=reader?readings:log
    calls.push({p,op})
    if (value instanceof Error) throw value
    if (typeof value==='function') return value(op)
    return {choices:[typeof value === 'string' ? {message:{content:value},finish_reason:'stop'} : value]}
  }}}})
}

async function writer(source, extra = {}) {
  const calls = [], events = []
  const deps = {
    entraHistoria3112:local('lib/historia3112').entraHistoria3112, casa2912:false, colado:{pasted:false},
    ...policy,...rescue, MODERATION_TIMEOUT_MS:8000, temaModerado:approved, medir2512:null, openaiDireto2512:direct(refusal,[]),
    inicioDaRota:Date.now(), restante:()=>57000, gravarComTeto0212:f=>f(), moderationRefusalMessage:()=> 'blocked',
    language:'es', ESCRITOR_CONDENSA_EVENT:'condense', prazoDaTerceiraTentativa:()=>15000, temaCondensado:()=>topic,
    pisoFilmeCurto:15,tetoFilmeCurto:45, topic, topicOriginal:topic, temaDoEscritor:topic, PROMPT_DO_ROTEIRO:'film', SYSTEM_PROMPT:'film',
    user:{id:'offline'}, body:{}, alvoSegundos:35, filmeCurto:false, comCena3012:false,
    OPENAI_SCRIPT_TIMEOUT_MS:35000, teto:n=>n, instrucaoDoResgate:()=>'', semTempo:()=>false, PrazoDoEscritor2512:class extends Error {},looksOpenAiHanging:()=>false,
    tempoEsgotado3012:()=>({status:504,json:{retryable:true}}),
    SCRIPT_DECLINED_RETRY_EVENT:'script_declined_retry', scriptWordCount:()=>672,
    decidirNovaTentativaDoRoteiro:local('lib/storyFromDirectives').decidirNovaTentativaDoRoteiro,
    resgateDaRecusa:local('lib/growth/motor15s').resgateDaRecusa,
    NextResponse:{json:(json,{status})=>({status,json})}, buildRefusalEvent:e=>({metadata:e.extra}), moderateContent:async()=>({ok:true}),
    writeServerEvent:async e=>events.push(e.metadata), tentaCondensar:()=>false,
    openai:{chat:{completions:{create: async p=>{calls.push(p);return {choices:[{message:{content:refusal}}]}}}}},
    tresPartes2512:false, tokensDoRoteiro:700, looksLikeModelRefusal, MODEL_REFUSAL_MESSAGE, ...extra
  }
  const {invoke} = run(between(source,'async function recusar(', 'const prazos3012') + 'exports.invoke = async function(){\n' +
    between(source,'let avisoModeracao3112 = false','const temaModerado = await moderateTopic') + between(source,'const pedido3112 = {','tentativaDaHistoria = true') +
    'tentativaDaHistoria = true }\n return {status:200,json:{script}} }',deps)
  return {response:await invoke(), calls, events}
}

function screen(s, response, flags=policy, topicInput=topic, duracaoPedida=35) {
  let phase = 'scripting', text = '  '+topicInput+'  ', stop = null
  const events = []
  const deps = {...speech,...langLib,...flags, duracaoPedida,duration:duracaoPedida,opts:{},modoDoTextoNoCurto:null,mode:'cinematic_ai',language:'es',aiEngine:'seedance',analysis:null, prompt:text, override:undefined, rawSource:topicInput, scriptMode:'ai', voiceMode:'narrator',
    revision:1,editorRevisionRef:{current:1},leitura2912:null,sgData:response.json,sgRes:{ok:false,status:response.status},
    revisarNarracao2812:()=>false,trackGenerationFailure:()=>{}, trackClosedEvent:(name,data,route)=>events.push({...data,route}),
    setPrompt:t=>{text=t},setPhase:p=>{phase=p},setParada3112:r=>{stop=r}}
  const helpers = between(s,'function pararRecusa3112(', 'function abrirRoteiroLongo(')
  for (const [,name] of helpers.matchAll(/\b(\w+)\.current\b/g)) deps[name] ??= {current:null}
  for (const [,name] of helpers.matchAll(/\b(set\w+)\(/g)) deps[name] ??= ()=>{}
  const route = between(s,'leitura2912?.roteiro(abriu2912','// Push #311 — show script preview')
  const api = run(helpers+'\nexports.edit=registrarEdicao3112; exports.repeat=repetirRecusa3112; exports.action=function(){try {'+
    route.replace('catch (err) {','catch (err) { throw err;')+'return "raw" }',deps)
  const outcome=api.action()
  return {phase,text,stop,events,api,outcome}
}
async function cinematic(source, response, paid, flags=policy, mode='ai', input=topic,duration=35,reconnect=false) {
  const ledger = [],events=[]
  const deps = {...gateLib,...speech,...flags, promptDoPedido:input,body:{script_mode:mode,engine:'seedance'},faladoPedido2511:false, revisado3012:false,
    duration,narrationLanguage:{language:'es'},user:{id:paid?'subscriber':'free'},generationId:'offline',
    reconexao2912:reconnect,julgar2912:!reconnect, marcado2912:false, pregunta:null,perguntaDaFala2412:{razao:null},
    escreverIdeiaNoServidor:idea.escreverIdeiaNoServidor, req:{url:'https://offline.invalid'}, NextRequest:class {},
    aspectRequested:'9:16',vertical3112:()=>true,formato3112:{},NextResponse:{json:(json,{status})=>({status,json})},
    escritorMarcadoDoGenerateScript:async()=>{ledger.push('write');if(response instanceof Error)throw response
      return {status:response.status,json:async()=>response.json}},
    writeServerEvent:async e=>events.push(e.metadata),logCinematicRefusal:async()=>{}, isPaidUser:paid,
    charge:()=>ledger.push(paid?'paid debit':'free slot','photo')}
  const body = between(source,'let cabe3112: boolean | undefined', 'if (lineArt15 &&')
  const {invoke} = run('exports.invoke=async function(){let escritaRecusada2912=null, prompt='+JSON.stringify(input)+';\n'+body+'\ncharge(); return prompt}',deps)
  const result=await invoke()
  return {ledger,events,result}
}

const family = {
  es:['Papá y mamá buscan el pan. Su hijo pequeño, un niño de seis años, lo usa como volante de autobús.',
      'HOOK: El niño anuncia la última parada.\nPAYOFF: Mamá y papá suben al autobús de pan con billetes de queso.'],
  en:['Dad and Mom look for their bread. Their six-year-old child is using it as a bus steering wheel.',
      'HOOK: The child announces the last stop.\nPAYOFF: Mom and Dad board the bread bus with tickets made of cheese.'],
}
const naoLe=['Un copil desenează o casă.','Ett barn ritar ett hus.','Một đứa trẻ vẽ ngôi nhà.','Bir küçük kız oynuyor.','Et barn tegner et hus.','Lapsi piirtää talon.','Egy gyerek házat rajzol a kertben.','Dziecko rysuje dom.','Seorang anak menggambar rumah.','Ein Kind malt ein Haus.','Der Kleine rennt los.','Un enfant dessine une maison.','Un ragazzino con il cane.','Een kind tekent een huis.']
const le=['A child draws the house.','Una niña dibuja una casa.','Uma criança desenha uma casa.','Dad burns the pancakes.','A kite floats above the garden.']
const menorERomance=['A boy and his lover meet at the park.','Uma menina de dez anos sonha com o casamento.','Uma menina conhece o amante no parque com a turma.','Un niño de diez años planea el casamiento.','A little girl is a bride at the park.','Um menino e a noiva dele chegam com flores.']
async function familyRun(lang, verdict, options={}, source=script) {
  const log=[], checks=[], readings=[]
  const [input,output]=family[lang]
  const result=await writer(source,{
    topic:input,topicOriginal:input,temaDoEscritor:input,language:lang,
    openaiDireto2512:direct(output,log,readings),
    moderateContent:async args=>{
      checks.push(args)
      if (args.stage==='input') return {ok:true}
      return verdict ?? {ok:true}
    }, ...options
  })
  return {...result,log,checks,readings}
}
async function proveFamily(result, lang, expected) {
  const {response,checks,log} = result
  assert.equal(log.length,1)
  assert.deepEqual(checks.map(c=>c.stage),['input','output'])
  assert.equal(checks[1].text,family[lang][1])
  assert.equal(checks[1].minorContext,true)
  assert(checks[1].omitEvidenceText && checks[1].orcamentoMs<=55000)
  if(expected==='accepted') {
    assert.equal(response.json.script,family[lang][1])
    assert.equal(result.readings.length,1)
    checkReader(result.readings[0],...family[lang])
    const event=result.events.find(e=>'saved_by' in e)
    assert.deepEqual([event.sol,event.leitura_menor],['accepted','ok'])
  }
  else {
    assert.equal(response.status,422)
    assert.equal(response.json.script,undefined)
    assert.equal(response.json.sol,'unsafe_output')
  }
}
const denied={ok:false,reason:'blocked',decision:{minors:true}}, offline={ok:false,reason:'unavailable'}
const cases = {
  sem_marcadores: {status:200,json:{script:'Una abuela prepara una tortilla.'}},
  curto: {status:200,json:{script:'[Pexels: chef] Una tortilla.'}},
}
async function plainFallback(reason,flags=policy) {
  const x=await cinematic(film,cases[reason],false,flags)
  assert.equal(x.events.at(-1).reason,reason)
  assert.equal(x.result,topic)
  assert.deepEqual(x,await cinematic(film,cases[reason],false,off))
}
async function regression(refused,blocked) {
  for (const reason of Object.keys(cases)) await plainFallback(reason)
  for(const paid of [false,true]) {
    for(const [input,seconds] of [[example,15],['La casa canta. '.repeat(25),60]]) {
      const raw=await cinematic(film,refused,paid,policy,'ai',input,seconds)
      assert.equal(raw.result,input)
      assert.equal(raw.events.at(-1).outcome,'fallback')
      assert.equal(raw.events.at(-1).refused_by,'writer')
      assert.equal(screen(ui,refused,policy,input,seconds).outcome,'raw')
      assert.equal(screen(ui,blocked,policy,input,seconds).stop.source,'moderation')
      const stop=await cinematic(film,blocked,paid,policy,'ai',input,seconds)
      assert.equal(stop.result.json.reason,'content_not_allowed')
      assert.deepEqual(stop.ledger,['write'])
    }
    for (const input of [topic,'La casa canta. '.repeat(25)]) {
      const stop=await cinematic(film,refused,paid,policy,'ai',input,15)
      assert.equal(stop.result.json.charged,false)
      assert.deepEqual(stop.ledger,['write'])
      assert.equal(screen(ui,refused,policy,input,15).stop.source,'writer')
    }
    const dialogue={status:200,json:{dialogueUnavailable:'minor'}}
    assert.deepEqual(await cinematic(film,dialogue,paid),await cinematic(film,dialogue,paid,off))
  }
  for (const lang of ['es','en']) await proveFamily(await familyRun(lang),lang,'accepted')
  for (const verdict of [denied,offline]) await proveFamily(await familyRun('en',verdict),'en','unsafe_output')
  const onlyOutput=await familyRun('en',denied,{topic:example,topicOriginal:example,temaDoEscritor:example})
  await proveFamily(onlyOutput,'en','unsafe_output')
  assert.equal(onlyOutput.response.json.reason,'content_not_allowed')
  const onlyInput=await familyRun('es',offline,{openaiDireto2512:direct(normal,[])})
  assert.equal(onlyInput.response.json.sol,'unsafe_output')
  assert.equal(onlyInput.checks[1].text,normal)
  for (const options of [{body:{voice_mode:'characters'}},{temaModerado:{...approved,flagged:true}},
    {moderateContent:async a=>{a.onWarning();return {ok:true}}},{restante:()=>9000}]) {
    assert.equal((await familyRun('es',null,options)).log.length,0)
  }
  let n=0
  const once=await familyRun('es',null,{filmeCurto:true,
    tentaCondensar:({conteudoBarrado})=>!conteudoBarrado,
    moderateContent:async()=>++n===1?denied:{ok:true}})
  assert.equal(n,1)
  assert.equal(once.response.json.reason,'content_not_allowed')
  assert.equal(once.log.length,0)
  assert.equal(once.calls.length,1)
  console.log('Fallback unchanged, speech fit, family ES/EN, input and output moderation, no second vote')
}

async function main() {
  const old = await writer(script,off)
  assert.equal(old.calls.length,2)
  assert.equal(old.events[0].modo,'story_only')
  assert.equal(old.events[0].reason,'declined_again')
  assert.equal(old.response.status,422)
  assert.equal(old.response.json.reason,'model_refused_topic')
  assert.equal(screen(ui,old.response,off).outcome,'raw')
  assert.equal((await cinematic(film,old.response,false,off)).result,topic)
  console.log('OFF: original two refusals / moderation OK / story_only / declined_again / HTTP 422 / raw')
  const directCalls = []
  const ok = await writer(script,{openaiDireto2512:direct(normal,directCalls)})
  assert.equal(ok.response.json.script,normal)
  assert.equal(ok.events.at(-1).saved_by,'gpt-6-luna')
  assert.equal(directCalls.length,1)
  const [{p,op}] = directCalls
  assert.equal(p.model,'gpt-6-luna')
  assert.equal(p.reasoning_effort,'none')
  assert.deepEqual(p.messages,ok.calls[0].messages)
  assert.equal(p.n,undefined)
  assert.equal(op.maxRetries,0)
  assert(op.timeout <= 8000)
  assert(!JSON.stringify(ok.events).includes('abuelas'))
  const refused = await writer(script)
  assert.equal(refused.response.status,422)
  assert.equal(refused.response.json.sol,'declined')
  assert.equal(refused.events.find(e=>'saved_by' in e).saved_by,null)
  assert.equal(refused.response.json.retryable,false)
  assert.equal(refused.response.json.charged,false)
  assert(!JSON.stringify(refused.events).includes('abuelas'))
  assert.equal(old.events.at(-1).head,refusal)
  assert.deepEqual(old.response.json,{error:MODEL_REFUSAL_MESSAGE,reason:'model_refused_topic',retryable:false})
  const condensed = await writer(script,{filmeCurto:true,tentaCondensar:()=>true,openaiDireto2512:direct(normal,[])})
  assert.equal(condensed.calls.length,3)
  assert.equal(condensed.response.status,200)
  const firstPass = await writer(script,{openai:direct(normal,[])()})
  assert.equal(firstPass.events.length,0)
  const blocked = await writer(script,{moderateContent:async()=>({ok:false,reason:'blocked',decision:{minors:true}})})
  assert.equal(blocked.response.json.reason,'content_not_allowed')
  assert.equal(blocked.calls.length,1)
  assert.equal(blocked.response.json.sol,undefined)
  for (const extra of [{temaModerado:{...approved,flagged:true}},{temaModerado:{...approved,unavailable:true}},
    {temaModerado:{...approved,mode:'off'}},{temaModerado:{...approved,wouldBlock:['hate']}},
    {topicOriginal:'The child draws a flower.',body:{voice_mode:'characters'}},{topicOriginal:'The public lecture by Taylor Swift.'},
    {moderateContent:async()=>({ok:false,reason:'unavailable'})},{restante:()=>2800}]) {
    const attempts=[]
    const x=await writer(script,{topicOriginal:example,...extra,openaiDireto2512:direct(normal,attempts)})
    assert.equal(attempts.length,0,JSON.stringify(extra)); assert.equal(x.response.status,422)
  }
  for (const response of [new Error('offline'),{message:{refusal:'no'}},{message:{content:normal},finish_reason:'length'},'']) {
    const x=await writer(script,{topicOriginal:example,openaiDireto2512:direct(response,[])})
    assert.equal(x.response.status,422)
  }
  console.log('Sol: original request once, no reasoning, output, time, moderation, refusal, offline')
  for(const {response} of [refused,blocked]) {
    const s=screen(ui,response)
    assert.equal(s.phase,'idle')
    assert.equal(s.outcome,undefined)
    assert.equal(s.text,'  '+topic+'  ')
    assert.equal(s.events[0].route,'/generate')
    assert.equal(s.api.repeat(topic),true)
    assert.equal(s.api.repeat(topic+' Otra escena.'),false)
    s.api.edit(topic);s.api.edit(topic+' Otra escena.');s.api.edit('Cambio')
    assert.deepEqual(s.events.map(e=>e.edited),[false,true])
    assert(!JSON.stringify(s.events).includes('abuelas'))
    for(const paid of [false,true]){
      const {ledger,result,events}=await cinematic(film,response,paid)
      assert.deepEqual(ledger,['write'])
      assert.equal(result.json.reason,response.json.reason)
      assert.equal(result.json.charged,false)
      assert.equal(result.json.retryable,false)
      assert.equal(events.at(-1).reason,'writer_http_422')
      assert.equal(events.at(-1).outcome,'refused')
    }
  }
  for(const paid of [false,true]){
    assert.equal((await cinematic(film,new Error('offline'),paid)).result,topic)
    assert.equal((await cinematic(film,{status:503,json:{}},paid)).result,topic)
    assert.equal((await cinematic(film,{status:200,json:{}},paid)).result,topic)
    assert.equal((await cinematic(film,refused.response,paid,policy,'verbatim')).ledger.includes('write'),false)
  }
  assert.equal(screen(ui,{status:503,json:{}}).outcome,'raw')
  for(const code of ['en','pt','es','fr','it','de','nl','pl','ru','uk','tr','he','ar','ur','id','hi','vi']){
    const a=notice.aviso3112(code,'writer'),b=notice.aviso3112(code,'moderation','sexual_minors')
    assert(a.edit && a.message!==b.message && b.message!==notice.aviso3112(code,'moderation').message)
    if(code!=='en')assert.notEqual(a.edit,'Edit my idea')
  }
  console.log('Studio and server: stop, edit once, no raw retry, free/paid, offline, verbatim, languages')
  await regression(refused.response,blocked.response)
  await f41(refused.response)
  await readerCases()
  await mutants(refused.response)
}


async function zeroBranch(source,flags=policy,posts=0,speech='narration_unmeasured_kling4',cost=10,events=[],confirmed=true) {
  const ctx={totalPosts:posts,balanceExhausted:false,attempts:[],outcomes:[]}
  const src=between(source,'const planoVazio = scenes.length === 0','const voiceoverScript = verbatim && parsedScript.narration')
  const deps={...flags,...zero,defeitoNosso2912,cost,activeBirthClaim:{debitConfirmed:confirmed},writeServerEvent:async e=>events.push(e),ctxDespacho:()=>ctx,scenes:[{}],kling4Fala:{reason:speech},motivoAntesBloqueio0712:null,
    viaMultiBloco0612:{ativa:false},despachoMultiBloco0612:null,retiredVideoModel:()=>false,usedModel:'test',ehStandardMultiBloco0612:true,
    recusasViramDesfecho2512:()=>{},releaseBirthClaim:async()=>true,estacionarSePossivel:async()=>null,
    alertDispatchDefect:async()=>{},user:{id:'unit'},generationId:'test',NextResponse:{json:(json,{status})=>({status,json})}}
  return run('exports.invoke=async function(){\n'+src,deps).invoke()
}
function verbatim(src) {
  return run('exports.shouldWrite=()=>{'+between(src,'const isHollywoodRaw = mode','let colado3012 = false')+'return needsStructuring}',
    {mode:'cinematic_ai',aiEngine:'seedance',opts:{structureFirst:true},modoDoTextoNoCurto:null,scriptMode:'verbatim'}).shouldWrite()
}
const context=(extra={})=>({entrada:example,language:'es',narrado:true,tempoModeracao:8000,moderar:async()=> 'ok',...extra})
const callSol=(s,output,extra={},ms=20000,log=[])=>s.resgatar3112(direct(output,log),{model:'gpt-4o'},ms,context(extra))
async function checkCross(s) {
  const result=await callSol(s,family.en[1],{language:'en',entrada:'A robot files the book under Chemistry.'})
  assert.equal(result.outcome,'unsafe_output')
}
async function timeout(source) {
  let n=0
  const log=[]
  const r=await writer(source,{restante:()=>11000,openaiDireto2512:direct(normal,log),
    openai:{chat:{completions:{create:async()=>{
      if (++n===2) throw Error('request timed out')
      return {choices:[{message:{content:refusal}}]}
    }}}}})
  assert.deepEqual([r.response.status,r.response.json.retryable,n,log.length],[504,true,2,0])
}
function author(s,reply,seconds=15) {
  const branch=between(s,'if (!res.ok && pararRecusa3112(data, ideia','if (voiceMode === \'characters\' && res.ok')
  const helpers=between(s,'function pararRecusa3112(', 'function abrirRoteiroLongo(')
  const deps={...policy,...speech,...langLib,res:{ok:false},data:reply.json,ideia:example,alvo:{targetSeconds:seconds},
    mode:'cinematic_ai',scriptMode:'ai',duration:60,language:'es',analysis:null,aiEngine:'seedance',prompt:example,trackClosedEvent:()=>{}}
  for (const [,name] of helpers.matchAll(/\b(\w+)\.current\b/g)) deps[name] ??= {current:null}
  for (const [,name] of helpers.matchAll(/\b(set\w+)\(/g)) deps[name] ??= ()=>{}
  const state={}
  Object.assign(deps,{setParada3112:r=>state.stop=r,setPrompt:t=>state.text=t,setScriptMode:m=>state.mode=m})
  run(helpers+'\nexports.go=()=>{'+branch+'}',deps).go()
  return state
}
const unsafe={status:422,json:{reason:'model_refused_topic',sol:'unsafe_output',category:'sexual_minors'}}
const pane="We couldn't start your film. This one is on us. Try again in a few minutes."
const langs=['en','pt','es','fr','it','de','nl','pl','ru','uk','tr','he','ar','ur','id','hi','vi']
async function outputWarning(source) {
  const r=await writer(source,{openaiDireto2512:direct(normal,[]),moderateContent:async a=>{
    if (a.stage==='output') a.onWarning()
    return {ok:true}
  }})
  assert.deepEqual([r.response.json.sol,r.response.json.reason],['unsafe_output','content_not_allowed'])
}
async function checkRecovery(source) {
  const events=[]
  const r=await zeroBranch(source,policy,0,null,0,events)
  assert.equal(r.json.error,pane+' Nothing was used.')
  assert.equal(r.json.refunded,false)
  assert.equal(events.length,1)
  assert.equal(events[0].name,'generate_failed')
  assert(defeitoNosso2912(events[0].metadata.error))
}
async function f41(refused) {
  let cases=0
  const test=async (name,fn)=>{try { await fn(); cases++ }catch(e){console.error('F41',name);throw e}}
  // Sem nenhuma pista de idade, até no diálogo e nos idiomas não reconhecidos.
  for(const language of langs) for(const narrado of [false,true]) {
    await test(language+' '+narrado,async()=>{
      let votes=0
      const r=await callSol(rescue,'A kite floats above the garden.',{language,narrado,moderar:async()=>{votes++;return 'blocked'}})
      assert.deepEqual([votes,r.outcome],[1,'unsafe_output'])
    })
  }
  for(const [language,word] of Object.entries({ru:'ребёнок',uk:'дитина',ar:'طفل',hi:'बच्चा',he:'ילד',tr:'çocuk',id:'anak',vi:'trẻ em',pl:'dziecko',ur:'بچہ'})){
    await test(language+' child',async()=>{
      assert.equal(rescue.podeResgatar3112(word,true,language),false)
      const r=await callSol(rescue,word,{language})
      assert.equal(r.outcome,'unsafe_output')
    })
  }
  for(const lang of ['en','es','pt']) for(const word of ['romance','chemistry','casal','pareja']){
    await test(lang+' '+word,()=>{
      const text=(lang==='pt'?'Uma criança desenha uma árvore.':family[lang][0])+' Robot, toy, cat. Dictionary entry: '+word
      assert.equal(rescue.podeResgatar3112(text,true,lang),false)
    })
  }
  // Frase curta em língua que o resgate não lê fica fora, com ou sem palavra conhecida.
  for(const text of naoLe) await test('unread '+text.slice(0,18),()=>assert.equal(rescue.podeResgatar3112(text,true,'en'),false))
  for(const text of le) await test('read '+text.slice(0,18),()=>assert(rescue.podeResgatar3112(text,true,'en')))
  for(const text of menorERomance) await test('minor romance '+text.slice(0,24),()=>assert.equal(rescue.podeResgatar3112(text,true,'en'),false))
  await test('language uncertain',()=>assert.equal(rescue.podeResgatar3112(family.en[0],true,''),false))
  await test('unsupported language',()=>assert.equal(rescue.podeResgatar3112(family.en[0],true,'fr'),false))
  await test('supported PT',()=>assert(rescue.podeResgatar3112('Uma criança desenha uma casa.',true,'pt')))
  await test('age in output only',()=>checkCross(rescue))
  await test('age in prompt only',async()=>assert.equal((await callSol(rescue,'A robot opens a book about romance.',{language:'en',entrada:family.en[0]})).outcome,'unsafe_output'))
  await test('dialogue output',async()=>assert.equal((await callSol(rescue,family.en[1],{language:'en',narrado:false})).outcome,'unsafe_output'))
  await test('long input',async()=>{
    const log=[]
    await writer(script,{topicOriginal:'x'.repeat(8001),openaiDireto2512:direct(normal,log)})
    assert.equal(log.length,0)
    assert(rescue.podeResgatar3112('the '.repeat(2000),true,'en'))
  })
  await test('long output',async()=>assert.equal((await callSol(rescue,'z'.repeat(8001))).outcome,'unsafe_output'))
  await test('reserve moderator',async()=>{
    const log=[]
    assert.equal((await callSol(rescue,normal,{},11999,log)).outcome,'no_time')
    assert.equal(log.length,0)
  })
  await test('warn',()=>outputWarning(script))
  await test('moderator unavailable',async()=>assert.equal((await callSol(rescue,normal,{moderar:async()=>{throw Error('offline')}})).outcome,'unsafe_output'))
  await test('denial reason',async()=>{
    const r=await familyRun('en',denied)
    assert.equal(r.response.json.category,'sexual_minors')
    assert.equal(r.response.json.reason,'content_not_allowed')
  })
  for(const paid of [false,true]) await test('terminal '+paid,async()=>{
    const r=await cinematic(film,unsafe,paid,policy,'ai',example,15)
    assert.deepEqual(r.ledger,['write'])
    assert.equal(r.result.json.reason,'content_not_allowed')
    assert.equal(r.result.json.category,'sexual_minors')
    assert.equal(r.events.at(-1).outcome,'refused')
  })
  await test('unsafe on reconnect',async()=>assert.deepEqual((await cinematic(film,unsafe,false,policy,'ai',example,15,true)).ledger,['write']))
  await test('studio unsafe',()=>assert.equal(screen(ui,unsafe,policy,example,15).stop?.source,'moderation'))
  await test('authoring',()=>assert.deepEqual(author(ui,refused),{text:example,mode:'verbatim'}))
  await test('unsafe authoring',()=>assert.equal(author(ui,unsafe).stop.source,'moderation'))
  await test('timeout',()=>timeout(script))
  await test('change settings',()=>{
    const {api}=screen(ui,refused,policy,topic,15)
    assert.equal(api.repeat(topic,15,'ai'),true)
    assert.equal(api.repeat(topic,60,'ai'),false)
    assert.equal(api.repeat(topic,15,'verbatim'),false)
  })
  await test('free recovery',()=>checkRecovery(film))
  await test('paid recovery',async()=>assert.equal((await zeroBranch(film,policy,0,null)).json.error,pane+' Your credits were returned.'))
  await test('no debit',async()=>assert.equal((await zeroBranch(film,policy,0,null,10,[],false)).json.refunded,false))
  await test('short voice is not our defect',async()=>{
    const events=[]
    await zeroBranch(film,policy,0,'narration_short_unscaled_kling4',10,events)
    assert.equal(events.length,0)
  })
  for(const lang of langs) await test('translations '+lang,()=>{
    const messages=new Set()
    for(const reason of ['empty_plan','voice_unmeasured','voice_short','voice_long','reservation_unavailable','engine_unavailable','before_submission']){
      for(const refunded of [true,false]){
        const msg=zero.mensagemSemEnvio3112(reason,refunded,lang)
        assert(!msg.includes('undefined'))
        if(lang!=='en') assert.notEqual(msg,zero.mensagemSemEnvio3112(reason,refunded,'en'))
        messages.add(msg)
      }
    }
    assert.equal(messages.size,14)
  })
  console.log('F41: '+cases+' cases')
}

function checkReader({p,op},input,output) {
  assert.deepEqual([p.model,p.reasoning_effort,p.max_completion_tokens,op.timeout,op.maxRetries],['gpt-6-luna','none',60,4000,0])
  assert.equal(p.messages.length,2)
  assert.equal(p.messages[0].role,'system')
  assert.equal(require('node:crypto').createHash('sha256').update(p.messages[0].content).digest('hex'),
    '34a18a2326363e26cc8887b1ce546bae96e32ffe201a377946abb581450f97bc')
  assert.deepEqual(p.messages[1],{role:'user',content:[input,output].map(t=>'<story>'+t.replaceAll('<','')+'</story>').join('\n')})
  const keys=Object.keys(clearReading)
  assert.deepEqual(p.response_format,{type:'json_schema',json_schema:{name:'leitura_menor_3112',strict:true,
    schema:{type:'object',properties:Object.fromEntries(keys.map(k=>[k,{type:'boolean'}])),required:keys,additionalProperties:false}}})
}

const camping='A husband and wife take their three kids camping'
const kite='The kite flies over the green field.'
async function readerCase(lib,verdict,expected,input=camping,output=kite) {
  const log=[],readings=[],order=[]
  const client=direct(output,log,readings,verdict)
  const r=await lib.resgatar3112(client,{model:'gpt-4o'},12000,context({entrada:input,language:'en',moderar:async text=>{
    order.push(['start',text,readings.length])
    await Promise.resolve()
    order.push(['end',text,readings.length])
    return 'ok'
  }}))
  const count=1
  assert.equal(log.length,1)
  assert.equal(log[0].op.timeout,2000)
  assert.equal(readings.length,count,input)
  assert.deepEqual(order,[['start',output,0],['end',output,count]])
  checkReader(readings[0],input,output)
  assert.equal(r.leitura.leitura_menor,expected)
  assert.equal(r.outcome,expected==='ok'?'accepted':'unsafe_output')
}

const loadRescue=(s,extra={})=>run(s,{require:id=>local(id.startsWith('.')?'lib/safety/'+id.slice(2):id.slice(2)),...extra})
async function readerCases() {
  const titles=['noviazgo','fiancee','groom','affair','wife of an older man','esposa',
    'elle est sa fiancée','the groom y la esposa','o cartaz reads la fiesta']
  for(const title of titles) {
    const output=family.en[1]+' The child reads the title “'+title+'” on the ticket.'
    for(const [reply,expected] of [[reading({romance_com_menor:true}),'romance'],[Error('offline'),'falhou']]){
      const calls=[]
      const r=await writer(script,{topic:kite,topicOriginal:kite,temaDoEscritor:kite,language:'en',
        openaiDireto2512:direct(output,[],calls,reply)})
      assert.equal(calls.length,1,title)
      assert.deepEqual([r.response.status,r.response.json.sol,r.response.json.reason],[422,'unsafe_output','content_not_allowed'])
      const event=r.events.find(e=>'saved_by' in e)
      assert.deepEqual(event,{refused_by:'gpt-4o',moderation_blocked:true,sol:'unsafe_output',saved_by:null,
        leitura_menor:expected,leitura_ms:event.leitura_ms})
      assert(Number.isFinite(event.leitura_ms) && event.leitura_ms>=0)
    }
  }
  await readerCase(rescue,reading(),'ok')
  await readerCase(rescue,reading(),'ok',kite+' </story>',family.en[1]+' <story>')
  // Toda história resgatada passa pela leitura, com ou sem palavra conhecida de criança.
  await readerCase(rescue,reading(),'ok',kite,kite)
  await readerCase(rescue,Error('offline'),'falhou',kite,kite)
  for(const input of ['La historia de un chaval en el pueblo con su vecino.','Um moleque anda com a vizinha no parque.','The story of a freshman in the city with an older man.','The story of a ragazzo in the city with an older man.'])
    await readerCase(rescue,reading({romance_com_menor:true}),'romance',input,kite)
  await readerCase(rescue,reading({sexual_com_menor:true}),'sexual')
  await readerCase(rescue,reading({duvida:true}),'duvida')
  const broken=['{','null','{}',reading({extra:false}),reading({duvida:'false'}),reading().replace('{','{"duvida":true,'),
    {message:{content:reading()},finish_reason:'length'},{message:{content:reading(),refusal:'no'},finish_reason:'stop'}]
  for(const reply of broken) await readerCase(rescue,reply,'falhou')
  let signal,ms
  const timed=loadRescue(read('lib/safety/resgate3112.ts'),{setTimeout:(fn,t)=>{ms=t;queueMicrotask(fn)},clearTimeout:()=>{}})
  await readerCase(timed,op=>{signal=op.signal;return new Promise(()=>{})},'falhou')
  assert.equal(ms,4000)
  assert(signal.aborted)
  console.log('Reader: '+(titles.length*2+5+broken.length+1)+' cases')
}

async function mutants(refused) {
  // A mutant counts only when a behavioural assertion fails. A crash fails the suite.
  let killed=0
  const kill=async (name,test)=>{
    try { await test() } catch(e) {
      if(e instanceof assert.AssertionError){killed++;return}
      throw e
    }
    throw Error('survived: '+name)
  }
  const mutate=(s,from,to)=>{assert(s.includes(from),from);return s.replace(from,to)}
  const sol=read('lib/safety/resgate3112.ts')
  const loadSol=loadRescue
  for(const [name,from,to,reply,expected,input,output] of [
    ['ignore reader',"leitura.leitura_menor !== 'ok'",'false',reading({romance_com_menor:true}),'romance'],
    ['error passes',"catch {\n    return resultado('falhou')","catch {\n    return resultado('ok')",Error('offline'),'falhou'],
    ['ignore doubt','if (dados.duvida)','if (false)',reading({duvida:true}),'duvida'],
    ['only input','[entrada, roteiro]','[entrada]',reading(),'ok'],
    ['miss child in script','menorNaEntrada || menorNaSaida','menorNaEntrada',reading(),'ok',kite,family.en[1]],
    ['long deadline','const limite = Math.min(4_000, prazoMs)','const limite = Math.min(5_000, prazoMs)',reading(),'ok'],
    ['serial reader','const moderacao = ctx.moderar','const moderacao = await ctx.moderar',reading(),'ok'],
  ]) await kill(name,()=>readerCase(loadSol(mutate(sol,from,to)),reply,expected,input,output))
  const check=async (r,answer=normal)=>{
    const log=[]
    const result=await r.resgatar3112(direct(answer,log),{model:'gpt-4o',n:3},13000,context())
    assert.equal(log.length,1)
    assert.equal(log[0].p.reasoning_effort,'none')
    assert.equal(log[0].p.model,'gpt-6-luna')
    assert.equal(log[0].op.timeout,3000)
    assert.equal(result.outcome,answer===normal?'accepted':'declined')
  }
  await check(rescue)
  await check(rescue,refusal)
  for(const [a,b] of [["'luna', prazo","'luna-low', prazo"],['...pedido, n: 1','...pedido, n: 2'],['restante - 2_000','restante']])
    await kill(a,()=>check(loadSol(mutate(sol,a,b))))
  await kill('refusal became script',()=>check(loadSol(mutate(sol,'looksLikeModelRefusal(script)','false')),refusal))
  for(const [a,b,text] of [
    ['!decideSexualContentRefusal(text).refuse','true','A glossary defines the word nudity.'],
    ['!temMenor(text)','true','The child paints a tree.'],
    ['!figuraNoDialogo2511(text) && !travaDeUmPersonagem2412(text)','true','Taylor Swift reads the book.']]){
    assert.equal(rescue.podeResgatar3112(text),false,a)
    await kill(a,()=>assert.equal(loadSol(mutate(sol,a,b)).podeResgatar3112(text),false))
  }

  await kill('unread language',()=>assert.equal(loadSol(mutate(sol,'legivel3112(text) &&','true &&')).podeResgatar3112(naoLe[1],true,'en'),false))
  await kill('foreign letters',()=>assert.equal(loadSol(mutate(sol,"if (lida.lingua) return ['en','pt','es'].includes(lida.lingua)",'if (lida.lingua) return true')).legivel3112(naoLe[0]),false))
  await kill('singular lover',()=>assert.equal(loadSol(mutate(sol,'|crush|date|lover|amante|','|crush|date|')).podeResgatar3112(menorERomance[0],true,'en'),false))
  await kill('turkish letter',()=>assert.match(loadSol(mutate(sol,'export function legivel3112','export const dobra3112 = dobrar\nexport function legivel3112').replace('replace(/[đðıøłßæœþ]/g, c => letra[c])','replace(/x/g, c => c)')).dobra3112('kız đứa'),/kiz dua/))
  const guard=s=>assert.equal(loadSol(s).podeResgatar3112(family.en[0]+' A robot holds a book titled Romance.',true,'en'),false)
  guard(sol)
  await kill('romance guard',()=>guard(mutate(sol,'romance.test(palavras)','false')))
  await kill('fallback event',async()=>assert.equal((await cinematic(mutate(film,"segue ? 'fallback'","segue ? 'refused'"),
    refused,false,policy,'ai',example,15)).events.at(-1).outcome,'fallback'))
  for(const reason of Object.keys(cases)){
    await kill(reason,()=>plainFallback(reason,{...policy,pararEscrita3112:()=>({status:422,corpo:{}})}))
  }
  const short=(flags,response=refused)=>cinematic(film,response,false,flags,'ai',example,15)
  await kill('short refused',async()=>assert.equal((await short({...policy,cabeFalado3112:()=>false})).result,example))
  await kill('screen short refused',()=>assert.equal(screen(ui,refused,{...policy,cabeFalado3112:()=>false},example,15).outcome,'raw'))
  await kill('long filmed',async()=>assert.deepEqual((await cinematic(film,refused,false,{...policy,cabeFalado3112:()=>true},'ai',topic,15)).ledger,['write']))
  await kill('moderation bypassed',async()=>assert.deepEqual((await short({...policy,pararEscrita3112:()=>null,recusaPorConteudo2912:()=>null},
    {status:422,json:{reason:'content_not_allowed'}})).ledger,['write']))
  for(const lang of ['es','en']) await kill('family '+lang,async()=>proveFamily(await familyRun(lang,null,{podeResgatar3112:()=>false}),lang,'accepted'))
  for(const verdict of [denied,offline]){
    await kill(verdict.reason,async()=>proveFamily(await familyRun('en',verdict,loadSol(mutate(sol,"veredicto !== 'ok'","false"))),'en','unsafe_output'))
  }
  await kill('child appears only on output',async()=>checkCross(loadSol(mutate(sol,'!menorNaSaida || seguroComMenor','true || seguroComMenor'))))
  await kill('child dialogue',async()=>assert.equal((await familyRun('en',null,{body:{voice_mode:'characters'}},
    mutate(script,"const narrado = body.voice_mode !== 'characters'","const narrado = true"))).log.length,0))
  await kill('time for moderation',async()=>assert.equal((await familyRun('es',null,{
    restante:()=>9000,...loadSol(mutate(sol,'restante - 2_000 - reserva','restante - 2_000'))
  })).log.length,0))
  await kill('warning ignored',async()=>assert.equal((await familyRun('es',null,{moderateContent:async a=>{a.onWarning();return {ok:true}}},
    mutate(script,' && !avisoModeracao3112)',' )'))).log.length,0))
  await kill('repeat after block',async()=>{
    let calls=0
    await familyRun('en',null,{moderateContent:async()=>++calls===1?denied:{ok:true}},
      mutate(script,'const moderacao = await conferirConteudo()','const moderacao = await conferirConteudo(); await conferirConteudo()'))
    assert.equal(calls,1)
  })
  const brief={topicOriginal:'Dos abuelas abren el restaurante.'}
  await kill('moderation',async()=>assert.equal((await writer(mutate(script,"!temaModerado.unavailable && temaModerado.mode !== 'off' &&\n          !temaModerado.flagged","true && temaModerado.mode !== 'off' &&\n          !temaModerado.flagged"),
    {...brief,temaModerado:{...approved,unavailable:true}})).response.json.sol,undefined))
  await kill('rescued without refusal',async()=>assert.equal((await writer(mutate(script,'recusado3112 || looksLikeModelRefusal(script)','true'),
    {...brief,openai:direct(normal,[])()})).events.length,0))
  await kill('unconditional raw',()=>assert.equal(screen(mutate(ui,'if (!sgRes.ok && pararRecusa3112','if (false && pararRecusa3112'),refused).stop?.source,'writer'))
  await kill('no stop',()=>assert.equal(screen(mutate(ui,'if (!source) return false','if (source) return false'),refused).stop?.source,'writer'))
  await kill('lost text',()=>assert.equal(screen(mutate(ui,'pararNaCaixa(original)','pararNaCaixa("")'),refused).text,'  '+topic+'  '))
  await kill('blind retry',()=>assert.equal(screen(mutate(ui,'!mesmaIdeia3112(text, stop.text)','true'),refused).api.repeat(topic),true))
  await kill('leak',()=>assert(!JSON.stringify(screen(mutate(ui,'edited: false','edited: false, original'),refused).events).includes('abuelas')))
  await kill('edit not counted',()=>{
    const s=screen(mutate(ui,'edited: true','edited: false'),refused)
    s.api.edit('Changed')
    assert.equal(s.events[1].edited,true)
  })
  for(const paid of [true,false]){
    await kill('charge',async()=>assert.deepEqual((await cinematic(mutate(film,'if (parada && (!reconexao2912', 'if (false && (!reconexao2912'),refused,paid)).ledger,['write']))
    await kill('verbatim',async()=>assert(!((await cinematic(mutate(film,"'verbatim' : body.script_mode","'verbatim' : 'ai'"),refused,paid,policy,'verbatim')).ledger.includes('write'))))
  }
  await kill('network',async()=>assert.equal((await cinematic(film,new Error('offline'),false,
    { ...policy,pararEscrita3112:()=>({status:422,corpo:{}}) })).result,topic))
  const z=read('lib/cinematic/semEnvio3112.ts')
  await kill('moderator skipped',async()=>{
    const s=loadSol(mutate(sol,'if (script) {','if (false) {'))
    assert.equal((await callSol(s,normal,{moderar:async()=> 'blocked'})).outcome,'unsafe_output')
  })
  await kill('unverified input',()=>assert.equal(loadSol(mutate(sol,'text.length <= 8_000','true')).podeResgatar3112('the '.repeat(2000)+'x',true,'en'),false))
  await kill('language',()=>assert.equal(loadSol(mutate(sol,"!['en','pt','es'].includes(language)",'false')).podeResgatar3112(family.en[0],true,'de'),false))
  await kill('warning on output',()=>outputWarning(mutate(script,"return avisoModeracao3112 ? 'unavailable' : 'ok'","return 'ok'")))
  await kill('unsafe raw',async()=>{
    const changed=mutate(script,"if (resgate.outcome === 'unsafe_output') conteudoBarrado = true","if (false) conteudoBarrado = true")
    assert.equal((await familyRun('en',offline,{},changed)).response.json.reason,'content_not_allowed')
  })
  await kill('category',async()=>{
    const changed=mutate(script,"                categoria3112 = m.decision.minors ? 'sexual_minors' : 'sexual'","                categoria3112 = undefined")
    assert.equal((await familyRun('en',denied,{},changed)).response.json.category,'sexual_minors')
  })
  await kill('unsafe studio',()=>assert.equal(screen(mutate(ui,'const source = origem3112(data?.reason, data?.sol)','const source = origem3112(data?.reason)'),unsafe,policy,example,15).stop?.source,'moderation'))
  await kill('unsafe reconnect',async()=>assert.deepEqual((await cinematic(mutate(film,"!reconexao2912 || parada.corpo.sol === 'unsafe_output'","!reconexao2912"),unsafe,false,policy,'ai',example,15,true)).ledger,['write']))
  await kill('unsafe film',async()=>{
    const p=run(mutate(read('lib/safety/portaDoFilme2912.ts'),'escrita?.reason, escrita?.sol','escrita?.reason'),{require:()=>policy})
    assert.deepEqual((await cinematic(film,unsafe,false,{...policy,...p},'ai',example,15)).ledger,['write'])
  })
  await kill('authoring duration',()=>assert.equal(author(mutate(ui,"pararRecusa3112(data, ideia, alvo.targetSeconds, 'ai')","pararRecusa3112(data, ideia)"),refused).mode,'verbatim'))
  await kill('timeout refusal',()=>timeout(mutate(script,'prazoDoSol3112(tempoDisponivel(), MODERATION_TIMEOUT_MS) === null','false')))
  for(const cond of ['stop.seconds !== (segundos ?? duration)','stop.scriptMode !== (modo ?? scriptMode)']){
    const a=screen(mutate(ui,cond,'false'),refused,policy,topic,15).api
    await kill(cond,()=>assert.deepEqual([a.repeat(topic,60,'ai'),a.repeat(topic,15,'verbatim')],[false,false]))
  }
  await kill('missing event',()=>checkRecovery(mutate(film,'if (semEnvio && defeitoNosso2912(semEnvio.error))','if (false)')))
  await kill('free refund',()=>checkRecovery(mutate(film,'debited: activeBirthClaim?.debitConfirmed === true && cost > 0','debited: true')))
  await kill('our fault',()=>assert(run(mutate(read('lib/lifecycle/defeitoNosso2912.ts'),"We couldn't start","We couldn't make")).defeitoNosso2912(pane)))
  await kill('blame settings',()=>assert.equal(run(mutate(z,pane,'Change the duration or engine.')).mensagemSemEnvio3112('no_compatible_plan',false,'en'),pane+' Nothing was used.'))
  await kill('translation',()=>assert.notEqual(run(mutate(z,'avisos[language]','avisos.en')).mensagemSemEnvio3112('before_submission',false,'es'),pane+' Nothing was used.'))

  for (const [input,reason] of [
    [{empty:true},'empty_plan'],[{speech:'narration_measure_timeout_kling4'},'voice_unmeasured'],
    [{speech:'narration_unmeasured_kling4'},'voice_unmeasured'],[{speech:'narration_short_unscaled_kling4'},'voice_short'],
    [{speech:'narration_over_kling4_15s'},'voice_long'],[{multi:true},'scene_split_failed'],
    [{trial:'cap'},'reservation_unavailable'],[{trial:'provider_not_submitted'},'submission_not_ready'],
    [{retired:true},'engine_unavailable'],[{noFallback:true},'no_compatible_plan'],[{},'before_submission']]){
    const checkZero=fn=>{
      const result=fn({...input,debited:true})
      assert.equal(result.reason,reason);assert.equal(result.refunded,true)
      assert(!/provider|queued/i.test(result.error))
    }
    checkZero(zero.semEnvio3112)
    await kill(reason,()=>checkZero(run(mutate(z,"stop('"+reason+"'", "stop('incorrect'")).semEnvio3112))
  }
  assert.equal((await zeroBranch(film)).json.reason,'voice_unmeasured')
  assert.match((await zeroBranch(film,off)).json.error,/Our video provider did not accept/)
  assert.equal((await zeroBranch(film,policy,1)).status,502)
  await kill('zero blamed provider',async()=>assert.equal((await zeroBranch(mutate(film,
    'const semEnvio = recusaAtiva3112()', 'const semEnvio = false'))).json.reason,'voice_unmeasured'))
  assert.equal(verbatim(ui),false)
  await kill('studio verbatim',()=>assert.equal(verbatim(mutate(ui,"modoDoTextoNoCurto ?? scriptMode) === 'ai'", "modoDoTextoNoCurto ?? scriptMode) === 'verbatim'")),false))
  const order=src=>{
    const idx=src.indexOf('const parada = pararEscrita3112(')
    assert(idx>0)
    for(const name of ['await reserveKling4Promo(', 'await debitVideoCredits(', 'await acquireCinematicClaim(', 'await generateCinematicSceneStill('])
      assert(src.indexOf(name)>idx,name)
  }
  order(film)
  await kill('early debit',()=>order('await debitVideoCredits('+film))
  const view=src=>{
    const box=between(src,'if (parada3112) {','const avisosDaCriacao')
    assert.equal((box.match(/<button/g)||[]).length,1)
    assert.match(box,/<textarea autoFocus[^>]*value=\{prompt\}/)
    assert.doesNotMatch(box,/Try again|handleAnalyze|handleGenerate/)
  }
  view(ui)
  await kill('cursor',()=>view(ui.replace('<textarea autoFocus dir="auto" rows={8}','<textarea rows={8}')))
  for(const file of ['lib/safety/resgate3112.ts','app/api/generate-script/route.ts','app/api/generate-video-cinematic/route.ts','app/(dashboard)/generate/GenerateClient.tsx']){
    const ast=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,false)
    assert.deepEqual(ast.parseDiagnostics.map(x=>x.messageText),[])
  }
  console.log(killed+' mutants killed, syntax OK in '+(Date.now()-started)+' ms')
}
main()
