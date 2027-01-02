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
const tabela = [
  ['muse2', 'meta/muse-video-2', 1.2, { resolution:'720p', image_url:'foto', aspect_ratio:'16:9' }],
  ['pixverse7', 'pixverse/v7', 1.0656, { resolution:'720p', image_url:'foto', generate_audio_switch:true }],
  ['kling45', 'kling/v4.5-preview', 3.69, { resolution:'1080p', start_image_url:'foto' }],
  ['happywan', 'alibaba/happy-wan', 1.5, { resolution:'720p', start_image_url:'foto', aspect_ratio:'16:9', audio:true }],
  ['magi2', 'sand-ai/magi-2', 1.5, { image_url:'foto', aspect_ratio:'16:9', generate_audio:true, enable_prompt_expansion:false }],
]
const normal = v => JSON.parse(JSON.stringify(v))
function contrato(mod) {
  assert.deepEqual(normal(mod.MOTOR_DO_FILME_0201), {padrao:'gemini', casa:'gemini'},'padrão')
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
contrato(local)
for(const [de,para,motivo] of [
  ["padrao: 'gemini'","padrao: 'muse2'",/padrão/],['casa && (pedido','true && (pedido',/privado/],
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
const ativo = k => (f,s)=>f===arquivo?s.replace("padrao: 'gemini'","padrao: '"+k+"'"):s
const novo = 'https://queue.fal.run/meta/muse-video-2'
const filme = 'https://v3.fal.media/filme.mp4'
async function gerar({email=fora,motor,source,erro,limite=false}={}){
  const fila=[],teto=[]
  const endereco=motor && local.direto0201(motor)?'https://queue.fal.run/'+local.MOTORES_0201[motor].modelo.split('/').slice(0,2).join('/'):novo
  const r=await pedirFilme({email,source,script,idea:'An old boxer with a secret',segundosDaVoz:14,
    corpo:{motor_0201:motor,script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film'},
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
const w=await gerar({source:ativo('muse2')})
assert.equal(w.status,200)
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
console.log('OK envio e entrega')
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
    await rodar()
    assert.equal(w.fila.length,2,'atrasado')
  }
  assert.equal(w.credito.length,1,'débito único')
}
console.log('OK concorrência, prazo, recusa e proteção')
const negado=await gerar({motor:'muse2'})
assert.equal(negado.status,403)
assert.equal(negado.credito.length,0)
const interno=await gerar({email:casa,motor:'muse2'})
assert.equal(interno.fila[0][0],novo+'/image-to-video')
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
const velho=execFileSync('git',['show','07f0024aa:'+g],{encoding:'utf8',maxBuffer:4*1024*1024})
const antes=await gerar({source:(f,s)=>f===g?velho:s})
const hoje=await gerar()
assert.deepEqual(hoje.fila,antes.fila,'Gemini idêntico')
assert.equal(hoje.teto.length,0)
const catalogo=await plugin(hoje.load),outro=await plugin(w.load)
assert.equal(catalogo.tools,outro.tools,'definições')
assert.match(outro.facts,/Muse Video 2/)
assert.doesNotMatch(catalogo.facts,/Muse Video 2/)
const sql=readFileSync('supabase/migrations/20270102090000_motor_filme_0201.sql','utf8')
for(const [k,,usd] of tabela)assert.ok(sql.includes("when '"+k+"' then "+Math.round(usd*1e6)))
console.log('OK definições do plugin e custos da migração')
const cap=await gerar({source:ativo('muse2'),limite:true})
assert.deepEqual(cap.fila,antes.fila,'sem teto, só Gemini')
const cair=await gerar({source:ativo('muse2'),erro:'envio content policy'})
assert.deepEqual(cair.fila.slice(1),antes.fila)
assert.deepEqual(cair.teto,['reservar','soltar'])
const parar=await gerar({source:ativo('muse2'),erro:'envio nudity'})
assert.equal(parar.status,422)
assert.equal(parar.fila.length,1)
assert.equal(parar.credito.reduce((s,x)=>s+x,0),0)
console.log('OK casa, cliente, Gemini byte a byte, teto, recusa e estorno')
