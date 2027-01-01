import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'
import { bancoFalso, ENV_FALSO } from './rota-do-filme-2412.mjs'

export function modoRascunho(modo, fonte) {
  const ler=(f,t)=>{
    const s=fonte?.(f,t)??t
    if(f!=='lib/cinematic/rascunho0101.ts')return s
    const alvo=/^(export const RASCUNHO_0101: Modo = )'(internal|off|public)'$/gm
    assert.equal(s.match(alvo)?.length,1)
    return s.replace(alvo,"$1'"+modo+"'")
  }
  ler.gitFiles=fonte?.gitFiles
  return ler
}

export function envioPublico(pedido){
  assert.equal(pedido.resolution,'360p','envio público')
}

// A partir do registro assinado pela rota, sem alterar o banco da prova de montagem.
export async function provarRascunho(r, enviado, interno){
  envioPublico(enviado)
  assert.throws(()=>envioPublico(interno),/envio público/)
  assert.equal(interno.resolution,'720p')
  assert.deepEqual({...enviado,resolution:'720p'},{...interno})
  const linha=r.claim.find(x=>x.name==='cinematic_submission_claim')
  const {user_id:userId,session_id:generationId}=linha
  const secret=ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY
  const jobs=[],acertos=[]
  const db=bancoFalso({events:[structuredClone(linha)],profiles:[{id:userId,email:'cliente@example.org'}]},{
    settle_kling4_trial:p=>{acertos.push(p);return {data:{code:p.p_result==='omni_0101'?'unavailable':'ok'}}},
  })
  let liberar
  const filtro=new Promise(resolve=>{liberar=resolve})
  const previa='https://v3.fal.media/previa.mp4',final='https://v3.fal.media/final.mp4'
  const load=createOfflineLoader({env:ENV_FALSO,globals:{AbortSignal,fetch:async(path,init)=>{
    if(init.method==='POST'){
      jobs.push([path,JSON.parse(init.body)])
      return Response.json(path.includes('trim-video')?{video:{url:'https://v3.fal.media/corte.mp4'}}:{request_id:'up'})
    }
    return Response.json(path.endsWith('/status')?{request_id:'up',status:'COMPLETED'}:{video:{url:final}})
  }},mocks:{'@/lib/safety/videoNudity':{conferirNudezDoVideo:()=>filtro}}})
  const mod=load('@/lib/cinematic/rascunho0101'),orcamento=load('@/lib/kling4TrialBudget')
  assert.equal(mod.REGRAVA_0101,'internal')
  assert.equal(orcamento.kling4TrialReserveMilliusd(15),2355)
  const args={db,userId,generationId,secret}
  const ler=async()=>{
    const lido=await load('@/lib/cinematic/claim').loadVerifiedCinematicClaim(args)
    assert.ok(lido.ok && lido.claim,lido.error)
    return lido.claim
  }
  const claim=await ler()
  assert.equal(claim.response.casa_2612,undefined)
  assert.equal(mod.estado0101(claim).roteiro,undefined)
  assert.equal(JSON.stringify(claim.response.scene_fal_inputs[0]),JSON.stringify(interno))
  const andar=c=>mod.avancar0101({...args,claim:c},previa)
  const primeira=Promise.all([andar(claim),andar(claim)])
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(mod.previa0101(await ler()).rascunho_0101,undefined)
  liberar({veredito:'limpo'})
  await primeira
  const meio=await ler()
  assert.equal(mod.previa0101(meio).rascunho_0101,previa)
  assert.equal(meio.authorizedCompletedUrls[0],null)
  assert.equal(jobs.length,2)
  assert.match(jobs[0][0],/trim-video/)
  assert.match(jobs[1][0],/upscale\?fal_webhook=/)
  assert.equal(jobs[1][1].resolution,'720p')
  await Promise.all([andar(meio),andar(meio)])
  const fim=await ler()
  assert.equal(fim.authorizedCompletedUrls[0],final)
  const marca=fim.response.kling4_trial
  const gratis=load('@/lib/cinematic/motorCaiu2912').usaTeto2912(marca)
  assert.deepEqual(acertos.map(a=>a.p_result),gratis?['omni_0101','omni']:[])
  for(const a of acertos)assert.deepEqual([a.p_user_id,a.p_job_id],[userId,generationId])
  for(const valor of [1040,1229]){
    const selo=orcamento.seloDoFilmeGratis2511(marca,{engine_used:'kling4',settled_milliusd:valor})
    assert.equal(selo.cost_usd,1.04)
    assert.equal(selo.teto_reservado_usd,valor/1000)
  }
  return gratis
}
