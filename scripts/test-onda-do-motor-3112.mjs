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
const cena=sinal('cinematic_scene_retry','c',70000,{classe:'retentavel',fase:'observada',model:gem})
const corrida=sinal('corrida_dos_motores_2912','b',20000,{vencedor:'omni'})
const pronto=sinal('content_safety_video_checked',null,20000,{superficie:'film',engine:'omni',veredito:'limpo'})
const dois=[reenvio('a'),cena]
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
      if(t!=='events')erros.push(t)
      const filtros=[]
      let patch
      const q={
        select(col,opts){if(opts){leituras++;if(opts.count!=='exact'||col.includes('prompt'))erros.push(col)}return q},
        eq(k,v){filtros.push([k,v]);return q},update(p){patch=p;return q},
        async maybeSingle(){
          await Promise.resolve()
          if(!filtros.every(([k,v])=>(k==='metadata->>authority'?row.metadata.authority:row[k])===v))return {data:null}
          if(patch)row=copia({...row,...patch})
          return {data:copia(row)}
        },
        in(k,v){q.nomes=v;return q},gte(k,v){q.desde=Date.parse(v);return q},
        order(k,v){if(k!=='created_at'||v.ascending)erros.push(k);return q},limit(n){q.n=n;return q},
        abortSignal(signal){
          if(q.desde!==tempo-720000||q.n!==100)erros.push('janela')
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
  assert.equal(medir([reenvio('a',780000)]),null)
  assert.equal(medir([reenvio('a',720001)]),null)
  assert.deepEqual(medir([reenvio('a',720000)]),{quantos:2,desde_ms:720000})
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
  for(const n of [evento,queda.name,cena.name,pronto.name,corrida.name,dois[0].name,'content_safety_video_unverified'])assert.ok(sink.includes("'"+n+"'"))
}

async function negativos(m) {
  for(const op of [{lento:true},{erro:{message:'falhou'}},{excecao:true},{incompleta:true},{rows:Array(101).fill(queda)},
    {rows:[]},{rows:[reenvio(generationId)]},{rows:[pronto,queda]},{rows:[reenvio('a',780000)]}]){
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
    {response:{estrela_sobretaxa_cr:1}},{response:{duration:35}}]){
    const a=mundo(m,op),b=mundo('base',op)
    await a.status(75000);await b.status(75000)
    assert.equal(a.dados().leituras,0)
    assert.equal(a.bytes(),b.bytes())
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
async function teto(m){
  const porta=mundo(m,{portaCheia:true,marker:{porta_0212:'assinante'}})
  await porta.duas(75000)
  assert.deepEqual(porta.posts,[])
  assert.equal(porta.dados().reservas,1)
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
  const deps={...a.load(O),...a.load('lib/cinematic/geminiNaEsteira2511.ts'),
    ...a.load('lib/kling4Trial.ts'),Date:a.clock,process:{env:{}},writeServerEvent:a.gravar,
    user:{id:userId,email:'teste@example.org'},generationId,cinematicAdmin:a.db,req:{headers:{}},paisDoRequest:()=>'BR',
    motorDoFilmeGratis2511:async()=>op.motor??null,geminiNaEsteiraLigado:()=>true,MOTOR_CAIU_2912:'public',
    duration:op.duration??15,desenhoInfantil:{ativo:!!op.desenho},estrelaAtiva:!!op.estrela,falaExigida2412:false,
    kling4Timing:{clipSeconds:15},kling4ApprovedStills:[],kling4Prompts:[],kling4PorSecao:x=>x,
    buildKling4TrialInput:()=>copia(wire),aplicarSujeitoNoKling4:async()=>{},kling4Posts:0,cheio:null,
    porta0212:null,retomadaSemH3_1012:false,casaExata0212:false,fatia16s0612:null,kling4Trial:null,response:{},
    papelVisual2411:false,classicScenePrompts:[],kling4Sujeito:{},kling4Fala:null,
    reserveKling4Trial:async(_,p)=>{caminho.push(['reserva',p]);return {allowed:!op.cheio,reason:'cap'}},
    submitKling4TrialVideo:async e=>{caminho.push(['kling',e]);return {requestId:'k',model:kling,submittedAt:iso(inicio)}},
    submitGeminiTrialVideo:async()=>{caminho.push(['omni']);return {requestId:'g1',model:gem,submittedAt:iso(inicio)}},
  }
  const fn=Function(...Object.keys(deps),ts.transpile('return (async()=>{'+codigo+'})()',{target:ts.ScriptTarget.ES2022}))
  const {kling4Trial:r,response}=await fn(...Object.values(deps))
  const assinatura=r.job&&a.conferirNascimento({...a.response,...response,scene_fal_inputs:[r.job.model===kling?wire.input:entrada],
    fal_request_ids:[r.job.requestId],fal_model:r.job.model,fal_models:[r.job.model]})
  return {bytes:JSON.stringify({r,response,caminho,assinatura}),motor:r.job?.model,ondas:a.ondas(),leituras:a.dados().leituras}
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
  const off=await nascer('off')
  assert.equal(off.bytes,(await nascer('base')).bytes)
  assert.equal(off.motor,gem)
  assert.equal(off.leituras,0)
}

regras()
await negativos()
await noite()
await teto()
await equivalencia()
await equivalencia('off')
await nascimento()
console.log('Noite simulada. Primeiro 328 s. Segundo 390 → 300 s, Kling 170 → 80 s.')
const mutantes=[
  [regras,O,'falhas.size >= 2','falhas.size >= 1'],
  [regras,O,'falhas.set(id, t)','falhas.set(id+t, t)'],
  [regras,O,'12 * 60_000','13 * 60_000'],
  [regras,O,'t > JANELA','t >= JANELA'],
  [regras,O,"s.vencedor !== 'kling4'",'false'],
  [regras,O,"s.engine !== 'omni'",'true'],
  [regras,O,"&& !s.veredito","&& false"],
  [regras,O,"s.entregue === 'true'",'false'],
  [regras,O,"s.fase !== 'observada'",'false'],
  [regras,O,"s.classe !== 'retentavel'",'false'],
  [regras,O,'!ehModeloGeminiDoGratis(s.model)','false'],
  [regras,O,"s.motivo !== 'api_fora'",'false'],
  [regras,O,"s.tentativa === '3'",'false'],
  [regras,O,'!falhaOmni3112(s.erro)','false'],
  [regras,O,'if (atual)','if (false)'],
  [regras,E,"'onda_do_motor_3112'","'cliente'"],
  [negativos,O,'1_500','1_501'],
  [negativos,O,'controle.abort()',''],
  [negativos,A,'(falhouEm ?? agora())','agora()'],
  [negativos,O,'r.error ||',''],
  [negativos,O,'r.count !== r.data.length','false'],
  [negativos,A,'!marker.fala_2511','true'],
  [negativos,A,'claim.response?.estrela_sobretaxa_cr == null','true'],
  [noite,A,'!onda && motor','motor'],
  [noite,A,"(onda || motor.reenvio === 'aceito')","motor.reenvio === 'aceito'"],
  [noite,A,"poupou: 'reenvio'","poupou: 'reenvio', texto: original.prompt"],
  [noite,C,".eq('metadata->>authority', args.previous.authority)",""],
  [teto,A,"if ((typeof marker.porta_0212 === 'string' || motor?.porta)","if (false"],
  [teto,A,"segunda && await acertarTeto2912(args, 'reserve_race')","segunda"],
  [nascimento,G,'disputa2912 && !motor2511','false && !motor2511'],
  [nascimento,G,'!estrelaAtiva && !falaExigida2412','!falaExigida2412'],
  [nascimento,G,'lerOnda3112(cinematicAdmin, Date.now())','lerOnda3112(cinematicAdmin, Date.now(), generationId)'],
]
for(const [prova,...m] of mutantes){
  assert.equal(ler(m[0]).split(m[1]).length,2,'alvo único '+m[1])
  await assert.rejects(async()=>prova(m),e=>e.code==='ERR_ASSERTION','sobreviveu '+m[1])
}
console.log('PASS ONDA-DO-MOTOR-3112',mutantes.length,'mutantes mortos')
