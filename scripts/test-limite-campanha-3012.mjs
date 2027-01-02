// Offline. Exercise the actual dispatch branch, reservation functions, refund and UI.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import React from 'react'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const read = f => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const server = 'app/api/generate-video-cinematic/route.ts'
const client = 'app/(dashboard)/generate/GenerateClient.tsx'
const policy = 'lib/limiteCampanha3012.ts'
const sheet = 'components/create/FilmesGratisEsgotados.tsx'
const source = read(server)
const slice = (s, a, b) => {
  const i = s.indexOf(a), j = s.indexOf(b, i + a.length)
  assert.ok(i >= 0 && j > i, a)
  return s.slice(i, j)
}
const change = (s, a, b) => { assert.ok(s.includes(a), a); return s.replace(a, b) }
const load = createOfflineLoader({ mocks: { '@/lib/serverEvents': { writeServerEvent: async () => true } } })
const logic = load(policy)
const country = load('lib/freeFilmPolicy')
const budget = load('lib/kling4TrialBudget')
const { orchestrateKling4Trial } = load('lib/kling4Trial')
const retry = load('lib/kling4GratisNovaTentativa1412Server')
const row = (country, reserved_milliusd, settled_milliusd = null, released_at = null) => ({ country, reserved_milliusd, settled_milliusd, released_at })
function borders({ grupoDoFilme, cabeNoGrupo }) {
  for (const p of ['US', 'de', ' PT ', '', 'XX', 'T1', null, undefined, 'unknown']) assert.equal(grupoDoFilme(p), 'comprador')
  for (const p of ['BR', 'br', 'MX', 'ZA']) assert.equal(grupoDoFilme(p), 'outros')
  for (const [sum, fits] of [[19990, true], [20000, true], [20010, false]]) {
    const films = [row('US', 2355), row(null, 2355), row('BR', 2355, null, 'released'),
      row('BR', 2355, 1229), row('ZA', 2355), row('MX', sum - 1229 - 2355 - 2355)]
    assert.equal(cabeNoGrupo(films, 2355), fits)
  }
  assert.ok(cabeNoGrupo([row('BR', 2355, 0)], 20000))
  assert.ok(!cabeNoGrupo([row('BR', 2355, 3584)], 16417))
}
borders(logic)
// Sete filmes em andamento. Quatro guardam também a segunda tentativa. A leitura só devolve as colunas pedidas.
async function race(module) {
  const films = Array.from({ length: 7 }, (_, i) => ({ ...row('BR', 2355), race_reserved: i < 4 }))
  const db = { from: () => { let cols; const q = { select(c) { cols = c.split(','); return q }, eq: () => q, is: () => q,
    gt: () => ({ data: films.map(f => Object.fromEntries(cols.map(c => [c, f[c]]))) }) }; return q } }
  assert.equal(await module.grupoCheio(db, 'BR', 15), true)
  assert.equal(await module.grupoCheio(db, 'US', 15), false)
}
await race(logic)
await assert.rejects(() => race(createOfflineLoader({ source: (f, s) => f === policy ? change(s, "settled_milliusd,released_at,race_reserved')\n      .eq('request_day', new Date().", "settled_milliusd,released_at')\n      .eq('request_day', new Date().") : s })(policy)), assert.AssertionError)
const off = createOfflineLoader({ source: (f, s) => f === policy ? change(s, '3012 = true', '3012 = false') : s })(policy)
let offReads = 0
assert.equal(await off.grupoCheio({ from() { offReads++ } }, 'BR'), false)
assert.equal(offReads, 0)
async function paginas({cabemPerdas3112}) {
  const dia='2027-01-01'
  for (const falha of ['', 'excesso', 'erro', 'incompleta', 'mudou']) {
    const paginas=[]
    const db={from(t) {
      const eventos=t==='events', ordem=[]
      return {
        select(_,op){assert.equal(op.count,'exact');return this},
        in(){return this}, eq(){return this}, gte(){return this}, gt(){return this},
        order(k){ordem.push(k);return this},
        range(de,ate){
          assert.deepEqual(ordem,eventos?['id']:['job_id','user_id'])
          assert.equal(ate,de+999)
          paginas.push([t,de])
          const linha=eventos?{session_id:'alvo',metadata:{etapa:'inicio',fotos_milliusd:60}}
            :{job_id:'alvo',...row('US',59940+Number(falha==='excesso'))}
          const vazia=eventos?{session_id:'avulsa',metadata:{fotos_milliusd:150}}:row('US',1,null,'liberada')
          return {data:de===0?Array(1000).fill(vazia):falha==='incompleta'?[]:[linha],
            count:de && falha==='mudou'?1002:1001,error:de && falha==='erro'?Error():null}
        },
        then(ok){ok(this.range(0,999))}
      }
    }}
    assert.equal(await cabemPerdas3112(db,'US',dia),falha==='',falha)
    if(!falha) assert.deepEqual(paginas,[['events',0],['events',1000],['kling4_trial_films',0],['kling4_trial_films',1000]])
  }
}
await paginas(logic)
for(const [de,para] of [['linhas.length < total','false'],['error || !data','!data'],['count !== total || ','']]) {
  const mutante=createOfflineLoader({source:(f,t)=>f===policy?change(t,de,para):t})(policy)
  await assert.rejects(()=>paginas(mutante),assert.AssertionError,de)
}
const compile = (body, names) => {
  const js = ts.transpileModule('async function run(' + names.join(',') + '){\n' + body + '\n}', {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  const run = new Function(js + '\nreturn run')()
  return deps => run(...names.map(n => deps[n]))
}
const id = '11111111-1111-4111-8111-111111111111'
const full = { reason: 'free_films_full_today', refunded: true, saved: true }
function dispatch(s,mutar) {
  const gerarFotos=compile(slice(s,'const custoImagens3112 =','const textoDaCasa2612 =')+
    `for (let seed=0;seed<quantidade;seed++)
      await generateCinematicSceneStill({scenePrompt:'A blue dinghy by the pier',styleSuffix:'',seed})
    return custoImagens3112`,['fotoComFichaLigada2612','kling4TrialCandidate','isPaidUser','casaExata0212','retomadaSemH3_1012',
      'contaFotos3112','generationId','user','paisDoRequest','req','folhasCedo2712','fotosDeTexto3112','gerarStillOuRetrato2612','quantidade','personagemRelatoFinal'])
  const codeForBranch = [
    slice(s, 'const confirmCinematicRefund =', 'const audioNoClique ='),
    slice(s, 'const releaseBirthClaim =', 'releaseActiveBirthClaim = releaseBirthClaim'),
    'let kling4Trial = null, segundo0201 = false',
    slice(s, 'const gratis3012 =', 'const conta0201 ='),
    slice(s, 'if (kling4TrialCandidate && scenes.length === 3', '// KINEO-ASSINANTE-SEM-H3-0712 [ASSINANTE-SEM-H3-TERCEIRO-DEGRAU-0712]'),
    'return kling4Trial',
  ].join('\n')
  let exec
  return async ({ pais = 'BR', filled = true, code = 'ok', nova = false, spoken = false, house = false, paid = false, porta = false, robo = false, failure = '', race = false, refund = true, vidu = false, excesso = 0, fotos = false, local = false, abertura = null, saida = '' } = {}) => {
    const requests = [], events = [], filters = [], state = {}, refunds = [], releases = []
    let reads = 0, posts = 0
    const custos = [], aceites = [], polls = []
    const db = {
      auth: { admin: { getUserById: async () => ({ data: null }) } },
      from(table) {
        const q = {
          select(columns, opts) {
            if (!vidu && (columns === 'session_id,metadata' || columns.startsWith('job_id,country,'))) {
              q.count = 0; q.data = []; return q
            }
            if (vidu && columns === 'session_id,metadata') {
              const perda = { session_id: 'film-3012', metadata: { custo_perdido_usd: 3.78 } }
              q.data = [perda, perda]; q.count = 2
            if (fotos) {
              q.data.push(...custos)
              q.count = q.data.length
              q.then = ok => ok({ data:q.data, count:q.count })
            }
              return q
            }
            if (vidu && columns.startsWith('job_id,country,')) {
              q.data = [{ job_id: 'film-3012', ...row('BR', 2355) }, row(local ? 'BR' : 'US', (local ? 20000 : 60000) - 3780 + excesso)]
              q.count = 2
              return q
            }
            if (columns === 'refunded_at') return q
            if (table === 'chaves_de_motor') return q
            if (opts?.count) { q.count = table === 'credit_debits' ? 0 : 2; return q }
            reads++
            filters.push(table, columns)
            if (failure === 'throw') throw Error('read')
            q.data = race ? Array(reads === 1 ? 7 : race === 'fits' ? 8 : 9).fill(row('BR', 2355)) : filled ? Array(8).fill(row('BR', 2355)) : [row('US', 2355)]
            if (failure === 'error') q.error = Error('read')
            return q
          },
          eq(...a) { if (table === 'kling4_trial_films' && q.count !== 0) filters.push(a); return q },
          is(...a) { if (table === 'kling4_trial_films') filters.push(a); return q },
          gt() { return q }, gte() { return q }, in() { return q }, like() { return q }, neq() { return q },
          maybeSingle: async () => ({ data: null }),
        }
        return q
      },
      async rpc(name, data) { requests.push({ name, data }); return { data: { code, reserved_milliusd: 2355 } } },
    }
    const deps = {
      body: { prompt: 'My script', original_idea: 'My idea' }, ...logic, ...budget, ...retry, ...country, orchestrateKling4Trial, cinematicAdmin: db, cost: 1, billingReference: 'cinematic-test',
      vidu3112: { ativo: vidu }, generationId: 'film-3012', user: { id }, req: { headers: { get: () => pais } },
      activeBirthClaim: { debitConfirmed: true, billingReference: 'cinematic-test' },
      refundRenderCredits: async ref => { refunds.push(ref); return refund ? 1 : 0 },
      releaseCinematicClaim: async claim => { releases.push(claim); return { ok: true } },
      NextResponse: { json: (body, { status }) => ({ body, status }) }, ctxDespacho: () => state,
      writeServerEvent: async event => { events.push(event) }, scenes: [{}, {}, {}], kling4TrialCandidate: true,
      kling4Fala: { cabe: true }, kling4Timing: { clipSeconds: 15 }, novaTentativa1412: nova,
      porta0212: porta, retomadaSemH3_1012: robo, isPaidUser: paid, casaExata0212: house, falaExigida2412: spoken,
      refDoDebito1412: () => 'cinematic-test', reservaDaPorta0212: async () => ({ allowed: true }),
      envio0212: {}, kling4Posts: 0, aplicarSujeitoNoKling4: async () => {},
      tentarGemini2511: async () => {
        posts++
        if(saida==='recusa')throw new (load('lib/kling4Trial').Kling4TrialRefusedError)(0)
        if(saida==='exceção')throw Error('submit')
        return { requestId: 'receipt' }
      },
      pararSemFalaAgora2412: () => 'dialogue', enviarSoFalado2412: (_, deps) => deps.tentar(),
    }
    if(fotos){
      const h=createOfflineLoader({source:mutar,env:{FAL_KEY:'offline'},
        globals:{AbortController,setTimeout,clearTimeout,fetch:async ()=>{
          const request_id='foto-'+aceites.length
          aceites.push(request_id)
          return Response.json({request_id})
        }},
        mocks:{'@fal-ai/client':{fal:{config(){},queue:{
          status:async (_,p)=>{polls.push(custos.some(c=>c.metadata.request_id===p.requestId));return {status:'COMPLETED'}},
          result:async()=>({images:[]})}}},
          '@/lib/safety/contentModeration':{},'@/lib/serverEvents':{writeServerEvent:async e=>{
            custos.push({session_id:e.sessionId,metadata:{...e.metadata},reserva:requests.length})
            return true
          }}}})
      const conta=await gerarFotos({...deps,fotoComFichaLigada2612:()=>true,folhasCedo2712:null,fotosDeTexto3112:null,
        personagemRelatoFinal:null,quantidade:fotos===true?4:fotos,...h('lib/cinematic/custoFotos3112.ts'),
        ...h('lib/cinematic/folhaDoObjetoServer2612.ts')})
      if(abertura){
        const a=h('lib/hollywood/anchors.ts'), foto={scenePrompt:'A blue dinghy',styleSuffix:'',seed:10}
        await a.fotoQwen0201(foto,conta.qwen)
        await a.generateCinematicSceneStill({...foto,fluxAceito:conta.abertura})
        await h('lib/cinematic/personagemAjusteServer.ts').gerarStillComFolha({prompt:'A blue dinghy',imageUrls:['https://example.org/a.jpg'],aspect:'9:16',userId:id,engine:'test',pollWindowMs:1000,fichas:[],conta})
      }
    }
    exec ??= compile(codeForBranch, Object.keys(deps))
    const result = await exec(deps)
    return { result, posts, requests, reads, events, refunds, releases, state, filters, custos, aceites, polls }
  }
}

function conferirFotos(r,valores,pais='BR'){
  assert.equal(r.aceites.length,valores.length)
  assert.deepEqual(r.polls,valores.map(()=>true),'a cobrança deve estar gravada antes do primeiro poll')
  assert.deepEqual(r.custos.map(c=>c.metadata.request_id),r.aceites)
  assert.deepEqual(r.custos.map(c=>c.metadata.fotos_milliusd),valores)
  for(const c of r.custos){
    assert.equal(c.session_id,'film-3012')
    assert.equal(c.reserva,0)
    assert.equal(c.metadata.etapa,'inicio')
    assert.equal(c.metadata.pais_campanha,pais)
  }
}
async function fotosNoTeto(s) {
  const run = dispatch(s)
  for (const nova of [false,true]) {
    for (const op of [{}, {pais:'US',code:'cap'}]) {
      const a = await run({fotos:true,nova,...op})
      assert.equal(a.result.status,422)
      conferirFotos(a,[15,15,15,15],op.pais)
    }
    for (const local of [true,false]) for (const excesso of [-60,-59]) {
      const a = await run({nova,local,excesso,fotos:true,vidu:true,filled:false})
      conferirFotos(a,[15,15,15,15])
      assert.equal(a.posts,excesso===-60?1:0)
      if (!a.posts) {
        assert.deepEqual(a.result.body,full)
        assert.deepEqual(a.events.map(e=>e.metadata.grupo),[local?'outros':'geral'])
        assert.equal(a.refunds.length,1)
        assert.equal(a.requests.at(-1).name,'release_kling4_trial')
      }
    }
  }
}
await fotosNoTeto(source)
await assert.rejects(()=>fotosNoTeto(change(source,"tetoGeral3112 ? 'geral' : 'outros'","false ? 'geral' : 'outros'")),assert.AssertionError)

async function conferirTotal({cabemPerdas3112},custos,pais,valor){
  const fotos=[...custos,...custos,{session_id:'fora',metadata:{...custos[0].metadata,request_id:'ignorar',pais_campanha:false}}]
  for(const reserva of [null,'liberada','ativa'])for(const excesso of [0,1]){
    const filmes=[{job_id:'outro',...row(pais,(pais==='BR'?20000:60000)-valor+excesso-(reserva==='ativa'?2355:0))}]
    if(reserva)filmes.push({job_id:'film-3012',...row(pais,2355,null,reserva==='ativa'?null:reserva)})
    const db={from(t){
      const data=t==='events'?fotos:filmes
      return {select(){return this},in(){return this},eq(){return this},gte(){return this},gt(){return this},
        then(ok){ok({data,count:data.length})}}
    }}
    assert.equal(await cabemPerdas3112(db,pais,'2027-01-02'),!excesso,JSON.stringify({pais,reserva,valor,excesso}))
  }
}
async function saidas(s,mutar,mostrar=false){
  const run=dispatch(s,mutar)
  const tabela=[]
  for(const [saida,op,motivo] of [
    ['sucesso',{filled:false,excesso:-45},'ok'],
    ['teto geral',{pais:'US',code:'cap'},'geral'],
    ['teto regional',{},'outros'],
    ['unavailable',{filled:false,code:'unavailable'},'unavailable'],
    ['teto_24h',{filled:false,code:'teto_24h'},'teto_24h'],
    ['recusa',{filled:false,excesso:-45},'provider_refused'],
    ['exceção',{filled:false,excesso:-45},'provider_submit_failed'],
  ]){
    const r=await run({fotos:3,vidu:true,saida,...op})
    conferirFotos(r,[15,15,15],op.pais)
    if(saida.startsWith('teto ')){
      assert.equal(r.result.status,422)
      assert.equal(r.events.at(-1).metadata.grupo,motivo)
    }else assert.equal(r.result.reason??(r.result.job?'ok':'sem envio'),motivo)
    assert.equal(r.posts,Number(['sucesso','recusa','exceção'].includes(saida)))
    await conferirTotal(logic,r.custos,op.pais??'BR',45)
    tabela.push({saida,USD:r.custos.reduce((v,c)=>v+c.metadata.fotos_milliusd,0)/1000})
  }
  if(mostrar)console.table(tabela)
  const limite=await run({fotos:3,vidu:true,filled:false,excesso:-44})
  assert.equal(limite.posts,0)
  assert.equal(limite.result.status,422)
  const linha=s.split('\n').find(t=>t.includes('ctxDespacho().fotosComFicha2712 ='))
  const ctx={}, deps={ctxDespacho:()=>ctx,comFicha2712:['foto'],personagemRelatoFinal:null,
    ...load('lib/cinematic/soAFotoQueVai2712.ts'),response:{scene_fal_inputs:['foto']},cedo2712:{},naQueda2712:{}}
  await compile(linha,Object.keys(deps))(deps)
  assert.equal(ctx.fotosComFicha2712?.no_motor,1)
}
await saidas(source,undefined,true)
for(const [de,para] of [
  ['custoImagens3112 && !pedido.fluxAceito','personagemRelatoFinal && custoImagens3112 && !pedido.fluxAceito'],
  ['comFicha2712.length || personagemRelatoFinal','personagemRelatoFinal'],
])await assert.rejects(()=>saidas(change(source,de,para)),assert.AssertionError)
for(const [de,para] of [['await onAccepted(requestId)','void requestId'],['await onAccepted(requestId)',"await onAccepted('um-id')"]])
  await assert.rejects(()=>saidas(source,(f,t)=>f==='lib/falQueue.ts'?change(t,de,para):t),assert.AssertionError)
async function aberturaNoTeto(s) {
  const run=dispatch(s)
  for(const excesso of [-247,-246]){
    const r=await run({fotos:true,vidu:true,filled:false,excesso,abertura:true})
    conferirFotos(r,[15,15,15,15,12,25,150])
    assert.equal(r.posts,excesso===-247?1:0)
  }
}
await aberturaNoTeto(source)
for(const pais of ['BR','US']){
  const barrado=await dispatch(source)({pais,fotos:true,vidu:true,abertura:true,code:'cap'})
  assert.equal(barrado.result.status,422)
  assert.equal(barrado.posts,0)
  conferirFotos(barrado,[15,15,15,15,12,25,150],pais)
  const semReserva=m=>conferirTotal(m,barrado.custos,pais,247)
  await semReserva(logic)
  const estorno={...barrado.custos.at(-1),metadata:{...barrado.custos.at(-1).metadata,estorno:true}}
  await conferirTotal(logic,[estorno,...barrado.custos],pais,97)
  for(const [de,para] of [
    ['for (const [job_id, country] of paisDasFotos)','for (const [job_id, country] of [])'],
    ['paisDasFotos.delete(f.job_id)','void f'],
    ['p.metadata.pais_campanha === false','false'],
    ['pedidos.set(id,','pedidos.set(p.session_id,'],
    ['(porFilme.get(filme) ?? 0) + valor','valor'],
  ])await assert.rejects(()=>semReserva(createOfflineLoader({source:(f,t)=>f===policy?change(t,de,para):t})(policy)),assert.AssertionError)
}
console.log('OK fotos sem reserva, teto geral e por grupo, sem duplicar após a reserva')

async function suite(s) {
  const run = dispatch(s)
  for (const nova of [false, true]) for (const spoken of [false, true]) {
    for (const [pais, filled, code, grupo] of [['BR', true, 'ok', 'outros'], ['BR', false, 'cap', 'geral'], ['US', true, 'cap', 'geral']]) {
      const a = await run({ pais, filled, code, nova, spoken })
      assert.deepEqual(a.result, { status: 422, body: full })
      assert.equal(a.posts, 0)
      assert.equal(a.requests.length, grupo === 'geral' ? 1 : 0)
      assert.deepEqual(a.refunds, ['cinematic-test'])
      assert.deepEqual(a.releases[0].freeFilmDraft, { idea: 'My idea', script: 'My script' })
      assert.deepEqual(a.releases.map(r => [r.reason, r.reference]), [['free_films_full_today_refunded', 'cinematic-test']])
      assert.deepEqual(a.events.map(e => [e.name, e.metadata]), [['free_film_cap_reached', { grupo, pais }]])
      if (pais === 'BR') assert.deepEqual(a.filters, ['kling4_trial_films', 'country,reserved_milliusd,settled_milliusd,released_at,race_reserved',
        ['request_day', new Date().toISOString().slice(0, 10)], ['released_at', null]])
    }
    const fits = await run({ race: 'fits', spoken, nova })
    assert.deepEqual([fits.reads, fits.posts, fits.requests.length], [2, 1, 1])
    const concurrent = await run({ race: true, spoken, nova })
    assert.deepEqual(concurrent.requests.map(q => q.name), ['reserve_kling4_trial', 'release_kling4_trial'])
    assert.deepEqual([concurrent.posts, concurrent.refunds.length, concurrent.events[0]?.metadata.grupo], [0, 1, 'outros'])
    assert.deepEqual(concurrent.result.body, full)
    for (const options of [{ pais: 'US' }, { pais: null }, { failure: 'throw' }, { failure: 'error' }, { filled: false }]) {
      const a = await run({ ...options, nova, spoken })
      assert.equal(a.posts, 1)
      assert.equal(a.requests[0].name, 'reserve_kling4_trial')
      assert.equal(a.requests[0].data.p_cap_24h, nova ? false : undefined)
      assert.deepEqual([a.refunds.length, a.events.length], [0, 0])
      assert.equal(a.reads, 'pais' in options ? 0 : 2)
    }
  }
  for (const opts of [{ house: true }, { paid: true }, { porta: true }, { robo: true }]) {
    const a = await run(opts)
    assert.deepEqual([a.reads, a.posts, a.events.length, a.refunds.length], [0, 1, 0, 0])
  }
  for (const excesso of [0, 1]) {
    const a = await run({ vidu: true, filled: false, excesso })
    assert.equal(a.posts, 1 - excesso)
    assert.equal(a.refunds.length, excesso)
  }
  const pending = await run({ refund: false })
  assert.deepEqual([pending.result.status, pending.result.body.refunded, pending.posts, pending.refunds.length, pending.releases.length], [503, false, 0, 1, 0])
  assert.equal((await run({ spoken: true, filled: false, code: 'duplicate' })).result, 'dialogue')
  assert.equal((await run({ house: true, code: 'cap' })).result.engineUsed, 'seedance15_cap')
  const replay = compile(slice(s, "if (motivo === 'free_films_full_today_refunded'", 'const r = respostaDoPedidoFechado'), ['motivo','NextResponse'])
  assert.deepEqual(await replay({ motivo: 'free_films_full_today_refunded', NextResponse: { json: b => b } }), full)
}
// In-memory events row. Exercise the real claim insert, release and replay validation.
async function savedClaim() {
  const claims = load('lib/cinematic/claim')
  let current
  const db = { from(table) {
    assert.equal(table, 'events')
    const filters = []
    return {
      insert(data) { if (current) { this.duplicate = true; return this } current = { ...data, created_at: new Date().toISOString() }; return this },
      update(data) { this.patch = data; return this },
      eq(column, value) { filters.push([column, value]); return this },
      select() { return this },
      async maybeSingle() {
        if (this.duplicate) return { data: null, error: { code: '23505' } }
        if (!filters.every(([k, v]) => (k === 'metadata->>authority' ? current.metadata.authority : current[k]) === v)) return { data: null }
        current = { ...current, ...this.patch }
        return { data: current }
      },
    }
  } }
  const args = { db, userId: id, generationId: 'film-3012', secret: 'offline-fixture-only', fingerprint: 'a'.repeat(64),
    creditCost: 12, quality: 'cinematic_ai', engine: 'seedance' }
  assert.equal((await claims.acquireCinematicClaim(args)).kind, 'acquired')
  const freeFilmDraft = { idea: 'My idea', script: 'My script' }
  const release = { ...args, reason: 'free_films_full_today_refunded', reference: 'cinematic-test', freeFilmDraft }
  assert.equal((await claims.releaseCinematicClaim(release)).ok, true)
  assert.equal((await claims.releaseCinematicClaim(release)).ok, true)
  const { claim } = await claims.loadVerifiedCinematicClaim(args)
  assert.equal(claim.status, 'released')
  assert.equal(claim.falRequestIds.length, 0)
  assert.deepEqual({ ...claim.response.free_film_draft }, freeFilmDraft)
  assert.equal((await claims.loadVerifiedCinematicClaim({ ...args, userId: 'another' })).claim, null)
  assert.equal((await claims.acquireCinematicClaim(args)).kind, 'released')
}
await savedClaim()
await suite(source)
assert.match(read('app/api/events/route.ts'), /'free_film_cap_reached'/)
console.log('OK policy, UTC query, both reservations, speech, single refund, replay, exemptions')

const langStub = lang => ({ 'components/InterfaceLanguage.tsx': 'export const useInterfaceLanguage = () => ' + JSON.stringify(lang) })
async function mount(overrides = {}) {
  const langs = load('lib/ui/interfaceLanguage').menuLanguages().map(l => l.code)
  const copy = load('lib/ui/filmesGratisEsgotados').filmesGratisEsgotados
  assert.equal(langs.length, 9)
  for (const lang of [...langs, 'pt']) {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: lang === 'pt' ? 'pt-BR' : 'en-US' } })
    for (const click of [0, 1]) {
      const t = abrir({ fontes: { ...langStub(lang === 'pt' ? 'en' : lang), ...overrides } })
      const clicked = []
      await t.montar(React.createElement(t.m(sheet).default, { planos: () => clicked.push(0), guardar: () => clicked.push(1) }))
      const buttons = t.achar((_, tag) => tag === 'button')
      assert.deepEqual(buttons.map(b => t.texto(b)), [...copy[lang].slice(2)])
      assert.equal(t.texto(t.um(p => p.role === 'dialog', 'sheet')), copy[lang].join(''))
      assert.ok(t.um(p => p.lang === lang, 'language'))
      assert.deepEqual(clicked, [])
      buttons[click].props.onClick()
      buttons[1 - click].props.onClick()
      assert.deepEqual(clicked, [click])
    }
  }
  assert.deepEqual([...copy.en], ["Today's free films are taken", "Your script is saved. Come back tomorrow and it films for free, or film it now with a plan.", 'See plans', 'Keep my script'])
  assert.deepEqual([...copy.pt], ['Os filmes grátis de hoje acabaram', 'Seu roteiro está guardado. Volte amanhã e ele sai de graça, ou filme agora com um plano.', 'Ver planos', 'Guardar meu roteiro'])
}
await mount()
const t = abrir()
const drafts = t.m('lib/create/parte2DoRoteiro')
const pedido = { engine: 'seedance', duration: 15, language: 'en', aspect: '9:16', dialogue: null, text: 'My script', verbatim: true }
assert.ok(drafts.guardarFilmeAdiado(id, 'My idea', pedido))
assert.equal(drafts.filmeAdiadoGuardado('someone-else'), null)
const now = Date.now
try {
  Date.now = () => now() + 86400000
  assert.deepEqual(drafts.filmeAdiadoGuardado(id), { ideia: 'My idea', draft: pedido })
} finally { Date.now = now }
drafts.esquecerParte2(id, pedido.text)
assert.equal(drafts.filmeAdiadoGuardado(id), null)
const ui = read(client)
assert.ok(ui.indexOf("data?.reason === 'free_films_full_today'") < ui.indexOf("data?.reason === 'dialogue_not_possible'", ui.indexOf("fetch('/api/generate-video-cinematic'")))
assert.ok(ui.includes("editorPlansHref(destino, initialUserId, 'film', id)") && ui.includes('showFilmPlan && !filmeAdiado'))
// Execute the real client refusal and callbacks, including the existing opaque pricing receipt.
async function editor(click, stale = false, tela = ui, gaveta = {}) {
  const tab = abrir({ fontes: { ...langStub('en'), ...gaveta } })
  window.location.origin = 'https://example.org'
  let state, phase, naCaixa
  const dispatchedDraft = { ...pedido, text: 'My idea', verbatim: false }
  const env = {
    res: { status: 422 }, data: full, initialUserId: id, dispatchOwner: id, currentUserIdRef: { current: id },
    generationAttemptRef: { current: stale ? 'different' : 'film-3012' }, cinematicGenerationId: 'film-3012',
    dispatchedDraft, trimmed: 'HOOK (0-4s): [Pexels: old lighthouse] My script', original: dispatchedDraft.text, scriptMode: 'ai',
    guardarFilmeAdiado: tab.m('lib/create/parte2DoRoteiro').guardarFilmeAdiado,
    confirmouNaRevisaoRef: { current: 1 }, structuredScriptRef: { current: '' }, ideiaDoPlanoRef: { current: '' },
    pararNaCaixa(s) { naCaixa = s }, cleanScriptPreview: s => s.replace(/\[Pexels:[^\]]*\]/g, '').replace(/^HOOK \([^)]*\):/, '').trim(), setPhase(p) { phase = p }, setScriptMode() {}, setFilmeAdiado(s) { state = s },
  }
  await compile(slice(tela, "if (res.status === 422 && data?.reason === 'free_films_full_today'", "if (res.status === 422 && data?.motivo === 'conteudo'"), Object.keys(env))(env)
  if (stale) { assert.equal(state, undefined); return }
  assert.equal(phase, 'script_preview')
  assert.equal(env.generationAttemptRef.current, null)
  assert.equal(env.structuredScriptRef.current, 'HOOK (0-4s): [Pexels: old lighthouse] My script')
  // O que volta amanhã é o texto que a pessoa lê, e some depois do filme pelos dois botões: pelo texto da caixa ou pela ideia que voltou dos planos.
  const guardado = tab.m('lib/create/parte2DoRoteiro')
  assert.equal(naCaixa, 'My script')
  assert.equal(guardado.filmeAdiadoGuardado(id).draft.text, 'My script')
  guardado.esquecerParte2(id, 'another idea')
  assert.ok(guardado.filmeAdiadoGuardado(id))
  guardado.esquecerParte2(id, click ? 'My script' : 'My idea')
  assert.equal(guardado.filmeAdiadoGuardado(id), null)
  assert.equal(env.ideiaDoPlanoRef.current, 'My idea')
  assert.equal(state.aberto, true)
  const planCode = slice(ui, 'planos={() => {\n          setFilmeAdiado', '}} />}').replace('planos={() => {', '')
  const keepCode = slice(ui, 'guardar={() => setFilmeAdiado', '}\n        planos=').replace('guardar={() => ', '')
  const controls = {
    ...env, filmeAdiado: state, withIntentCampaign: u => u + '?intent_campaign=perrengue',
    validEditorFilmDraft: tab.m('lib/create/validEditorFilmDraft').validEditorFilmDraft,
    leaveFilmForLibrary: tab.m('lib/create/libraryFilmDraft').leaveFilmForLibrary,
    editorPlansHref: tab.m('lib/create/editorAttemptClient').editorPlansHref,
  }
  await compile(click ? keepCode : planCode, Object.keys(controls))(controls)
  assert.equal(state.aberto, false)
  assert.equal(phase, 'script_preview')
  if (click) { assert.deepEqual(tab.log.pushes, []); return }
  const u = new URL(tab.log.pushes[0])
  assert.equal(u.pathname, '/pricing')
  assert.equal(u.searchParams.get('intent_campaign'), 'perrengue')
  const key = u.searchParams.get('editor_attempt')
  assert.ok(key)
  const ticket = JSON.parse(sessionStorage.getItem('kineo:editor-attempts:1912')).find(x => x.id === key)
  assert.deepEqual(tab.m('lib/create/libraryFilmDraft').peekFilmDraft(id, ticket.draft), dispatchedDraft)
  assert.equal(tab.m('lib/create/libraryFilmDraft').peekFilmDraft('another', ticket.draft), null)
}
await editor(0)
await editor(1)
await editor(1, true)
console.log('OK sheet in 9 menu languages + pt-BR, clicks, next day, account isolation')

async function arrival(overrides = {}) {
  const page = abrir({ fontes: overrides })
  const utms = { utm_source: 'instagram', utm_medium: 'story & vídeo', utm_campaign: 'ano+novo?x=1' }
  await page.montar(React.createElement(page.m('app/perrengue/page').default, { searchParams: { ...utms, intent_campaign: 'bad', autostart: 'yes' } }))
  const links = () => page.achar(p => p.href?.startsWith('/create/')).map(n => new URL(n.props.href, 'https://example.org'))
  assert.deepEqual(links().map(u => u.pathname), ['/create/film', '/create/cartoon'])
  for (const index of [0, 1, 2]) {
    page.achar(p => p['aria-label']?.startsWith('Assistir a '))[index].props.onClick()
    await page.assentar()
    assert.equal(links().length, 3)
    for (const { searchParams: q } of links()) {
      for (const k of Object.keys(utms)) assert.equal(q.get(k), utms[k])
      assert.deepEqual(q.getAll('intent_campaign'), ['perrengue'])
      assert.equal(q.has('autostart'), false)
    }
  }
  for (const caminho of ['/perrengue', '/']) {
    const c = abrir({ caminho, fontes: { ...langStub('en'), ...overrides } })
    document.getElementById = () => null
    await c.montar(React.createElement(c.m('components/ConsentManager').default))
    const buttons = c.achar(p => p['data-consent'])
    assert.deepEqual(buttons.map(b => c.texto(b)), caminho === '/' ? ['Reject','Accept'] : ['Recusar','Aceitar'])
    assert.equal(buttons[0].props.style, buttons[1].props.style)
  }
}
await arrival()
console.log('OK entry links, clips, consent')

let killed = 0
for (const [a, b] of [['<= TETO','< TETO'], ['settled_milliusd ??','reserved_milliusd ??'], ['f.released_at == null','true'], ['paisQueCompra(iso)','false'], ["iso === 'XX'", 'false']]) {
  const mutant = createOfflineLoader({ source: (f, s) => f === policy ? change(s, a, b) : s })(policy)
  assert.throws(() => borders(mutant), assert.AssertionError)
  killed++
}
for (const [a,b] of [['const cheio = gratis3012 ?', 'const cheio = !novaTentativa1412 && gratis3012 ?'],
  ['grupoExcedido: () => conferirGrupo(true)', 'grupoExcedido: async () => false'],
  ['grupoExcedido: () => conferirGrupo(true)', 'grupoExcedido: () => conferirGrupo(false)'],
  ["kling4Trial.reason === 'cap'", "kling4Trial.reason === 'duplicate'"],
  ["if (gratis3012 && kling4Trial.reason === 'cap'", "if (!falaExigida2412 && gratis3012 && kling4Trial.reason === 'cap'"],
  ["const refunded = await releaseBirthClaim('free_films_full_today', { idea, script }).catch(() => false)", 'const refunded = true'],
  ["const refunded = await releaseBirthClaim('free_films_full_today'", "await confirmCinematicRefund(); const refunded = await releaseBirthClaim('free_films_full_today'"],
  ["return await pararNoTeto('outros')", "{ await tentarGemini2511(); return await pararNoTeto('outros') }"],
  ['&& !casaExata0212 && !isPaidUser', '&& !isPaidUser']]) {
  await assert.rejects(() => suite(change(source, a, b)), assert.AssertionError, a)
  killed++
}
await assert.rejects(() => editor(1, false, change(ui, 'text: textoLimpo, verbatim: true', 'text: trimmed, verbatim: true')), assert.AssertionError)
const parte2 = 'lib/create/parte2DoRoteiro.ts'
await assert.rejects(() => editor(0, false, ui, { [parte2]: change(read(parte2), 'onde === chaveAdiado && limpo === semCamera(r.parte1)', 'false') }), assert.AssertionError)
killed += 2
await assert.rejects(() => mount({ [sheet]: change(read(sheet), 'escolher(planos)', 'escolher(guardar)') }), assert.AssertionError)
await assert.rejects(() => arrival({ 'app/perrengue/page.tsx': change(read('app/perrengue/page.tsx'), "'utm_medium'", "'utm_content'") }), assert.AssertionError)
console.log('OK', killed + 3, 'mutants rejected')

