// 10 respostas x 6 instantes. A referência é a árvore local do site, sem fetch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const K = 'lib/kling4TrialAsyncStatus.ts'
const A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts'
const V = 'lib/cinematic/reservaVidu3112.ts'
const git = (...args) => execFileSync('git',args,{encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}).trimEnd()
const referencia = 'd0523fedb911143bec68c6aa0b63734e91cef56a'
const lerBase = referencia => new Map([K,A,'lib/cinematic/geminiNaEsteira2511.ts','lib/cinematic/motorCaiu2912.ts',
  'lib/kling4Trial.ts','lib/cinematic/recusaDoMotor2812.ts'].map(f=>[f,git('show',referencia+':'+f)]))
const site = lerBase(referencia)
// A juncao acrescenta o diagnóstico dos motores também com a reserva desligada.
const juncao = lerBase('a5fbeea29')
const inicio = Date.parse('2026-12-31T10:00:00Z')
const modelo = 'kling/v4/image-to-video'
const omni = 'google/gemini-omni-flash/v1.2/image-to-video'
const estados = ['fila','rodando','lança','404','sem URL','http','pronto','falhou','cancelado','outro ID']
const json = (body,status=200) => ({ok:status===200,status,json:async()=>body})

function versao(modo) {
  let estado, chamadas, agora
  async function fila(url,init) {
    const id = url.split('/requests/')[1].split('/')[0]
    const consulta = url.endsWith('/status')
    chamadas.push([init.method ?? 'GET',url])
    if (init.method==='PUT') return json({request_id:id,status:'CANCELLATION_REQUESTED'},202)
    if (estado==='lança') throw Error('offline')
    if (estado==='404') return json({},404)
    if (consulta) return json({request_id:id,status:({
      fila:'IN_QUEUE',rodando:'IN_PROGRESS',falhou:'FAILED',cancelado:'CANCELLED'
    })[estado] ?? 'COMPLETED'})
    if (estado==='sem URL') return json({})
    return json({request_id:estado==='outro ID'?'outro':id,
      video:{url:(estado==='http'?'http':'https')+'://fixture.invalid/'+id+'.mp4'}})
  }
  const gravar = async ({claim},motor,mudanca) => {
    chamadas.push(['transição',motor,mudanca])
    return {ok:true,claim}
  }
  const claimStore = {
    transicaoMotor2912:gravar,
    iniciarQuedaDoGemini2511:async ({claim,token,motivo,erro})=>{
      chamadas.push(['queda',motivo,erro])
      claim.response.kling4_trial.gemini_queda={estado:'iniciada',token}
      return {ok:true,claim}
    },
    trocarGeminiPorKling4_2511:async ({claim,kling4RequestId})=>{
      chamadas.push(['troca',kling4RequestId])
      return {ok:true,claim}
    }
  }
  const load=createOfflineLoader({
    source:(file,s)=>modo==='site' ? site.get(file) ?? s : modo==='juncao' ? juncao.get(file) ?? s : file===V && (modo==='off'||modo==='internal')
      ? s.replace(/3112: Chave = '[a-z]+'/,"3112: Chave = '"+modo+"'") : s,
    env:{FAL_KEY:'fake'},globals:{fetch:fila,AbortSignal,setTimeout,clearTimeout,Date:class extends Date{static now(){return agora}}},
    mocks:{'@/lib/cinematic/claim':claimStore,'./claim':claimStore,
      'node:crypto':{randomUUID:()=> 'token'},'@fal-ai/client':{fal:{config(){}}},
      '@/lib/serverEvents':{writeServerEvent:async e=>{chamadas.push(['evento',e]);return true}},
      '@/lib/kling4TrialBudget':{gravarSeloDoFilmeGratis2511:async()=>true},
      '@/lib/kling4TrialFallback':{},'@/lib/cinematic/soAFotoQueVai2712':{lerReservaGuardada2712:()=>null},
      '@/lib/cinematic/filme15sSemH30212Server':{},
    }
  })
  const kling=load(K).advanceKling4TrialStatus, gemini=load(A).avancarGemini2511
  if(modo==='internal'||modo==='off') assert.equal(load(V).RESERVA_VIDU_3112,modo)
  return async (min,resposta,caminho,ativado=false,direto=false)=>{
    estado=resposta
    agora=inicio+min*60000
    chamadas=[]
    const k=caminho==='kling', id=k?'k':'g', model=k?modelo:omni
    const motor={primeiro:id,...(caminho==='corrida' && {kling:'k',inicioKling:inicio}),
      ...(caminho==='omni' && {semCorrida:true})}
    const marker={version:'kling4_trial_2810',engine_used:'kling4',original_request_id:id,
      submitted_at:new Date(inicio).toISOString(),...(ativado&&{ativar_vidu_3112:true}),
      ...(!k && {motor_do_clipe:'gemini_omni_flash',motor_2912:motor,kling4_reserva:{model:modelo,input:{duration:15}}})}
    const claim={userId:'u',generationId:'g',quality:'cinematic_ai',status:'settled',engine:'seedance',
      falRequestIds:[id],falModels:[model],authorizedCompletedUrls:[null],response:{
        generationId:'g',quality:'cinematic_ai',duration:15,aspect:'9:16',fal_models:[model],fal_request_ids:[id],
        scene_fal_inputs:[{duration:15,prompt:'barco',image_url:'https://foto.invalid/1'}],kling4_trial:marker}}
    const args={claim,db:{},userId:'u',generationId:'g',secret:'fake',now:agora}
    const fallback=async ({claim,reason})=>{
      chamadas.push(['reserva',reason])
      return {ok:true,pending:false,claim,noAccepted:false}
    }
    const poll=async()=>{
      chamadas.push(['GET',estado])
      if(estado==='lança')throw Error('rede')
      if(estado==='http')return {status:'done',url:'http://fal.media/x.mp4'}
      return {status:estado==='fila'?'pending':'processing',url:null}
    }
    const r=k?await kling(args,{fallback,...(direto && {poll})}):await gemini(args,{fallback,
      submitKling:async m=>{chamadas.push(['envio',m]);return 'k'}})
    assert.ok(chamadas.some(c=>c[0]==='GET'),caminho)
    if(direto) {
      assert.deepEqual(chamadas,[['GET',estado],['reserva','timeout']])
      assert.notEqual(r.kind,'kling_done')
    }
    return JSON.stringify({r,chamadas})
  }
}
const conjunto=versao('juncao'), base=versao('site'), off=versao('off'), interno=versao('internal')
let n=0
for(const estado of estados)for(const min of [5,8,9,12,15,31]){
  for(const caminho of ['kling','omni','corrida']){
    const args=[min,estado,caminho]
    const esperado=await conjunto(...args)
    const anterior=await base(...args)
    if(esperado!==anterior){
      assert.equal(caminho,'corrida')
      const comDiagnostico=JSON.parse(esperado)
      for(const [tipo,motor] of comDiagnostico.chamadas)if(tipo==='transição'){
        delete motor.erroKling
        delete motor.erroOmni
      }
      assert.equal(JSON.stringify(comDiagnostico),anterior,'site '+args)
    }
    assert.equal(await off(...args),esperado,'off '+args)
    let atual=esperado
    if(caminho==='corrida' && min>=8 && !['pronto','falhou','outro ID'].includes(estado)){
      const {r,chamadas}=JSON.parse(esperado)
      const gets=chamadas.filter(([metodo])=>metodo==='GET')
      const semVideo=['sem URL','http'].includes(estado)
      if(min>=12){
        const motor=r.claim.response.kling4_trial.motor_2912
        gets.push(['transição',{...motor,erroKling:'prazo',erroOmni:semVideo?'falhou':'prazo'},{reserva:'corrida_sem_clipe'}])
        gets.push(['PUT','https://queue.fal.run/kling/v4/requests/k/cancel'])
        if(!semVideo)gets.push(['PUT','https://queue.fal.run/google/gemini-omni-flash/requests/g/cancel'])
        gets.push(['reserva','provider_failed'])
      }
      atual=JSON.stringify({r:{kind:min>=12?'ordinary':'pending',claim:r.claim},chamadas:gets})
    }
    assert.equal(await interno(...args),atual,'sem marca '+args)
    if(caminho==='omni')assert.equal(await off(...args,true),await base(...args,true),'desligado antes da queda '+args)
  }
  n++
}
assert.equal(n,60)
for(const [min,estado] of [[9,'fila'],[12,'rodando'],[9,'lança'],[9,'http']]){
  const args=[min,estado,'kling',false,true]
  const esperado=await base(...args)
  assert.equal(await off(...args),esperado)
  assert.equal(await interno(...args),esperado)
}
console.log('PASS C4, C5, C7, C11 com consulta injetada')
console.log('PASS',n,'linhas x Kling, Omni e corrida, off contra a5fbeea29, prazos e referência',git('rev-parse','--short',referencia))
