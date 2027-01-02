import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semPedidos0101 } from './test-support/modos-historia-0101.mjs'
import { world } from './test-support/roteiro3012.mjs'
import './test-support/grafo-cliente-3012.mjs'

const G = 'app/api/generate-script/route.ts'
const C = 'app/(dashboard)/generate/GenerateClient.tsx'
const V = 'app/api/generate-video-cinematic/route.ts'
const src = f => fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n')
const load = createOfflineLoader()
const {guardaDaFala3012,alarme3012} = load('lib/create/guardaDaFala3012.ts')
const {reguaDoServidorNaTela} = load('lib/contadorVoz.ts')
const {narrationFitAt} = load('lib/speechRate.ts')
const {recusaPorFalaMaior1112} = load('lib/durationFollowsScript.ts')
const {parseUserScript} = load('lib/scriptParser.ts')
const {separarPostagem3012,falaColada3012} = load('lib/create/palavrasDaPessoa3012.ts')
const run = world()
const tempos = [30,35,45,60,90]
const normal = s => s.trim().replace(/\s+/gu,' ')
const corpus = {
  en: 'A little boat arrived before breakfast. Nora found a pearl under the old wooden seat. She held it against the pale morning sun and saw a tiny reflection of the town. Who had left it there?',
  es: 'Una barca volvió al puerto al amanecer. Nora encontró una perla debajo del banco de madera. Buscó a su dueña entre los pescadores del pueblo y vio una cara conocida. ¿De quién era la perla?',
  fr: 'Le petit bateau est arrivé avant le soleil. Nora a trouvé une perle sous le banc. Elle a marché vers les maisons et les enfants ont levé les yeux. Qui avait perdu ce trésor ?',
  de: 'Ein kleines Boot kam am frühen Morgen zurück. Nora fand eine Perle unter der alten Bank. Die Kinder liefen mit ihr durch die Stadt und suchten die Besitzerin. Wer hatte die Perle verloren?',
}
function fala(n,l='en') {
  const palavras = corpus[l].split(' ')
  return Array.from({length:n},(_,i)=>palavras[i%palavras.length]).join(' ').replace(/[?!., ]+$/,'')+'.'
}
const casos = [103,190,175,239,119,114,225,223,435].map(n=>[n===239?'es':'en',fala(n,n===239?'es':'en')])
for(const [l,t] of [
 ['en','Why is the water green?'], ['es','¿Qué le pasó al río?'], ['de','Wie lange dauert der Weg?'],
 ['fr','Un matin au port.'], ['fr','En 2026, 37 pêcheurs ont trouvé 12,5 kilos de sel.'],
 ['en','**The little boat**'], ['es','# La perla perdida'], ['de','- Am frühen Morgen.'],
 ['fr','1. Une barque.\n2. Une femme.'], ['es','🌞 ¿Quién vive aquí? 🌞'],
 ['en','🌊'], ['en','https://example.org/dawn'], ['de','**Der See**'], ['es','* La orilla.'],
 ['en','I still say #blue when I mean blue.'], ['fr','Une voix dit « bonjour ».'],
 ['en','The first cost was 3.50 dollars.'], ['en','In 1999 we met on a bridge.'],
 ['es','¡Vamos al mar!'], ['de','Die Antwort ist 42.']
]) casos.push([l,t+'\n'+fala(52+casos.length*4,l)+'\n#Dawn #Pearl #Mar #See #Aube\n🌊\nhttps://example.org/boat'])
const imagem = (req,patch=x=>x) => {
  const partes=JSON.parse(req.messages[1].content)
  const shots=partes.map((_,i)=>'Nora lifts a pearl above the old wooden bench at dawn near pier '+i+'.')
  return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(patch({shots}))}}]}
}
const transpile = code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
function trecho(path,from,to) {
  const s=src(path), a=s.indexOf(from), b=s.indexOf(to,a)
  assert.ok(a>=0&&b>a,from)
  return s.slice(a,b)
}
const gate = Function('guardaDaFala3012','parsedScript','narrationRate','duration','classicPersona','body','supportedDurationsFor','NextResponse','aspectRequested',
  transpile('const revisado3012=true;\n'+trecho(V,'    const medida3012 = revisado3012','    const pronta2912 =')+'\nreturn medida3012'))
const tela = Function('reguaDoServidorNaTela','guardaDaFala3012','falaColada3012','language','opcoesDeDuracao','filmPlanSource','duration',
  transpile("const curtasOk=true, aiEngine='seedance',mode='cinematic_ai',aspectRequested='9:16',origemColada=true,filmPlanEdit=null;\n"+
    trecho(C,'  function medirPalavras3012(','  function preco3012(')+'return {palavrasNaRevisao,curta3012}'))
function filmar(script,language,duration,origem='colado') {
  const parsed=parseUserScript(script)
  if(origem==='colado')parsed.narration=falaColada3012(script)
  const {rate,persona,supported}=reguaDoServidorNaTela({script,language,engine:'seedance',seconds:duration})
  const r=gate(guardaDaFala3012,parsed,rate,duration,persona,{engine:'seedance',revisao_3012:origem},()=>supported,{json:body=>body},'9:16')
  if(!r.motivo){
    assert.equal(narrationFitAt(parsed.narration,duration,rate).ok,true)
    assert.equal(recusaPorFalaMaior1112({speechSeconds:r.fit.speech,requestedSeconds:duration,duracoes:supported}),null)
    if(r.teto)assert.ok(parsed.narration.trim().split(/\s+/).length<=r.teto)
  }
  return r
}
const opcoes=tempos.map(value=>({value}))
let aceitos=0, imagens=0, curtos=0, longos=0
async function preservar(fn,n,l,topic) {
  const r=await fn(n,[[req=>req.response_format?.json_schema ? imagem(req) : {choices:[{message:{content:'Wrong rewrite.'}}]}]],{topic,language:l})
  const esperado=separarPostagem3012(topic)
  assert.equal(r.palavras3012,true,[l,n,topic.slice(0,30),r.pastedReason].join('/'))
  const escrito=r.events.find(e=>e.name==='script_written')?.metadata
  assert.equal(escrito?.original_idea,topic.slice(0,4000))
  assert.equal(escrito?.script_head,r.script.slice(0,200))
  for(const k of ['alreadyStructured','wordsPerSecond','family','targetSeconds','minWords','words','pastedScript','pastedReason']) assert.ok(Object.hasOwn(r,k),k)
  assert.equal(r.calls.length,1)
  const {req,op}=r.calls[0], schema=req.response_format.json_schema
  assert.equal(schema.strict,true)
  assert.equal(schema.schema.additionalProperties,false)
  const partes=JSON.parse(req.messages[1].content)
  assert.equal(normal(partes.join(' ')),normal(esperado.fala))
  assert.equal(schema.schema.properties.shots.minItems,partes.length)
  assert.equal(op.maxRetries,0)
  assert.equal(normal(falaColada3012(r.script)),normal(esperado.fala),l+' '+n+' '+topic.slice(0,40))
  assert.equal(r.postagem,esperado.postagem)
  if (topic.includes('#Dawn')) assert.match(r.postagem,/#Dawn #Pearl #Mar #See #Aube/)
  return r
}
for(const [l,t] of casos) for(const s of tempos){
  const r=await preservar(run,s,l,t)
  if(r.script.includes('[Pexels:')) imagens++
  const {palavrasNaRevisao:m,curta3012}=tela(reguaDoServidorNaTela,guardaDaFala3012,falaColada3012,l,opcoes,r.script,s)
  assert.equal(r.fits,!m.motivo)
  if(m.motivo==='curto'){
    curtos++
    if(curta3012)assert.equal(filmar(r.script,l,curta3012).motivo,null)
  }else if(m.motivo==='longo')longos++
  else {assert.equal(filmar(r.script,l,s).motivo,null);aceitos++}
  if(t===fala(103)&&s===35)assert.equal(m.motivo,null)
}
assert.ok(aceitos&&imagens&&curtos&&longos)
console.log({intactos:casos.length*tempos.length,imagens,aceitos,curtos,longos})
const {detectPastedScript}=load('lib/pastedScript.ts')
let listas=0, conversas=0
// Duas ou três pessoas que falam uma vez cada seguem conversa, curtas ou longas, também para quem usa o caminho novo.
for(const t of ['Cat: Pay the rent!\nMouse: Never!','Alice: '+fala(36)+'\nBob: '+fala(36),'Alice: '+fala(20)+'\nBob: '+fala(20)+'\nCarlos: '+fala(20),
  'Alice: '+fala(20)+'\nAlice: '+fala(20)+'\nBob: '+fala(20)])assert.equal(detectPastedScript(t,true).reason,'dialogue',t)
// Pedido curto com dois-pontos ou contagem curta: a mesma decisão de sempre.
for(const t of ['Topic: space travel for beginners\nGoal: make people curious about the moon','10. Get ready.\n9. Hold tight.','Rule 1: smile.\nRule 2: breathe.'])
  assert.deepEqual(detectPastedScript(t,true),detectPastedScript(t),t)
for(const text of ['10. '+fala(30)+'\n9. '+fala(30), 'Dawn: '+fala(15)+'\nNoon: '+fala(15)+'\nDusk: '+fala(15)+'\nMidnight: '+fala(15)]){
  const r=await preservar(run,35,'en',text)
  assert.equal(normal(falaColada3012(r.script)),normal(text))
  listas++
}
for(const [l,rule,step,day,tip,fact,qa,myth,sections] of [
  ['en','Rule','Step','Day','Tip','Fact',['Q','A'],['Myth','Truth'],['Origin','Journey','Arrival','Discovery','Return']],
  ['es','Regla','Paso','Día','Consejo','Dato',['P','R'],['Mito','Verdad'],['Origen','Viaje','Llegada','Hallazgo','Regreso']],
  ['de','Regel','Schritt','Tag','Tipp','Fakt',['F','A'],['Mythos','Wahrheit'],['Ursprung','Reise','Ankunft','Fund','Rückkehr']],
  ['fr','Règle','Étape','Jour','Astuce','Fait',['Q','R'],['Mythe','Vérité'],['Origine','Voyage','Arrivée','Découverte','Retour']],
]){
  for(const [labels,count,bold] of [
    [rule,5,false],[step,10,true],[day,5,true],[[tip],5,true],[[fact],10,false],
    [qa,10,false],[myth,10,true],[sections,5,false],[null,10,true],[null,5,false]
  ]){
    const plain=Array.from({length:count},(_,i)=>{
      const label=!labels ? (count-i)+'.' : (Array.isArray(labels)?labels[i%labels.length]:labels+' '+(i+1))+':'
      return label+' '+fala(11+i,l)
    })
    const pasted=plain.map(line=>bold?line.replace(/^(.+?[:.]) (\S+) (\S+)/,'**$1** $2 **$3**'):line).join('\n')
    assert.equal(detectPastedScript(pasted,true).reason,'long_prose')
    const r=await preservar(run,35,l,pasted)
    assert.equal(normal(falaColada3012(r.script)),normal(plain.join(' ')),pasted)
    listas++
  }
}
for(const [a,b,q,r] of [
  ['Anna','Ben','Ready?','Almost.'],['Host','Guest','What happened?','We left early.'],
  ['Doctor','Patient','Does it hurt?','A little.'],['Mother','Son','Hungry?','Yes!'],
  ['Ana','José','¿Vienes?','Ahora voy.'],['Madre','Hija','¿Dormiste?','Muy bien.'],
  ['Maestra','Alumno','¿Entiendes?','Sí.'],['Léa','Émile','Tu viens ?','Oui.'],
  ['Père','Fille','On part ?','Tout de suite.'],['Vendeur','Cliente','Du pain ?','Deux baguettes.'],
  ['Käthe','Hans','Kommst du?','Ja.'],['Lehrerin','Schüler','Alles klar?','Ja.'],
  ['Vater','Tochter','Hunger?','Ein bisschen.'],['A','B','Tea?','Please.'],
  ['मोटू','चुटकी','भीम घर पर है क्या?','हाँ।']
]){
  const text=[a+': '+q,b+': '+r,a+': '+q,b+': '+r].join('\n')
  assert.equal(detectPastedScript(text,true).reason,'dialogue',a)
  const result=await run(35,[[text],[text],[text]],{topic:text})
  assert.equal(result.pastedReason,'dialogue',a)
  assert.ok(!result.palavras3012)
  conversas++
}
console.log({listas,conversas})
const topic=fala(103)
for(const answer of [
  [new Error('offline')],[''],['{'],['null'],['shorter speech'],['{"shots":[]}'],['{"shots":[1]}'],
  [req=>imagem(req),5001], [req=>imagem(req,x=>({...x,script:'changed'}))],
  [req=>imagem(req,x=>({shots:x.shots.slice(1)}))], [req=>imagem(req,x=>({shots:[...x.shots,'extra']}))],
  [req=>({...imagem(req),choices:[{message:{refusal:'no'}}]})],
  ...['',' ',null,42,{},'Speed: 1.3','bad]\n[Voice: test','a\nb'].map(bad=>[req=>imagem(req,x=>({shots:x.shots.map(()=>bad)}))])
]){
  const r=await run(35,[answer],{topic})
  assert.equal(r.script,topic)
  assert.equal(filmar(r.script,'en',35).motivo,null)
}
assert.equal(separarPostagem3012('**Title**\n1. First sentence.\n2. Second sentence.\n#One #Two\n🌊').fala,'Title\nFirst sentence.\nSecond sentence.')
assert.equal(separarPostagem3012('1999. I arrived.\n#Blue is a color.\nAnd #Green too.').fala,'1999. I arrived.\n#Blue is a color.\nAnd #Green too.')
assert.equal(separarPostagem3012('🌊 The little boat. 🌞').postagem,'🌊\n🌞')
const mutant=src(G).replace('if (colado.pasted && alvoSegundos > 15','if (!colado.pasted && alvoSegundos > 15')
assert.notEqual(mutant,src(G))
await assert.rejects(preservar(world({[G]:mutant}),35,'en',topic),assert.AssertionError)
console.log('Mutante !colado.pasted reprovado')

// Replay the old three stops with the real expansion, acceptance handler,
// provenance check, options effect, cinematic guard, claim and debit adapter.
function execute(env,code) {
  return Function(...Object.keys(env),transpile(code))(...Object.values(env))
}
const ref=current=>({current})
const noop=()=>{}
// Render the real long-script action and click it, including the paid Fast path.
const action=trecho(C,'            {limiteLongo3012\n','          </> : escolha ?').trim().slice(1,-1)
const jsx=ts.transpileModule('const button = '+action,{fileName:'button.tsx',
  compilerOptions:{target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText
for(const [mode,limit] of [['fast',null],['cinematic_ai',null],['cinematic_ai',{tipo:'sobe'}]]){
  const clicks=[]
  const button=execute({mode,filmPlanSource:topic,duration:35,falaColada3012,
    palavrasNaRevisao:{motivo:'longo',fit:{speech:60}},medirRoteiro:mode==='fast'?assert.fail:()=>limit,
    pararNaCaixa:t=>clicks.push(['edit',t]),abrirRoteiroLongo:(m,t)=>clicks.push([m,t]),
    React:{createElement:(_,props,label)=>({...props,label})}},
    trecho(C,'  const falaLonga3012 =','  const narracaoDoPlano =')+jsx+'return button')
  assert.equal(button.label,limit?'Review length options':'Edit my script')
  button.onClick()
  assert.deepEqual(clicks,[[limit||'edit',topic]])
}
const {custoNoBotao}=load('lib/create/motorOpcional.ts')
const {creditCostForDuration}=load('lib/credits/engineCost.ts')
const preco=regraDaConta=>execute({regraDaConta,custoNoBotao,mode:'cinematic_ai',aiEngine:'seedance',
  kling4DispatchAvailability:null,creditCostForDuration,hd1080NoFilme:()=>false,filmPlanSource:topic,
  sobretaxaHd1080_2412:()=>0},trecho(C,'  function preco3012(','  function confirmarPalavras3012(')+'return preco3012')
for(const regra of ['filme','segundo'])for(const d of tempos)assert.equal(preco(regra)(d),creditCostForDuration('cinematic_ai',true,d,regra))
assert.equal(preco('filme')(30),18)
const sentence=n=>Array(n).fill('pearls').join(' ')+'.'
const curta=sentence(74)
const review=tela(reguaDoServidorNaTela,guardaDaFala3012,falaColada3012,'en',opcoes,curta,35)
assert.equal(review.palavrasNaRevisao.motivo,'curto')
assert.equal(review.curta3012,30)
const {script:expandedScript,outcome}=await run(35,[[curta+' '+sentence(19)+' '+sentence(69)]],
  {script:curta,baseScript:curta,gateWordsPerSecond:2.7},'app/api/expand-script/route.ts')
assert.equal(outcome,'expanded_ready')
assert.equal(expandedScript,curta+' '+sentence(19))
const approved=[],modes=[],events=[]
const modo=trecho(C,'  function modoDaConclusao3012','  function acceptAuthoredScript')
const common={mode:'cinematic_ai',aiEngine:'seedance',voiceMode:'narrator',duration:35,language:'en'}
const accept=execute({...common, expandedScript,expandedDurationAdjustment:null,completionClickRef:ref(false),isStandaloneHttpUrl:()=>false,
  structuredScriptRef:ref(curta),setPrompt:noop,setDuration:assert.fail,expandRoundsRef:ref({used:1}),
  expandBaseRef:ref(curta),expandCandidateRef:ref(null),setExpandedScript:noop,setExpandedIsRewrite:noop,setExpandedDurationAdjustment:noop,
  setScriptTooShort:noop,setExpandState:noop,setError:noop,setPhase:noop,trackEvent:name=>events.push(name),
  generationAttemptRef:ref('old'),scriptTooShort:{targetSeconds:35},setScriptMode:m=>modes.push(m),handleAnalyze:(t,o)=>approved.push([t,o])},
  modo+trecho(C,'  function acceptExpandedScript()','  const roteiroCopy = useRoteiroCopy')+'return acceptExpandedScript')
accept();accept()
assert.deepEqual(modes,['ai'])
assert.equal(approved.length,1)
assert.deepEqual(events,['script_expand_accepted'])
const [overridePrompt,opts]=approved[0],aprovacao3012=ref(null),verbatimOrderHoldRef=ref(true)
const approvedCompletionRef=ref(false)
const caminho=modo+trecho(C,'    const nosso3012 = opts?.completionApproved',"    if (phase === 'script_preview' && opts?.skipPreview && aprovada?.pronta")+
  trecho(C,'    const textoRevisado3012 =','    if (leituraColada.directives.length')+
  trecho(C,'    verbatimOrderHoldRef.current = false\n    if (!textoRevisado3012','      const baseChecagem = expandBaseRef.current')+'}\n'+
  trecho(C,'      approvedCompletionRef.current = opts?.completionApproved','      const review = mode')+'return opts'
const finalOpts=execute({...common,overridePrompt,opts,aprovacao3012,approvedCompletionRef,verbatimOrderHoldRef,scriptMode:'verbatim',
  planEngine:()=> 'cinematic_ai/seedance',costForDurationOption:preco('filme'),duracaoConfirmadaRef:ref(null),confirmouNaRevisaoRef:ref(1),
  studioOneClickFiredRef:ref(false),studioAutoFirePendingRef:ref(true),expandBaseRef:ref(overridePrompt),opcoesDeDuracao:opcoes,
  readPastedDirectives:()=>({looksPasted:true}),setShowInstructionPasteNotice:assert.fail},caminho)
assert.equal(verbatimOrderHoldRef.current,false)
assert.equal(finalOpts.scriptModeOverride,'ai')
assert.equal(finalOpts.fixarDuracao,true)
const pedidos=[]
execute({phase:'options',approvedCompletionRef,analysis:{},handleGenerate:()=>pedidos.push(aprovacao3012.current),useEffect:fn=>{fn();fn()}},
  'useEffect(()=>{\n'+trecho(C,"    if (phase !== 'options' || !approvedCompletionRef.current","  }, [phase, analysis])")+'})')
assert.equal(pedidos.length,1)
const pedido=pedidos[0]
assert.equal(pedido.colado,false)
assert.equal(pedido.seconds,35)
const medida3012=filmar(pedido.script,'en',pedido.seconds,'nosso')
assert.equal(medida3012.motivo,null)
const conferir=body=>execute({medida3012,segundo0201:false,episodioPago2612:null,body,cost:preco('filme')(35),duration:35,NextResponse:{json:b=>b}},
  trecho(V,'    if (medida3012 && !episodioPago2612','    if (episodioPago2612) cost'))
assert.equal(conferir({custo_3012:pedido.cost,segundos_3012:pedido.seconds}),undefined)
for(const body of [{custo_3012:1,segundos_3012:35},{custo_3012:pedido.cost,segundos_3012:45}])assert.equal(conferir(body).charged,false)
const {acquireCinematicClaim}=load('lib/cinematic/claim.ts')
const rows=new Map(),debitos=[]
const db={from(table){
  assert.equal(table,'events')
  let id,duplicate
  return {insert(row){id=row.id;duplicate=rows.has(id);if(!duplicate)rows.set(id,{...row,created_at:new Date().toISOString()});return this},
    select(){return this},eq(k,v){if(k==='id')id=v;return this},
    async maybeSingle(){return duplicate?{error:{code:'23505'}}:{data:rows.get(id)}}}
}}
const debit=execute({segundo0201:false,cost:pedido.cost,episodioPago2612:null,supabase:{},user:{id:'offline'},billingReference:'cinematic-film',isServiceJob:false,
  debitVideoCredits:async(_,body)=>{debitos.push(body.cost);return {data:100-body.cost}}},
  trecho(V,'    const ensureCinematicDebit =','    const confirmCinematicRefund =')+'return ensureCinematicDebit')
for(let replay=0;replay<2;replay++){
  const r=await acquireCinematicClaim({db,generationId:'film-offline-3012',userId:'offline',secret:'offline-test',creditCost:pedido.cost,
    quality:'cinematic_ai',engine:'seedance',fingerprint:'a'.repeat(64)})
  assert.equal(r.kind,replay?'pending':'acquired',r.error)
  if(r.kind==='acquired')assert.ok((await debit(r.claim.creditCost)).ok)
}
assert.equal(rows.size,1)
assert.deepEqual(debitos,[pedido.cost])
console.log('74 → 162 → 93, 35 s, uma reserva e um débito simulado',debitos)
const meta=alarme3012('curto',true,review.palavrasNaRevisao,true)
const ingest=body=>execute({body,name:'roteiro_parou_o_filme',NextResponse:{json:b=>b}},
  trecho('app/api/events/route.ts',"    if (name === 'roteiro_parou_o_filme')","    if (name === 'film_voice_switched')")+'return body')
const fechado=ingest({metadata:{...meta,text:topic},path:topic,session_id:topic})
assert.deepEqual(Object.keys(fechado.metadata).sort(),['aba_escondida','colado','motivo','palavras','piso','segundos'])
assert.ok(!JSON.stringify(fechado).includes(topic))
assert.equal(ingest({metadata:{...meta,motivo:topic}}).stored,false)
for (const phase of ['script_preview','options','script_completion','visual_director','failed']) {
  let sons=0, listener,cleanup
  const document={hidden:false,title:'Kineo',addEventListener:(n,fn)=>{listener=fn},removeEventListener:noop}
  execute({document,phase,capacityLocale:'en',duration:35,isProcessingPhase:()=>false,showScriptPreview:phase==='script_preview',
    comecaSozinho:false,filmPlanSaving:false,roteiroLongo:null,semDialogo:null,engineFit:null,expanding:false,authoring:false,
    completionClickRef:ref(false),expandedScript,scriptTooShort:{},error:'too long',falhaRevisao3012:'too long',generationInFlightRef:ref(false),
    approvedCompletionRef:ref(false),verbatimOrderHoldRef:ref(true),tocarSomDePronto:()=>sons++,useEffect:fn=>{cleanup=fn()}},
    trecho(C,'  const espera3012 =','  const premiereMontando ='))
  document.hidden=true;listener();listener()
  assert.equal(document.title,'Your film is waiting for you')
  assert.equal(sons,1)
  document.hidden=false;listener();cleanup()
  assert.equal(document.title,'Kineo')
}
console.log('Avisos, preço e evento fechado OK')

// The first part already changed non-pasted long writer output. Isolate this
// change for the idea control, and compare protected paths to the local HEAD.
const previous=execFileSync('git',['show','HEAD:'+G],{encoding:'utf8',maxBuffer:1024*1024})
const fechar=semPedidos0101()
const chaves=Object.fromEntries(['lib/pedidoVisual0101.ts','lib/cinematic/estiloNoTexto0101.ts'].map(f=>[f,fechar(f,src(f))]))
const antigo=(changes={},plan)=>world({...chaves,...changes},plan)
const atual=antigo()
const base=antigo({[G]:previous})
const referencia=antigo({[G]:execFileSync('git',['show','02ee0e933:'+G],{encoding:'utf8'})})
const zero=antigo({[G]:src(G).replace('const bordas3012 = alvoSegundos > 15','const bordas3012 = false && alvoSegundos > 15')})
const resposta='HOOK: [Pexels: blue ocean waves] '+sentence(13)+'\nMICRO REWARD 1: [Pexels: old sailboat] '+sentence(13)+'\nPAYOFF: [Pexels: sailor smiling] '+sentence(12)
for(const [nome,seconds,extra] of [
  ['ideia curta',35,{topic:'A small boat'}],
  ['15 s',15,{topic}],
  ['grátis',15,{topic:'A small boat',engine:'cinematic_ai',align_short_plan:true}],
  ['diálogo',35,{topic:'Nora: Where did you leave the pearl?\nAna: In the boat.\nNora: I will go and get it.'}],
  ['Kling',35,{topic,engine:'cinematic_kling'}],
  ['Kling 4',15,{topic,engine:'cinematic_hollywood'}],
  ...['cinematic_kling','cinematic_hollywood'].flatMap(engine=>[30,35,45,60].map(s=>
    [engine+' '+s,s,{topic:'A small boat',engine}])),
]){
  const comparar=async fn=>{
    const {calls,event,events,...body}=await fn(seconds,[[resposta],[resposta],[resposta]],extra)
    assert.ok(body.script,nome)
    return JSON.stringify({body,requests:calls.map(c=>c.req)})
  }
  const gratis=nome==='grátis'
  const b=await comparar(gratis?antigo({[G]:previous},'free'):nome==='ideia curta'?zero:nome.startsWith('cinematic_')?referencia:base)
  assert.equal(await comparar(gratis?antigo({},'free'):atual),b,nome)
  const aberto=JSON.parse(await comparar(gratis?world({},'free'):run))
  assert.deepEqual(aberto.requests,JSON.parse(b).requests,nome+' com chaves abertas')
  console.log('Mesmos bytes de roteiro, resposta e pedidos ao modelo:',nome)
}

// Fast must retain the old behavior except on a confirmed, paid paste.
const F='app/api/generate-video-fast/route.ts'
const fast=async(texto,s=35,price=creditCostForDuration('fast',true,s),regra='filme')=>{
  const parsedScript=parseUserScript(texto)
  const {rate:fastRate}=reguaDoServidorNaTela({script:texto,engine:'fast',language:'en',seconds:s})
  const body={custo_3012:price,segundos_3012:s,script_mode:'verbatim',revisao_3012:'colado'}
  return execute({supabase:{},user:{id:'offline'},regraDaConta:async()=>regra,body,prompt:texto,parsedScript,marcadoresValidos:parsedScript.hasMarkers,duration:s,
    fastRate,SUPPORTED_DURATIONS:tempos,NextResponse:{json:b=>b},guardaDaFala3012,falaColada3012,creditCostForDuration:(...args)=>{
      assert.equal(args[3],regra);return creditCostForDuration(...args)}},
    'return (async()=>{'+
    trecho(F,'    const revisao3012 = body.revisao_3012','    const briefColado =')+
    'const falaPropria=parsedScript.narration;\n'+trecho(F,'    if (revisao3012) {\n      const m = guardaDaFala3012','    } else if (ownScript) {')+
    '} return {falaPropria,fastRate}})()')
}
for(const regra of ['filme','segundo']) assert.equal((await fast(topic,35,undefined,regra)).falaPropria,topic)
const semRegra=await fast(topic,35,undefined,null)
assert.equal(semRegra.motivo,'preco')
assert.equal(semRegra.charged,false)
assert.equal((await fast(topic,35,100)).motivo,'preco')
assert.equal((await fast(fala(435))).motivo,'longo')
assert.equal((await fast(fala(45),60)).motivo,'curto')
assert.equal((await fast(fala(45),60)).charged,false)
const dado=filmar(fala(45),'en',90)
assert.equal(dado.motivo,'curto')
assert.equal(dado.charged,false)
for(const granted of [false,true]){
  const avisos=[],alarmes=[],tela=[],fases=[]
  class Notification {
    static permission=granted?'granted':'denied'
    constructor(title,opts){avisos.push([title,opts.body])}
  }
  execute({duration:90,window:{Notification},Notification,document:{hidden:true},aprovacao3012:ref(null),
    approvedCompletionRef:ref(false),generationInFlightRef:ref(true),setScriptTooShort:noop,setFalhaRevisao3012:noop,
    alarme3012,medirPalavras3012:()=>dado,trackClosedEvent:(...a)=>alarmes.push(a),setError:e=>tela.push(e),setPhase:p=>fases.push(p),dado,topic},
    trecho(C,'  function pararRevisao3012','  const falaLonga3012 =')+"pararRevisao3012('curto',true,topic,dado)")
  assert.deepEqual(fases,['failed'])
  assert.deepEqual(tela,[dado.error])
  assert.equal(alarmes.length,1)
  assert.equal(alarmes[0][0],'roteiro_parou_o_filme')
  assert.equal(alarmes[0][1].aba_escondida,true)
  assert.ok(!JSON.stringify(alarmes).includes(topic))
  assert.equal(avisos.length,Number(granted))
}
console.log('Fast, recusa antes do débito e aviso com/sem permissão OK')
