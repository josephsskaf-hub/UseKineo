import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pedirFilme, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const arquivo = 'lib/cinematic/motorPadrao0201.ts'
const g = 'app/api/generate-video-cinematic/route.ts'
const fora = 'outra@example.org'
const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const local = createOfflineLoader()(arquivo)
const padrao = local.MOTOR_DO_FILME_0201.padrao
const ativo = k => (f,s)=>f===arquivo?s.replace(/padrao: '[^']+'/, "padrao: '"+k+"'"):s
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
  const mutante=createOfflineLoader({source:(f,s)=>f===arquivo?s.replace(de,para):s})(arquivo)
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
async function gerar({email=fora,motor,source,erro,limite=false,corpo={},perfil={}}={}){
  const fila=[],teto=[]
  const endereco=motor && local.direto0201(motor)?'https://queue.fal.run/'+local.MOTORES_0201[motor].modelo.split('/').slice(0,2).join('/'):novo
  const r=await pedirFilme({email,perfil,source,script,idea:'An old boxer with a secret',segundosDaVoz:14,
    corpo:{motor_0201:motor,script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...corpo},
    iaAntes:(t,p)=>{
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
      if(url.includes('/requests/')&&url.startsWith(endereco)){
        if(url.endsWith('/cancel'))return Response.json({status:'CANCELLED'})
        if(url.endsWith('/status'))return Response.json({request_id:'direto',status:erro==='prazo'?'IN_PROGRESS':'COMPLETED'})
        return erro?Response.json({detail:[{msg:erro}]},{status:422}):Response.json({video:{url:filme}})
      }
      if(url.includes('/requests/') && !url.includes('/status'))return Response.json({images:[{url:'https://v3.fal.media/files/opening.jpg',width:720,height:1280}]})
      if(op.method!=='POST'||url.includes('/fal-ai/'))return
      fila.push([url.split('?')[0],op.body])
      if(erro==='falha Gemini' && url.includes('gemini-omni'))return new Response('',{status:503})
      if(url.startsWith(endereco)){
        if(erro?.startsWith('envio'))return Response.json({detail:[{msg:erro}]},{status:422})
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
const interno=await gerar({email:casa})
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
