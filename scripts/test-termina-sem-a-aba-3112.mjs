// node scripts/test-termina-sem-a-aba-3112.mjs. Sem rede, Supabase, e-mail ou motores reais.
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const nome = 'app/api/cron/finish-stranded-renders/route.ts'
const ler = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const id = 'filme-interno-3112', uid = '11111111-1111-4111-8111-111111111111'
const model = 'google/gemini-omni-flash/v1.2/reference-to-video'
const { privateKey, publicKey } = generateKeyPairSync('ed25519')
const env = { CRON_SECRET: 'local', SUPABASE_SERVICE_ROLE_KEY: 'teste', NEXT_PUBLIC_SUPABASE_URL: 'https://db.invalid',
  RESEND_API_KEY: 'local', CREATOMATE_API_KEY: 'local', FAL_KEY: 'local' }

class NextRequest extends Request { get nextUrl() { return new URL(this.url) } }
const cron = ler(nome)
const modulos = ['@/lib/cinematic/resgate3112','@/lib/cinematic/terminaSemAba3112','@/lib/cinematic/aviso3112',
  '@/lib/cinematic/claim','@/lib/cronLease','@/lib/strandedRescue','@/lib/velocidade3011','@/lib/composeClaim',
  '@/lib/cinematic/blocoPerdido2612','@/lib/posResposta','@/lib/cinematic/recusaDoMotor2812','@/lib/cinematic/motorCaiu2812']
function memoria() {
  const operacoes = []
  const tables = { videos: [], profiles: [], events: [], credit_debits: [], broll_metrics: [],push_subscriptions:[{user_id:uid,endpoint:'simulado'}] }
  const db = { from(t) {
    assert.ok(t in tables, t)
    const rows = tables[t], where = []
    let op = 'select', v, single, lim = Infinity
    const at = (r, k) => k.split(/->>?/).reduce((o, a) => o?.[a], r)
    const q = {
      eq(k, x) { where.push(r => at(r,k) === x || k.includes('->>') && String(at(r,k)) === x); return q },
      in(k, a) { where.push(r => a.includes(r[k])); return q },
      contains(k,a) { where.push(r => Object.keys(a).every(l => r[k]?.[l] === a[l])); return q },
      filter(k,op,value) {
        assert.deepEqual([k,op,value],['metadata->authorized_completed_urls','cs','[null]'])
        where.push(r=>at(r,k)?.includes(null))
        return q
      },
      or(filtros) {
        if(filtros.startsWith('metadata->response->kling4_trial')){
          where.push(r=>!!r.metadata?.response?.kling4_trial?.vidu_3112)
          return q
        }
        const termos=filtros.split(',').map(x=>x.split('.ilike.'))
        where.push(r=>termos.some(([k,v])=>String(r[k]??'').toLowerCase().includes(v.slice(1,-1))))
        return q
      },
      lte(k,v) { where.push(r => r[k] <= v); return q },
      gte(k,v) { where.push(r => r[k] >= v); return q },
      gt(k,v) { where.push(r => r[k] > v); return q },
      order() { return q }, limit(n) { lim = n; return q }, maybeSingle() { single = true; return q },
      select() { return q }, insert(x) { op='insert'; v=x; return q }, upsert(x) { op='upsert'; v=x; return q }, abortSignal(signal) { assert.ok(signal); return q },
      update(x) { op='update'; v=x; return q }, delete() { op='delete'; return q },
      async then(done, fail) {
        try {
          operacoes.push({op,t,nome:v?.name})
          let hits = rows.filter(r => where.every(f => f(r))).slice(0,lim)
          if (op === 'delete') hits.forEach(r => rows.splice(rows.indexOf(r),1))
          if (op === 'update') hits.forEach(r => Object.assign(r,v))
          if (t==='videos' && op==='insert' && rows.some(r=>r.render_id===v.render_id)) return done({error:{code:'23505'}})
          if (op === 'insert' || op === 'upsert') {
            const old = v.id && rows.find(r => r.id === v.id)
            if (old && op === 'insert') return done({error:{code:'23505'}})
            if (old) Object.assign(old,v)
            else { const row={id:'fixture-'+rows.length,created_at:new Date().toISOString(),...v};rows.push(row);hits=[row] }
          }
          done({data:structuredClone(single ? hits[0] ?? null : hits),error:null})
        } catch(e) { fail(e) }
      },
    }
    return q
  }}
  return {db, operacoes, ...tables}
}

async function mundo(mutacao, modo='internal', segundos=30, relogio=Date, externa=false) {
  const { db, events, profiles, videos, credit_debits, operacoes } = memoria()
  const posts = [], tarefas = [], chamadas = [], erros = []
  const estado = { espera: false, falha: false, volta: false, revisoes: 0, externa: false }
  const mocks = {}
  for (const [,k] of cron.matchAll(/from '(@\/[^']+)'/g)) if (!modulos.includes(k)) mocks[k] = {}
  const res = (v) => Response.json(v)
  const fal = { config(){}, queue: {
    async status(model, {requestId}) {
      chamadas.push(requestId)
      if (estado.volta) await worker.marcarAba(db, pessoa, false)
      return { request_id:requestId, status: estado.espera && requestId===ids.at(-1) ? 'IN_PROGRESS' : 'COMPLETED' }
    },
    async result(m, {requestId}) {
      if (estado.falha && requestId==='bloco2') throw Object.assign(Error('fixture'),{status:422})
      return {data:{video:{url:'https://fixture.invalid/'+requestId+'.mp4'}}}
    },
  }}
  const pessoa = {userId:uid,generationId:id}
  const reqRender = 'render-autorizado'
  function montar() {
    const claimId = trava.composeClaimId(uid,id)
    return db.from('events').insert({ id:claimId,name:trava.COMPOSE_CLAIM_EVENT,user_id:uid,session_id:id,path:trava.COMPOSE_CLAIM_PATH,
      metadata:{generation_id:id,render_id:reqRender,status:'done',cost:45,quality:'cinematic_ai',
        authority:trava.signComposeClaim(env.SUPABASE_SERVICE_ROLE_KEY,{...pessoa,claimId,status:'done',renderId:reqRender,quality:'cinematic_ai',cost:45})} })
  }
  Object.assign(mocks, {
    'next/server': {NextRequest,NextResponse:Response}, '@fal-ai/client':{fal},
    '@/lib/regua95/pixelScore':{},'@/lib/cinematic/personagemAjusteServer':{},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:uid,email:profiles[0].email}}})}})},
    '@supabase/supabase-js':{createClient:()=>db}, '@/lib/supabase/readAll':{readAll:fn=>fn()},
    '@/lib/admin/filmNotesRead':{readBlockedUserIds:async()=>new Set()},
    '@/lib/posResposta':{depoisDaResposta:(_,fn)=>{tarefas.push(fn);return true}},
    '@/lib/cinematic/prazosDoRobo3112':{prazosDoRobo3112:async (...args)=>estado.prazos?.(...args)},
    '@/lib/kling4TrialClaim':{kling4TrialEngineFromClaim:()=>null,kling4TrialReplacement:()=>null},
    '@/lib/cinematic/recuperarLongo3112':{lembrarQueda3112:async()=>[]},
    '@/lib/cinematic/sceneFailureFinalizer':{finalizeSceneFailure:async()=>assert.fail('motor falhou antes de tentar a reserva')},
    '@/lib/cinematic/sceneRecovery':{recoverSceneFailures:async()=>{chamadas.push('reserva');return {segurar:true,reenviadas:1}}},
    '@/lib/aspect':{normalizeAspect:()=> '9:16'}, '@/lib/textLanguage':{resolveNarrationLanguage:()=>({language:'en'})},
    '@/app/api/compose/route':{POST:async req=>{
      const body=await req.json()
      assert.equal(body.generationId,id)
      assert.deepEqual(body.clip_urls,ids.map(b=>'https://fixture.invalid/'+b+'.mp4'),'sem 90 s, sem montagem parcial')
      const {error}=await montar()
      if(error) return Response.json({pending:true},{status:409})
      chamadas.push('montar')
      return res({renderId:reqRender})
    }},
    '@/app/api/compose/status/[renderId]/route':{GET:async req=>{
      assert.equal(req.nextUrl.pathname,'/api/compose/status/'+reqRender)
      chamadas.push('conferir')
      if (estado.montando) return res({phase:'composing'})
      if (estado.falhouRender) return res({phase:'failed',failure_reason:'provider_render_failed'})
      if (estado.revisoes-- > 0) return res({phase:'processing',quality_review:true})
      videos.push({user_id:uid,render_id:reqRender,status:'completed',video_url:'https://fixture.invalid/pronto.mp4'})
      return res({phase:'done'})
    }},
  })
  delete mocks['@/lib/textLanguage']
  delete mocks['@/lib/aspect']
  const load = createOfflineLoader({mocks,env,globals:{
    Date:relogio, Request,Response,Headers,AbortSignal, setTimeout: fn=>{fn();return 1},
    console:{log(){},warn(){},error(...a){erros.push(a.join(' '))}},
    fetch:async(url,init)=>{
      if(url==='https://rest.fal.ai/.well-known/jwks.json') return res({keys:[publicKey.export({format:'jwk'})]})
      assert.equal(init.method,'POST')
      posts.push([url,init.body])
      return res({request_id:'bloco1',id:reqRender})
    },
  },source:(f,s)=>{
    if(f.endsWith('/terminaSemAba3112.ts')) s=s.replace("Modo3112 = 'public'", "Modo3112 = '"+modo+"'")
    if(mutacao && f.endsWith(mutacao[0])) {
      assert.ok(s.includes(mutacao[1]),'mutação ancorada')
      s=s.replace(mutacao[1],mutacao[2])
    }
    return s
  }})
  const claim = load('@/lib/cinematic/claim'), trava=load('@/lib/composeClaim')
  const worker=load('@/lib/cinematic/resgate3112'), aviso=load('@/lib/cinematic/aviso3112')
  const rota=load('app/api/fim-sem-aba/route.ts')
  const email=externa ? 'viewer@example.org' : load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
  profiles.push({email,id:uid})
  const claimId=claim.cinematicClaimId(uid,id), reference='cinematic-'+claimId
  credit_debits.push({render_id:reference,refunded_at:null})
  const ids=Array.from({length:segundos/15},(_,i)=>'bloco'+(i+1)), models=ids.map(()=>model)
  const response={generationId:id,quality:'cinematic_ai',duration:segundos,fal_request_ids:ids,fal_models:models,
    clip_seconds:ids.map(()=>15),...(segundos>15 && {omni_multibloco_0612:{blocos_segundos:ids.map(()=>15)}}),terminal_failed_jobs:[]}
  const m={generation_id:id,status:'settled',fingerprint:'a'.repeat(64),credit_cost:45,quality:'cinematic_ai',engine:model,
    completed_at:new Date().toISOString(),fal_request_ids:ids,fal_models:models,authorized_completed_urls:ids.map(()=>null),
    response,response_hash:claim.cinematicValueHash(response),resolution_reason:'provider_submitted_and_debited',resolution_reference:reference}
  m.authority=claim.signCinematicClaim(env.SUPABASE_SERVICE_ROLE_KEY,{...pessoa,claimId,status:m.status,fingerprint:m.fingerprint,
    creditCost:45,quality:m.quality,engine:model,falRequestIds:ids,falModels:models,authorizedCompletedUrls:m.authorized_completed_urls,
    responseHash:m.response_hash,resolutionReason:m.resolution_reason,resolutionReference:reference})
  events.push({id:claimId,name:claim.CINEMATIC_CLAIM_EVENT,user_id:uid,session_id:id,path:claim.CINEMATIC_CLAIM_PATH,
    created_at:new Date().toISOString(),metadata:m})
  const addr=f=>aviso.endereco3112(f,uid,id,email)
  async function enviar(url,body,headers={}) {
    const r=await rota.POST(new NextRequest(url,{method:'POST',body,headers}))
    assert.ok(!tarefas.length || r.status===204)
    while(tarefas.length) await tarefas.shift()()
    assert.deepEqual(erros,[])
    return r.status
  }
  const aba=estado=>enviar('https://www.usekineo.com/api/fim-sem-aba?aba='+estado,id,{origin:'https://www.usekineo.com'})
  async function avisar(pedido='bloco1',alterado=false,url=addr('fal')) {
    const ts=String(Math.floor(Date.now()/1000)), body='{"status":"OK","url":"https://fraude.invalid"}'
    const msg=[pedido,'fal-user',ts,createHash('sha256').update(body).digest('hex')].join('\n')
    return enviar(url,body+(alterado?' ':''),{'x-fal-webhook-request-id':pedido,'x-fal-webhook-user-id':'fal-user',
      'x-fal-webhook-timestamp':ts,'x-fal-webhook-signature':sign(null,Buffer.from(msg),privateKey).toString('hex')})
  }
  const montarAviso=(id=reqRender,url=addr('creatomate'))=>enviar(url,JSON.stringify({id,status:'failed',url:'https://fraude.invalid'}))
  return {erros,operacoes,aba,avisar,montarAviso,estado,chamadas,posts,load,events,credit_debits,videos,addr,profiles,worker,db,pessoa,aviso,email,montar}
}

async function prova(mutacao) {
  const w=await mundo(mutacao)
  const {avisar,montarAviso,chamadas,estado}=w
  assert.equal(await avisar('bloco1',true),403,'assinatura')
  assert.equal(await avisar('bloco1',false,w.addr('fal').replace('f=fal','f=creatomate')),403,'código')
  await avisar('outro-filme')
  assert.deepEqual(chamadas,[],'pedido alheio')
  await w.aba('visivel')
  const inicio=w.operacoes.length
  await avisar()
  assert.ok(w.operacoes.slice(inicio).every(o=>o.op==='select'),'aba viva')
  assert.deepEqual(chamadas,[],'aba viva')
  estado.espera=true
  await w.aba('escondida')
  assert.deepEqual(chamadas,['bloco1','bloco2'],'sem 90 s, sem montagem parcial')
  await avisar()
  const antes=chamadas.length
  await avisar()
  assert.equal(chamadas.length,antes,'repetido')
  estado.espera=false
  await avisar('bloco2')
  assert.equal(chamadas.at(-1),'montar','completo')
  const depois=chamadas.length
  await montarAviso('outro')
  await avisar('bloco1')
  assert.equal(chamadas.length,depois,'render alheio e aviso tardio')
  estado.revisoes=2
  await montarAviso()
  await montarAviso()
  assert.equal(chamadas.filter(x=>x==='conferir').length,3,'retoma revisão')
  assert.equal(w.videos.length,1)
  assert.equal(w.events.filter(x=>x.name==='fim_sem_aba_3112' && x.metadata.etapa==='entregue').length,1)
}

// Os tempos abaixo são simulados. Cada execução do construtor de consulta conta
// uma operação, inclusive escrita que devolve conflito de chave única.
const leituras = lote => lote.filter(o=>o.op==='select').length
function tempo() {
  let agora=Date.now()
  return class Relogio extends Date {
    constructor(...args) { super(...(args.length ? args : [agora])) }
    static now() { return agora }
    static avancar(segundos) { agora+=segundos*1000 }
  }
}
async function validade() {
  for (const [f,horas] of [['creatomate',2],['fal',4]]) {
    const relogio=tempo()
    const w=await mundo(null,'internal',15,relogio)
    const url=new URL(w.addr(f))
    const q=url.searchParams
    const exp=Number(q.get('exp'))
    assert.equal(exp-Number(q.get('t')),horas*3600000)
    const trocado=new URL(url)
    for(const k of ['t','exp']) trocado.searchParams.set(k,String(Number(q.get(k))+1000))
    assert.equal(w.aviso.identificar3112(trocado.searchParams),null)
    relogio.avancar(horas*3600-1)
    assert.ok(w.aviso.identificar3112(q))
    relogio.avancar(1)
    assert.equal(w.aviso.identificar3112(q),null)
    assert.equal(await w.montarAviso('render-autorizado',url),403)
    assert.equal(w.operacoes.length,0)
  }
}
async function rejeitar(mutacao) {
  const w=await mundo(mutacao,'internal',15)
  await w.montar()
  const url=w.addr('creatomate')
  for(const outro of ['distinto-1','distinto-2','distinto-3']) {
    const inicio=w.operacoes.length
    assert.equal(await w.montarAviso(outro,url),204)
    const lote=w.operacoes.slice(inicio)
    assert.ok(lote.length<=2 && leituras(lote)===lote.length,'limite de duas leituras')
    assert.deepEqual(w.chamadas,[])
  }
  w.videos.push({user_id:uid,render_id:'render-autorizado',status:'completed'})
  const inicio=w.operacoes.length
  await w.montarAviso()
  assert.ok(w.operacoes.slice(inicio).every(o=>o.op==='select'))
}
async function adiantado(mutacao) {
  const w=await mundo(mutacao,'internal',15)
  await w.montar()
  const recibos=()=>w.events.filter(e=>e.name==='recibo_fim_3112').length
  const url=w.addr('creatomate')
  w.estado.montando=true
  await w.montarAviso(undefined,url)
  assert.equal(recibos(),0,'sem recibo antecipado')
  assert.equal(w.videos.length,0)
  w.estado.montando=false
  await w.montarAviso(undefined,url)
  assert.equal(recibos(),1)
  assert.equal(w.videos.length,1)
  const inicio=w.operacoes.length
  await w.montarAviso(undefined,url)
  assert.ok(w.operacoes.slice(inicio).every(o=>o.op==='select'))
  // Aviso adiantado: pergunta de novo em 2, 4 e 6 s antes de largar. O segundo aviso acha pronto na primeira.
  assert.deepEqual(w.chamadas,Array(5).fill('conferir'))
  const falhou=await mundo(null,'internal',15)
  await falhou.montar()
  falhou.estado.falhouRender=true
  await falhou.montarAviso()
  await falhou.montarAviso()
  assert.equal(falhou.events.filter(e=>e.name==='recibo_fim_3112').length,1)
  assert.deepEqual(falhou.chamadas,['conferir'])
}
async function ativa(mutante=false,mutacao) {
  const relogio=tempo(), doc=new EventTarget(), win=new EventTarget(), mensagens=[]
  const w=await mundo(mutacao,'internal',15,relogio)
  await w.montar()
  let tick, fase='composing'
  Object.assign(win,{setInterval(fn,ms){assert.equal(ms,10000);assert.equal(tick,undefined);tick=fn;return 1},
    clearInterval(){tick=undefined}})
  const carregar=createOfflineLoader({globals:{Date:relogio,window:win,document:doc,navigator:{
    sendBeacon(url,body){assert.equal(body,id);mensagens.push(url.split('=')[1]);return true}}},
    source:(_,s)=>mutante?s.replace('if (renovar() &&','if (false &&'):s})
  doc.visibilityState='visible'
  const parar=carregar('@/lib/cinematic/aba3112').acompanharAba3112(id,()=>['generating','composing'].includes(fase))
  const enviar=async()=>{for(const sinal of mensagens.splice(0)) await w.aba(sinal)}
  await enviar()
  for(let i=1;i<=18;i++){
    relogio.avancar(10)
    tick()
    await enviar()
    if(i===10 || i===17 || i===18) {
      await w.montarAviso()
      assert.deepEqual(w.chamadas,[],'proteção de três minutos')
      const abas=await w.worker.abasDoLote(w.db,[{user_id:uid,session_id:id}])
      assert.equal(abas.get(w.worker.presencaId(w.pessoa)),false)
    }
  }
  assert.equal(w.operacoes.filter(x=>x.op==='upsert').length,4)
  const rodada=async()=>{
    const req=new NextRequest('https://www.usekineo.com/api/cron/finish-stranded-renders',{headers:{authorization:'Bearer local'}})
    const resp=await w.load(nome).GET(req)
    assert.equal(resp.status,200)
    assert.deepEqual(w.erros,[])
    assert.deepEqual(w.chamadas,[],'cron com aba viva')
  }
  await rodada()
  // Mesmo com a geração fora do lote principal, o segundo passe encontra a montagem.
  w.events.shift()
  await rodada()
  doc.visibilityState='hidden'
  doc.dispatchEvent(new Event('visibilitychange'))
  relogio.avancar(60);tick()
  assert.deepEqual(mensagens.splice(0),['escondida'])
  fase='generating'
  doc.visibilityState='visible'
  doc.dispatchEvent(new Event('visibilitychange'))
  relogio.avancar(60);tick()
  fase='fal_polling'
  relogio.avancar(60);tick()
  assert.deepEqual(mensagens,['visivel','visivel'])
  parar()
  assert.equal(tick,undefined)
}
async function carga(mutacao) {
  const partes=await medirFilme(mutacao)
  const total=partes.reduce((n,p)=>n+p.leituras+p.escritas,0)
  assert.ok(total<=32,'orçamento de operações')
  const w=await mundo(mutacao,'internal',45)
  const vez=await w.load('@/lib/cronLease').tomarVezDoCron(w.db,'fim3112:'+uid+':'+id,315000)
  assert.ok(vez.ok)
  const inicio=w.operacoes.length
  await w.avisar()
  assert.ok(w.operacoes.slice(inicio).filter(o=>o.nome==='cron_lease').length<=2,'limite de tentativas')
  assert.deepEqual(w.chamadas,[])
  await vez.liberar()
  await Promise.all(['bloco1','bloco2','bloco3'].map(b=>w.avisar(b)))
  assert.deepEqual(w.chamadas,['bloco1','bloco2','bloco3','montar'])
}
async function antesDoPedido() {
  const w=await mundo(null,'internal',15)
  const linha=w.events.shift()
  await w.aba('escondida')
  assert.deepEqual(w.chamadas,[])
  const agora=Date.now()
  w.events.find(e=>e.name==='aba_filme_3112').created_at=new Date(agora-110000).toISOString()
  linha.created_at=new Date(agora-70000).toISOString()
  w.events.push(linha)
  assert.equal((await w.worker.jovensEscondidos(w.db,new Date(agora-90000).toISOString())).length,1)
  await w.avisar()
  assert.equal(w.chamadas.at(-1),'montar')
}
async function viduVencido(){
  const relogio=tempo(), w=await mundo(null,'internal',15,relogio)
  const claim=w.load('@/lib/cinematic/claim'), row=w.events[0], m=row.metadata
  const inicio=relogio.now()-720000, modelo='fal-ai/vidu/q4/image-to-video'
  row.created_at=new Date(inicio).toISOString()
  m.fal_models=m.response.fal_models=[modelo]
  m.response.fal_model=modelo
  m.response.kling4_trial={version:'kling4_trial_2810',engine_used:'kling4',motor_do_clipe:'vidu_q4',
    submitted_at:row.created_at,original_request_id:'bloco1',vidu_3112:{id:'bloco1',inicio,caminho:'onda',
      segundos:15,vidu:true,kling:false,omni:0,cost_usd:1.425}}
  m.response_hash=claim.cinematicValueHash(m.response)
  m.authority=claim.signCinematicClaim(env.SUPABASE_SERVICE_ROLE_KEY,{...w.pessoa,claimId:row.id,status:m.status,
    fingerprint:m.fingerprint,creditCost:m.credit_cost,quality:m.quality,engine:m.engine,falRequestIds:m.fal_request_ids,
    falModels:m.fal_models,authorizedCompletedUrls:m.authorized_completed_urls,responseHash:m.response_hash,
    resolutionReason:m.resolution_reason,resolutionReference:m.resolution_reference})
  const puts=[],estornos=[],eventos=[]
  const real=createOfflineLoader({env,globals:{Date:relogio,AbortSignal,fetch:async(url,init)=>{
    assert.match(url,/fal-ai\/vidu\/requests\/bloco1\//)
    if(init.method==='PUT')puts.push(url)
    return Response.json({request_id:'bloco1',status:'IN_PROGRESS'})
  }},mocks:{'@/lib/serverEvents':{writeServerEvent:async e=>{eventos.push(e);return true}},
    '@/lib/credits/refund':{refundRenderCredits:async ref=>{estornos.push(ref);w.credit_debits[0].refunded_at='agora';return 45}}}})
  w.estado.prazos=real('@/lib/cinematic/prazosDoRobo3112').prazosDoRobo3112
  await w.aba('visivel')
  for(let i=0;i<2;i++){
    const req=new NextRequest('https://fixture.invalid/api/cron/finish-stranded-renders',{headers:{authorization:'Bearer local'}})
    assert.equal((await w.load(nome).GET(req)).status,200)
    assert.equal(row.metadata.status,'released')
    relogio.avancar(60)
  }
  assert.equal(w.credit_debits.length,1)
  assert.deepEqual(estornos,[m.resolution_reference])
  assert.equal(puts.length,1)
  assert.equal(w.videos.length,0)
  assert.equal(eventos.filter(e=>e.name==='credits_refunded').length,1)
  assert.equal(eventos.find(e=>e.name==='reserva_vidu_3112').metadata.custo_perdido_usd,1.425)
  console.log('OK Vidu vencido, duas rodadas e um estorno')
}
await viduVencido()
async function revisao() {
  await validade()
  await rejeitar()
  await assert.rejects(()=>rejeitar(['resgate3112.ts','sinal.pedido !== render','false']),/limite de duas leituras/)
  await adiantado()
  await assert.rejects(()=>adiantado(['resgate3112.ts','render ? alvo.terminal','render ? true']),/sem recibo antecipado/)
  console.log('R1 OK validade, três IDs distintos, sem escritas, recibo terminal e mutantes')
  await ativa()
  await assert.rejects(()=>ativa(true),/proteção de três minutos/)
  await assert.rejects(()=>ativa(false,[nome,' || abas?.get(presencaId({ userId, generationId: genId })) === false','']),/cron com aba viva/)
  console.log('R2 OK presença com relógio simulado, três minutos, pausa e mutante')
  await antesDoPedido()
  await carga()
  await assert.rejects(()=>carga(['resgate3112.ts','const lote = await db.from', "await db.from('events').select('id').eq('id',id)\n  const lote = await db.from"]),/orçamento de operações/)
  console.log('R3 OK orçamento, mutante, disputa de três blocos e presença antes do pedido')
}

await revisao()
await prova()
console.log('OK aviso falso, outro filme, repetido, atrasado, aba viva, blocos, montagem e revisão')
const cenarios = [
  ['volta durante consulta',w=>{w.estado.volta=true},['bloco1','bloco2']],
  ['motor falhou',w=>{w.estado.falha=true},['bloco1','bloco2','reserva']],
  ['estornado',w=>{w.credit_debits[0].refunded_at='ontem'},[]],
  ['externo',w=>{w.profiles[0].email='x@example.org'},[]],
  ['entregue',async w=>{await w.montar(); w.videos.push({user_id:uid,render_id:'render-autorizado',status:'completed'})},[]],
]
async function cenario([caso,acao,esperado],mutacao) {
  const w=await mundo(mutacao)
  await acao(w)
  if(caso==='entregue') await w.montarAviso()
  else await w.avisar()
  assert.deepEqual(w.chamadas,esperado,caso)
  if(!mutacao) console.log('OK',caso)
}
for(const caso of cenarios) await cenario(caso)

function abas(mutante=false) {
  const store=new Map(), sinais=[]
  function janela() {
    const doc=new EventTarget(), win=new EventTarget()
    Object.assign(win,{setInterval:()=>1,clearInterval(){}})
    const load=createOfflineLoader({source:(_,s)=>mutante?s.replace('else if (!sair()) return','else sair()'):s,globals:{window:win,document:doc,localStorage:{
      get length(){return store.size},key:i=>[...store.keys()][i],getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
      navigator:{sendBeacon:(url,b)=>{assert.equal(b,id);sinais.push(url.split('=')[1]);return true}}}})
    doc.visibilityState='visible'
    load('@/lib/cinematic/aba3112').acompanharAba3112(id)
    return v=>{doc.visibilityState=v;doc.dispatchEvent(new Event('visibilitychange'));if(v==='hidden')win.dispatchEvent(new Event('pagehide'))}
  }
  const a=janela(), b=janela()
  a('hidden'); b('hidden'); b('visible'); b('visible')
  assert.deepEqual(sinais,['visivel','visivel','escondida','visivel'])
}
abas()
assert.throws(()=>abas(true),assert.AssertionError)
console.log('OK duas abas e pagehide, mutante morto')
for (const [n,arquivo,de,para] of [
  [0,'finish-stranded-renders/route.ts',"vClaim.status !== 'settled' || !await podeSeguir(admin, pessoa)","vClaim.status !== 'settled'"],
  [1,'finish-stranded-renders/route.ts','if (rastroDaColeta.falhas.length > 0 && !','if (false && !'],
  [2,'resgate3112.ts',' || debit.data.refunded_at',''],
  [4,'resgate3112.ts'," || salvo.data?.status === 'completed'",''],
]) {
  const caso=cenarios[n]
  await assert.rejects(()=>cenario(caso,[arquivo,de,para]),e=>e instanceof assert.AssertionError && e.message.includes(caso[0]),caso[0])
  console.log('MUTANTE MORTO',caso[0])
}
{
  const w=await mundo()
  w.events.push({name:'cinematic_client_poll',user_id:uid,session_id:id,created_at:new Date().toISOString()})
  await w.avisar()
  assert.deepEqual(w.chamadas,[],'poll vivo')
  await w.worker.marcarAba(w.db,w.pessoa,true)
  assert.equal((await w.worker.jovensEscondidos(w.db,new Date(Date.now()-90000).toISOString())).length,1)
  await w.avisar()
  assert.equal(w.chamadas.at(-1),'montar')
  await w.aba('visivel')
  await w.montarAviso()
  assert.equal(w.videos.length,0,'volta protege a montagem')
  await w.aba('escondida')
  assert.equal(w.videos.length,1)
  const corrida=await mundo()
  const vagas=await Promise.all([corrida.montar(),corrida.montar()])
  assert.equal(vagas.filter(v=>v.error?.code==='23505').length,1)
  assert.equal(corrida.events.filter(v=>v.name==='compose_submission_claim').length,1)
  await corrida.montarAviso()
  assert.equal(corrida.videos.length,1,'montagem iniciada pela aba sem stranded_composed')
  console.log('OK batida viva, jovem oculto, volta, corrida por montagem e entrega sem marcador do cron')
}

for (const [nome,arquivo,de,para] of [
  ['aba viva','resgate3112.ts',"if (aba !== 'ausente') return false","if (aba !== 'ausente') return true"],
  ['sem 90 s, sem montagem parcial','finish-stranded-renders/route.ts','if (stillRunning > 0) return', "if (stillRunning > 0) return { state: 'ready', clips: out, dead }; if (stillRunning > 0) return"],
  ['assinatura','aviso3112.ts','if (verify(null','if (true || verify(null'],
  ['pedido alheio','resgate3112.ts','!pedidoAtual(claim, sinal.pedido)','false'],
  ['repetido','resgate3112.ts','id: recibo, name:', 'ignorar: recibo, name:'],
  ['render alheio e aviso tardio','resgate3112.ts','sinal.pedido !== render','false'],
  ['retoma revisão','finish-stranded-renders/route.ts','n < 4 &&','n < 1 &&'],
]) {
  await assert.rejects(()=>prova([arquivo,de,para]),e=>e instanceof assert.AssertionError && e.message.includes(nome),nome)
  console.log('MUTANTE MORTO',nome)
}

async function fio(modo,mutante,externa=false) {
  const w=await mundo(mutante,modo,30,Date,externa)
  const entrada={prompt:'A tree in the wind',duration:15}
  await w.aviso.noDespacho3112(async()=>{
    w.aviso.vincularFila3112(uid,id,w.email)
    await w.load('@/lib/cinematic/geminiNaEsteira2511').submitGeminiTrialVideo(entrada,{apiKey:'teste'})
    await w.load('@/lib/kling4Trial').submitKling4TrialVideo({prompts:['A woman looks up','She smiles','A tree sways']},{apiKey:'teste'})
    await w.load('@/lib/cinematic/geminiNaEsteira2511').submitKling4DaQueda('kling/v4/text-to-video',entrada,{apiKey:'teste'})
    await w.load('@/lib/falQueue').submitFalQueueOnce(model,entrada)
  })
  await w.load('@/lib/compose').submitCreatomateRender({elements:[]},w.addr('creatomate'))
  return w
}
const on=await fio('internal'), off=await fio('off')
assert.equal(await off.aba('escondida'),204)
assert.equal(off.events.length,2)
assert.equal(off.events[0].name,off.load('@/lib/cinematic/claim').CINEMATIC_CLAIM_EVENT)
assert.equal(off.events[1].name,'creatomate_accepted_0101')
assert.equal(off.events[1].session_id,'render-autorizado')
for (const [url] of on.posts.slice(0,4)) assert.ok(new URL(url).searchParams.has('fal_webhook'))
assert.ok(JSON.parse(on.posts[4][1]).webhook_url)
const orig=f=>execFileSync('git',['show','4e017cce7:'+f],{encoding:'utf8'})
const base=[]
const load=createOfflineLoader({env,globals:{AbortSignal,fetch:async(url,i)=>{base.push([url,i.body]);return Response.json({request_id:'bloco1',id:'render-autorizado'})}},
  source:(f,s)=>['lib/compose.ts','lib/cinematic/geminiNaEsteira2511.ts','lib/kling4Trial.ts','lib/falQueue.ts'].includes(f)?orig(f):s})
await load('@/lib/cinematic/geminiNaEsteira2511').submitGeminiTrialVideo({prompt:'A tree in the wind',duration:15},{apiKey:'teste'})
await load('@/lib/kling4Trial').submitKling4TrialVideo({prompts:['A woman looks up','She smiles','A tree sways']},{apiKey:'teste'})
await load('@/lib/cinematic/geminiNaEsteira2511').submitKling4DaQueda('kling/v4/text-to-video',{prompt:'A tree in the wind',duration:15},{apiKey:'teste'})
await load('@/lib/falQueue').submitFalQueueOnce(model,{prompt:'A tree in the wind',duration:15})
await load('@/lib/compose').submitCreatomateRender({elements:[]})
assert.deepEqual(off.posts,base,'off: URLs e corpos byte a byte')
assert.deepEqual((await fio('internal',null,true)).posts,base,'conta externa: URLs e corpos byte a byte')
// 31/12: aberta para todas as contas. A conta de fora leva o aviso nos quatro envios da fal e na montagem.
const aberta=await fio('public',null,true)
for (const [url] of aberta.posts.slice(0,4)) assert.ok(new URL(url).searchParams.has('fal_webhook'))
assert.ok(JSON.parse(aberta.posts[4][1]).webhook_url)
assert.match(fs.readFileSync('lib/cinematic/terminaSemAba3112.ts','utf8'),/TERMINA_SEM_A_ABA_3112: Modo3112 = 'public'/)
const quebrado=await fio('off',['terminaSemAba3112.ts',"modo === 'public'","modo === 'off'"])
assert.notDeepEqual(quebrado.posts,base)
console.log('OK off e conta externa byte a byte contra 4e017cce7, mutante morto')

// Rota de entrega inteira. A gravação em videos tem de existir antes da cópia,
// mas só depois de o veredito do filtro estar disponível.
async function entregaReal(mutante=false) {
  const w=await mundo()
  await w.montar()
  const ordem=[], problemas=[]
  w.profiles[0].plan='pro'
  const renderId='render-autorizado'
  const status='app/api/compose/status/[renderId]/route.ts'
  const fonte='https://cdn.creatomate.com/arquivo.mp4'
  const bucket='https://db.invalid/storage/v1/object/public/videos/arquivo.mp4'
  let pendente=true
  const load=createOfflineLoader({env,source:(f,s)=>mutante && f===status ? s.replace('if (entregaRepetida3112) return','') : s,globals:{Request,Response,Headers,AbortSignal,
    console:{log(){},warn(...a){if(String(a[0]).includes('notify-video-ready'))problemas.push(a.join(' '))},error(...a){problemas.push(a.join(' '))}}},mocks:{
    'next/server':{NextRequest,NextResponse:Response},
    '@/lib/supabase/server':{},'@supabase/supabase-js':{createClient:()=>w.db},
    '@/lib/credits/renderIntent':{getRenderIntent:async()=>({userId:uid,cost:45,quality:'cinematic_ai'})},
    '@/lib/compose':{pollCreatomateRender:async rid=>{
      assert.equal(rid,renderId)
      ordem.push('consulta')
      return {status:'succeeded',url:fonte,durationSeconds:30,exactDurationSeconds:30}
    }},
    '@/lib/safety/videoNudity':{portaoDeNudez:async()=>{
      ordem.push('filtro')
      return pendente ? {acao:'espera'} : {acao:'passa',veredito:'limpo',deCache:true}
    }},
    '@/lib/credits/debit':{},'@/lib/credits/refund':{},'@/lib/avatar/reservation':{},
    '@/lib/credits/composeHold':{settleComposeCreditHoldForRender:async()=>true},
    '@/lib/cinematic/preDeliveryVision':{reviewBeforeDelivery:async()=> 'skip'},
    '@/lib/regua95/notaAutoFilme':{},'@/lib/regua95/notaRevisor':{lerModoNotaAuto:()=> 'off'},
    '@/lib/regua95/visaoProvedor':{},'@/lib/publishPackServer':{},'@/lib/publishPackEmail':{packEmailHtml:()=>''},
    '@/lib/lifecycle/sendReadyOnce1012':{sendReadyOnce:async()=>{ordem.push('email');return Response.json({id:'fake'})}},
    '@/lib/push':{sendPushToSubscriptions:async()=>{ordem.push('push');return {sent:1,gone:[]}}},
    '@/lib/serverEvents':{writeServerEvent:async()=>true},
    '@/lib/renderAssets':{persistRenderAssets:async()=>{
      ordem.push(w.videos[0]?.video_url===fonte?'biblioteca':'ausente')
      ordem.push('copia')
      return {videoUrl:bucket,thumbnailUrl:null,measuredSeconds:30,measureMethod:'mvhd'}
    }},
  }})
  const consultar=async()=>{
    const r=await load(status).GET(new NextRequest('https://www.usekineo.com/api/compose/status/'+renderId,
      {headers:{authorization:'Bearer '+env.CRON_SECRET,'x-kineo-service-user':uid,'x-kineo-fim-3112':'1'}}),{params:{renderId}})
    const j=await r.json()
    assert.deepEqual(problemas,[])
    return j
  }
  assert.equal((await consultar()).safety_review,true)
  assert.equal(w.videos.length,0)
  pendente=false
  assert.equal((await consultar()).phase,'done')
  assert.equal(w.videos[0]?.video_url,bucket)
  assert.deepEqual(ordem.slice(0,6),['consulta','filtro','consulta','filtro','biblioteca','copia'])
  assert.deepEqual(ordem.slice(6),['email','push'])
  assert.equal((await consultar()).phase,'done')
  assert.equal(w.videos.length,1)
  assert.equal(ordem.filter(x=>x==='push').length,1,'push único')
  if(!mutante) console.log('OK rota de entrega e push único na duplicata')
}
await entregaReal()
await assert.rejects(()=>entregaReal(true),/push único/)

async function conserto() {
  const {db,events}=memoria()
  // A importação inclui as dependências de todos os motores de conserto.
  const gate = createOfflineLoader({evaluationTimeoutMs:60000,mocks:{
    '@fal-ai/client':{},'@/lib/compose':{},'@/lib/regua95/pixelScore':{},'@/lib/credits/refund':{},
    '@/lib/cinematic/personagemAjusteServer':{},
  }})('@/lib/free15GateServer')
  for(const [status,campo] of [['still','stillRequestId'],['scene','requestId'],['render','repairRenderId']]) {
    const p={db,secret:'teste',userId:uid,renderId:'original-'+status}
    const state={version:'free15-gate-v1',status,[campo]:'reparo',updatedAt:Date.now()}
    assert.ok(await gate.storeFree15Gate({...p,state}))
    assert.ok(await gate.reciboDoConserto3112(p,status!=='render','reparo'))
    assert.equal(await gate.reciboDoConserto3112(p,status==='render','reparo'),false)
    assert.equal(await gate.reciboDoConserto3112(p,status!=='render','outro'),false)
    events.at(-1).metadata.state[campo]='adulterado'
    assert.equal(await gate.reciboDoConserto3112(p,status!=='render','adulterado'),false)
  }
  console.log('OK correção do grátis, recibos de imagem, cena e remontagem com estado assinado')
}
await conserto()

async function medirFilme(mutacao) {
  const w=await mundo(mutacao,'internal',15)
  const partes=[]
  let inicio=0
  async function medir(etapa,fn) {
    await fn()
    const lote=w.operacoes.slice(inicio)
    inicio=w.operacoes.length
    const leituras=lote.filter(x=>x.op==='select').length
    partes.push({etapa,leituras,escritas:lote.length-leituras})
  }
  await medir('visível',()=>w.aba('visivel'))
  await medir('oculta',()=>w.aba('escondida'))
  await medir('fal',()=>w.avisar())
  await medir('creatomate',()=>w.montarAviso())
  assert.equal(w.videos.length,1)
  assert.equal(w.chamadas.filter(x=>x==='montar').length,1)
  if(!mutacao) console.log(partes, w.operacoes.length)
  return partes
}
