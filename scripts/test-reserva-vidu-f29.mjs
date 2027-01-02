// F29. Fila e persistência locais. O robô para na entrega do clipe ao montador.
import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const cron = readFileSync('app/api/cron/finish-stranded-renders/route.ts','utf8').replaceAll('\r','')
const a = cron.indexOf('    let trialAdvance: Kling4TrialAdvance')
const b = cron.indexOf("      if (trialAdvance?.kind === 'fallback_empty') console.warn",a)
assert.ok(a>0 && b>a)
const autorizar=cron.slice(cron.indexOf('    const clips = collected.clips',b),cron.indexOf('    if (!authorized.ok)',b))
assert.match(autorizar,/await authorizeCinematicCompletedUrls/)
const trecho = cron.slice(a,b).replace('const collectionFinishedAt = Date.now()',
  `if(collected.state==='ready') { ${autorizar} return authorized.ok ? clips[0] : authorized.error } const collectionFinishedAt = Date.now()`)
const corpo = ts.transpile('async function rodada(){do {\n'+trecho+'\n} } while(false);return results[0]?.outcome}',{target:ts.ScriptTarget.ES2022})
const gem = 'google/gemini-omni-flash/v1.2/image-to-video'
const kling = 'kling/v4/image-to-video'
const clipe = id=>'https://v3.fal.media/'+id+'.mp4'
const json = (body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body})
function laboratorio(mutante) {
  const {ordem,mock}=tetoFolgado0201()
  const eventos=[], inicio=Date.now(), posts=[], puts=[], devolucoes=[], consultas=[]
  let agora=inicio, proximo=2
  const inicial={g1:'IN_QUEUE',g2:'IN_QUEUE',g3:'IN_QUEUE',v:'IN_QUEUE',k:'IN_QUEUE',cancelar:'CANCELLED'}
  let estado
  class Relogio extends Date { static now(){return agora} }
  const fila=async(url,init={})=>{
    if(init.method==='POST'){
      const id=url.endsWith(gem)?'g'+proximo++:url.endsWith(kling)?'k':url.includes('/vidu/q4/')?'v':'?'
      posts.push(id)
      ordem.push(id)
      if(id==='v'&&estado.perdeu)f.updateBirth(m=>{m.response.outra_aba=true})
      if(estado['post'+id]==='conteudo')return json({detail:[{type:'content_policy_violation',msg:'content policy violation'}]},422)
      if(estado['post'+id])return json({},estado['post'+id])
      return json({request_id:id})
    }
    const id=url.split('/requests/')[1].split('/')[0]
    if(init.method==='PUT'){
      puts.push(id)
      if (estado.rede) throw Error('offline')
      return json({request_id:id,status:estado.cancelar},estado.cancelar==='CANCELLED'?200:202)
    }
    if(estado.rede) throw Error('offline')
    const v=estado[id]
    if(url.endsWith('/status')){
      consultas.push(id)
      if(v===503)return json({},503)
      return json({request_id:id,status:String(v).startsWith('IN_')?v:'COMPLETED'})
    }
    const request_id=estado.trocado===id?'outro':id
    if(v==='ok')return json({request_id,video:{url:clipe(request_id)}})
    if(v==='conteudo')return json({request_id,detail:[{type:'content_policy_violation',msg:'flagged by a content checker'}]},422)
    if(v==='vazio')return json({request_id})
    return json({request_id,detail:[{type:'downstream_service_unavailable',msg:'Downstream service unavailable'}]},v)
  }
  const mocks={
    '@/lib/falAlert':{},'@fal-ai/client':{fal:{config(){}}},
    '@/lib/cinematic/dialogoVira2412':{DIALOGO_VIRA_2412_VERSAO:'dialogo_vira_fala_2412_v1'},
    '@/lib/serverEvents':{writeServerEvent:async e=>{eventos.push(e);return true}},
    '@/lib/credits/refund':{refundRenderCredits:async ref=>{devolucoes.push(ref);return 45}},
  }
  const source=(f,s)=>mutante && f.endsWith(mutante[0]) ? s.replace(mutante[1],mutante[2]) : f.endsWith('/reservaVidu3112.ts')?s.replace(/3112: Chave = '[a-z]+'/,"3112: Chave = 'public'"):s
  const motor=createOfflineLoader({source,env:{FAL_KEY:'fake'},globals:{fetch:fila,Date:Relogio,AbortSignal,AbortController,setTimeout,clearTimeout},mocks:{
    ...mocks,'@/lib/cinematic/shotFidelity':{},'@/lib/cinematic/personagemAjuste':{},'@/lib/cinematic/folhaDePersonagem':{},
    '@/lib/hollywood/realPeople':{},'@/lib/kling4TrialScript':{},'@/lib/cinematic/motoresGuias0812':{},
    '@/lib/cinematic/soAFotoQueVai2712':{lerReservaGuardada2712:()=>null},
    '@/lib/limiteCampanha3012':{...mock,corridaCabe3112:async(db,pais,id,dia,vidu,conferir)=>conferir?.(estado.limite??20000)??true},
    '@/lib/cinematic/filme15sSemH30212Server':{reservarKling4DaPorta0212:async()=>({ok:true})},
  }})
  const acesso=motor('@/lib/cinematic/reservaVidu3112').acessoVidu3112(false,{reserva_forcada_3112:true})
  assert.ok(acesso.ativo&&!acesso.forcado)
  const status=motor('@/lib/kling4TrialAsyncStatus')
  const debits=[]
  const f=fixture({source,debits,model:gem,notTerminal:true,noReadyClip:true,mocks:{
    ...mocks,'@/lib/kling4TrialAsyncStatus':status,'@/lib/kling4Trial':motor('@/lib/kling4Trial'),
    '@/lib/kling4PaidAsyncStatus':motor('@/lib/kling4PaidAsyncStatus'),
  }})
  f.db.rpc=async name=>{assert.equal(name,'settle_kling4_trial');return {data:{code:'ok'}}}
  f.load('@/lib/cinematic/sceneRecovery')
  f.load('@/lib/cinematic/falaPerdida2412')
  const quality='cinematic_ai'
  const nascimento=structuredClone(f.birth)
  return function filme({pago=false,vidu=acesso.ativo,onda=false}={}) {
    const id=onda?'v':'g1', modelo=onda?'fal-ai/vidu/q4/image-to-video':gem
    const ids=[id],models=[modelo]
    Object.assign(f.birth,structuredClone(nascimento))
    f.events.splice(0,f.events.length,f.birth)
    for(const lista of [ordem,eventos,posts,puts,devolucoes,consultas,f.operations,f.logs])lista.length=0
    agora=inicio
    proximo=2
    estado={...inicial}
    f.updateBirth(m=>{
      Object.assign(m,{quality,engine:'seedance',credit_cost:45,fal_request_ids:ids,fal_models:models,authorized_completed_urls:[null]})
      Object.assign(m.response,{quality,duration:15,aspect:'9:16',fal_request_ids:ids,fal_models:models,fal_model:modelo,
        scene_prompts:['shot'],scene_seconds:[15],scene_anchor_urls:[null],
        scene_fal_inputs:[{duration:15,prompt:'barco',image_url:'https://foto.invalid/1',aspect_ratio:'9:16',resolution:'720p'}],
        kling4_trial:{version:'kling4_trial_2810',engine_used:'kling4',original_request_id:id,cost_usd:2.355,country:'BR',
          submitted_at:new Date(inicio).toISOString(),motor_do_clipe:onda?'vidu_q4':'gemini_omni_flash',motor_2912:{primeiro:id,conta:true},
          ...(onda&&{vidu_3112:{id,caminho:'onda',inicio,segundos:15,omni:0,vidu:true,kling:false,cost_usd:1.425}}),
          kling4_reserva:{model:kling,input:{duration:15}},...(vidu&&{ativar_vidu_3112:true}),...(pago&&{porta_0212:'pago'})}})
    })
    const referencia=f.birth.metadata.resolution_reference
    debits.splice(0,debits.length,{reference:referencia,amount:45,user_id:f.userId})
    const robo=()=>{
      const ctx={...f.claims,...status,...f.load('@/lib/kling4TrialClaim'),...f.load('@/lib/cinematic/sceneFailureFinalizer'),
        ...f.load('@/lib/cinematic/blocoPerdido2612'),...f.load('@/lib/cinematic/recusaDoMotor2812'),
        comAviso:f.load('@/lib/cinematic/aviso3112').noDespacho3112,
        ...mocks['@/lib/serverEvents'],admin:f.db,secret:f.secret,userId:f.userId,genId:f.generationId,gen8:'teste',
        claim:f.birth,md:f.birth.metadata,paidAdvance:null,results:[],console:{log(){}},Date:Relogio}
      return Function(...Object.keys(ctx),corpo+';return rodada()')(...Object.values(ctx))
    }
    const aba=(id='g1')=>f.load('app/api/cinematic-clip-status/route.ts').GET({
      nextUrl:new URL('https://fixture.invalid/?generationId='+f.generationId+'&ids='+encodeURIComponent(JSON.stringify([id])))})
    const ler=async()=>(await f.claims.loadVerifiedCinematicClaim(f)).claim
    const passo=async(s,mudancas,fechada)=>{
      agora=inicio+s*1000
      Object.assign(estado,mudancas)
      const tela=()=>aba(posts.includes('g2')?'g2':id)
      const r=fechada==='simultaneas'?await Promise.all([tela(),robo()]):fechada?await robo():await tela()
      const c=await ler()
      assert.equal(c.creditCost,45)
      assert.equal(debits.length,1)
      assert.equal(f.operations.some(o=>o.table==='credit_debits'&&o.action!=='select'),false)
      if(c.status==='settled')assert.equal(c.resolutionReference,referencia)
      return r
    }
    const relogioRobo=async (s,demora=0,lote=false)=>{
      f.birth.created_at=new Date(inicio).toISOString()
      const prontos=Array.from({length:201},(_,i)=>({...f.birth,id:'id'+i,session_id:'filme-pronto-'+i,
        metadata:{...f.birth.metadata,authorized_completed_urls:[clipe('v')]}}))
      if(lote)for(const row of prontos.slice(0,8)){
        row.metadata.authorized_completed_urls=[null]
        row.created_at=new Date(inicio-60000).toISOString()
      }
      f.events.unshift(...prontos)
      let leituras=0
      agora=inicio+s*1000
      const db={...f.db,from(table){
        const q=f.db.from(table), or=q.or,select=q.select
        q.select=campos=>{
          if(campos==='user_id,session_id'){
            q.lte=(k,v)=>q.lt(k,new Date(Date.parse(v)+1).toISOString())
            q.filter=(k,op,v)=>{
              assert.deepEqual([k,op,v],['metadata->authorized_completed_urls','cs','[null]'])
              return q.is(k+'->0',null)
            }
            q.or=expr=>expr.startsWith('metadata->response->kling4_trial') ? q : or(expr)
            const order=q.order,limit=q.limit
            q.order=(k,o)=>{assert.equal(k,'created_at');assert.equal(o.ascending,true);return order(k,o)}
            q.limit=n=>{assert.equal(n,30);return limit(n)}
          }else if(campos.includes('metadata')){leituras++;agora+=demora}
          return select(campos)
        }
        return q
      }}
      await motor('@/lib/cinematic/prazosDoRobo3112').prazosDoRobo3112(db,f.secret)
      f.events.splice(0,prontos.length)
      if(demora)assert.equal(leituras,1)
      if(lote)assert.equal(leituras,5)
      return (agora-inicio)/1000
    }
    return {ordem,robo,aba,ler,passo,posts,puts,consultas,devolucoes,referencia,eventos,debits,relogioRobo}
  }
}
const filme=laboratorio()

const reenvio=[[10,{g1:504}],[35,{}]]
const disputa=[[150,{}]]
const chance=[...reenvio,[45,{g2:504}]]
const terceiro=[...chance,[90,{}]]
const casos=[]
function ordem(nome,passos,envios,vencedor,op={}){casos.push({nome,passos,envios,vencedor,op})}
ordem('Omni 1',[[10,{g1:'ok'}]],[],'g1')
ordem('reenvio',[...reenvio,[45,{g2:'ok'}]],['g2'],'g2')
for(const vidu of [false,true]){
  ordem('5A '+vidu,[...terceiro,[100,{g3:'ok'}]],['g2',vidu?'v':'k','g3'],'g3',{vidu})
}
for(const g of ['g1','g2','g3']){
  const prefixo=g==='g1'?disputa:g==='g2'?[...reenvio,...disputa]:terceiro
  const envios=g==='g1'?['v']:g==='g2'?['g2','v']:['g2','v','g3']
  const t=prefixo.at(-1)[0]+10
  const perde={[g]:422}, vence={[g]:'ok'}
  for(const reserva of ['v','k']){
    const passos=reserva==='v'?prefixo:[...prefixo,[t,{v:504}]]
    const enviados=reserva==='v'?envios:[...envios,'k']
    const ok={[reserva]:'ok'}
    const base=g+' + '+reserva+' '
    ordem(base+'Omni',[...passos,[t+10,vence]],enviados,g)
    ordem(base+'empate',[...passos,[t+10,{...ok,...vence}]],enviados,g)
    ordem(base+'reserva',[...passos,[t+10,ok]],enviados,reserva)
    ordem(base+'Omni cai primeiro',[...passos,[t+10,perde],[t+20,ok]],enviados,reserva)
  }
  const fim=[...envios,'k']
  ordem(g+' cai antes do Vidu',[...prefixo,[t,perde],[t+10,{v:504}],[t+20,{k:'ok'}]],fim,'k')
  ordem(g+' vence após Kling',[...prefixo,[t,{v:504}],[t+10,{k:422}],[t+20,vence]],fim,g)
  ordem(g+' cai após Kling',[...prefixo,[t,{v:504}],[t+10,{k:422}],[t+20,perde]],fim)
  ordem(g+' cai antes dos dois',[...prefixo,[t,perde],[t+10,{v:504}],[t+20,{k:504}]],fim)
  ordem(g+' cai entre os dois',[...prefixo,[t,{v:504}],[t+10,perde],[t+20,{k:422}]],fim)
  ordem(g+' cai junto',[...prefixo,[t,{v:504}],[t+10,{...perde,k:422}]],fim)
}
ordem('Vidu antes do 3',[...chance,[60,{v:'ok'}]],['g2','v'],'v')
ordem('Kling antes do 3',[...chance,[60,{v:504}],[70,{k:'ok'}]],['g2','v','k'],'k')
ordem('Kling cai antes do 3',[...chance,[60,{v:504}],[70,{k:422}]],['g2','v','k'])
for(const id of ['k','g3']){
  ordem('Vidu cai antes do 3 e vence '+id,[...chance,[60,{v:504}],[90,{}],[100,{[id]:'ok'}]],['g2','v','k','g3'],id)
}
for(const antes of [true,false])for(const g1 of [504,422,'conteudo'])for(const k of ['conteudo',504,'ok']){
  const queda={g1}, recusa={v:'conteudo'}
  ordem('filtros '+[antes,g1,k],[...disputa,[160,antes?queda:recusa],[170,antes?recusa:queda],[180,{k}]],
    ['v','k'],k==='ok'?'k':null,{prova:true,recusa:k==='conteudo',texto:g1!==504,viduRecusou:true})
}
for(const antes of [true,false])for(const k of ['conteudo',504]){
  const queda={g1:422},fim={k}
  ordem('público '+k+' '+antes,[...disputa,[155,{v:504}],[160,antes?queda:fim],[170,antes?fim:queda]],
    ['v','k'],null,{prova:true,recusa:k==='conteudo'})
}
for(const k of ['conteudo','ok']){
  ordem('onda '+k,[[10,{v:'conteudo'}],[20,{k}]],['k'],k==='ok'?'k':null,
    {onda:true,prova:true,recusa:true,texto:false,viduRecusou:true})
  ordem('recusa POST V '+k,[[150,{postv:'conteudo'}],[160,{g1:504,k}]],['v','k'],k==='ok'?'k':null,
    {prova:true,recusa:true,texto:false,viduRecusou:true})
}
ordem('recusa POST K',[...disputa,[155,{v:504,postk:'conteudo'}],[160,{g1:504}]],['v','k'],null,{prova:true,recusa:true,texto:false})
for(const v of ['conteudo',504]){
  ordem('terceiro e recusa '+v,[...terceiro,[105,{v}],[110,{g3:504,k:'conteudo'}]],
    ['g2','v','g3','k'],null,{prova:true,recusa:true,terceiro:true,texto:false})
}
for(const g1 of [504,400,422,'conteudo'])for(const k of ['conteudo','ok',504]){
  ordem('em série '+[g1,k],[[125,{g1}],[140,{v:'conteudo'}],[150,{k}]],['v','k'],k==='ok'?'k':null,
    {prova:true,viduRecusou:true,recusa:k==='conteudo',texto:g1!==504})
}
ordem('sem margem K',[[125,{g1:504,limite:5008}],[140,{v:'conteudo'}]],['v'])
ordem('onda sem margem',[[10,{v:'conteudo',limite:3779}]],[],null,{onda:true})
ordem('dois POST recusados',[[125,{g1:422,postv:'conteudo',postk:'conteudo'}]],['v','k'],null,
  {prova:true,viduRecusou:true,recusa:true,texto:true})
ordem('recusa 422 do terceiro no envio',[...chance,[90,{postg3:422}],[100,{v:'conteudo'}],[110,{k:504}]],
  ['g2','v','g3','k'],null,{prova:true,terceiro:true,viduRecusou:true,recusa:false,texto:true})
const kFinal=[...disputa,[160,{v:504}],[170,{g1:422}]]
ordem('porta paga',[...kFinal,[180,{k:422}]],['v','k'],null,{pago:true})
ordem('recusa de envio K',[...disputa,[160,{v:504,g1:422,postk:422}]],['v','k'])
ordem('resultado de outro pedido',[...terceiro,[100,{trocado:'g3',g3:'ok'}],[110,{trocado:null}]],['g2','v','g3'],'g3')
ordem('erro de outro pedido',[...terceiro,[100,{trocado:'g3',g3:422,v:504}],[110,{k:422}],[120,{trocado:null,g3:'ok'}]],['g2','v','g3','k'],'g3')
ordem('fila 8 min',[...kFinal,[639,{}],[640,{}]],['v','k'])
ordem('vazio 8 min',[...kFinal,[639,{k:'vazio'}],[640,{}]],['v','k'])
ordem('processamento 12 min',[...kFinal,[640,{k:'IN_PROGRESS'}],[719,{}],[720,{}]],['v','k'])
ordem('cancelamento inconclusivo',[...kFinal,[640,{cancelar:'CANCELLATION_REQUESTED'}],[650,{k:503}],[660,{k:'ok'}]],['v','k'],'k')
ordem('Omni ainda vivo',[...disputa,[160,{v:504}],[640,{}],[650,{g1:'ok'}]],['v','k'],'g1')
ordem('POST 3 incerto',[...chance,[90,{postg3:503}],[100,{v:504}],[110,{k:422}],[720,{}]],['g2','v','g3','k'])
ordem('Kling começa tarde',[...disputa,[610,{g1:422,v:504}],[719,{k:'IN_PROGRESS'}],[720,{}]],['v','k'])
ordem('Omni sozinho aos 12',[...disputa,[160,{v:504}],[170,{k:422}],[719,{g1:'IN_PROGRESS'}],[720,{}]],['v','k'])
ordem('Omni 3 sozinho aos 12',[...terceiro,[110,{v:504}],[120,{k:422}],[720,{}]],['g2','v','g3','k'])
ordem('Omni 3 cancelamento aceito',[...terceiro,[110,{v:504}],[120,{k:422}],[720,{cancelar:'CANCELLATION_REQUESTED'}]],['g2','v','g3','k'])
ordem('Omni 3 resultado alheio no limite',[...terceiro,[110,{v:504}],[120,{k:422}],[720,{trocado:'g3',g3:'ok'}]],['g2','v','g3','k'])
ordem('dois cancelamentos',[...disputa,[610,{v:504}],[720,{}]],['v','k'])
ordem('vence no limite',[...disputa,[610,{v:504}],[720,{k:'ok'}]],['v','k'],'k')
ordem('fila com 202',[...kFinal,[640,{cancelar:'CANCELLATION_REQUESTED'}],[720,{}]],['v','k'])
ordem('503 no limite',[...kFinal,[640,{k:503}],[720,{}]],['v','k'])
async function verificar({nome,passos,envios,vencedor,op},fechada,criar=filme){
  const w=criar(op)
  let r
  for(const [s,estado] of passos){
    assert.ok(s<=720)
    r=await w.passo(s,estado,fechada)
    if(s!==passos.at(-1)[0]||vencedor==='incerto'){
      assert.equal(fechada?r:r.status,fechada?'kling4_trial_pending':200,JSON.stringify([s,r,w.posts]))
      assert.equal((await w.ler()).authorizedCompletedUrls[0],null)
      assert.equal(w.devolucoes.length,0)
    }
  }
  assert.deepEqual(w.posts,envios,JSON.stringify([r,w.posts]))
  if(nome==='fila 8 min')assert.deepEqual(w.ordem,['vidu','v','kling_apos_vidu','k'],'enviou sem reservar')
  const c=await w.ler()
  if(nome==='Omni 3 sozinho aos 12')assert.equal(w.puts.at(-1),'g3')
  if(nome==='Omni 3 resultado alheio no limite')assert.equal(w.puts.filter(id=>id==='g3').length,1)
  if(nome==='dois cancelamentos')assert.deepEqual(w.puts.sort(),['g1','k'])
  if(vencedor==='incerto'){assert.equal(c.status,'settled');return} // só antes do prazo
  if(vencedor){
    const url=clipe(vencedor)
    assert.equal(fechada?r?.url:r.body.clips?.[0]?.url,url,JSON.stringify(r))
    assert.equal(c.authorizedCompletedUrls[0],url)
    if(vencedor==='g3')assert.equal(c.falRequestIds[0],'g2')
    for(const id of new Set([op.onda?'v':'g1',...(envios.includes('g2')?['g2']:[]),c.falRequestIds[0]])){
      const repete=await w.aba(id)
      assert.equal(repete.status,200,id)
      assert.equal(repete.body.clips[0].url,url)
    }
    assert.equal((await w.aba('estranho')).status,404)
    assert.equal((await w.robo()).url,url)
    assert.equal(w.devolucoes.length,0)
  }else{
    assert.equal(fechada?r:r.status,fechada?'too_few_refunded:0/1':502,JSON.stringify(r))
    assert.equal(c.status,'released')
    assert.deepEqual(w.devolucoes,[w.referencia])
    if(op.prova){
      const motores=w.eventos.find(e=>e.name==='credits_refunded')?.metadata.motores
      const lista=op.onda?['vidu_q4','kling4']:['omni','vidu_q4','kling4']
      assert.deepEqual(Array.from(motores??[],m=>m.motor),op.terceiro?[...lista,'omni_3']:lista)
      if(op.viduRecusou)assert.equal(motores.find(m=>m.motor==='vidu_q4').erro,'content_policy_violation')
      assert.equal(motores[lista.length-1].erro==='content_policy_violation',op.recusa)
      assert.equal(c.response?.motivo==='conteudo',op.texto??op.recusa)
      if(!fechada)assert.equal(r.body.motivo==='conteudo',op.texto??op.recusa)
    }
    if(nome==='fila 8 min'||nome==='processamento 12 min'){
      assert.equal(w.consultas.at(-1),'k')
      assert.deepEqual(w.puts,['k'])
    }
    for(const min of [15,120]){
      await w.passo(160+min*60,{},!fechada)
      assert.equal((await w.ler()).status,'released')
    }
    assert.deepEqual(w.devolucoes,[w.referencia])
  }
  assert.deepEqual(w.posts,envios)
}
// Também simula a primeira consulta tardia depois da entrada na fila.
for(const min of [8,15,120])for(const fechada of [false,true]){
  const w=filme()
  for(const [s,m] of kFinal)await w.passo(s,m,fechada)
  const r=await w.passo(160+min*60,{},fechada)
  assert.equal(fechada?r:r.status,fechada?'too_few_refunded:0/1':502)
  assert.deepEqual(w.puts,['k'])
  assert.equal((await w.ler()).status,'released')
  assert.deepEqual(w.devolucoes,[w.referencia])
}
let erros=0
for(const fechada of [false,true])for(const c of casos){
  try{await verificar(c,fechada)}
  catch(e){
    console.error(c.nome,fechada?'robô':'aba',e.stack.slice(0,450))
    if(++erros===3)throw e
  }
}
assert.equal(erros,0)
console.log('PASS F29',casos.length,'ordens x aba e robô')

const falhasNoPrazo=w=>w.eventos.filter(e=>e.name==='reserva_vidu_3112' && e.metadata.motivo==='prazo_final')
for(const modo of [false,true,'simultaneas']){
  for(const caso of ['202','rede','pronto715','pronto725','disputa']){
    const w=filme()
    const ganhou=caso==='pronto715'
    await w.passo(150,{},modo)
    assert.deepEqual(w.posts,['v'])
    const op={cancelar:'CANCELLATION_REQUESTED',rede:caso==='rede'}
    // O prazo intermediário só pode pedir o cancelamento uma vez.
    if(caso!=='disputa'){
      await w.passo(630,op,modo)
      await w.passo(670,{},modo)
      assert.equal(w.devolucoes.length,0)
    }
    if(ganhou)await w.passo(715,{v:'ok'},modo)
    else await w.passo(719,op,modo)
    assert.equal(w.devolucoes.length,0)
    const r=await w.passo(720,op,modo)
    const fim=await w.ler()
    assert.equal(fim.status,ganhou?'settled':'released',caso+' '+modo+' '+JSON.stringify(r))
    assert.equal(fim.authorizedCompletedUrls[0],ganhou?clipe('v'):null)
    assert.equal(falhasNoPrazo(w).length,ganhou?0:1)
    if(!ganhou){
      assert.deepEqual(w.puts.slice().sort(),['g1','v'])
      assert.equal(falhasNoPrazo(w)[0].metadata.custo_perdido_usd,2.6535)
      assert.equal(fim.response.kling4_trial.custo_perdido_usd,2.6535)
    }
    await w.passo(725,{v:'ok',g1:'ok',rede:false},modo)
    const tela=await w.aba()
    assert.equal(tela.status,ganhou?200:404)
    assert.equal((await w.ler()).authorizedCompletedUrls[0],ganhou?clipe('v'):null)
    assert.deepEqual(w.devolucoes,ganhou?[]:[w.referencia])
    assert.equal(w.debits.length,1)
    assert.deepEqual(w.posts,['v'])
    console.log('PASS prazo',modo||'aba',caso,ganhou?'clipe 715':'estorno 720')
  }
}

assert.ok(cron.indexOf('await prazosDoRobo3112(')>cron.indexOf('resposta3011 = await rodadaDoResgate('))
{
  const w=filme()
  await w.passo(150,{},true)
  await w.relogioRobo(720,15000)
  await w.relogioRobo(720,0,true)
  assert.equal(w.devolucoes.length,0)
}
{
  const w=filme()
  await w.passo(150,{perdeu:true},false)
  assert.deepEqual(w.puts,['v'])
  assert.equal(w.devolucoes.length,0)
}
for(const fase of [0,9,10,27,45,59]){
  const w=filme()
  await w.passo(150,{},true)
  await w.passo(640,{rede:true},true)
  for(let s=660+fase;s<=790;s+=60){
    const fim=await w.relogioRobo(s)
    if(w.devolucoes.length){
      assert.ok(fim===s && fim>=720 && fim<=790)
      break
    }
  }
  assert.equal((await w.ler()).status,'released')
  assert.deepEqual(w.devolucoes,[w.referencia])
}
console.log('PASS relógio do robô em seis fases do minuto')

const {cabemPerdas3112}=createOfflineLoader({})('@/lib/limiteCampanha3012')
for(const [pais,teto] of [['BR',20000],['US',60000]]){
  for(const excesso of [0,1]){
    const filmes=[
      {job_id:'filme',country:pais,reserved_milliusd:2355,settled_milliusd:3584},
      {job_id:'demais',country:pais,reserved_milliusd:teto-5009+excesso},
    ]
    const perda={session_id:'filme',metadata:{custo_perdido_usd:5.0085}}
    const db={from:n=>({select(){return this},eq(){return this},gte(){return this},gt(){return this},
      data:n==='events'?[perda,perda]:filmes,count:2})}
    assert.equal(await cabemPerdas3112(db,pais,'2026-12-31'),!excesso,pais)
  }
}
const {custoVidu3112}=createOfflineLoader({})('@/lib/cinematic/reservaVidu3112')
for(const [pais,teto] of [['BR',20000],['US',60000]]){
  for(const omni of [0,1])for(const excesso of [0,1]){
    const {cost_usd}=custoVidu3112({omni,vidu:true,kling:true,segundos:15})
    const filmes=[{job_id:'atual',country:pais,reserved_milliusd:2355,race_reserved:true},
      {job_id:'demais',country:pais,reserved_milliusd:teto-Math.ceil(cost_usd*1000)+excesso}]
    const db={from:n=>({select(){return this},eq(){return this},gte(){return this},gt(){return this},
      data:n==='events'?[]:filmes,count:n==='events'?0:2})}
    assert.equal(await cabemPerdas3112(db,pais,'2026-12-31',{jobId:'atual',conferir:max=>max>=cost_usd*1000}),!excesso)
  }
}
async function conferirCusto(cabe) {
  for(const [pais,teto,n] of [['US',60000,16],['US',60000,11],['BR',20000,3]]){
    const filmes=[], eventos=[]
    const custo=custoVidu3112({omni:1,vidu:true,kling:true,segundos:15}).cost_usd
    for(let i=0;i<n;i++){
      const job_id='job'+i
      filmes.push({job_id,country:pais,reserved_milliusd:2355,settled_milliusd:3584})
      for(const cost_usd of [custo,custo,2.6535])
        eventos.push({session_id:job_id,metadata:{cost_usd,fim:i%2?'ok':'falha_tecnica'}})
    }
    const total=n*custo*1000
    if(n===16)assert.equal(total,80136)
    for(const excede of [0,1]){
      const saldo=Math.max(0,Math.floor(teto-total)+excede)
      const linhas=[...filmes,{job_id:'resto',country:pais,reserved_milliusd:saldo}]
      let consultas=0
      const db={from(t){
        consultas++
        const data=t==='events'?eventos:linhas
        return {data,count:data.length,select(){return this},eq(k){if(k==='metadata->>motivo')return {data:[],count:0};return this},
          gte(){return this},gt(){return this}}
      }}
      assert.equal(await cabe(db,pais,'2026-12-31'),saldo+total<=teto)
      assert.equal(consultas,2)
    }
  }
}
await conferirCusto(cabemPerdas3112)
for(const [de,para] of [
  ['p.metadata?.cost_usd ?? p.metadata?.custo_perdido_usd','p.metadata?.custo_perdido_usd ?? 0'],
  ['Math.max(custos.get(p.session_id) ?? 0, custo / 10)','(custos.get(p.session_id) ?? 0) + custo / 10'],
  ['cabeNoGrupo(filmes, 0)','true'],
]){
  const m=createOfflineLoader({source:(f,s)=>f.endsWith('limiteCampanha3012.ts')?s.replace(de,para):s})('@/lib/limiteCampanha3012')
  await assert.rejects(conferirCusto(m.cabemPerdas3112),assert.AssertionError)
}
for(const [arquivo,de,para,nome] of [
  ['acompanharVidu3112.ts',"!await reservarEnvio0201(a, 'kling_apos_vidu')","false",'fila 8 min'],
  ['geminiNaEsteiraAsync2511.ts',"!await reservarEnvio0201(args, 'vidu')","false",'fila 8 min'],
  ['acompanharVidu3112.ts',"v.omni > 0 ? cabeEnvio3112(v, 'kling')","v.omni > 0 ? true",'sem margem K'],
  ['acompanharVidu3112.ts',"p.status === 'failed' && !p.cancelado","p.status === 'failed' && !p.motivo && !p.cancelado",'onda ok'],
  ['geminiNaEsteiraAsync2511.ts',"v && k.status === 'failed' && !cancelado","v && k.status === 'failed' && !conteudo && !cancelado",'filtros true,504,ok'],
  ['envioVidu3112.ts','kling: recusa,','kling: recusa && !conteudo,','recusa POST V ok'],
  ['recusaDoMotor2812.ts','return erros.some','return outraRecusa || erros.some','filtros true,504,conteudo'],
  ['recusaDoMotor2812.ts','outraRecusa && /^http_', 'false && /^http_','filtros true,422,conteudo']
]){
  const criar=laboratorio([arquivo,de,para])
  await assert.rejects(verificar(casos.find(c=>c.nome===nome),false,criar),assert.AssertionError)
}
console.log('PASS tetos diário e de grupo, perda sem duplicação, 11 mutantes')
