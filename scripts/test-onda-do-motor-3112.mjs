// ONDA-DO-MOTOR-3112. Sem SDK ou rede. Relógio, fila e persistência em memória, claim e adaptadores reais.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const O='lib/cinematic/ondaDoMotor3112.ts', A='lib/cinematic/geminiNaEsteiraAsync2511.ts'
const C='lib/cinematic/claim.ts', G='app/api/generate-video-cinematic/route.ts', E='app/api/events/route.ts'
const ler=f=>readFileSync(f,'utf8').replaceAll('\r','')
const base=f=>execFileSync('git',['show','96526af94:'+f],{encoding:'utf8',maxBuffer:4e6}).replaceAll('\r','')
const antes=new Map([A,G].map(f=>[f,base(f)]))
const copia=x=>JSON.parse(JSON.stringify(x))
const inicio=Date.parse('2026-12-30T23:10:00-03:00'), iso=t=>new Date(t).toISOString()
const userId='00000000-0000-4000-8000-000000000001', generationId='00000000-0000-4000-8000-000000000002'
const secret='offline', gem='google/gemini-omni-flash/v1.2/text-to-video', kling='kling/v4/text-to-video'
const entrada={duration:15,prompt:'texto privado',aspect_ratio:'9:16',resolution:'720p'}
const wire={model:kling,input:{...entrada,multi_prompt:[{duration:15,prompt:'barco'}]}}
const evento='onda_do_motor_3112'
const sinal=(name,id,ms,campos)=>({name,session_id:id,created_at:iso(inicio-ms),...campos})
const reenvio=(id,ms=60000)=>sinal('gemini_esteira_reenvio_2912',id,ms,{filme:id,erro:'http_504',tentativa:'2'})
const queda=sinal('gemini_esteira_queda','a',90000,{filme:'a',motivo:'api_fora',erro:'http_503'})
const cena=sinal('cinematic_scene_retry','c',70000,{classe:'retentavel',fase:'observada',model:gem,http:504})
const corrida=sinal('corrida_dos_motores_2912','b',20000,{vencedor:'omni'})
const pronto=sinal('content_safety_video_checked',null,20000,{superficie:'film',engine:'omni',veredito:'limpo'})
const dois=[reenvio('a'),cena]
// FALA-REENVIO-ACHA-3112: o reenvio da fala guarda os pedidos trocados. Sem essa lista, o recibo é o de antes, byte a byte.
const SEM_ANTERIORES=[A,', anteriores: [...(base.anteriores ?? []), gid].slice(-6)','']
assert.equal(ler(A).split(SEM_ANTERIORES[1]).length,2)
function fonte(f,s,m) {
  if (m==='base' && antes.has(f)) return antes.get(f)
  if (m==='off' && f===O) return s.replace("= 'public'\n","= 'off'\n")
  if (f===m?.[0]) return s.replace(m[1],m[2])
  return s
}

function mundo(m,op={}) {
  let tempo=inicio,row,token=0,omnis=1,leituras=0,abortou=false,reservas=0
  const posts=[],eventos=[],rpc=[],erros=[],prazos=[],estado={g1:504,g2:504,g3:'fila',k:'fila',...op.estado}
  const fal=async(u,p={})=>{
    const resposta=(status,body)=>({status,ok:status===200,json:async()=>body})
    if(p.method==='POST'){
      const id=u.endsWith(gem)?'g'+(++omnis):u.endsWith(kling)?'k':'?'
      posts.push([id,tempo-inicio,JSON.parse(p.body)])
      return resposta(200,{request_id:id})
    }
    if(p.method==='PUT')return resposta(200,{})
    const id=u.split('/requests/')[1].split('/')[0],v=estado[id]
    if(v==='rede')return resposta(504,{})
    if(u.endsWith('/status'))return resposta(200,{request_id:id,status:v==='fila'?'IN_QUEUE':'COMPLETED'})
    if(v==='ok')return resposta(200,{video:{url:'https://v3.fal.media/'+id+'.mp4'}})
    return resposta(v,{detail:[{type:'downstream_service_unavailable',msg:op.msg??'Downstream service unavailable'}]})
  }
  const db={
    from(t){
      if(t==='kling4_trial_films'){
        const data=Array.from({length:op.grupoCheio && rpc.includes('reserve_race')?7:1},(_,i)=>({job_id:i?String(i):generationId,country:'BR',reserved_milliusd:2355,
          settled_milliusd:null,released_at:null,race_reserved:i<4}))
        return {select(){return this},eq(){return this},is(){return this},gt(){return {data,count:data.length}}}
      }
      if(t!=='events')erros.push(t)
      const filtros=[]
      let patch
      const q={
        select(col,opts){if(col==='session_id,metadata')return {eq(){return this},gte(){return {data:[],count:0}}};if(opts){leituras++;if(opts.count!=='exact'||col.includes('prompt'))erros.push(col)}return q},
        eq(k,v){filtros.push([k,v]);return q},update(p){patch=p;return q},
        async maybeSingle(){
          await Promise.resolve()
          if(!filtros.every(([k,v])=>(k==='metadata->>authority'?row.metadata.authority:row[k])===v))return {data:null}
          if(patch)row=copia({...row,...patch})
          return {data:copia(row)}
        },
        or(sql){q.sql=sql;return q},in(k,v){q.nomes=v;return q},gte(k,v){q.desde=Date.parse(v);return q},
        order(k,v){if(k!=='created_at'||v.ascending)erros.push(k);return q},limit(n){q.n=n;return q},
        abortSignal(signal){
          if(q.desde!==tempo-10800000||q.n!==500||!q.sql?.includes('metadata->>fase.eq.observada')||!q.sql.includes('metadata->>superficie.eq.film'))erros.push('janela')
          signal.addEventListener('abort',()=>{abortou=true})
          if(op.lento)return new Promise(()=>{})
          if(op.excecao)throw Error('offline')
          const rows=(op.rows??[reenvio('a')]).filter(r=>q.nomes.includes(r.name)&&Date.parse(r.created_at)>=q.desde)
          return Promise.resolve({data:rows.slice(0,q.n),error:op.erro,count:op.incompleta?null:rows.length})
        },
      }
      return q
    },
    async rpc(name,p){
      if(name==='teto_envio_0201')return {data:p.p_versao?{code:'ok'}:{code:'ler',versao:'local',piso:0,dia:iso(inicio).slice(0,10),pais:'BR'}}
      if(name!=='settle_kling4_trial'||p.p_job_id!==generationId||p.p_user_id!==userId)erros.push(name)
      rpc.push(p.p_result)
      return {data:{code:op.cheio&&p.p_result==='reserve_race'?'cap':'ok'}}
    },
  }
  const gravar=async e=>{eventos.push(copia(e));return true}
  const clock=class extends Date{static now(){return tempo}}
  const load=createOfflineLoader({env:{FAL_KEY:'offline'},globals:{Date:clock,fetch:fal,AbortSignal,AbortController,clearTimeout,
    setTimeout(fn,ms){if(ms)prazos.push(ms);return setTimeout(()=>{tempo+=ms;fn()},0)}},
    source:(f,s)=>fonte(f,s,m)+(f===C?'\nexport const teste={withSignature,metadataForClaim}':''),
    mocks:{'node:crypto':{...crypto,randomUUID:()=>generationId.slice(0,-1)+(++token)},
      '@/lib/serverEvents':{writeServerEvent:gravar},'@fal-ai/client':{fal:{}},
      '@/lib/kling4TrialFallback':{ensureKling4TrialFallback:async({claim})=>{reservas++;return {ok:true,pending:true,claim}}},
      '@/lib/cinematic/filme15sSemH30212Server':{reservarKling4DaPorta0212:async()=>({ok:!op.portaCheia})},
    }})
  const c=load(C)
  const marker={version:'kling4_trial_2810',engine_used:'kling4',motor_do_clipe:'gemini_omni_flash',cost_usd:2.355,country:'BR',
    original_request_id:'g1',submitted_at:iso(inicio),kling4_reserva:wire,motor_2912:{primeiro:'g1',conta:true},...op.marker}
  const response={generationId,quality:'cinematic_ai',duration:15,aspect:'9:16',fal_request_ids:['g1'],fal_model:gem,fal_models:[gem],
    scene_fal_inputs:[entrada],terminal_failed_jobs:[],kling4_trial:marker,...op.response}
  function assinar(response){
    return c.teste.withSignature(secret,{id:c.cinematicClaimId(userId,generationId),userId,generationId,status:'settled',fingerprint:'a'.repeat(64),
      creditCost:1,quality:'cinematic_ai',engine:'seedance',falRequestIds:response.fal_request_ids,falModels:response.fal_models,authorizedCompletedUrls:[null],
      response,responseHash:c.cinematicValueHash(response),resolutionReason:'provider_submitted_and_debited',resolutionReference:'',
      startedAt:iso(inicio),completedAt:iso(inicio),resolvedAt:iso(inicio)})
  }
  const assinado=assinar(response)
  row={id:assinado.id,name:c.CINEMATIC_CLAIM_EVENT,user_id:userId,path:c.CINEMATIC_CLAIM_PATH,session_id:generationId,metadata:c.teste.metadataForClaim(assinado),created_at:iso(inicio)}
  const args={db,secret,userId,generationId}
  const verificar=async()=>{
    const r=await c.loadVerifiedCinematicClaim(args)
    assert.ok(r.ok&&r.claim)
    assert.equal(r.claim.creditCost,1)
    assert.deepEqual(erros,[])
    return r.claim
  }
  const status=async ms=>{
    tempo=inicio+ms
    if(op.direto)return load(A).avancarGemini2511({...args,claim:await verificar()})
    return load('lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({...args,claim:await verificar()})
  }
  return {status,duas:ms=>Promise.all([status(ms),status(ms)]),verificar,estado,posts,eventos,rpc,load,db,gravar,clock,assinar,response,
    conferirNascimento(response){
      const nascimento=assinar(response)
      const lido=c.verifyCinematicClaimRow({...args,row:{...row,metadata:c.teste.metadataForClaim(nascimento)}})
      assert.ok(lido.ok && lido.claim?.authority)
      return lido.claim.authority
    },
    ondas:()=>eventos.filter(e=>e.name===evento).map(e=>e.metadata),
    dados:()=>({leituras,abortou,prazos,reservas}),bytes:()=>JSON.stringify({row,posts,eventos,rpc,reservas})}
}

function regras(m) {
  const {medirOnda3112}=createOfflineLoader({source:(f,s)=>fonte(f,s,m)})(O)
  const medir=(rows,atual='x')=>copia(medirOnda3112(rows,inicio,atual))
  assert.equal(medir([]),null)
  assert.equal(medir([reenvio('x')]),null)
  assert.equal(medir([reenvio('a'),queda],null),null)
  assert.equal(medir([reenvio('a',10800001)]),null)
  assert.equal(medir([reenvio('a',10800000)])?.quantos,2)
  assert.equal(medir([reenvio('a',900001),reenvio('b',960000)],null),null)
  assert.equal(medir([reenvio('a',900000),reenvio('b',960000)],null)?.quantos,2)
  assert.equal(medir([reenvio('a',-60001),...dois]),null)
  assert.equal(medir([reenvio('a',-1)])?.desde_ms,0)
  assert.equal(medir([reenvio('a',-50),reenvio('b',-1)],null)?.desde_ms,0)
  assert.equal(medir([{...pronto,engine:null,veredito:null},...dois],null)?.quantos,2)
  assert.equal(medir([reenvio('b',-50),...dois],null)?.quantos,3)
  assert.equal(medir([reenvio('b',100000),...dois]),null)
  for(const http of [429,408,'frame 512','timed out',null,undefined,600,501.2,'504'])assert.equal(medir([{...cena,http}]),null)
  for(const erro of ['http_429','timed out','frame 512','http_504 · policy_violation','http_504 · nsfw','http_504 · content_filter'])assert.equal(medir([{...queda,erro}]),null)
  assert.equal(medir([{...pronto,engine:null},...dois],null)?.quantos,2)
  assert.equal(medir([{...pronto,engine:undefined,name:'content_safety_video_unverified'},...dois],null)?.quantos,2)
  assert.equal(medir([{...cena,name:'omni_cena_http_3112'}])?.quantos,2)
  assert.deepEqual(medir([reenvio('a',900000)]),{quantos:2,desde_ms:900000})
  for(const r of [reenvio('a'),queda,cena])assert.equal(medir([r])?.quantos,2)
  for(const r of [{...cena,classe:'conteudo'},{...cena,fase:'tentativa'},{...cena,model:kling},
    {...queda,motivo:'recusa'},{...queda,erro:'http_504 · content_policy'},{...queda,erro:'api_fora · http_504'},
    {...reenvio('a'),erro:'http_422'},{...reenvio('a'),tentativa:'3'}])assert.equal(medir([r]),null)
  for(const r of [corrida,pronto,{...pronto,name:'content_safety_video_unverified',veredito:null,entregue:'true'}]){
    assert.equal(medir([r,...dois]),null)
    assert.deepEqual(medir([reenvio('z',5000),r,...dois]),{quantos:2,desde_ms:5000})
  }
  for(const r of [{...corrida,vencedor:'kling4'},{...pronto,engine:'kling4'},{...pronto,veredito:'barrado'}])
    assert.equal(medir([r,...dois])?.quantos,3)
  assert.equal(medir([{...pronto,created_at:'?'},...dois]),null)
  assert.equal(medir([{...corrida,vencedor:null},...dois]),null)
  assert.equal(medir([{...pronto,veredito:null},...dois]),null)
  assert.equal(medir([{...cena,model:null},...dois]),null)
  assert.equal(medir([{...reenvio('a',1000),erro:null},...dois]),null)
  const sink=fonte(E,ler(E),m).split('const SERVER_ONLY_EVENTS = new Set([')[1].split('])')[0]
  for(const n of [evento,'sonda_do_motor_3112','omni_cena_http_3112',queda.name,cena.name,pronto.name,corrida.name,dois[0].name,'content_safety_video_unverified'])assert.ok(sink.includes("'"+n+"'"))
}

async function negativos(m) {
  for(const op of [{lento:true},{erro:{message:'falhou'}},{excecao:true},{incompleta:true},{rows:Array(501).fill(queda)},
    {rows:[]},{rows:[reenvio(generationId)]},{rows:[pronto,queda]},{rows:[reenvio('a',10800001)]}]){
    const a=mundo(m,op)
    await a.status(75000)
    const r=await a.verificar()
    assert.equal(r.response.kling4_trial.motor_2912.falhaNarrada?.apos,inicio+100000)
    assert.deepEqual(a.dados(),{leituras:1,abortou:!!op.lento,prazos:[1500],reservas:0})
    assert.deepEqual(a.ondas(),[])
    assert.deepEqual(a.posts,[])
  }
  for(const op of [{estado:{g1:'rede'}},{estado:{g1:422}},{msg:'Content policy violation'},
    {response:{fala_exigida_2412:{exigida:true}}},{marker:{fala_2511:{modo:'falado'}}},
    {response:{estrela_sobretaxa_cr:1}},{response:{duration:35}},{response:{aspect:'16:9'}},{direto:true,response:{aspect:'16:9'}},{response:{scene_fal_inputs:[{...entrada,aspect_ratio:'16:9'}]}}]){
    const a=mundo(m??(op.response?.fala_exigida_2412?SEM_ANTERIORES:m),op),b=mundo('base',op)
    await a.status(75000);await b.status(75000)
    assert.equal(a.dados().leituras,0)
    assert.equal(a.bytes(),b.bytes())
  }
}
const ABA='app/api/cinematic-clip-status/route.ts'
function cenaHttp(m){
  const fonteAba=fonte(ABA,ler(ABA),m)
  const trecho=fonteAba.slice(fonteAba.indexOf('      const prova = ',fonteAba.indexOf('O evento de retry legado')),fonteAba.indexOf('\n    }\n    // KINEO-BLOCO-PERDIDO-2612 — em blocos'))
  const observar=Function('recoveryFailures','durableClaim','ehModeloGeminiDoGratis','writeServerEvent','user','generationId',ts.transpile(trecho,{target:ts.ScriptTarget.ES2022}))
  const {ehModeloGeminiDoGratis}=createOfflineLoader()('lib/cinematic/trialOmni0212.ts')
  for(const [http,errorType,model,aspect,ok] of [[504,'downstream',gem,'9:16',true],[429],[null,'frame 512'],[null,'timed out'],[504,'policy_violation'],[504,'downstream',kling],[504,'downstream',gem,'16:9']]){
    const filas=[]
    observar([{http,errorType,model:model??gem}],{response:{aspect}},ehModeloGeminiDoGratis,async e=>filas.push(e),{id:userId},generationId)
    assert.equal(filas.length,ok?1:0)
    if(ok)assert.deepEqual(filas[0].metadata,{fase:'observada',classe:'retentavel',model:gem,http:504})
  }
}
const V='lib/cinematic/filme15sSemH30212Server.ts'
async function vagas(m){
  const load=createOfflineLoader({source:(f,s)=>fonte(f,s,m)})
  const reservar=load(V).reservarKling4DaPorta0212
  for(const ocupadas of [9,10]){
    const rows=Array.from({length:ocupadas},(_,i)=>({name:'filme',id:'antigo'+i}))
    const db={from(){
      const q={insert(row){q.row=row;return q},select(){return q},eq(k,v){if(k==='id')q.id=v;return q},
        gte(){return q},lt(){return q},order(){return q},limit(n){return {data:rows.filter(r=>!r.devolvido).slice(0,n)}},
        async single(){
          if(rows.some(r=>r.id===q.row.id))return {error:{code:'23505'}}
          rows.push(q.row)
          return {data:{created_at:iso(inicio)}}
        },
        async maybeSingle(){return {data:rows.some(r=>r.id===q.id&&!r.devolvido)?{created_at:iso(inicio)}:null}},
        update(){return {eq(_,id){rows.find(r=>r.id===id).devolvido=true}}}
      };return q
    }}
    const vaga=()=>reservar(db,{userId,generationId,origem:'queda_do_gemini',unica:true})
    const r=await Promise.all([vaga(),vaga()])
    assert.equal(rows.length,ocupadas+1)
    assert.deepEqual(r.map(v=>v.ok),[ocupadas===9,ocupadas===9])
    if(ocupadas===9){
      // Outro filme grava a 11ª linha e a devolve. A segunda consulta deste filme não apaga a vaga já usada.
      const intrusa={name:'filme',id:'intrusa'};rows.push(intrusa)
      assert.equal((await vaga()).ok,false)
      intrusa.devolvido=true
      assert.equal(rows.filter(r=>!r.devolvido).length,10)
      const outro=await reservar(db,{userId,generationId:'33333333-3333-4333-8333-333333333333',origem:'queda_do_gemini',unica:true})
      assert.equal(outro.ok,false)
    }
  }
}
const AT='app/api/compose/active/route.ts',PI='components/ActiveRenderPill.tsx'
function tempo(m){
  const codigo=fonte(AT,ler(AT),m).split('    const tempoKling = ')[1].split('    const activeClaim =')[0]
  const diagnostico=Function('cinematicResult',ts.transpile('const tempoKling = '+codigo+'; return tempoKling',{target:ts.ScriptTarget.ES2022}))({data:[
    {session_id:'filme',metadata:{fal_models:[kling],response:{duration:15,aspect:'9:16'}}},
    {session_id:'outro',metadata:{fal_models:[gem],response:{duration:15,aspect:'9:16'}}},
    {session_id:'largo',metadata:{fal_models:[kling],response:{duration:15,aspect:'16:9'}}},
    {session_id:'longo',metadata:{fal_models:[kling],response:{duration:35,aspect:'9:16'}}}]})
  const motor=Function('data','return '+fonte(PI,ler(PI),m).split('? { motor: ')[1].split(' } : {}')[0])
  const linha=createOfflineLoader()('lib/create/filmeEmAndamento2812.ts').linhaDoFilme2812
  for(const id of ['filme','outro','largo','longo']){
    const faixa=linha({comecouEm:inicio,agora:inicio,segundos:15,motor:motor({quality:'cinematic_ai',...diagnostico(id)})})
    assert.ok(faixa.includes(id==='filme'?'5–10':'3–5'))
  }
}
async function falado(m){
  for(const msg of ['policy_violation','content_filter','nsfw']){
    const a=mundo(m,{msg,response:{fala_exigida_2412:{exigida:true}}})
    const b=mundo('base',{msg,response:{fala_exigida_2412:{exigida:true}}})
    for(const t of [75000,85000,95000]){await a.status(t);await b.status(t)}
    assert.deepEqual(a.posts,b.posts)
    const linhas=a.eventos.filter(e=>e.name===dois[0].name)
    assert.equal(linhas.length,2)
    for(const e of linhas)assert.equal(a.load(O).medirOnda3112([sinal(e.name,generationId,5000,e.metadata),queda],inicio),null)
  }
}
async function noite(m){
  // Dois exemplos compatíveis com os intervalos informados, sem supor os horários individuais reais.
  const primeiro=mundo(m,{rows:[]})
  await primeiro.status(70000);await primeiro.status(95000);await primeiro.status(155000)
  primeiro.estado.k='ok'
  assert.equal((await primeiro.status(328000)).url,'https://v3.fal.media/k.mp4')
  const rows=primeiro.eventos.filter(e=>e.name===queda.name||e.name===dois[0].name)
    .map(e=>sinal(e.name,'anterior',e.name===queda.name?25000:85000,{...e.metadata,filme:'anterior',tentativa:String(e.metadata.tentativa)})).reverse()
  assert.equal(rows.length,2)
  const velho=mundo('base'),novo=mundo(m,{rows})
  for(const a of [velho,novo]){
    await a.duas(80000)
    await a.duas(105000)
    if(a===velho)await a.duas(170000)
  }
  assert.deepEqual(velho.posts.map(p=>p.slice(0,2)),[['g2',105000],['k',170000]])
  assert.deepEqual(novo.posts,[['k',80000,wire.input]])
  assert.deepEqual(novo.ondas(),[{quantos:2,desde_ms:165000,poupou:'reenvio'}])
  assert.deepEqual(novo.rpc,['reserve_race'])
  await novo.duas(124999)
  assert.equal(novo.posts.length,1)
  await novo.duas(125000)
  assert.deepEqual(novo.posts[1],['g2',125000,entrada])
  assert.equal(novo.posts.length,2)
  await velho.status(215000)
  for(const [a,ms] of [[velho,390000],[novo,300000]]){
    a.estado.k='ok'
    assert.equal((await a.status(ms)).url,'https://v3.fal.media/k.mp4')
    assert.equal((await a.verificar()).falModels[0],kling)
  }
  assert.deepEqual(novo.rpc,['reserve_race','cancelled_omni'])
  const voltou=mundo(m)
  await voltou.status(75000);await voltou.status(120000)
  voltou.estado.g2='ok'
  assert.equal((await voltou.status(125000)).url,'https://v3.fal.media/g2.mp4')
  assert.equal((await voltou.verificar()).falModels[0],gem)
}
async function perdas(m){
  const {cabemPerdas3112}=mundo(m).load('lib/limiteCampanha3012.ts')
  const perda={session_id:'perda',metadata:{custo_perdido_usd:1.425}}
  for(const excede of [0,1]){
    const filmes=[{job_id:'perda',reserved_milliusd:2355},
      {job_id:'corrida',reserved_milliusd:2355,race_reserved:true},
      {job_id:'saldo',reserved_milliusd:60000-2355-3584+excede}]
    const db={from:t=>({select(){return this},eq(){return this},gte(){return this},gt(){return this},
      data:t==='events'?[perda]:filmes,count:t==='events'?1:3})}
    assert.equal(await cabemPerdas3112(db,'US','2026-12-31'),!excede)
  }
}
async function teto(m){
  for(const marker of [{porta_0212:'pago'},{porta_0212:'gratis_repetido'},{porta_0212:'casa'},{motor_2912:{primeiro:'g1',conta:true,porta:true}}]){
    const porta=mundo(m,{portaCheia:true,marker})
    await porta.duas(75000); await porta.duas(100000)
    assert.deepEqual(porta.posts,[['g2',100000,entrada]])
    assert.deepEqual(porta.ondas(),[])
    assert.equal(porta.dados().reservas,0)
    const livre=mundo(m,{marker})
    await livre.status(75000)
    assert.deepEqual(livre.posts,[['k',75000,wire.input]])
    assert.equal(livre.ondas().length,1)
  }
  const grupo=mundo(m,{grupoCheio:true})
  await grupo.status(75000);await grupo.status(120000)
  assert.deepEqual(grupo.rpc,['reserve_race','cancelled_omni'])
  assert.deepEqual(grupo.posts,[['k',75000,wire.input]])
  const a=mundo(m,{cheio:true})
  await a.duas(75000);await a.duas(120000)
  assert.deepEqual(a.posts,[['k',75000,wire.input]])
  assert.deepEqual(a.rpc,['reserve_race'])
  assert.equal((await a.verificar()).falModels[0],kling)
}
async function equivalencia(m) {
  const b=mundo('base'),a=mundo(m,{rows:m==='off'?dois:[]})
  for(const ms of [75000,99999,100000,165000,210000]){
    await a.status(ms);await b.status(ms)
    assert.equal(a.bytes(),b.bytes())
  }
  assert.equal(a.dados().leituras,m==='off'?0:1)
}

// Executar as fatias reais da escolha, da reserva e do marcador que entra na assinatura.
async function nascer(m,op={}) {
  const a=mundo(m,{rows:dois,...op}),rota=fonte(G,ler(G),m)
  function trecho(de,ate){
    const i=rota.indexOf(de),j=rota.indexOf(ate,i)
    assert.ok(i>=0&&j>i,de)
    return rota.slice(i,j)
  }
  const codigo=trecho('    const gemini2511: {','    if (kling4TrialCandidate && scenes.length === 3')+
    trecho('      kling4Trial = await orchestrateKling4Trial({','      if (gratis3012 && kling4Trial.reason')+
    trecho('    if (kling4Trial) {\n      const promptsDaReserva','      if (kling4Encaixe.r)')+
    '}\nreturn {kling4Trial,response}'
  const caminho=[]
  const deps={segundo0201:false,...a.load('lib/limiteCampanha3012.ts'),...a.load(O),...a.load('lib/cinematic/geminiNaEsteira2511.ts'),
    ...a.load('lib/kling4Trial.ts'),Date:a.clock,process:{env:{}},writeServerEvent:a.gravar,
    user:{id:userId,email:'teste@example.org'},generationId,cinematicAdmin:a.db,req:{headers:{}},paisDoRequest:()=>'BR',
    motorDoFilmeGratis2511:async()=>op.motor??null,geminiNaEsteiraLigado:()=>true,MOTOR_CAIU_2912:'public',
    duration:op.duration??15,desenhoInfantil:{ativo:!!op.desenho},estrelaAtiva:!!op.estrela,falaExigida2412:false,
    kling4Timing:{clipSeconds:15},kling4ApprovedStills:[],kling4Prompts:[],kling4PorSecao:x=>x,
    buildKling4TrialInput:()=>copia(wire),aplicarSujeitoNoKling4:async()=>{},kling4Posts:0,cheio:null,
    FILME_15S_SEM_H3_0212_VERSAO:'teste',porta0212:op.porta??null,retomadaSemH3_1012:!!op.retomada,casaExata0212:!!op.casa,
    aspectRequested:op.aspecto??'9:16',fatia16s0612:op.largo?{aspecto:'16:9'}:null,
    ...a.load('lib/cinematic/kling4Reserva16x9_0612.ts'),
    adaptarEntradaGemini16x9_0612:()=>({model:gem,entrada:{...entrada,aspect_ratio:'16:9'}}),
    validarReservaKling4_16x9_0612:x=>x,
    reservarKling4DaPorta0212:async()=>{caminho.push(['vaga']);return {ok:!op.portaCheia}},kling4Trial:null,response:{},
    papelVisual2411:false,classicScenePrompts:[],kling4Sujeito:{},kling4Fala:null,
    reserveKling4Trial:async(_,p)=>{caminho.push(['reserva',p]);return {allowed:!op.cheio,reason:'cap'}},
    submitKling4TrialVideo:async e=>{caminho.push(['kling',e]);return {requestId:'k',model:kling,submittedAt:iso(inicio)}},
    submitGeminiTrialVideo:async()=>{caminho.push(['omni']);return {requestId:'g1',model:gem,submittedAt:iso(inicio)}},
  }
  const fn=Function(...Object.keys(deps),ts.transpile('return (async()=>{'+codigo+'})()',{target:ts.ScriptTarget.ES2022}))
  const {kling4Trial:r,response}=await fn(...Object.values(deps))
  const assinatura=r.job&&a.conferirNascimento({...a.response,...response,scene_fal_inputs:[r.job.model===kling?wire.input:entrada],
    fal_request_ids:[r.job.requestId],fal_model:r.job.model,fal_models:[r.job.model]})
  return {caminho:caminho.map(x=>x[0]),bytes:JSON.stringify({r,response,caminho,assinatura}),motor:r.job?.model,ondas:a.ondas(),leituras:a.dados().leituras}
}
async function nascimento(m){
  const a=await nascer(m),b=await nascer('base',{motor:'kling4'})
  assert.equal(a.motor,kling)
  assert.equal(a.bytes,b.bytes)
  assert.deepEqual(a.ondas,[{quantos:2,desde_ms:70000,poupou:'nascimento'}])
  assert.equal(a.leituras,1)
  for(const op of [{rows:[queda]},{cheio:true},{estrela:true},{duration:35},{desenho:true},{motor:'gemini'}]){
    const r=await nascer(m,op)
    assert.equal(r.bytes,(await nascer('base',op)).bytes)
    assert.equal(r.leituras,op.rows?1:0)
    assert.deepEqual(r.ondas,[])
  }
  for(const op of [{porta:'pago'},{porta:'gratis_repetido'},{porta:'casa',casa:true},{retomada:true}]){
    const cheio=await nascer(m,{...op,portaCheia:true})
    assert.equal(cheio.motor,gem)
    assert.deepEqual(cheio.caminho,['vaga','omni'])
    assert.deepEqual(cheio.ondas,[])
    const livre=await nascer(m,op)
    assert.deepEqual(livre.caminho,['vaga','kling'])
    assert.equal(livre.ondas.length,1)
  }
  for(const casa of [true,false]){
    const op={largo:true,casa,porta:casa?'casa':'pago'}
    const r=await nascer(m,op)
    assert.equal(r.motor,gem)
    assert.equal(r.leituras,0)
    assert.equal(r.bytes,(await nascer('base',op)).bytes)
  }
  const largo=await nascer(m,{aspecto:'16:9',casa:true})
  assert.equal(largo.leituras,0)
  assert.equal(largo.motor,gem)
  const off=await nascer('off')
  assert.equal(off.bytes,(await nascer('base')).bytes)
  assert.equal(off.motor,gem)
  assert.equal(off.leituras,0)
}

regras()
await negativos()
await falado()
await vagas()
cenaHttp()
tempo()
await noite()
await teto()
await perdas()
await equivalencia()
await equivalencia('off')
await nascimento()
console.log('Noite simulada. Primeiro 328 s. Segundo 390 → 300 s, Kling 170 → 80 s.')
const mutantes=[
  [cenaHttp,ABA,"durableClaim.response?.aspect === '16:9' ? undefined","false ? undefined"],
  [cenaHttp,ABA,'f.http >= 500','f.http >= 400'],
  [cenaHttp,ABA,'!/policy|safety|filter','!/ignorar|safety|filter'],
  [vagas,V,'i.unica ? idDoSeloDoFilme15s0212','false ? idDoSeloDoFilme15s0212'],
  [vagas,V,'if (!jaExistia) try','try'],
  [tempo,PI,"data.slow === true ? 'kling4' : data.quality","data.quality"],
  [tempo,AT,"f.session_id === sessao","true"],
  [tempo,AT,"meta.response.aspect !== '9:16'","false"],
  [tempo,AT,"meta?.response?.duration !== 15","false"],
  [regras,O,'falhas.size >= 2','falhas.size >= 1'],
  [regras,O,'falhas.set(id, t)','falhas.set(id+t, t)'],
  [regras,O,'15 * 60_000','16 * 60_000'],
  [regras,O,'15 * 60_000','14 * 60_000'],
  [regras,O,'recente <= JANELA','recente < JANELA'],
  [regras,O,'anterior = Infinity','anterior = agora'],
  [regras,O,'t > anterior','false'],
  [regras,O,'t > agora + 60_000','false'],
  [regras,O,'Math.max(0, agora - desde)','agora - desde'],
  [regras,O,"s.superficie !== 'film' || s.engine !== 'omni'","s.superficie !== 'film' || (s.engine && s.engine !== 'omni')"],
  [regras,O,'s.http < 500','s.http < 400'],
  [regras,O,'s.http > 599','false'],
  [regras,O,'!Number.isInteger(s.http)','false'],
  [regras,O,'3 * 60 * 60_000','2 * 60 * 60_000'],
  [regras,O,"s.vencedor !== 'kling4'",'false'],
  [regras,O,"s.engine === 'omni'",'true'],
  [regras,O,"&& !s.veredito","&& false"],
  [regras,O,"s.entregue === 'true'",'false'],
  [regras,O,"s.fase !== 'observada'",'false'],
  [regras,O,"s.classe !== 'retentavel'",'false'],
  [regras,O,'!ehModeloGeminiDoGratis(String(s.model))','false'],
  [regras,O,"s.motivo !== 'api_fora'",'false'],
  [regras,O,"s.tentativa === '3'",'false'],
  [regras,O,'if (!falhaOmni3112(s.erro)) continue',''],
  [regras,O,'if (atual)','if (false)'],
  [regras,E,"'onda_do_motor_3112'","'cliente'"],
  [negativos,O,'1_500','1_501'],
  [negativos,O,'controle.abort()',''],
  [negativos,A,'(falhouEm ?? agora())','agora()'],
  [negativos,O,'r.error ||',''],
  [negativos,O,'r.count !== r.data.length','false'],
  [negativos,A,'!marker.fala_2511','true'],
  [negativos,A,'claim.response?.estrela_sobretaxa_cr == null','true'],
  [falado,A,'falado && erro && (motor?.falhaFala?.semSinal','false && erro && (motor?.falhaFala?.semSinal'],
  [falado,A,'...(semSinal ? { semSinal: true } : {})',''],
  [noite,A,'!onda && motor','motor'],
  [noite,A,"(onda || motor.reenvio === 'aceito')","motor.reenvio === 'aceito'"],
  [noite,A,"poupou: 'reenvio'","poupou: 'reenvio', texto: original.prompt"],
  [noite,C,".eq('metadata->>authority', args.previous.authority)",""],
  [teto,A,"if (onda && porta && !await reservarPorta(true))","if (false)"],
  [nascimento,G,'if (!envio0212.vagaOnda3112) return false',''],
  [nascimento,G,'if (!envio0212.vagaOnda3112) {','if (true) {'],
  [nascimento,G,'g16x9.entrada.prompt = comAcaoInteira2412','if (reservaK416x9_0612 && await nascerNoKling()) return null; g16x9.entrada.prompt = comAcaoInteira2412'],
  [nascimento,G,"aspectRequested !== '16:9'","true"],
  [negativos,A,"claim.response?.aspect !== '16:9'","true"],
  [negativos,A,"String(original?.aspect_ratio) !== '16:9'","true"],
  [negativos,O,'metadata->>superficie.eq.film','metadata->>superficie.eq.clip'],
  [negativos,O,'metadata->>fase.eq.observada','metadata->>fase.eq.outra'],
  [teto,'lib/limiteCampanha3012.ts','soma + (f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd))','soma + (f.settled_milliusd ?? f.reserved_milliusd)'],
  [perdas,'lib/limiteCampanha3012.ts','f.released_at || entregue ? 0 : f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd)','f.released_at || entregue ? 0 : f.settled_milliusd ?? f.reserved_milliusd'],
  [teto,A,"segunda && await acertarTeto2912(args, 'reserve_race')","segunda"],
  [nascimento,G,'disputa2912 && !motor2511','false && !motor2511'],
  [nascimento,G,'!estrelaAtiva && !falaExigida2412','!falaExigida2412'],
  [nascimento,G,'lerOnda3112(cinematicAdmin, Date.now())','lerOnda3112(cinematicAdmin, Date.now(), generationId)'],
]
for(const [prova,...m] of mutantes){
  assert.equal(ler(m[0]).split(m[1]).length,2,'alvo único '+m[1])
  try {await assert.rejects(async()=>prova(m),e=>e.code==='ERR_ASSERTION','sobreviveu '+m[1])}
  catch(e){console.error('Mutante sem prova',m[1],e.message);process.exitCode=1}
}
if(!process.exitCode)console.log('PASS ONDA-DO-MOTOR-3112',mutantes.length,'mutantes mortos')
