// Offline. Mesmo claim assinado, trava de montagem e respostas HTTP das rotas.
import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'
import assert from 'node:assert/strict'
import ts from 'typescript'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const C = 'lib/cinematic/claim.ts', A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts'
const F = 'lib/cinematic/sceneFailureFinalizer.ts'
const userId='00000000-0000-4000-8000-000000000001', generationId='00000000-0000-4000-8000-000000000002'
const secret='offline', gem='google/gemini-omni-flash/v1.2/image-to-video'
const t0=Date.parse('2026-12-31T11:35:54-03:00'), iso=new Date(t0).toISOString()
const copia=x=>JSON.parse(JSON.stringify(x))
const fonte=readFileSync('app/api/cron/finish-stranded-renders/route.ts','utf8')
const inicio=fonte.indexOf('    let trialAdvance: Kling4TrialAdvance')
const fim=fonte.indexOf("      if (trialAdvance?.kind === 'fallback_empty') console.warn",inicio)
assert.ok(inicio>0 && fim>inicio)
const rodada=new Function('d',ts.transpile(`return (async()=>{
 const {admin,secret,userId,genId,claim,comAviso,loadVerifiedCinematicClaim,advanceKling4TrialStatus,
   kling4TrialEngineFromClaim,kling4TrialReplacement,recusasDaRodada,faltaBloco2612,finalizeSceneFailure,writeServerEvent}=d
 const console={log(){}},Date=d.clock,results=[],gen8=genId.slice(0,8),md=claim.metadata,paidAdvance=null
 do { ${fonte.slice(inicio,fim)}
 }
 return collected.state
 } while(false)
 return results[0].outcome
})()`,{target:ts.ScriptTarget.ES2022}))

function mundo(mutante) {
  const {ordem,mock}=tetoFolgado0201()
  let tempo=t0, row, trava, estornos=0, pedidos=0, entregas=0
  const debito={render_id:'cinematic-'+generationId,amount:10,refunded_at:null}
  const cancelamentos=[],eventos=[],posts=[],leituras=[],paradas=[]
  const estado={g1:504,g2:504,g3:'IN_PROGRESS',k:'IN_PROGRESS'}
  const outros=[]
  const clock=class extends Date{
    constructor(...args){super(...(args.length?args:[tempo]))}
    static now(){return tempo}
  }
  const db={
    from(t){
      assert.ok(['events','credit_debits','profiles'].includes(t))
      const filtros=[]
      let patch,apagar
      const q={
        select:()=>q,order:()=>q,limit:()=>q,
        in(k,v){return {data:copia([row,trava,...outros].filter(x=>x && v.includes(x[k])))}},
        eq(k,v){ filtros.push([k,v]);return q },update(p){patch=p;return q},
        delete(){apagar=true;return q},
        async insert(p){
          if(['cron_lease','recibo_fim_3112'].includes(p.name)){outros.push(p);return {}}
          assert.equal(p.name,'compose_submission_claim')
          if(trava)return {error:{code:'23505'}}
          trava=copia(p)
          return {}
        },
        async maybeSingle(){
          const alvo=(t==='events'?[row,trava,...outros]:t==='profiles'?[{id:userId,email:'user@offline.invalid'}]:[debito]).find(x=>x && filtros.every(([k,v])=>
            k.split(/->>?/).reduce((a,b)=>a?.[b],x)===v))
          if(!alvo)return {data:null}
          if(apagar){
            if(alvo===trava)trava=null
            else outros.splice(outros.indexOf(alvo),1)
          }
          if(patch){
            if(!alvo.metadata.authorized_completed_urls.some(Boolean) && patch.metadata.authorized_completed_urls.some(Boolean))entregas++
            Object.assign(alvo,copia(patch))
          }
          return {data:copia(alvo)}
        },
        then(ok,erro){return q.maybeSingle().then(ok,erro)}
      }
      return q
    },
    async rpc(name,p){
      assert.equal(name,'settle_kling4_trial')
      return {data:{code:estado.semDupla && p.p_result==='reserve_race'?'cap':'ok'}}
    }
  }
  const resposta=(status,data)=>({ok:status===200,status,json:async()=>data})
  const fetch=async (u,o={})=>{
    if(o.method==='POST'){
      const id=u.endsWith(gem)?'g'+(++pedidos):'k'
      posts.push([id,(tempo-t0)/1000])
      ordem.push(id)
      if(id==='k' && estado.recusaK)return resposta(422,{detail:[{type:'content_policy_violation',msg:'flagged by a content checker'}]})
      if(id==='g3' && estado.envio==='incerto')throw Error('sem recibo')
      if(id==='g3' && estado.envio==='recusado')return resposta(422,{})
      return resposta(200,{request_id:id})
    }
    if(o.method==='PUT'){
      assert.equal(estornos,0)
      cancelamentos.push(u.split('/requests/')[1].split('/')[0])
      if(estado.k==='rede')throw Error('offline')
      return resposta(202,{status:'CANCELLATION_REQUESTED'})
    }
    const id=u.split('/requests/')[1].split('/')[0], st=estado[id]
    const status=u.endsWith('/status')
    leituras.push([id,status?'status':'result'])
    if(st==='rede')throw Error('offline')
    if(st==='api')return resposta(504,{})
    if(st==='FAILED')return resposta(200,{request_id:id,status:st})
    if(status)return resposta(200,{request_id:id,status:typeof st==='string' && st.startsWith('IN_')?st:'COMPLETED'})
    if(st==='pronto')return resposta(200,{video:{url:'https://v3.fal.media/'+id+'.mp4'}})
    if(st==='sem_corpo')return resposta(504,{})
    return resposta(st,{detail:[st===422?{type:'content_policy_violation',msg:'flagged by a content checker'}:
      {type:'downstream_service_unavailable',msg:'Downstream service unavailable'}]})
  }
  const writeServerEvent=async e=>{eventos.push(copia(e));return true}
  const load=createOfflineLoader({
    env:{FAL_KEY:'offline',SUPABASE_SERVICE_ROLE_KEY:secret,NEXT_PUBLIC_SUPABASE_URL:'https://offline.invalid'},
    globals:{fetch,AbortSignal,setTimeout,clearTimeout,Date:clock,
      parou:linha=>paradas.push([linha,row.metadata.response.terminal_failed_jobs??null])},
    source(f,s){
      if(f===C)return s+'\nexport const teste={withSignature,metadataForClaim}'
      if(f===F)s=s.split('\n').map((l,i)=>l.replace('return pending','return (parou('+(i+1)+'), pending)')).join('\n')
      if(mutante && f===mutante[0]){assert.ok(s.includes(mutante[1]));return s.replace(mutante[1],mutante[2])}
      return s
    },
    mocks:{
      '@/lib/limiteCampanha3012':mock,
      'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status??200})}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:userId}}})}})},
      '@supabase/supabase-js':{createClient:()=>db},'@fal-ai/client':{fal:{}},
      '@/lib/serverEvents':{writeServerEvent},
      '@/lib/credits/refund':{refundRenderCredits:async id=>{
        assert.equal(id,debito.render_id)
        if(debito.refunded_at)return 0
        estornos++
        debito.refunded_at=new Date(tempo).toISOString()
        return debito.amount
      }},
      '@/lib/falAlert':{},'@/lib/kling4PaidAsyncStatus':{kling4PaidMarker:()=>null},
      '@/lib/cinematic/falaPerdida2412':{filmeParadoSemFala2412:()=>false},
      '@/lib/cinematic/sceneRecovery':{sceneRetryPollIdsMatch:()=>false},
      '@/lib/cinematic/filme15sSemH30212Server':{reservarKling4DaPorta0212:async()=>({ok:true})}
    }
  })
  const c=load(C), args={db,secret,userId,generationId}
  const entrada={duration:15,prompt:'Desenho de barco',resolution:'720p',aspect_ratio:'9:16',image_url:'https://offline.invalid/a.jpg'}
  async function abrir(semDupla=false,recusaK=false){
    tempo=t0
    row=trava=null
    pedidos=entregas=estornos=0
    debito.refunded_at=null
    ordem.length=cancelamentos.length=posts.length=eventos.length=leituras.length=outros.length=paradas.length=0
    Object.assign(estado,{semDupla,recusaK,envio:null,g3:'IN_PROGRESS',k:'IN_PROGRESS'})
    const {requestId}=await load('lib/cinematic/geminiNaEsteira2511.ts').submitGeminiTrialVideo(entrada,{apiKey:'offline'},gem)
    const marker={version:'kling4_trial_2810',engine_used:'kling4',motor_do_clipe:'gemini_omni_flash',cost_usd:2.355,country:'BR',
      original_request_id:requestId,submitted_at:iso,kling4_reserva:{model:'kling/v4/image-to-video',input:entrada},
      motor_2912:{primeiro:requestId,conta:true,porta:false}}
    const response={generationId,quality:'cinematic_ai',duration:15,aspect:'9:16',fal_request_ids:[requestId],fal_model:gem,fal_models:[gem],
      scene_fal_inputs:[entrada],submission_uncertain:false,kling4_trial:marker}
    const claim=c.teste.withSignature(secret,{id:c.cinematicClaimId(userId,generationId),userId,generationId,status:'settled',fingerprint:'a'.repeat(64),
      creditCost:10,quality:'cinematic_ai',engine:'seedance',falRequestIds:[requestId],falModels:[gem],authorizedCompletedUrls:[null],
      response,responseHash:c.cinematicValueHash(response),resolutionReason:'provider_submitted_and_debited',resolutionReference:debito.render_id,
      startedAt:iso,completedAt:iso,resolvedAt:iso})
    row={id:claim.id,name:c.CINEMATIC_CLAIM_EVENT,user_id:userId,path:c.CINEMATIC_CLAIM_PATH,session_id:generationId,metadata:c.teste.metadataForClaim(claim),created_at:iso}
    for(const s of [47,72])await aba(s)
    if(recusaK)assert.equal(await cron(149),'too_few_refunded:0/1')
    else await aba(149)
    assert.deepEqual(posts,[['g1',0],['g2',72],['k',149]])
    assert.deepEqual(ordem,['g1','reenvio','g2','kling','k'],'enviou sem reservar')
    for(const id of ['g1','g2'])assert.deepEqual(leituras.filter(x=>x[0]===id).map(x=>x[1]),['status','result','status','result'])
  }
  async function avancar(s){
    tempo=t0+s*1000
    const l=await c.loadVerifiedCinematicClaim(args)
    assert.ok(l.ok && l.claim,JSON.stringify(l.error))
    return load('lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({...args,claim:l.claim})
  }
  async function aba(s){
    tempo=t0+s*1000
    return load('app/api/cinematic-clip-status/route.ts').GET({nextUrl:new URL('https://offline.invalid/?generationId='+generationId+'&ids='+encodeURIComponent('["g1"]'))})
  }
  async function cron(s){
    tempo=t0+s*1000
    return rodada({clock,admin:db,secret,userId,genId:generationId,claim:row,writeServerEvent,
      comAviso:load('lib/cinematic/aviso3112.ts').noDespacho3112,...c,...load('lib/kling4TrialClaim.ts'),
      ...load('lib/kling4TrialAsyncStatus.ts'),...load('lib/cinematic/recusaDoMotor2812.ts'),...load('lib/cinematic/blocoPerdido2612.ts'),...load(F)})
  }
  async function ajustar(motivo){
    const {claim}=await c.loadVerifiedCinematicClaim(args)
    const response=copia(claim.response), marker=response.kling4_trial
    if(motivo)Object.assign(marker.gemini_queda,{motivo,erro:motivo==='recusa'?'http_422':marker.gemini_queda.erro})
    else delete marker.motor_2912.segundaChance
    row.metadata=c.teste.metadataForClaim(c.teste.withSignature(secret,{...claim,response,responseHash:c.cinematicValueHash(response)}))
  }
  async function prender(nulo){
    const {claim}=await c.loadVerifiedCinematicClaim(args)
    const response=copia(claim.response)
    response.kling4_trial.gemini_queda={estado:'sem_kling4',sem_kling4:'corrida_sem_clipe'}
    if(nulo)response.terminal_failed_jobs=null
    row.metadata=c.teste.metadataForClaim(c.teste.withSignature(secret,{...claim,response,responseHash:c.cinematicValueHash(response)}))
  }
  async function avisoComRobo(s,pedido){
    tempo=t0+s*1000
    let chamadas=0
    await load('lib/cinematic/resgate3112.ts').acordar3112(db,secret,{userId,generationId},{quem:'aviso_fal',pedido},async alvo=>{
      chamadas++
      alvo.consultado=true
      await Promise.all([cron(s),cron(s)])
    })
    assert.equal(chamadas,1)
  }
  async function buscarAntigo(){
    // Primeira volta 24h depois, inclusive com 200 outros pedidos recentes.
    const inicio=fonte.indexOf('  const pedidos = !alvo && claims')
    const fim=fonte.indexOf('  //',fonte.indexOf('  const candidates =',inicio))
    assert.ok(inicio>0 && fim>inicio)
    // A busca dos antigos sai de dez em dez minutos e olha 48 h. O relógio do teste cai num desses minutos.
    const agora=Math.ceil((Date.parse(row.created_at)+86400000)/600000)*600000
    class Relogio extends Date { constructor(...x){super(...(x.length?x:[agora]))} static now(){return agora} }
    const buscar=new Function('admin','CINEMATIC_CLAIM_EVENT','claims','maxIso','Date',ts.transpile(`return (async()=>{
      const alvo=null
      ${fonte.slice(inicio,fim)}
      return candidates
    })()`,{target:ts.ScriptTarget.ES2022}))
    const filtro=[]
    const q={
      select:()=>q,order:()=>q,
      eq(k,v){filtro.push(k.split(/->>?/).reduce((a,b)=>a?.[b],row)===v);return q},
      gte(k,v){filtro.push(row[k]>=v);return q},lte(k,v){filtro.push(row[k]<=v);return q},
      limit(){return {data:filtro.every(Boolean)?[row]:[]}}
    }
    const lote=await buscar({from:()=>q},row.name,Array(200).fill({metadata:{status:'settled'}}),new Date(t0+86400000-90000).toISOString(),Relogio)
    return lote.filter(x=>x.session_id===generationId).length
  }
  async function voltar(){
    const r=await load('app/api/compose/active/route.ts').GET({url:'https://offline.invalid/?generationId='+generationId})
    return {...r.body,pt:load('lib/ui/interface/pt.ts').DICT[r.body.error]}
  }
  return {ajustar,cancelamentos,abrir,aba,avancar,cron,prender,avisoComRobo,voltar,buscarAntigo,estado,posts,paradas,eventos,leituras,
    ver:()=>({md:row.metadata,trava,debito,entregas,estornos})}
}

const caminhos=['aba','robo','ambos','aviso+robo']
const ordens=['recusado','espera','incerto','antes','junto','depois','semDupla']
async function caso(a,ordem,via,erro=504){
  await a.abrir(ordem==='semDupla')
  a.estado.envio=ordem
  if(ordem!=='espera' && ordem!=='semDupla'){
    await a.avancar(194)
    assert.deepEqual(a.posts.at(-1),['g3',194])
  }
  if(ordem==='antes'){
    a.estado.k=422
    await a.cron(300)
    a.estado.k='rede' // a falha assinada dispensa nova consulta
  }
  if(ordem==='depois'){
    a.estado.g3=erro
    await a.cron(300)
    a.estado.g3='rede'
  }
  if(ordem!=='antes')a.estado.k=422
  if(ordem!=='depois')a.estado.g3=erro
  const s=ordem==='espera'?183:ordem==='incerto'?629:550
  if(ordem==='incerto'){
    await a.cron(s-1)
    assert.equal(a.ver().estornos,0,'sem recibo ainda pode estar vivo')
  }
  assert.equal(a.ver().md.status,'settled')
  const abrir=()=>a.aba(s), robo=()=>a.cron(s)
  if(via==='aba')assert.equal((await abrir()).status,502)
  if(via==='robo')assert.equal(await robo(),'too_few_refunded:0/1',JSON.stringify(a.paradas))
  if(via==='ambos')await Promise.all([abrir(),robo(),abrir()])
  if(via==='aviso+robo')await a.avisoComRobo(s,ordem==='antes'?'g3':'k')
  await fechado(a,s,erro===422,ordem==='semDupla')
  const lista=a.eventos.find(e=>e.name==='credits_refunded').metadata.motores
  assert.deepEqual(lista.slice(0,2),[{motor:'omni',erro:ordem==='semDupla'?'http_504':'http_5xx'},{motor:'kling4',erro:'content_policy_violation'}])
  if(ordem==='espera' || ordem==='semDupla')assert.equal(lista.length,2)
  else assert.deepEqual(lista[2],{motor:'omni_3',erro:({recusado:'recusado',incerto:'sem_recibo_prazo'})[ordem]??(erro===422?'conteudo':erro==='FAILED'?'falhou':'http_504')})
}
async function fechado(a,s,conteudo=false,semDupla=false){
  const {md,trava,debito,entregas,estornos}=a.ver()
  assert.equal(md.status,'released')
  assert.ok(!trava)
  assert.equal(md.credit_cost,10)
  assert.equal(debito.amount,10)
  assert.equal(Date.parse(debito.refunded_at),t0+s*1000)
  assert.equal(entregas,0)
  assert.equal(estornos,1)
  assert.deepEqual(md.response.terminal_failed_jobs,semDupla?[{requestId:'k',model:'kling/v4/image-to-video'}]:[{requestId:'g2',model:gem}])
  const retorno=await a.voltar()
  assert.equal(retorno.state,'failed')
  assert.equal(retorno.refunded,true)
  assert.match(retorno.error,/credits were refunded/)
  if(!conteudo)assert.match(retorno.pt,/créditos devolvidos/i)
  assert.equal(retorno.motivo,conteudo?'conteudo':undefined)
  await a.aba(s+1)
  await a.cron(s+60)
  assert.equal(a.ver().estornos,1)
  const eventos=a.eventos.filter(e=>e.name==='credits_refunded')
  assert.equal(eventos.length,1)
  assert.equal(eventos[0].metadata.amount,10)
  assert.doesNotMatch(JSON.stringify(eventos),/Desenho|https:|flagged by/)
}
async function antigo(a,nulo){
  await a.abrir()
  a.estado.envio='recusado'
  await a.avancar(194)
  await a.prender(nulo)
  const antes=a.leituras.length
  assert.equal(await a.buscarAntigo(),1)
  assert.equal(await a.cron(86400),'too_few_refunded:0/1')
  assert.equal(a.leituras.length,antes)
  assert.equal(a.posts.length,4)
  await fechado(a,86400)
  assert.equal(await a.buscarAntigo(),0)
}
async function vivo(a,id,estado){
  await a.abrir()
  await a.avancar(194)
  a.estado[id==='k'?'g3':'k']=id==='k'?504:422
  a.estado[id]=estado
  await a.cron(550)
  await a.aba(551)
  assert.equal(a.ver().md.status,'settled')
  assert.equal(a.ver().estornos,0)
  a.estado[id]='pronto'
  assert.equal((await a.avancar(552)).kind,'kling_done')
  await a.cron(553)
  assert.equal(a.ver().entregas,1)
  assert.equal(a.ver().estornos,0)
}
const a=mundo()
for(const ordem of ordens)for(const via of caminhos)await caso(a,ordem,via)
console.log('OK',ordens.length*caminhos.length,'ordens, um débito simulado, um estorno, nenhum clipe')
for(const nulo of [true,false])await antigo(a,nulo)
for(const ordem of ['antes','junto','depois'])for(const erro of [422,'FAILED'])await caso(a,ordem,'robo',erro)
for(const id of ['k','g3'])for(const estado of ['IN_QUEUE','IN_PROGRESS','rede','api','sem_corpo'])await vivo(a,id,estado)
console.log('OK 2 claims antigos, 3 recusas do Omni, 3 FAILED e 10 consultas sem prova com entrega posterior')
await a.abrir(false,true)
await fechado(a,149)
assert.deepEqual(a.eventos.find(e=>e.name==='credits_refunded').metadata.motores,
  [{motor:'omni',erro:'http_504'},{motor:'kling4',erro:'content_policy_violation'}])
console.log('OK recusa do Kling já no envio após 504')
async function prazo(a,via,estado,terceiro,entrega=false){
  await a.abrir()
  if(terceiro){await a.avancar(194);a.estado.g3=504}
  else await a.ajustar()
  a.cancelamentos.length=0
  a.estado.k=estado
  const passo=s=>via==='aba'?a.aba(s):a.cron(s)
  const fim=estado==='IN_QUEUE'?629:entrega?719:720
  for(const s of [628,629,718,719].filter(x=>x<fim)){
    await passo(s)
    assert.equal(a.ver().md.status,'settled')
    assert.equal(a.ver().estornos,0)
    assert.deepEqual(a.cancelamentos,[])
  }
  if(entrega)a.estado.k='pronto'
  const r=await passo(fim)
  assert.equal(a.ver().debito.amount,10)
  if(entrega){
    assert.equal(via==='aba'?r.status:r,via==='aba'?200:'ready')
    assert.equal(a.ver().entregas,1)
    assert.equal(a.ver().estornos,0)
    assert.equal(a.cancelamentos.includes('k'),false)
  }else{
    assert.equal(via==='aba'?r.status:r,via==='aba'?502:'too_few_refunded:0/1')
    await fechado(a,fim)
    assert.deepEqual(a.cancelamentos,['k'])
  }
}
for(const via of ['aba','robo']){
  for(const terceiro of [true,false]){
    for(const estado of ['IN_QUEUE','IN_PROGRESS','rede'])await prazo(a,via,estado,terceiro)
    await prazo(a,via,'IN_PROGRESS',terceiro,true)
  }
  for(const motivo of ['prazo','api_fora','recusa']){
    await a.abrir(true)
    await a.ajustar(motivo)
    a.estado.k=422
    if(via==='aba') {
      const r=await a.aba(155)
      assert.equal(r.status,502)
      assert.equal(r.body.motivo,motivo==='recusa'?'conteudo':undefined)
    }else assert.equal(await a.cron(155),'too_few_refunded:0/1')
    assert.equal(a.ver().estornos,1)
    assert.equal(a.ver().entregas,0)
    assert.equal(a.ver().debito.amount,10)
    assert.equal((await a.voltar()).motivo,motivo==='recusa'?'conteudo':undefined)
    await a.aba(156);await a.cron(215)
    assert.equal(a.ver().estornos,1)
  }
}
console.log('OK 16 prazos, 6 mensagens')
const mutantes=[
  ["!await reservarEnvio0201(args, 'kling')","false",a=>caso(a,'recusado','aba')],
  ["if (k.status !== 'failed') await cancelarKling2912(kid)", "if (false) await cancelarKling2912(kid)", a=>prazo(a,'robo','IN_QUEUE',false)],
  ["const vigente = !prazoFinal &&", "const vigente = ", a=>prazo(a,'aba','rede',true)],
  ['falhaKling: { requestId: gid','falhaKling: { requestId: motor.kling',a=>caso(a,'recusado','robo')],
  ["textoRecusado3112([motor.erroOmni, motor.erroTerceiro], motor.erroKling === 'content_policy_violation')","!!motor.erroKling",a=>caso(a,'recusado','aba')],
  ['incerto && !','false && !',a=>caso(a,'incerto','robo')],
  ["vigente && klingFalhou &&","false && klingFalhou &&",a=>vivo(a,'g3','IN_PROGRESS')],
  ["if (vigente && k.status !== 'failed')","if (false)",a=>vivo(a,'k','rede')],
  ["if (m?.gemini_queda?.sem_kling4 === 'corrida_sem_clipe')","if (false)",a=>antigo(a,true)],
]
for(const [de,para,prova] of mutantes){
  const b=mundo([A,de,para])
  await assert.rejects(prova(b),e=>e.code==='ERR_ASSERTION','sobreviveu '+de)
}
console.log('OK',mutantes.length,'mutantes mortos')

