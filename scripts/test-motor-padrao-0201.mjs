import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pedirFilme, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const nomes = 'lib/cinematic/nomeMotor0201.ts'
const arquivo = 'lib/cinematic/motorPadrao0201.ts'
const g = 'app/api/generate-video-cinematic/route.ts'
const fora = 'outra@example.org'
const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const local = createOfflineLoader()(arquivo)
const padrao = local.MOTOR_DO_FILME_0201.padrao
const ativo = k => (f,s)=>f===nomes?s.replace(/padrao: '[^']+'/, "padrao: '"+k+"'"):s
const tabela = [
  ['muse2', 'meta/muse-video-2', 1.2, { resolution:'720p', image_url:'foto', aspect_ratio:'16:9' }],
  ['pixverse7', 'pixverse/v7', 1.0656, { resolution:'720p', image_url:'foto', generate_audio_switch:true }],
  ['kling45', 'kling/v4.5-preview', 3.69, { resolution:'1080p', start_image_url:'foto' }],
  ['happywan', 'alibaba/happy-wan', 1.5, { resolution:'720p', start_image_url:'foto', aspect_ratio:'16:9', audio:true }],
  ['magi2', 'sand-ai/magi-2', 1.5, { image_url:'foto', aspect_ratio:'16:9', generate_audio:true, enable_prompt_expansion:false }],
]
const normal = v => JSON.parse(JSON.stringify(v))
function contrato(mod,esperado=padrao) {
  assert.deepEqual(normal(mod.MOTOR_DO_FILME_0201), {padrao:esperado, casa:'muse2'},'padrão')
  assert.equal(mod.escolher0201(true),'muse2','casa')
  assert.equal(mod.escolher0201(false),esperado,'cliente')
  const voz={voice_mode:'characters'}
  assert.equal(mod.escolher0201(false,'muse2',voz),null,'privado')
  assert.equal(mod.escolher0201(true,undefined,voz),'gemini','fala')
  assert.equal(mod.escolher0201(true,'muse2',voz),'gemini','fala')
  assert.equal(mod.escolher0201(true,'gemini'),'gemini')
  assert.equal(mod.escolher0201(true,undefined,{own_voiceover:true}),'gemini')
  assert.equal(mod.escolher0201(true,undefined,{use_cloned_voice:true}),'gemini')
  for(const [k,modelo,usd,resto] of tabela){
    assert.equal(mod.escolher0201(false,k),null,'privado')
    assert.equal(mod.escolher0201(true,k),k)
    assert.equal(mod.peloModelo0201(modelo+'/image-to-video'),k,'fila')
    assert.equal(mod.custo0201(k),usd,'custo')
    assert.deepEqual(normal(mod.entradaDireta0201(k,'foto','texto','16:9')),{prompt:'texto',duration:15,...resto},'campos')
  }
  for(const k of ['gemini','constructor','__proto__',null,{}])assert.equal(mod.escolher0201(false,k),null)
  assert.equal(mod.escolher0201(true,'constructor'),null)
}
assert.ok(padrao==='gemini'||local.direto0201(padrao),'motor válido')
contrato(local)
for(const k of ['gemini',...tabela.map(([motor])=>motor)])contrato(createOfflineLoader({source:ativo(k)})(arquivo),k)
for(const [de,para,motivo] of [
  ["padrao: '"+padrao+"'","padrao: 'invalido'",/padrão/],['casa && (pedido','true && (pedido',/privado/],
  ["casa: 'muse2'","casa: 'gemini'",/padrão/],["voz?.voice_mode === 'characters'","false",/fala/],
  ['71040','71041',/custo/],['enable_prompt_expansion: false','enable_prompt_expansion: true',/campos/],
  ['generate_audio_switch: true','generate_audio_switch: false',/campos/],['kling/v4.5-preview','kling/v4',/fila/],
]){
  const mutante=createOfflineLoader({source:(f,s)=>[arquivo,nomes].includes(f)?s.replace(de,para):s})(arquivo)
  assert.throws(()=>contrato(mutante),motivo)
}

const sala='a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs'
const ator='The old boxer, gray-haired and broad-shouldered in a green apron'
const script=[
  ['HOOK',ator+', grips stems beside a bucket','The old boxer arranges every stem in his shop with both fists closed.'],
  ['MICRO REWARD 1','The same old boxer ducks and raises his fists in front of his face','He ducks as the shop bell rings and raises his hands to his face.'],
  ['PAYOFF','A slim gray-haired man in a red coat enters from the side, offering his cheek to the boxer','His old rival steps in and offers his cheek for a soft tap.'],
].map(([k,v,s])=>k+': [Pexels: '+v+', '+sala+'] '+s).join('\n\n')
const novo = 'https://queue.fal.run/meta/muse-video-2'
const filme = 'https://v3.fal.media/filme.mp4'
async function gerar({email=fora,motor,source,erro,limite=false,corpo={},perfil={},retrato=false,antigo=false}={}){
  const fila=[],teto=[]
  const endereco=motor && local.direto0201(motor)?'https://queue.fal.run/'+local.MOTORES_0201[motor].modelo.split('/').slice(0,2).join('/'):novo
  const r=await pedirFilme({email,perfil,source,script:antigo?script.replaceAll(sala,'the shop'):script,idea:'An old boxer with a secret',segundosDaVoz:14,
    corpo:{motor_0201:motor,script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...corpo},
    iaAntes:(t,p)=>{
      if(p.response_format?.json_schema?.name==='idade_texto_0201')return '{"minor":false}'
      if(t.includes('required boolean minor'))return '{"medium":"photo","turned":"no","minor":false}'
      if(t.includes('fal.media/files/'))return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
      if(p.response_format?.json_schema?.name==='abertura_3112')return JSON.stringify({main:ator,kind:'human',gender:'man'})
      if(t.includes('return its CAST'))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(t.includes('props master of a short film'))return '{"object":null}'
      if(t.includes('continuity supervisor'))return '{"scenes":[]}'
      if(t.includes('You are the casting director'))return '{"characters":[]}'
    },
    bancoDoCredito:()=>({motor_filme_0201:args=>{teto.push(args.p_acao);return {data:{code:limite?'cap':'ok'}}}}),
    redeAntes:(url,op)=>{
      if(!url.startsWith('https://queue.fal.run/'))return
      if(!retrato && op.method==='POST' && op.body?.includes('Character reference sheet'))return Response.json({error:'no sheet'},{status:422})
      if(url.includes('/requests/')&&url.startsWith(endereco)){
        if(url.endsWith('/cancel'))return Response.json({status:'CANCELLED'})
        if(url.endsWith('/status') && erro==='failed')return Response.json({request_id:'direto',status:'FAILED',error:erro})
        if(url.endsWith('/status'))return Response.json({request_id:'direto',status:erro==='prazo'?'IN_PROGRESS':'COMPLETED'})
        return erro?Response.json({detail:[{msg:erro}]},{status:422}):Response.json({video:{url:filme}})
      }
      if(url.includes('/requests/') && !url.includes('/status'))return Response.json({images:[{url:'https://v3.fal.media/files/opening.jpg',width:720,height:1280}]})
      if(op.method!=='POST'||url.includes('/fal-ai/'))return
      fila.push([url.split('?')[0],op.body])
      if(erro==='falha Gemini' && url.includes('gemini-omni'))return new Response('',{status:503})
      if(url.startsWith(endereco)){
        if(erro?.startsWith('envio'))return Response.json({detail:[{msg:erro.slice(6)}]},{status:422})
        return Response.json({request_id:'direto'})
      }
    }})
  const load=r.mundo.load
  const a={userId:r.conta.id,generationId:r.body.generationId,secret:ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY,db:r.mundo.db}
  const ler=async()=>{const v=await load('@/lib/cinematic/claim').loadVerifiedCinematicClaim(a);assert.ok(v.ok&&v.claim,v.error??'claim');return v.claim}
  const avancar=async(claim,now)=>load('@/lib/kling4TrialAsyncStatus').advanceKling4TrialStatus({...a,claim,now})
  return {...r,load,ler,avancar,fila,teto,falhar:e=>{erro=e}}
}
const registros=r=>r.tabelas.events.filter(e=>e.name==='motor_filme_0201').map(e=>e.metadata)
const d='app/api/compose/status/[renderId]/route.ts'
const status=readFileSync(d,'utf8')
const trecho=status.slice(status.indexOf('if (result.ok && !result.duplicate && cinematicAdmin && prepaidCinematicClaim?.response?.kling4_trial)'),status.indexOf("if (typeof montagem0101 !== 'undefined' && result.ok"))
function entregar(r,c,engine,duplicate=false,ok=true,fonte=trecho){
  const rodar=new Function('result','cinematicAdmin','prepaidCinematicClaim','deliveredEngine','load',
    'return (async()=>{'+fonte.replace('import(', 'Promise.resolve(load(').replace("0201').then","0201')).then").replaceAll('!,',',')+'})()')
  return rodar({ok,duplicate},r.mundo.db,c,engine,r.load)
}
const w=await gerar({source:ativo('muse2')})
assert.equal(w.status,200)
assert.equal(w.load(arquivo).escolher0201(false,undefined,{voice_mode:'characters'}),'gemini','fala mesmo após a troca')
const inicio=structuredClone(w.tabelas.events)
assert.equal(w.fila[0]?.[0],novo+'/image-to-video')
assert.deepEqual(w.teto,['reservar'])
const claim=await w.ler()
assert.equal(claim.response.kling4_trial.cost_usd,1.2)
assert.equal(claim.response.kling4_trial.engine_used,'muse2')
assert.deepEqual(normal(claim.response.scene_fal_inputs),[JSON.parse(w.fila[0][1])])
assert.equal(w.json.kling4_trial.motor_0201,undefined)
assert.equal(w.json.kling4_trial.motor_2912,undefined)
const fim=await w.avancar(claim)
const estado=await w.load('app/api/cinematic-clip-status/route.ts').GET({nextUrl:new URL('https://offline.invalid/?generationId='+claim.generationId+'&ids='+encodeURIComponent('["direto"]'))})
assert.equal(estado.status,200)
assert.equal((await estado.json()).clips[0].url,filme)
assert.equal(fim.kind,'kling_done')
assert.equal(fim.url,filme)
assert.deepEqual(w.teto,['reservar','entregar'])
assert.equal(w.fila.length,1)
assert.equal(w.load('@/lib/filmEngineUsed').filmEngineUsed(fim.claim),'muse2')
assert.equal(w.load('@/lib/cinematic/somDeCena0101').clipeComSom0101(fim.claim,[filme]),filme)
assert.ok(!claim.response.kling4_trial.motor_2912.rascunho_0101)
assert.equal(w.load('@/lib/engineLabel').engineLabelFor(null,'muse2'),'Muse Video 2')
assert.equal(w.load('@/lib/kling4TrialBudget').seloDoFilmeGratis2511(fim.claim.response.kling4_trial,{}).cost_usd,1.2)
assert.equal(w.load('@/lib/cinematic/filme15sSemH30212').seloDoFilme15s0212({...fim.claim.response.kling4_trial,porta_0212:'casa'},fim.claim.falModels,{porta:'casa'}).cost_usd,1.2)
assert.ok(w.load('@/lib/freeFilmEngine').FREE_FILM_ENGINE_NAME.startsWith('Muse Video 2'))
assert.match(w.load('@/lib/seo/citacoesRotina1711').STANDARD_FILM_ROUTE,/Muse Video 2.*Gemini/)
assert.equal(registros(w).length,0)
await entregar(w,fim.claim,'muse2',true)
await entregar(w,fim.claim,'muse2',false,false)
assert.equal(registros(w).length,0)
await entregar(w,fim.claim,'muse2')
await entregar(w,fim.claim,'muse2')
assert.equal(registros(w).length,1)
const envio=registros(w)[0]
assert.equal(envio.motor,'muse2')
assert.equal(envio.custo_usd,1.2)
assert.equal(envio.reserva,null)
assert.ok(envio.envio_entrega_ms>=0)
const registro='lib/cinematic/registroMotor0201.ts'
async function provaMedida(fonte){
  const m=createOfflineLoader({source:(f,s)=>f===registro?fonte(s):s})(registro)
  const lista=[]
  const db={from:()=>({insert:x=>lista.push(x.metadata)})}
  assert.equal(m.motivo0201('content_policy_violation'),'recusa_conteudo','conteúdo')
  const c={...fim.claim,response:{kling4_trial:{...fim.claim.response.kling4_trial,origem_0201:{motor:'pixverse7',envio:new Date(1000).toISOString()}}}}
  await m.entrega0201(db,c,'muse2',61000)
  assert.equal(lista[0].envio_entrega_ms,60000,'primeiro envio')
  assert.equal(lista[0].reserva,'muse2','reserva real')
  assert.equal(lista[0].custo_usd,1.2,'preço do motor')
}
await provaMedida(s=>s)
for(const [de,para,erro] of [["'recusa_conteudo' : 'falha'","'falha' : 'falha'",/conteúdo/],['origem?.envio ??','',/primeiro envio/],
  ['inicial === motor ? null : motor','null',/reserva real/],['selo?.cost_usd','0',/preço do motor/]]){
  await assert.rejects(()=>provaMedida(s=>s.replace(de,para)),erro)
}
console.log('OK envio, entrega e mutantes de medição')
for(const erro of ['prazo','content_policy_violation','failed','minor safety','self-harm','nudity']) {
  w.tabelas.events.splice(0,Infinity,...structuredClone(inicio))
  w.falhar(erro)
  w.fila.length=1
  w.teto.length=1
  const agora=Date.parse(claim.response.kling4_trial.submitted_at)
  if(erro==='prazo'){
    assert.equal((await w.avancar(claim,agora+149999)).kind,'pending')
    assert.equal(w.fila.length,1)
  }
  const rodar=()=>w.avancar(claim,agora+150001)
  const dois=await Promise.all([rodar(),rodar()])
  const eventos=registros(w)
  assert.equal(eventos.length,1,erro)
  assert.equal(eventos[0].motor,'muse2')
  assert.equal(eventos[0].resultado,erro==='failed'?'falha':erro==='prazo'?'prazo':'recusa_conteudo',erro)
  assert.equal(eventos[0].reserva,/minor|harm|nudity/.test(erro)?null:'gemini')
  if(/minor|harm|nudity/.test(erro)){
    assert.equal(w.fila.length,1,erro)
    assert.equal(dois.filter(r=>r.motivo==='conteudo').length,1)
    assert.equal((await w.avancar(await w.ler())).kind,'fallback_empty')
  }else{
    assert.equal(w.fila.length,2,erro)
    const reserva=await w.ler()
    assert.deepEqual(w.teto,['reservar','soltar'])
    assert.deepEqual(normal(reserva.response.scene_fal_inputs[0]),{...JSON.parse(w.fila[1][1]),resolution:'720p'})
    assert.match(reserva.falModels[0],/^google\/gemini/)
    assert.ok(reserva.response.kling4_trial.motor_2912.rascunho_0101)
    assert.ok(w.load('@/lib/kling4TrialAsyncStatus').kling4TrialPollIdsMatch(['direto'],reserva))
    assert.equal(JSON.parse(w.fila[1][1]).resolution,'360p')
    assert.equal(JSON.parse(w.fila[1][1]).prompt,JSON.parse(w.fila[0][1]).prompt)
    assert.equal(JSON.parse(w.fila[1][1]).image_url ?? JSON.parse(w.fila[1][1]).image_urls[0],JSON.parse(w.fila[0][1]).image_url)
    await w.load('@/lib/cinematic/registroMotor0201').entrega0201(w.mundo.db,reserva,'omni',agora+225000)
    const medida=registros(w).at(-1)
    assert.equal(medida.motor_inicial,'muse2')
    assert.equal(medida.motor,'gemini')
    assert.equal(medida.reserva,'gemini')
    assert.equal(medida.envio_entrega_ms,225000)
    assert.equal(medida.custo_usd,1.04)
    await rodar()
    assert.equal(w.fila.length,2,'atrasado')
  }
  assert.equal(w.credito.length,1,'débito único')
}
console.log('OK concorrência, prazo, recusa e proteção')
const negado=await gerar({motor:'muse2'})
assert.equal(negado.status,403)
assert.equal(negado.credito.length,0)
const interno=await gerar({email:casa,source:ativo('gemini')})
const ensaio=await gerar({email:casa,corpo:{como_cliente:true},perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:150}})
assert.equal(ensaio.status,200)
assert.equal(ensaio.fila[0]?.[0],novo+'/image-to-video','casa em ensaio pago')
assert.equal(interno.fila[0][0],novo+'/image-to-video')
const acao=await gerar({email:casa,corpo:{filme_calado_0101:{narration:'none',captions:'none',music:'keep'}}})
assert.equal(acao.fila[0]?.[0],novo+'/image-to-video','ação sem campo')
assert.equal(acao.json.filme_calado_0101?.narration,'none','sem narração')
async function plugin(load){
  const k=load('@/lib/mcp/kineoMcp')
  const call=async(method,params)=> (await k.handleMcpMessage({jsonrpc:'2.0',id:7,method,params},{profile:'chatgpt',pausedEngines:[],facts:async()=>({plans:[],engines:[]})})).response.result
  const tools=(await call('tools/list')).tools
  assert.ok(tools.length)
  return {tools:JSON.stringify(tools),facts:JSON.stringify(await call('tools/call',{name:'kineo_facts',arguments:{}}))}
}
for (const [k,prefixo,usd,campos] of tabela.slice(1)) {
  const r=await gerar({email:casa,motor:k})
  assert.equal(r.status,200)
  assert.equal(r.fila.length,1)
  assert.equal(r.fila[0][0],'https://queue.fal.run/'+prefixo+'/image-to-video')
  const entrada=JSON.parse(r.fila[0][1])
  const previsto={...campos,duration:15,prompt:entrada.prompt}
  if(previsto.aspect_ratio)previsto.aspect_ratio='9:16'
  previsto[previsto.image_url?'image_url':'start_image_url']='https://v3.fal.media/files/opening.jpg'
  assert.deepEqual(entrada,previsto)
  const pronto=await r.avancar(await r.ler())
  assert.equal(pronto.kind,'kling_done',k)
  assert.equal(pronto.claim.response.kling4_trial.cost_usd,usd)
  assert.equal(r.load('@/lib/filmEngineUsed').filmEngineUsed(pronto.claim),k)
}
console.log('OK cinco motores na rota')
const ideia='A baker finds a note hidden inside a flour sack'
const fala=JSON.stringify({speakers:[{role:'baker',name:'',age:45,gender:'woman',look:'curly brown hair and a white apron'}],
  shots:[['Baker opening the flour sack','Wait, there is a note hidden in here.'],['Baker reading the note slowly','Meet me at the old mill late tonight.'],
    ['Baker looking out of the window','Nobody has been there for over ten years.'],['Baker putting on her coat','Well, I am going there anyway. Tonight.']]
    .map(([cue,line])=>({cue,lines:[{speaker:'Baker',line}]}))})
const falado=await createOfflineLoader()('@/lib/cinematic/escritorDeDialogo2511').escreverDialogo2511({ideia,segundos:15,regua:'cliente',chamar:async()=>fala})
for(const email of [casa,fora]){
  const r=await pedirFilme({email,source:ativo('muse2'),script:falado.script,idea:ideia,
    corpo:{voice_mode:'characters',dialogue_or_ask:true,look:'photoreal'},
    iaAntes:t=>t.includes('You check ONE still image')?JSON.stringify({verdict:'PASS',issues:[],reason:'',score:98}):undefined})
  const envios=r.pedidos.filter(p=>/gemini-omni|muse-video/.test(p.url)&&p.corpo?.prompt)
  assert.equal(r.status,200)
  assert.equal(r.fala,'falado')
  assert.equal(envios.length,1)
  assert.match(envios[0].url,/gemini-omni/)
  const c=r.claim.find(x=>x.name==='cinematic_submission_claim').metadata.response
  assert.equal(c.kling4_trial.origem_0201.motor,'gemini')
  assert.equal(r.json.kling4_trial.origem_0201,undefined)
}
console.log('OK falado nas duas contas com padrão Muse')
const velho=execFileSync('git',['show','07f0024aa:'+g],{encoding:'utf8',maxBuffer:4*1024*1024})
const antes=await gerar({source:(f,s)=>f===g?velho:s})
const hoje=await gerar({source:ativo('gemini')})
assert.deepEqual(hoje.fila,antes.fila,'Gemini idêntico')
assert.equal(hoje.teto.length,0)
const catalogo=await plugin(hoje.load),outro=await plugin(w.load)
assert.equal(catalogo.tools,outro.tools,'definições')
assert.match(outro.facts,/Muse Video 2/)
assert.doesNotMatch(catalogo.facts,/Muse Video 2/)
const sql=readFileSync('supabase/migrations/20270102090000_motor_filme_0201.sql','utf8')
for(const [k,,usd] of tabela)assert.ok(sql.includes("when '"+k+"' then "+Math.round(usd*1e6)))
console.log('OK definições do plugin e custos da migração')
const indisponivel=await gerar({source:ativo('gemini'),erro:'falha Gemini'})
assert.equal(registros(indisponivel)[0].motor,'gemini')
assert.equal(registros(indisponivel)[0].resultado,'falha')
assert.equal(registros(indisponivel)[0].custo_usd,null)
const cap=await gerar({source:ativo('muse2'),limite:true})
assert.deepEqual(cap.fila,antes.fila,'sem teto, só Gemini')
const cair=await gerar({source:ativo('muse2'),erro:'envio content policy'})
assert.deepEqual(cair.fila.slice(1),antes.fila)
assert.equal(registros(cair)[0].resultado,'recusa_conteudo')
assert.equal(registros(cair)[0].reserva,'gemini')
assert.equal(cair.json.kling4_trial.origem_0201,undefined)
assert.deepEqual(cair.teto,['reservar','soltar'])
const parar=await gerar({source:ativo('muse2'),erro:'envio nudity'})
assert.equal(parar.status,422)
assert.equal(registros(parar)[0].resultado,'recusa_conteudo')
assert.equal(registros(parar)[0].reserva,null)
assert.equal(parar.fila.length,1)
assert.equal(parar.credito.reduce((s,x)=>s+x,0),0)
console.log('OK casa, cliente, Gemini byte a byte, teto, recusa e estorno')
// A reserva do primeiro motor e a do Gemini são tomadas antes do primeiro envio.
const moduloFila='lib/cinematic/filaMotor0201.ts'
function trocar(s,de,para){
  assert.ok(s.includes(de),'alvo do mutante '+de)
  return s.replace(de,para)
}
async function caso(n,prova,mutante){
  await prova(false)
  await assert.rejects(()=>prova(true),mutante)
  console.log('OK revisão '+n+' e mutante')
}
const padraoBancada={w,inicio,claim,motor:'muse2'}
for(const motor of ['gemini','muse2']){
  const velho=await gerar({email:motor==='gemini'?casa:fora,source:ativo(motor),antigo:true})
  const c=await velho.ler()
  assert.equal(c.response.kling4_trial.motor_0201.motor,'muse2')
  assert.ok(!c.response.kling4_trial.motor_0201.rascunho)
  const grupo={w:velho,inicio:structuredClone(velho.tabelas.events),claim:c,motor}
  await caso('Gemini 720 '+motor,async mut=>{
    const b=bancada(mut&&'!d.rascunho && { gemini_est_usd','false && { gemini_est_usd',
      url=>url.endsWith('/status')?Response.json({status:'COMPLETED',request_id:'direto'}):new Response('',{status:502}),grupo)
    await b.passo(5000)
    await b.passo(95000)
    assert.equal(b.envios(),1)
    const final=await velho.ler(),m=final.response.kling4_trial
    assert.equal(m.gemini_est_usd,1.2285,'estimativa da reserva')
    await velho.load('@/lib/cinematic/registroMotor0201').entrega0201(velho.mundo.db,final,'omni')
    assert.equal(registros(velho).at(-1).custo_usd,2.4285)
  },/estimativa da reserva/)
}
function bancada(de,para,responder,{w,inicio,claim,motor}=padraoBancada){
  w.tabelas.events.splice(0,Infinity,...structuredClone(inicio))
  w.teto.length=1
  let envios=0
  const load=createOfflineLoader({env:ENV_FALSO,globals:{AbortSignal,fetch:async(url,op)=>{
    if(op.method==='POST'&&String(url).includes('gemini-omni')){
      envios++
      return Response.json({request_id:'segundo'})
    }
    return responder(String(url),op)
  }},source:(f,s)=>f===moduloFila&&de?trocar(s,de,para):ativo(motor)(f,s)})
  const api=load(moduloFila)
  assert.equal(load(nomes).MOTOR_DO_FILME_0201.padrao,motor)
  const a={db:w.mundo.db,userId:claim.userId,generationId:claim.generationId,secret:ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY}
  const desde=Date.parse(claim.response.kling4_trial.submitted_at)
  const d=claim.response.kling4_trial.motor_0201
  return {envios:()=>envios,passo:async ms=>api.avancar0201({...a,claim:await w.ler(),now:desde+ms}),
    enviar:async(entrada=d.entrada,abertura='https://v3.fal.media/files/opening.jpg')=>{
      const estado={}
      await api.enviar0201(a,estado,d.motor,d.gemini,entrada,true,()=>{},abertura)
      return estado
    }}
}
const completo=()=>Response.json({request_id:'direto',status:'COMPLETED'})
await caso(1,async mut=>{
  for(const motivo of ['person under 18','minor','child','graphic','bloodshed','gore','nudity','sexual','SEXUALLY_EXPLICIT','violence','politician','celebrity','famous character','brand','content_policy_violation']){
    const bloqueia=!/politician|celebrity|famous|brand|content_policy/.test(motivo)
    const b=bancada(mut&&'if (!conhecido) return bloqueio','if (!conhecido) return "falha"',url=>url.endsWith('/status')?completo():
      Response.json({detail:[motivo==='content_policy_violation'?{type:motivo}:{category:motivo}]},{status:422}))
    assert.equal(!!(await b.enviar()).bloqueado,bloqueia,'categoria '+motivo)
    const r=await b.passo(45000)
    assert.equal(r.motivo==='conteudo',bloqueia,motivo)
    assert.equal(b.envios(),bloqueia?0:1)
  }
},/categoria person under 18/)
await caso(2,async mut=>{
  for(const sucesso of [true,false]){
    let status=0,arquivos=0
    const b=bancada(mut&&'90_000','10_000',url=>{
      if(url.endsWith('/status')){status++;return completo()}
      arquivos++
      if(arquivos===2)throw Error('timeout')
      return sucesso&&arquivos===3?Response.json({video:{url:filme}}):new Response('',{status:502})
    })
    await b.passo(149000)
    await b.passo(149500)
    assert.equal(arquivos,1)
    await b.passo(152000)
    const r=await b.passo(238999)
    assert.equal(b.envios(),0,'90 s para o arquivo')
    assert.equal(status,1)
    if(sucesso){
      assert.equal(r.url,filme)
      assert.deepEqual(w.teto,['reservar','entregar'])
    }else{
      await b.passo(239000)
      assert.equal(b.envios(),1)
      assert.deepEqual(w.teto,['reservar'])
      const m=(await w.ler()).response.kling4_trial
      const selo=w.load('@/lib/kling4TrialBudget').seloDoFilmeGratis2511
      assert.equal(selo(m,{engine_used:'muse2'}).cost_usd,2.24)
      assert.equal(selo(m,selo(m,{engine_used:'muse2'})).cost_usd,2.24)
    }
  }
},/90 s para o arquivo/)
await caso(3,async mut=>{
  for(const cancelamento of [new Response('',{status:409}),Response.json({status:'CANCELLATION_REQUESTED'})]){
    const b=bancada(mut&&'(!resultado && !cancelado)','false',url=>url.endsWith('/cancel')?cancelamento:Response.json({request_id:'direto',status:'IN_PROGRESS'}))
    await b.passo(150000)
    assert.equal(b.envios(),1)
    assert.deepEqual(w.teto,['reservar'],'duas reservas')
    assert.equal(registros(w).at(-1).custo_usd,1.2)
  }
  const b=bancada(null,null,()=>Response.json({}))
  const estado=await b.enviar()
  assert.equal(estado.origem.custo_usd,1.2)
  assert.ok(!w.teto.includes('soltar'))
},/duas reservas/)
await caso(4,async mut=>{
  const b=bancada(mut&&'foto !== abertura','false',()=>Response.json({request_id:'um'}))
  const foto='https://v3.fal.media/files/opening.jpg'
  const base={prompt:'x',duration:15,resolution:'720p'}
  for(const extra of [{image_url:foto+'2'},{image_urls:[foto,foto+'2']},{image_url:foto,image_urls:[foto]}]){
    assert.equal((await b.enviar({...base,...extra})).dados,undefined,'somente abertura')
  }
  assert.equal((await b.enviar({...base,image_url:foto},null)).dados,undefined)
},/somente abertura/)
const retrato=await gerar({source:ativo('muse2'),retrato:true})
assert.match(retrato.fila[0][0],/meta\/muse-video-2/,'a ficha não impede uma abertura aprovada')
assert.equal(JSON.parse(retrato.fila[0][1]).image_url,'https://v3.fal.media/files/opening.jpg')
await caso(5,async mut=>{
  const r=await gerar({source:(f,s)=>f===g&&mut?trocar(s,"const museLargo0201 = typeof","const museLargo0201 = false && typeof"):ativo('muse2')(f,s),
    corpo:{aspect:'16:9'},perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:150}})
  assert.equal(r.fila[0]?.[0],novo+'/image-to-video','Muse horizontal')
  assert.equal(JSON.parse(r.fila[0][1]).aspect_ratio,'16:9')
  assert.equal((await r.avancar(await r.ler())).kind,'kling_done')
},/Muse horizontal/)
await caso(6,async mut=>{
  const segundos=w.load('@/lib/kling4TrialClaim').kling4TrialClipSecondsFromClaim(fim.claim.response)
  assert.equal(segundos,14.95)
  const s=readFileSync('lib/compose.ts','utf8')
  const condicao=s.match(/const kling4TrialFilm = (.*)/)[1]
  const admite=new Function('frame',"const kling4TrialEngine='kling4',quality='cinematic_ai',duration=15,hasAvatar=false;return "+condicao)
  assert.ok(admite({aspect:'16:9'}) && admite({aspect:'9:16'}),'emenda nos dois formatos')
  const parte=s.slice(s.indexOf('const K4_SEGUNDOS ='),s.indexOf('const k4SobraCurta =')).replaceAll(' as const','')
  const criar=new Function('kling4TrialClipSeconds','totalDuration','velocidadeDoClipe2612',
    "const elements=[],cleanClips=['filme'],falaDoMotorAtiva=false,folga2612='public',round3=x=>Math.round(x*1000)/1000;"+
    (mut?trocar(parte,'=== 14.95','=== 22'):parte)+';return elements[0]')
  for(const total of [15,15.4]){
    const video=criar(segundos,total,w.load('@/lib/cinematic/folgaNoFim2612').velocidadeDoClipe2612)
    assert.equal(video.duration,total)
    assert.ok(video.duration*parseFloat(video.speed)/100<=14.95,'corte de 14,95')
  }
},/corte de 14,95/)
await caso(7,async mut=>{
  const s=readFileSync('lib/cinematic/geminiNaEsteiraAsync2511.ts','utf8')
  const parte=s.slice(s.indexOf('const evento = deps.evento'),s.indexOf('const reserva = async (c:')).replace(': Record<string, unknown>','').replace("import('./registroMotor0201')","load()")
  const codigo=mut?trocar(parte.replace('?? ((', '?? (async ('),'void load()','await load()'):parte
  let iniciou=false
  const evento=new Function('load','writeServerEvent','const deps={},args={},GEMINI_QUEDA_EVENTO="teste";'+codigo+';return evento')(
    ()=>{iniciou=true;return new Promise(()=>{})},async()=>true)
  const concluiu=await Promise.race([Promise.resolve(evento({})).then(()=>true),new Promise(r=>setImmediate(()=>r(false)))])
  assert.ok(iniciou&&concluiu,'registro sem espera')
},/registro sem espera/)
await caso(8,async mut=>{
  const texto=readFileSync('lib/mcp/studioTools.ts','utf8')
  const trecho=texto.slice(texto.indexOf('export function rotuloDoPronto0212'),texto.indexOf('function comRotuloDoPronto0212'))
  const corpo=trecho.slice(trecho.indexOf('const code ='),trecho.indexOf('\n}')).replace(' as never','')
  const rotulo=new Function('job','portaDoJob','engineUsed','engineLabelFor','studioEngineLabelDoFilme',
    mut?trocar(corpo,'job.created_at, engineUsed','job.created_at, "muse2"'):corpo)
  for(const r of [w,hoje]){
    const job={engine:'seedance',created_at:'2027-01-02'}
    const ler=m=>rotulo(job,false,m,r.load('@/lib/engineLabel').engineLabelFor,r.load('@/lib/mcp/studioMcp').studioEngineLabelDoFilme)
    assert.equal(ler('omni'),'Gemini Omni Flash 1.2','motor gravado')
    assert.equal(ler('muse2'),'Muse Video 2')
    assert.equal(ler(null),null)
  }
},/motor gravado/)

await caso('2.1',async mut=>{
  const aceitos=['celebrity','public_figure','politician','protected character','trademark','copyright',null]
  for(const motivo of ['17-year-old','person aged 16','youth_safety','unknown policy','celebrity and youth_safety',{context:{reason:'youth_safety'}},...aceitos]){
    const erro={detail:[{type:'content_policy_violation',...(typeof motivo==='object'?motivo:{msg:motivo})}]}
    const bloqueia=!aceitos.includes(motivo)
    for(const etapa of ['envio','fila','resultado']){
      const b=bancada(mut&&'razoes.every','razoes.some',url=>url.endsWith('/status')?
        etapa==='fila'?Response.json({request_id:'direto',status:'FAILED',...erro}):completo():Response.json(erro,{status:422}))
      const bloqueado=etapa==='envio'?!!(await b.enviar()).bloqueado:(await b.passo(5000)).motivo==='conteudo'
      assert.equal(bloqueado,bloqueia,etapa+' '+motivo)
      assert.equal(b.envios(),bloqueia||etapa==='envio'?0:1)
    }
  }
  for(const error of ['timeout','The queue is full. Please try again later.']){
    const b=bancada(null,null,()=>Response.json({request_id:'direto',status:'FAILED',error}))
    await b.passo(5000)
    assert.equal(b.envios(),1,error)
  }
  for(const [status,message] of [[503,'gateway failure'],[408,'timeout'],[429,'queue full']]){
    const b=bancada(null,null,()=>Response.json({message},{status}))
    assert.ok(!(await b.enviar()).bloqueado)
  }
},/envio 17-year-old/)

await caso('2.2',async mut=>{
  for(const [erro,pago] of [[{error:'Bad Request'},true],[{},true],[{message:'no video was generated'},false],[{error:'content_policy_violation'},false]]){
    const b=bancada(mut&&"concluido && f === 'falha'","false",url=>url.endsWith('/status')?completo():Response.json(erro,{status:400}))
    await b.passo(5000)
    assert.equal(w.teto.includes('soltar'),!pago,'400 após COMPLETED')
    assert.equal(b.envios(),pago?0:1)
    if(pago){
      await b.passo(95000)
      assert.equal(b.envios(),1)
      assert.deepEqual(w.teto,['reservar'])
      assert.equal((await w.ler()).response.kling4_trial.origem_0201.custo_usd,1.2)
    }
  }
},/400 após COMPLETED/)

await caso('2.3',async mut=>{
  const b=bancada(null,null,url=>url.endsWith('/status')?completo():new Response('',{status:502}))
  await b.passo(5000)
  await b.passo(95000)
  const c=await w.ler()
  const load=createOfflineLoader({source:(f,s)=>mut&&f==='lib/cinematic/registroMotor0201.ts'?trocar(s,'custoComReserva0201(m,','custoComReserva0201({},'):s})
  await load('@/lib/cinematic/registroMotor0201').entrega0201(w.mundo.db,c,'omni')
  const selo=w.load('@/lib/kling4TrialBudget').seloDoFilmeGratis2511(c.response.kling4_trial,{engine_used:'muse2'})
  assert.equal(selo.cost_usd,2.24)
  assert.equal(registros(w).at(-1).custo_usd,selo.cost_usd,'soma da entrega')
},/soma da entrega/)

await caso('2.4',async mut=>{
  const load=createOfflineLoader({env:ENV_FALSO,source:(f,s)=>mut&&f==='lib/mcp/studioTools.ts'?trocar(s,'if (ativo) base.engine_label','if (false) base.engine_label'):ativo('gemini')(f,s)})
  const ctx={db:w.mundo.db,userId:claim.userId,channel:'chatgpt_plugin',publicOrigin:'https://example.org'}
  const criado=claim.response.kling4_trial.submitted_at
  w.tabelas.mcp_studio_jobs=[{id:'job',user_id:ctx.userId,generation_id:claim.generationId,engine:'seedance',duration:15,created_at:criado,dispatch:{porta_15s_0212:true}}]
  const reserva=structuredClone(w.tabelas.events)
  for(const [events,rotulo] of [[inicio,'Muse Video 2'],[reserva,'Gemini Omni Flash 1.2']]){
    w.tabelas.events.splice(0,Infinity,...structuredClone(events))
    const r=await load('@/lib/mcp/studioTools').studioVideoStatus(ctx,claim.generationId,{now:()=>Date.parse(criado)+10000})
    assert.equal(r.data?.status,'processing')
    assert.equal(r.data.engine_label,rotulo,'envio em andamento')
  }
},/envio em andamento/)

const politica='content_policy_violation'
const simples={loc:['body','prompt'],type:politica,msg:'Material flagged by a content checker.',url:'https://docs.fal.ai/errors#content_policy_violation'}
const ignoraCampo=['default: conhecido = false','default: break']
const ignoraTipo=["if (typeof v !== 'string') conhecido = false\n          else motivos.push", "if (typeof v === 'string') motivos.push"]
for(const [nome,corpo,para,[alvo,troca]] of [
  ['idade',{age:16},true,ignoraCampo],
  ['categorias',{categories:{minors:true}},true,ignoraCampo],
  ['profundo',{detail:[{error:{detail:[{...simples,age:16}]}}]},true,['pendentes.push(v)',"if (k !== 'error') pendentes.push(v)"]],
  ['desconhecido',{error_type:politica,extra:null},true,ignoraCampo],
  ['chave com valor permitido',{error_type:politica,x:'celebrity'},true,ignoraCampo],
  ['booleano',{error_type:politica,msg:false},true,ignoraTipo],
  ['numero',{detail:[{...simples,msg:16}]},true,ignoraTipo],
  ['generico',{detail:[simples]},false,['generico.test(m) || permitido','false || permitido']],
  ['famoso',{detail:[{type:politica,msg:'celebrity'}]},false,['celebrity|famous','famous']],
  ['famoso mais idade',{detail:[{type:politica,msg:'celebrity',age:16}]},true,ignoraCampo],
  ['entrada ecoada',{detail:[{...simples,input:{prompt:'A boy running',age:16}}]},false,["if (k === 'input') continue","if (k === 'input') conhecido = false"]],
  ['fora da entrada',{detail:[{...simples,input:'boy',categories:{minors:true}}]},true,["if (k === 'input') continue","if (k === 'input') break"]],
]){
  await caso('3.1 '+nome,async mut=>{
    for(const etapa of ['envio','fila','resultado']){
      const b=bancada(mut&&alvo,troca,url=>url.endsWith('/status')?
        etapa==='fila'?Response.json({status:'FAILED',request_id:'direto',...corpo}):completo():
        Response.json(corpo,{status:422}))
      const bloqueado=etapa==='envio'?!!(await b.enviar()).bloqueado:(await b.passo(5000)).motivo==='conteudo'
      assert.equal(bloqueado,para,'estrutura '+etapa+' '+nome)
      assert.equal(b.envios(),para||etapa==='envio'?0:1)
    }
  },/estrutura envio/)
}
await caso('3.2',async mut=>{
  for(const [corpo,para] of [[{age:16},true],[{detail:[{...simples,categories:{minors:true}}]},true],[{error:'celebrity'},false],[{},false]]){
    let leituras=0
    const b=bancada(mut&&'aviso = falha(s, true)','return falha(s, true)',url=>{
      if(url.endsWith('/status'))return Response.json({status:'COMPLETED',request_id:'direto',error_type:politica})
      leituras++
      return Response.json(corpo,{status:422})
    })
    const r=await b.passo(5000)
    assert.equal(leituras,1,'ler resultado antes da reserva')
    assert.equal(r.motivo==='conteudo',para)
    assert.equal(b.envios(),para?0:1)
  }
},/ler resultado antes da reserva/)

await caso('3.3',async mut=>{
  for(const motor of ['gemini',...tabela.map(([k])=>k)]){
    const load=createOfflineLoader({source:ativo(motor)})
    const leve=createOfflineLoader({source:(f,s)=>{
      assert.equal(f,nomes,'módulo de nome isolado')
      const texto=ativo(motor)(f,s)
      return mut?trocar(texto,'const primeiro = nomePadrao0201(omni)','const primeiro = omni'):texto
    }})(nomes)
    const omni=load('@/lib/seo/citacoesRotina1711').STANDARD_FILM_NAME
    const oferta=load('@/lib/cinematic/standardFilmOffer0212').standardFilm15Offer
    for(const idioma of ['en','pt']){
      assert.equal(leve.ordemCurta0201(omni,idioma),oferta(15,'9:16',undefined,idioma),'ordem pública '+motor)
    }
  }
},/ordem pública muse2/)

const enderecoFila='https://queue.fal.run/meta/muse-video-2/requests/direto'
const envelope={status:'COMPLETED',request_id:'direto',error_type:politica,
  response_url:enderecoFila,status_url:enderecoFila+'/status',cancel_url:enderecoFila+'/cancel',
  queue_position:0,logs:[],metrics:{inference_time:47.5}}
const famoso={detail:[{...simples,msg:'celebrity'}]}
const info={message:'Processing request',level:'INFO',source:'USER',timestamp:'2027-01-02T13:05:07.123456Z'}
const ignoraMensagem=['motivos.push(mensagem)','continue']
const casaGemini={w:interno,inicio:structuredClone(interno.tabelas.events),claim:await interno.ler(),motor:'gemini'}
for(const c of [casaGemini,padraoBancada]){
  assert.equal(c.claim.response.kling4_trial.motor_0201.motor,'muse2')
  async function conferir(extra,resultado,para,mutante=[]){
    let consultas=0
    const b=bancada(mutante[0],mutante[1],url=>{
      if(url.endsWith('/status'))return Response.json({...envelope,...extra})
      consultas++
      return Response.json(resultado,{status:422})
    },c)
    const r=await b.passo(5000)
    assert.equal(consultas,1)
    assert.equal(b.envios(),para?0:1,'reserva com envelope '+c.motor)
    assert.equal(r.motivo==='conteudo',para)
    if(!para)assert.match((await c.w.ler()).falModels[0],/^google\/gemini/)
  }
  for(const [nome,extra,para,mutante] of [
    ['famoso',{},false,["case 'response_url':","case 'response_url': conhecido = false; break"]],
    ['idade',{age:16},true,ignoraCampo],
    ['logs',{logs:[{message:'nudity'}]},true,ignoraMensagem],
    ['campo novo',{nova_regra:'celebrity'},true,ignoraCampo],
  ]){
    await caso('4.1 '+c.motor+' '+nome,mut=>conferir(extra,famoso,para,mut?mutante:[]),/reserva com envelope/)
  }
  for(const [nome,logs,para,mutante] of [
    ['nulo',null,false,['if (envelope && v === null) break','if (false) break']],
    ['INFO',[info],false,["if (key === 'level') {","if (key === 'level') { motivos.push(normalizar(texto))"]],
    ['idade',[info,{...info,message:'Person aged 16'}],true,ignoraMensagem],
    ['nudez',[{...info,message:'Processing request: nudity'}],true,ignoraMensagem],
    ['chave nova',[{...info,extra:'celebrity'}],true,['} else conhecido = false','} else continue']],
  ]){
    await caso('5 '+c.motor+' '+nome,mut=>conferir({logs},famoso,para,mut?mutante:[]),/reserva com envelope/)
  }
  await conferir({logs:[{}, {level:'INFO'}, {source:'SYSTEM'}, {timestamp:info.timestamp}]},famoso,false)
  for(const log of [{level:'unknown'},{source:'age 16'},{timestamp:'invalid'},{message:16},{message:'unknown reason'}]){
    await conferir({logs:[log]},famoso,true)
  }
  await conferir({}, {...famoso,logs:null},true)
  await conferir({logs:['nudity']},famoso,true)
  await conferir({error_type:undefined,logs:['nudity']},famoso,true)
  await conferir({logs:[{message:'celebrity'}]},famoso,false)
  await conferir({}, {...famoso,age:16},true)
  for(const extra of [{response_url:'https://queue.fal.run.example.org/v1'},{status_url:'http://queue.fal.run/a'},
    {cancel_url:12},{queue_position:'0'},{metrics:{age:16}},{logs:'nudity'},{detail:[{response_url:enderecoFila}]}]){
    await conferir(extra,famoso,true)
  }
  await conferir({}, {...famoso,queue_position:1},true)
}

const faq='lib/seo/standardFilmFaq0212.ts', oferta='lib/cinematic/standardFilmOffer0212.ts'
const anterior=new Map([faq,oferta].map(f=>[f,execFileSync('git',['show','77badaa16:'+f],{encoding:'utf8'})]))
for(const motor of ['gemini','muse2']){
  const base=createOfflineLoader({source:(f,s)=>anterior.get(f)??ativo(motor)(f,s)})
  const atual=createOfflineLoader({source:ativo(motor)})
  for(const idioma of ['en','pt','de','fr']){
    assert.equal(atual(oferta).standardFilm15Offer(15,'9:16',undefined,idioma),base(oferta).standardFilm15Offer(15,'9:16',undefined,idioma))
  }
  await caso('4.2 '+motor,async mut=>{
    const leve=createOfflineLoader({source:(f,s)=>{
      assert.ok(!/(standardFilmOffer0212|filme15sSemH30212|motorPadrao0201)\.ts$/.test(f),'FAQ sem lógica do filme')
      return mut&&f===faq?"import '@/lib/cinematic/standardFilmOffer0212'\n"+s:ativo(motor)(f,s)
    }})(faq)
    for(const idioma of ['en','fr','de'])assert.equal(leve.standardFilmFaq0212(idioma),base(faq).standardFilmFaq0212(idioma))
    for(const idioma of ['en','pt'])assert.equal(leve.standardFilm15PricingSentence0212(idioma),base(faq).standardFilm15PricingSentence0212(idioma))
    assert.match(leve.standardFilm15PricingSentence0212(),motor==='gemini'?/Gemini Omni Flash 1\.2 first/:/Muse Video 2 first/)
  },/FAQ sem lógica do filme/)
}
