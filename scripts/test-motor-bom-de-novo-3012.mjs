// Só dados inventados. GET, vigia, transições assinadas e adaptadores reais, sem I/O externo.
import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'
import assert from 'node:assert/strict'
import ts from 'typescript'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts', M = 'lib/cinematic/motorCaiu2912.ts'
const C = 'lib/cinematic/claim.ts', S = 'lib/kling4TrialAsyncStatus.ts'
const base = '82920e47727bc452abb8ca6dcff34d9e6cb54cf1'
const main = new Map([A,M].map(f => [f, execFileSync('git', ['show', base + ':' + f], { encoding:'utf8' })]))
const anterior = new Map([A,M].map(f => [f, execFileSync('git', ['show', '16c3b8722:'+f], { encoding:'utf8' })]))
const ler = f => readFileSync(f, 'utf8').replaceAll('\r\n','\n')
const copia = x => JSON.parse(JSON.stringify(x))
const t0 = Date.parse('2026-12-30T12:00:00Z'), iso = new Date(t0).toISOString()
const userId = '00000000-0000-4000-8000-000000000001', generationId = '00000000-0000-4000-8000-000000000002'
const secret = 'offline', gem = 'google/gemini-omni-flash/v1.2/text-to-video', kling = 'kling/v4/text-to-video'
const url = id => 'https://v3.fal.media/' + id + '.mp4'
const entrada = { duration:15, prompt:'Um barquinho de papel azul gira na fonte.', resolution:'720p', aspect_ratio:'9:16' }
const cron = ler('app/api/cron/finish-stranded-renders/route.ts')
// Executar a decisão do cron até a saída por pending, antes de qualquer coleta/estorno.
const trecho = cron.slice(cron.indexOf('    const trialEngine = kling4TrialEngineFromClaim(md.response'), cron.indexOf('    const requestIds = paidAdvance?.claim'))
const resgate = new Function('deps', ts.transpile(`return (async () => {
  const { admin, secret, userId, genId, md, comAviso, loadVerifiedCinematicClaim, advanceKling4TrialStatus, kling4TrialEngineFromClaim } = deps
  const results = [], gen8 = genId.slice(0,8)
  let trialAdvance
  do { ${trecho} } while(false)
  return results[0]?.outcome ?? trialAdvance?.kind
})()`, {target:ts.ScriptTarget.ES2022}))

function mundo({modo='public', mutante, fala, porta, dia={total:0}, semRpc=false, filme=2}={}) {
  const {ordem,mock}=tetoFolgado0201()
  const generationId='00000000-0000-4000-8000-'+String(filme).padStart(12,'0')
  let tempo = t0, row, valor = 2355, fechado = false, entregas = 0, reservas = 0, omnis = 1
  dia.total += valor
  assert.ok(dia.total <= 60000)
  const estado = { g1:504, g2:504, g3:'rodando', k:'rodando' }
  const eventos = [], posts = [], cancelados = [], movimentos = [], indevidos = [], lidos = []
  const db = {
    from(tabela) {
      if (tabela !== 'events') indevidos.push(tabela)
      let patch
      const filtros = []
      const q = {
        select:()=>q, eq(k,v){ filtros.push([k,v]); return q }, update(p){ patch=p; return q },
        async maybeSingle() {
          await Promise.resolve()
          if (!patch && estado.semLeitura && estado.tentativas>=2) return {error:{message:'sem leitura'}}
          if (!filtros.every(([k,v]) => (k==='metadata->>authority' ? row.metadata.authority : row[k]) === v)) return { data:null }
          if (patch) {
            if (estado.semGravacao && patch.metadata.response.kling4_trial.motor_2912.kling==='k') {
              estado.tentativas=(estado.tentativas??0)+1
              if (estado.confirmacaoPerdida) row=copia({...row,...patch})
              if (estado.tentativas<=estado.semGravacao) return {error:{message:'sem confirmação'}}
            }
            if (patch.metadata.response.kling4_trial.motor_2912.reenvio==='enviando') tempo+=estado.latenciaClaim??0
            if (!row.metadata.authorized_completed_urls.some(Boolean) && patch.metadata.authorized_completed_urls.some(Boolean)) entregas++
            row = copia({...row,...patch})
          }
          return { data:copia(row) }
        },
      }
      return q
    },
    async rpc(name,p) {
      if (name!=='settle_kling4_trial' || p.p_job_id!==generationId || p.p_user_id!==userId) indevidos.push(name)
      const op=p.p_result
      movimentos.push(op)
      if (semRpc) throw Error('sem confirmação')
      if (fechado || (op==='reserve_race' && valor!==2355)) return {data:{code:'unchanged'}}
      if (op!=='reserve_race' && (['omni','kling4'].includes(op) !== (valor===2355))) indevidos.push(op)
      const novo={reserve_race:3584, both:3584, kling4:2355, omni:1229, cancelled_omni:2355, cancelled_kling4:1229}[op]
      if (dia.total-valor+novo>60000) return {data:{code:'cap'}}
      dia.total += novo-valor
      valor=novo
      fechado=op!=='reserve_race'
      return {data:{code:'ok'}}
    },
  }
  const resposta=(status,body)=>({status,ok:status===200,json:async()=>body})
  const fetch=async (u,op={})=>{
    if (op.method==='POST') {
      const id=u.endsWith(gem)? 'g'+(++omnis) : 'k'
      posts.push([id,tempo-t0,valor,JSON.parse(op.body)])
      ordem.push(id)
      if (id==='k') tempo += estado.latenciaK ?? 0
      if (id==='g3' && estado.bloquear) await estado.bloquear()
      if (estado.incerto===id) throw Error('recibo perdido')
      return resposta(estado.recusa===id?422:200,{request_id:id})
    }
    const id=u.split('/requests/')[1].split('/')[0]
    if (op.method==='PUT') { cancelados.push(id); return resposta(estado.cancelarFalha?500:200,{}) }
    lidos.push(id)
    const st=estado[id]
    if (st==='rede') throw Error('sem rede')
    if (st==='falhou') return resposta(200,{request_id:id,status:'FAILED'})
    if (st==='travado') return new Promise(()=>{})
    if (st==='api') return resposta(504,{})
    if (u.endsWith('/status')) return resposta(200,{ request_id:id, status:st==='fila'?'IN_QUEUE':st==='rodando'?'IN_PROGRESS':'COMPLETED' })
    if (st==='pronto') return resposta(200,{video:{url:url(id)}})
    return resposta(st,{detail:[{type:st===422?'content_policy':'downstream_service_unavailable',msg:estado.msg??'Downstream service unavailable'}]})
  }
  const load=createOfflineLoader({
    env:{FAL_KEY:'offline',SUPABASE_SERVICE_ROLE_KEY:secret,NEXT_PUBLIC_SUPABASE_URL:'https://offline.invalid'},
    globals:{fetch,AbortSignal,clearTimeout,Date:class extends Date{static now(){return tempo}},
      setTimeout(fn,ms){
        if(estado.g3!=='travado') return setTimeout(fn,ms)
        return setTimeout(()=>{tempo+=ms;fn()},0)
      }},
    source(f,s){
      if (f===C) return s+'\nexport const teste={withSignature,metadataForClaim}'
      if (modo==='main' && main.has(f)) return main.get(f)
      if (modo==='anterior' && anterior.has(f)) return anterior.get(f)
      if (f===M) s=s.replace(/(const MOTOR_BOM_DE_NOVO_3012: 'public' \| 'off' = )'\w+'/, "$1'"+modo+"'")
      if (mutante && f===mutante[0]) s=s.replace(mutante[1],mutante[2])
      return s
    },
    mocks:{
      '@/lib/limiteCampanha3012':mock,
      'node:crypto':{...crypto,randomUUID:()=>generationId},
      'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status??200})}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:userId}}})}})},
      '@supabase/supabase-js':{createClient:()=>db}, '@fal-ai/client':{fal:{}},
      '@/lib/serverEvents':{writeServerEvent:async e=>{eventos.push(copia(e));return true}},
      '@/lib/credits/refund':{refundRenderCredits:()=>indevidos.push('refund')},
      '@/lib/falAlert':{},'@/lib/kling4PaidAsyncStatus':{kling4PaidMarker:()=>null},
      '@/lib/cinematic/falaPerdida2412':{filmeParadoSemFala2412:()=>false},
      '@/lib/cinematic/sceneRecovery':{sceneRetryPollIdsMatch:()=>false},'@/lib/cinematic/sceneFailureFinalizer':{},
      '@/lib/kling4TrialFallback':{ensureKling4TrialFallback:async ({claim})=>{reservas++;return {ok:true,pending:true,claim}}},
      '@/lib/cinematic/filme15sSemH30212Server':{reservarKling4DaPorta0212:async()=>({ok:true})},
    },
  })
  const c=load(C)
  const marker={version:'kling4_trial_2810',engine_used:'kling4',motor_do_clipe:'gemini_omni_flash',cost_usd:2.355,country:'BR',
    original_request_id:'g1',submitted_at:iso,kling4_reserva:{model:kling,input:entrada},motor_2912:{primeiro:'g1',conta:true,...porta}}
  if (porta?.assinante) marker.porta_0212='assinante'
  const response={generationId,quality:'cinematic_ai',duration:15,aspect:'9:16',fal_request_ids:['g1'],fal_model:gem,fal_models:[gem],
    scene_fal_inputs:[entrada],terminal_failed_jobs:[],kling4_trial:marker,...(fala?{fala_exigida_2412:{exigida:true}}:{})}
  const claim=c.teste.withSignature(secret,{id:c.cinematicClaimId(userId,generationId),userId,generationId,status:'settled',fingerprint:'a'.repeat(64),
    creditCost:1,quality:'cinematic_ai',engine:'seedance',falRequestIds:['g1'],falModels:[gem],authorizedCompletedUrls:[null],
    response,responseHash:c.cinematicValueHash(response),resolutionReason:'provider_submitted_and_debited',resolutionReference:'',
    startedAt:iso,completedAt:iso,resolvedAt:iso})
  row={id:claim.id,name:c.CINEMATIC_CLAIM_EVENT,user_id:userId,path:c.CINEMATIC_CLAIM_PATH,session_id:generationId,metadata:c.teste.metadataForClaim(claim),created_at:iso}
  const args={db,secret,userId,generationId}
  const {GET}=load('app/api/cinematic-clip-status/route.ts')
  const status=async (ms,id='g1')=>{
    tempo=t0+ms
    const r=await GET({nextUrl:new URL('https://offline.invalid/?generationId='+generationId+'&ids='+encodeURIComponent(JSON.stringify([id])))})
    assert.equal(r.status,200,JSON.stringify(r.body))
    return r.body
  }
  const avancar=async ms=>{
    tempo=t0+ms
    const lido=await c.loadVerifiedCinematicClaim(args)
    assert.ok(lido.ok && lido.claim)
    return load(S).advanceKling4TrialStatus({...args,claim:lido.claim})
  }
  const cronEm=async ms=>{
    tempo=t0+ms
    return resgate({comAviso:load('@/lib/cinematic/aviso3112').noDespacho3112,admin:db,secret,userId,genId:generationId,md:row.metadata,...c,...load(S),
      kling4TrialEngineFromClaim:load('lib/kling4TrialClaim.ts').kling4TrialEngineFromClaim})
  }
  const vigia=()=>load('lib/cinematic/vigiaMotor2912.ts').vigiaMotor2912(args,t0,async ms=>{
    tempo+=ms
    if(tempo>=t0+145000)estado.g3='pronto'
  })
  function conferir(){
    assert.deepEqual(indevidos,[])
    assert.equal(row.metadata.credit_cost,1)
    assert.equal(row.metadata.status,'settled')
    assert.equal(row.metadata.resolution_reason,'provider_submitted_and_debited')
    assert.ok(entregas<=1)
    return {row,posts,eventos,movimentos,cancelados,entregas,valor,reservas,lidos,ms:tempo-t0}
  }
  return {ordem,estado,posts,eventos,movimentos,cancelados,status,avancar,cronEm,vigia,conferir,
    desligar:()=>{load(M).MOTOR_BOM_DE_NOVO_3012='off'},
    dois:ms=>Promise.all([avancar(ms),avancar(ms)]),
    juntos:ms=>Promise.all([status(ms),status(ms),avancar(ms)])}
}

async function varredura(ms) {
  let limite
  const q={select:()=>q,eq:()=>q,is:()=>q,like:()=>q,lt(k,v){assert.equal(k,'created_at');limite=Date.parse(v);return q},
    order:()=>q,limit:async()=>({data:[]})}
  const load=createOfflineLoader({
    env:{NEXT_PUBLIC_SUPABASE_URL:'https://offline.invalid',SUPABASE_SERVICE_ROLE_KEY:secret},
    globals:{Date:class extends Date{static now(){return t0+ms}}},
    mocks:{'@supabase/supabase-js':{createClient:()=>({from:t=>{assert.equal(t,'credit_debits');return q}})},
      '@/lib/composeClaim':{},'@/lib/avatar/reservation':{},'@/lib/reverseTrial':{},'@/lib/credits/diferencaDevolvida2412':{}},
  })
  const r=await load('lib/credits/refund.ts').sweepAbandonedCinematicDebits()
  assert.equal(limite,t0+ms-100*60_000)
  assert.ok(limite<t0)
  assert.equal(r.refunded,0)
}

const pendente='kling4_trial_pending'
async function abrir(a) {
  await a.juntos(30000)
  assert.equal(a.posts.length,0)
  assert.equal(await a.cronEm(54999),pendente)
  assert.equal(a.posts.length,0)
  await a.juntos(55000)
  assert.deepEqual(a.posts,[['g2',55000,2355,entrada]])
  await a.juntos(85000)
  assert.deepEqual(a.posts[1],['k',85000,2355,entrada])
}
async function corrida(mutante) {
  const a=mundo({mutante})
  a.estado.latenciaK=2000
  await abrir(a)
  assert.equal(await a.cronEm(131999),pendente)
  assert.equal(a.posts.length,2)
  await a.juntos(132000)
  assert.deepEqual(a.posts.slice(2),[['g3',132000,3584,entrada]])
  assert.deepEqual(a.ordem,['reenvio','g2','kling','k','reenvio','g3'],'enviou sem reservar')
  assert.equal((await a.status(133000,'g2')).pending,true)
  assert.equal(await a.cronEm(134000),pendente)
  a.estado.g3='pronto'
  a.estado.k='fila'
  await a.juntos(157000)
  a.estado.k='pronto'
  for (const id of ['g1','g2']) assert.equal((await a.status(158000,id)).clips[0].url,url('g3'))
  assert.equal((await a.avancar(160000)).url,url('g3'))
  const {valor,entregas,reservas}=a.conferir()
  assert.deepEqual([valor,entregas,reservas],[1229,1,0])
  assert.deepEqual(a.movimentos,['reserve_race','cancelled_kling4'])
  assert.deepEqual(a.cancelados,['g1','k'])
  assert.equal(a.posts.length,3)
  const envios=a.eventos.filter(e=>e.name==='gemini_esteira_reenvio_2912').map(e=>e.metadata)
  assert.deepEqual(envios,[{generation_id:generationId,tentativa:2,esperou_ms:25000,erro:'http_504',segundos:55},
    {generation_id:generationId,tentativa:3,esperou_ms:45000}])
  assert.deepEqual(a.eventos.filter(e=>e.name==='corrida_dos_motores_2912').map(e=>e.metadata),
    [{generation_id:generationId,por:'segunda_chance',vencedor:'omni',segundos:157,cancelado:true}])
}
async function limite(mutante) {
  const a=mundo({mutante})
  await a.avancar(95000)
  await a.avancar(120000)
  assert.equal(a.posts[0]?.[0],'g2')
  const b=mundo({mutante})
  await b.avancar(95000)
  await b.avancar(120001)
  assert.deepEqual(b.posts.map(p=>p[0]),['k'])
  const c=mundo({mutante})
  await c.avancar(95001)
  assert.equal(c.posts[0]?.[0],'k')
  const d=mundo({mutante})
  d.estado.latenciaClaim=1
  await d.avancar(95000)
  await d.avancar(120000)
  assert.deepEqual(d.posts.map(p=>p[0]),['k'])
  assert.deepEqual(d.movimentos,[])
}
async function recusas(mutante) {
  const b=mundo({mutante})
  b.estado.recusa='g2'
  await b.avancar(30000)
  await b.avancar(55000)
  await b.avancar(100000)
  assert.deepEqual(b.posts.map(p=>p[0]),['g2','k'])
  assert.deepEqual(b.movimentos,[])
  for (const id of ['g1','g2']) for (const erro of [400,422,'moderation','content_filter','HTTP 403',
    'prohibited explicit content','sensitive content','inappropriate content','flagged by']) {
    const a=mundo({mutante})
    if (id==='g2') { await a.avancar(30000); await a.avancar(55000) }
    if (typeof erro==='number') a.estado[id]=erro
    else a.estado.msg=erro
    await a.avancar(85000)
    await a.avancar(140000)
    assert.deepEqual(a.posts.map(p=>p[0]),id==='g1'?['k']:['g2','k'])
    assert.deepEqual(a.movimentos,[])
  }
}
async function teto(mutante) {
  for (const op of [{dia:{total:56417}},{semRpc:true},{porta:{porta:true}},{porta:{conta:false}}]) {
    const a=mundo({mutante,...op})
    await abrir(a)
    await a.avancar(130000)
    a.estado.k='pronto'
    assert.equal((await a.avancar(131000)).url,url('k'))
    assert.equal(a.posts.length,2)
    assert.deepEqual(a.movimentos,op.porta?[]:['reserve_race','kling4'])
    assert.equal(a.conferir().valor,2355)
  }
}
async function klingGanha(mutante) {
  for (const [estado,custo] of [[{},3584],[{incerto:'g3'},3584],[{recusa:'g3'},2355],
    [{g3:'fila'},2355],[{g3:'fila',cancelarFalha:true},3584],[{g3:504},2355]]) {
    const a=mundo({mutante})
    Object.assign(a.estado,estado)
    await abrir(a)
    await a.avancar(130000)
    await a.juntos(151000)
    a.estado.k='pronto'
    await a.juntos(180000)
    assert.equal((await a.status(182000,'g2')).clips[0].url,url('k'))
    assert.equal((await a.status(183000,'g1')).clips[0].url,url('k'))
    assert.equal(a.posts.length,3)
    assert.equal(a.conferir().valor,custo,JSON.stringify(estado))
    assert.equal(a.conferir().entregas,1)
    assert.equal(a.movimentos.length,2)
  }
}
async function prazo(mutante) {
  for(const [k,prazo] of [['fila',480000],['rodando',720000]]) {
    const a=mundo({mutante}), antes=mundo({modo:'main'})
    await antes.avancar(30000)
    await antes.avancar(60000)
    await abrir(a)
    for(const b of [a,antes]) {
      const inicio=b.posts[1][1]
      b.estado.k=k
      await b.avancar(inicio+45000)
      // O pedido inteiro fecha em doze minutos, contados do primeiro envio.
      const fim=b===a&&k==='rodando'?Math.min(inicio+prazo,720000):inicio+prazo
      await b.avancar(fim-1)
      assert.equal(b.conferir().reservas,0)
      await b.avancar(fim)
      assert.equal(b.conferir().reservas,1)
    }
    assert.equal(a.posts[1][1]-antes.posts[1][1],25000)
    const lento=mundo({mutante})
    await abrir(lento)
    await lento.avancar(130000)
    Object.assign(lento.estado,{k,g3:'travado'})
    await lento.avancar(85000+prazo)
    assert.equal(lento.conferir().reservas,1)
    assert.ok(lento.conferir().ms-(60000+prazo)<=30000)
    assert.equal(lento.conferir().valor,3584)
  }
}
// FALA-REENVIO-ACHA-3112: o reenvio da fala guarda os pedidos trocados. Sem essa lista, o recibo é o de antes, byte a byte.
const SEM_ANTERIORES=[A,', anteriores: [...(base.anteriores ?? []), gid].slice(-6)','']
assert.equal(ler(A).split(SEM_ANTERIORES[1]).length,2)
async function bytes(modo,fala,st,porta) {
  const a=mundo({modo,fala,porta,mutante:fala&&modo==='public'?SEM_ANTERIORES:undefined})
  a.estado.g1=st
  const chamadas=[]
  for(const ms of [30000,55000,85000,130000,150000,180000]) {
    if(ms===180000) a.estado.g1=a.estado.g2=a.estado.k='pronto'
    chamadas.push(await a.avancar(ms))
    if(!fala) chamadas.push(await a.status(ms))
  }
  return JSON.stringify([chamadas,a.conferir()])
}
for (const st of [504,503,422,'pronto','api','rodando','fila']) {
  assert.equal(await bytes('off',false,st),await bytes('main',false,st))
  assert.equal(await bytes('public',true,st),await bytes('main',true,st))
  for(const porta of [{porta:true},{assinante:true}]) {
    assert.equal(await bytes('public',false,st,porta),await bytes('anterior',false,st,porta))
  }
}
console.log('off e fala: 14 comparações byte a byte contra',base)
console.log('pago: 14 comparações byte a byte contra 16c3b8722')
for(const prova of [corrida,limite,recusas,teto,klingGanha,prazo]) await prova()
for(const ms of [54000,129999,157000,840000]) await varredura(ms)
{
  const a=mundo()
  a.estado.g1=503
  await a.avancar(30000)
  await a.avancar(58000)
  assert.equal(a.eventos.find(e=>e.name==='gemini_esteira_reenvio_2912').metadata.esperou_ms,28000)
  a.estado.g2='pronto'
  await a.juntos(80000)
  assert.deepEqual(a.movimentos,['omni'])
  assert.equal(a.conferir().entregas,1)
  assert.equal(a.posts.length,1)
}
{
  const a=mundo()
  a.estado.g1='api'
  await a.avancar(30000)
  await a.avancar(55000)
  assert.equal(a.posts.length,0)
  assert.deepEqual(a.movimentos,[])
}
{
  const a=mundo()
  await a.vigia()
  assert.equal((await a.status(220000,'g1')).clips[0].url,url('g3'))
  assert.equal(a.conferir().entregas,1)
}
{
  const a=mundo()
  await abrir(a)
  a.estado.k='pronto'
  await a.juntos(129999)
  assert.equal(a.posts.length,2)
  assert.deepEqual(a.movimentos,['reserve_race','cancelled_omni'])
  assert.equal(a.conferir().valor,2355)
}
{
  // O Kling pode terminar enquanto outro servidor ainda aguarda o recibo do POST.
  const a=mundo(), inicio=Promise.withResolvers(), fim=Promise.withResolvers()
  await abrir(a)
  a.estado.bloquear=()=>{inicio.resolve();return fim.promise}
  const p=a.avancar(130000)
  await inicio.promise
  a.estado.k='pronto'
  assert.equal((await a.avancar(131000)).url,url('k'))
  fim.resolve()
  await p
  assert.equal(a.conferir().valor,3584)
  assert.equal(a.conferir().entregas,1)
  assert.equal(a.posts.length,3)
}
{
  const dia={total:0}
  for(let i=0;i<17;i++){
    const a=mundo({dia,filme:i+1})
    await abrir(a)
    await a.avancar(130000)
    assert.equal(a.posts.length,i<16?3:2)
    a.estado.k='pronto'
    await a.avancar(150000)
    a.conferir()
    assert.ok(dia.total<=60000)
  }
  assert.equal(dia.total,59699)
}

// Três ordens do mesmo erro: primeiro a falha do Kling, no mesmo ciclo,
// ou após já termos consultado o Omni. A chave desligada não abandona recibo.
async function klingFalho(mutante) {
  for (const ordem of ['antes','junto','depois']) {
    for (const g3 of ['fila','rodando','rede','api','pronto','falhou',504,422]) {
      const a=mundo({mutante})
      await abrir(a)
      await a.dois(130000)
      if (ordem==='antes') {
        a.estado.k='falhou'
        await a.dois(131000)
        assert.equal(a.conferir().reservas,0,'Omni vivo após FAILED')
        a.estado.k='rede' // o FAILED já observado é definitivo
        a.desligar()
      }
      a.estado.g3=g3
      if (ordem==='depois') await a.dois(132000)
      if (ordem!=='antes') a.estado.k='falhou'
      await a.dois(133000)
      const terminal=['falhou',504,422].includes(g3)
      if (!terminal && g3!=='pronto') {
        assert.deepEqual(a.movimentos,['reserve_race'])
        assert.equal(a.conferir().reservas,0)
        assert.equal(await a.cronEm(564999),pendente)
        a.estado.g3='pronto'
        await a.dois(565000) // na última leitura o resultado pronto ainda ganha
      }
      const {entregas,reservas,valor,row}=a.conferir()
      assert.deepEqual([entregas,reservas],terminal?[0,1]:[1,0],ordem+' '+g3)
      if (!terminal) assert.deepEqual(row.metadata.authorized_completed_urls,[url('g3')])
      const semCusto=[504,422].includes(g3)
      assert.equal(valor,semCusto?2355:3584)
      assert.deepEqual(a.movimentos,['reserve_race',semCusto?'cancelled_omni':'both'])
      assert.ok(!a.cancelados.includes('g3'),'não cancelar o Omni terminado')
      assert.equal(a.posts.length,3)
    }
  }
}
async function prazoFalho(mutante) {
  for (const [g3,semCancelamento,valor] of [['fila',false,2355],['fila',true,3584],['rodando',false,3584],['rede',false,3584]]) {
    const a=mundo({mutante})
    await abrir(a)
    await a.avancar(130000)
    Object.assign(a.estado,{k:'falhou',g3,cancelarFalha:semCancelamento})
    await a.dois(140000)
    a.desligar()
    a.estado.k='rede'
    await a.dois(564999)
    assert.equal(a.conferir().reservas,0)
    assert.deepEqual(a.cancelados,['g1'])
    await a.dois(565000)
    assert.equal(a.conferir().reservas,1)
    assert.deepEqual(a.cancelados,['g1','g3'])
    assert.equal(a.conferir().valor,valor)
    assert.deepEqual(a.movimentos,['reserve_race',valor===2355?'cancelled_omni':'both'])
  }
}
async function envioPendente(mutante) {
  for (const caso of ['aceito','recusado','sumiu','prazo']) {
    const a=mundo({mutante}), inicio=Promise.withResolvers(), fim=Promise.withResolvers()
    await abrir(a)
    if (caso==='recusado') a.estado.recusa='g3'
    a.estado.bloquear=()=>{inicio.resolve();return fim.promise}
    const envio=caso==='prazo'?564000:137000 // vigia atrasado: contar a partir do POST
    const p=a.avancar(envio)
    await inicio.promise
    a.estado.k='falhou'
    a.desligar()
    try {
      await a.dois(envio+19999)
      assert.equal(a.conferir().reservas,0,'há um dono enviando')
      assert.deepEqual(a.movimentos,['reserve_race'])
      if (caso==='sumiu') {
        await a.dois(envio+20000)
        assert.equal(a.conferir().reservas,1)
      }
    } finally { fim.resolve(); await p }
    if (caso!=='sumiu') {
      if (caso==='aceito') a.estado.g3='pronto'
      await a.dois(envio+20001)
    }
    const {entregas,reservas,valor}=a.conferir()
    assert.deepEqual([entregas,reservas],caso==='aceito'?[1,0]:[0,1])
    assert.equal(valor,caso==='recusado'?2355:3584)
    assert.deepEqual(a.cancelados,['sumiu','prazo'].includes(caso)?['g1','g3']:['g1'])
    assert.equal(a.movimentos.length,2)
    assert.equal(a.posts.length,3)
  }
}
async function semTerceiro() {
  for (const caso of ['espera','recusado','incerto','desligado']) {
    const a=mundo()
    await abrir(a)
    if (caso==='desligado') a.desligar()
    if (caso==='recusado') a.estado.recusa='g3'
    if (caso==='incerto') a.estado.incerto='g3'
    if (caso!=='espera') await a.dois(130000)
    a.estado.k='falhou'
    await a.dois(caso==='espera'?129999:131000)
    assert.equal(a.conferir().reservas,1)
    assert.equal(a.posts.length,['espera','desligado'].includes(caso)?2:3)
    assert.deepEqual(a.movimentos,['reserve_race',caso==='incerto'?'both':'cancelled_omni'])
    assert.equal(a.conferir().valor,caso==='incerto'?3584:2355)
  }
}
async function reciboKling(mutante) {
  for (const [semGravacao,confirmacaoPerdida,semLeitura] of [[2,false],[1,false],[2,true],[2,false,true]]) {
    const a=mundo({mutante})
    Object.assign(a.estado,{semGravacao,confirmacaoPerdida,semLeitura})
    await abrir(a)
    // Banco fora também na leitura: ninguém prova que o Kling ficou sem dono.
    const orfao=semGravacao===2 && !confirmacaoPerdida && !semLeitura
    assert.deepEqual(a.cancelados,orfao?['g1','k']:['g1'])
    assert.equal(a.estado.tentativas,confirmacaoPerdida?1:2)
    assert.equal(a.posts.length,2)
    assert.deepEqual(a.movimentos,orfao?['reserve_race','cancelled_omni']:['reserve_race'])
    assert.equal(a.conferir().valor,orfao?2355:3584)
  }
}
for (const g3 of ['fila','rodando','rede']) {
  const a=mundo({modo:'anterior'})
  await abrir(a)
  await a.avancar(130000)
  Object.assign(a.estado,{g3,k:'falhou'})
  await a.avancar(131000)
  assert.equal(a.conferir().reservas,1,'reprodução em 16c3b8722')
  assert.deepEqual(a.cancelados,['g1'])
}
console.log('16c3b8722 reproduziu 3 abandonos em 3 casos')
for(const prova of [klingFalho,prazoFalho,envioPendente,semTerceiro,reciboKling]) {
  await prova()
  console.log('OK',prova.name)
}

const mutantes=[
  [corrida,A,"if (usaTeto2912(marker) && !await reservarEnvio0201(args, 'reenvio')) return pendente","if (false) return pendente"],
  [corrida,A,"!semPedido && usaTeto2912(marker) && !await reservarEnvio0201(args, 'reenvio')","false"],
  [klingFalho,A,'vigente && klingFalhou &&','false && klingFalhou &&'],
  [prazoFalho,A,'vigente && klingFalhou &&','klingFalhou &&'],
  [prazoFalho,A,'await cancelar(terceiro).catch','await Promise.resolve(false).catch'],
  [prazoFalho,A,'omniNaFila && cancelado','cancelado'],
  [envioPendente,A,"if (!prazoFinal && chance.estado === 'enviando' &&","if (false &&"],
  [envioPendente,A,'chance.desde ?? chance.apos','chance.apos'],
  [recusas,M,'gratis && c.erro?.split','false && c.erro?.split'],
  [reciboKling,A,'\n      await cancelarKling2912(kid).catch','\n      await Promise.resolve(false).catch'],
  [reciboKling,A,'if (salvo && (salvo.falRequestIds','if (false && (salvo.falRequestIds'],
  [reciboKling,A,'if (salvo) {','if (true) {'],
  [corrida,M,'25_000','24_999'],[corrida,M,'45_000','44_999'],
  [corrida,A,'if (!dono?.ok) return pendente','if (!dono?.ok) await submitGeminiTrialVideo(original, {apiKey:"offline"}, claim.falModels[0]); if (!dono?.ok) return pendente'],
  [corrida,A,'aceitoEm + ESPERA_CORRIDA_MS','now + ESPERA_CORRIDA_MS'],
  [corrida,A,'chance.estado !== \'espera\' || now','false || now'],
  [corrida,A,"pronto.motor === 'omni' ? cancelarKling2912(kid)","pronto.motor === 'omni' ? Promise.resolve(false)"],
  [corrida,A,"por: 'segunda_chance'","por: 'silencio'"],
  [corrida,A,'tentativa: 3','tentativa: 2'],
  [limite,A,'ESPERA_NARRADO_MS) <= 120_000','ESPERA_NARRADO_MS) <= 120_001'],
  [limite,A,'let semPedido = narrado','let semPedido = false'],
  [recusas,A,'semPedido = narrado && e instanceof','semPedido = false && e instanceof'],
  [recusas,A,'narrado ? erroNarrado3012(c, usaTeto2912(marker))','false ? erroNarrado3012(c, usaTeto2912(marker))'],
  [teto,A,'usaTeto2912(marker) && !motor.semCorrida','!motor.semCorrida'],
  [teto,A,"segunda && await acertarTeto2912(args, 'reserve_race')","segunda"],
  [klingGanha,A,'naFila && cancelou','cancelou'],
  [klingGanha,A,'naFila && cancelou','naFila'],
  [prazo,A,'const vigente = !prazoFinal && (idadeKling','const vigente = true || (idadeKling'],
  [prazo,A,'K4_ESPERA_QUEM_RODA_1911 &&','false &&'],
  [prazo,A,'erro: null }), 5000)','erro: null }), 5001)'],
]
for(const [prova,...mutante] of mutantes) {
  const [f,de]=mutante
  assert.equal(ler(f).split(de).length,2,'alvo '+de)
  await assert.rejects(prova(mutante),e=>e.code==='ERR_ASSERTION','sobreviveu '+de)
}
console.log('PASS MOTOR-BOM-DE-NOVO-3012',mutantes.length,'mutantes mortos. Dia com 16 corridas e 1 Kling = 59699 milésimos.')
