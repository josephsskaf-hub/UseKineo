// Relógio, conta, linha assinada e fila locais. Executa GET real, CAS e os dois adaptadores HTTP.
import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const FIX = JSON.parse(readFileSync('scripts/test-support/gemini-499143ac.json', 'utf8'))
const GEM = 'google/gemini-omni-flash/v1.2/reference-to-video', K4R = 'kling/v4/reference-to-video'
const copia = x => JSON.parse(JSON.stringify(x))
// banco falso: UMA linha de events; o update só passa com a assinatura anterior (a CAS real de updateClaim)
function bancoFalso(row) {
  const db = { row, updates: 0, rpcs: [] }
  db.from = () => {
    const filtros = []; let patch = null
    const valor = (k) => (k === 'metadata->>authority' ? db.row.metadata?.authority : db.row[k])
    const q = {
      select() { return q }, eq(k, v) { filtros.push([k, v]); return q }, update(p) { patch = p; return q },
      async maybeSingle() {
        await Promise.resolve()
        const casa = filtros.every(([k, v]) => valor(k) === v)
        if (patch) { if (!casa) return { data: null, error: null }; db.row = { ...db.row, ...JSON.parse(JSON.stringify(patch)) }; db.updates++; return { data: JSON.parse(JSON.stringify(db.row)), error: null } }
        return { data: casa ? JSON.parse(JSON.stringify(db.row)) : null, error: null }
      },
    }
    return q
  }
  db.rpc = async (nome, args) => { db.rpcs.push([nome, args]); return { data: null, error: { message: 'rpc falsa' } } }
  return db
}

const GEN = '3f1c2d3e-4b5a-4978-8a9b-0c1d2e3f4a5b', USER = '00000000-0000-0000-0000-00000000a0a0', SEGREDO = 'segredo-de-teste'
const T0 = Date.parse('2026-11-25T12:00:00.000Z'), MIN = 60_000
function nascimento(c, { gid = 'gem-1', extra = {}, job, fala } = {}) {
  const GEN = job
  const gem = c.m.geminiDoKling4(FIX.kling4_input, FIX.nomes)
  const marker = { version: 'kling4_trial_2810', engine_used: 'kling4', cost_usd: 2.355, country: 'BR', original_request_id: gid, submitted_at: new Date(T0).toISOString(),
    fallback_scenes: [0, 1, 2].map((i) => ({ prompt: 'Scene ' + i, duration: 6 })), fallback_response: { scenes: ['a', 'b', 'c'], scene_captions: ['', '', ''], scene_prompts: ['a', 'b', 'c'], clip_seconds: [6, 6, 6], clip_word_starts: [0, 0, 0] },
    motor_do_clipe: 'gemini_omni_flash', kling4_reserva: { model: K4R, input: FIX.kling4_input }, ...extra }
  const response = { generationId: GEN, quality: 'cinematic_ai', duration: 15, aspect: '9:16', fal_request_ids: [gid], fal_model: GEM, fal_models: [GEM], scene_fal_inputs: [gem], terminal_failed_jobs: [], kling4_trial: marker }
  if (fala) response.fala_exigida_2412 = { exigida: true }
  const claim = c.claim.__teste.withSignature(SEGREDO, { id: c.claim.cinematicClaimId(USER, GEN), userId: USER, generationId: GEN, status: 'settled', fingerprint: 'a'.repeat(64), creditCost: 1, quality: 'cinematic_ai', engine: 'seedance',
    falRequestIds: [gid], falModels: [GEM], authorizedCompletedUrls: [null], response, responseHash: c.claim.cinematicValueHash(response), resolutionReason: 'provider_submitted_and_debited', resolutionReference: '', startedAt: new Date(T0).toISOString(), completedAt: new Date(T0).toISOString(), resolvedAt: new Date(T0).toISOString() })
  const row = { id: claim.id, name: c.claim.CINEMATIC_CLAIM_EVENT, user_id: USER, path: c.claim.CINEMATIC_CLAIM_PATH, session_id: GEN, metadata: c.claim.__teste.metadataForClaim(claim), created_at: new Date(T0).toISOString() }
  return { claim, db: bancoFalso(row) }
}

const A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts', M = 'lib/cinematic/motorCaiu2912.ts'
const url = id => 'https://v3.fal.media/' + id + '.mp4'
// A bateria original, inclusive os mutantes e os bytes históricos, usa a política de 29/12.
// O argumento off de 29/12 continua controlando apenas MOTOR_CAIU_2912.
const mundo = criarMundo.bind(null, 'off')
const publico = criarMundo.bind(null, 'public')
function criarMundo(modo3012, mutante, off = false, dia = { total: 0 }, job = GEN, fala = false, base = false) {
  const conta = { valor: 2355, fechada: false, indisponivel: false, aoEnviar: [] }
  dia.total += conta.valor
  assert.ok(dia.total <= 60000, 'admissão de ' + job)
  // A prova PostgreSQL em test-motor-caiu-sql-2912 cobre os bloqueios reais.
  const movimentos = []
  const {ordem,mock}=tetoFolgado0201()
  const liquidar = async (nome, args) => {
    db.rpcs.push([nome,args])
    if (nome !== 'settle_kling4_trial' || args.p_job_id !== job || args.p_user_id !== USER) throw Error('RPC inesperada')
    if (conta.indisponivel) return {error:{code:'PGRST202'}}
    const op = args.p_result
    movimentos.push(op)
    if (conta.fechada || op === 'reserve_race' && conta.valor !== 2355) return {data:{code:'unchanged'}}
    const valor = {reserve_race:3584,both:3584,rejected_kling4:1229,omni:1229,kling4:2355,cancelled_omni:2355,cancelled_kling4:1229}[op]
    if (dia.total + valor - conta.valor > 60000) return {data:{code:'cap'}}
    dia.total += valor - conta.valor
    conta.valor = valor
    conta.fechada = op !== 'reserve_race'
    return {data:{code:'ok'}}
  }
  const posts = [], cancela = [], eventos = [], erros = []
  let agora = T0, db
  const estado = { 'gem-1': 'espera', 'gem-2': 'espera', kling: 'espera' }
  const resposta = (status, body) => ({ ok: status === 200, status, json: async () => body })
  const fetch = async (u, op = {}) => {
    if (op.method === 'POST') {
      conta.aoEnviar.push(conta.valor)
      ordem.push('POST')
      posts.push([u, JSON.parse(op.body)])
      if (estado.semRecibo && u.endsWith(GEM)) throw Error('tempo esgotado depois do POST')
      if (estado.recusaKling && u.endsWith(K4R)) return resposta(estado.recusaKling, {})
      return resposta(200, { request_id: u.endsWith(GEM) ? 'gem-' + (posts.filter(([rota]) => rota.endsWith(GEM)).length + 1) : 'kling' })
    }
    const id = u.split('/requests/')[1].split('/')[0]
    if (op.method === 'PUT') {
      cancela.push(id)
      if (estado.cancelamentoFalha) throw Error('indisponível')
      return resposta(200, {})
    }
    const st = estado[id]
    if (estado.atrasarConsulta && u.endsWith('/status')) {
      estado.atrasarConsulta=false
      await new Promise(resolve=>setTimeout(resolve,1100))
    }
    if (st === 'rede') throw Error('rede')
    if (st === 'timeout') throw Object.assign(Error('tempo esgotado'),{name:'TimeoutError'})
    if (st === 'api') return resposta(503, {})
    if (st === 'api504') return resposta(504, {})
    if (u.endsWith('/status')) return resposta(200, { request_id: id, status: st === 'fila' ? 'IN_QUEUE' : st === 'espera' ? 'IN_PROGRESS' : 'COMPLETED' })
    if (st === 'falhou504') return resposta(504, {detail:[{type:'downstream_service_unavailable',msg:'Downstream service unavailable'}]})
    return st === 'pronto' ? resposta(200, { video: { url: url(id) } })
      : resposta(st, { detail: [{ type: st === 422 ? 'content_policy' : 'downstream_service_unavailable' }] })
  }
  const load = createOfflineLoader({
    env: { FAL_KEY: 'offline', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: SEGREDO },
    globals: { setTimeout, clearTimeout, Date: class extends Date { static now() { return agora } }, fetch, AbortSignal,
      console: { error(...args) { erros.push(args) }, warn(){}, log(){} } },
    source(f,s) {
      if (base && (f === A || f === M)) s = execFileSync('git', ['show', '1eb43594f:' + f], {encoding:'utf8'})
      if (f === 'lib/cinematic/claim.ts') s += '\nexport const __teste = { withSignature, metadataForClaim }'
      if (mutante && f === mutante[0]) {
        assert.equal(s.split(mutante[1]).length, 2, 'alvo ' + mutante[1])
        s = s.replace(mutante[1], mutante[2])
      }
      if (f === M && !base) {
        s = s.replace(/(const MOTOR_BOM_DE_NOVO_3012: 'public' \| 'off' = )'(public|off)'/, `$1'${modo3012}'`)
        if (off) s = s.replace(/(const MOTOR_CAIU_2912: 'public' \| 'off' = )'public'/, "$1'off'")
      }
      // A resposta da época não levava os campos da tela de espera.
      if (off && f === 'lib/espera3112.ts') s = s.replace("Release = 'public'", "Release = 'off'")
      return s
    },
    mocks: {
      '@/lib/limiteCampanha3012':mock,
      'node:crypto': { ...crypto, randomUUID: () => 'f91c2d3e-4b5a-4978-8a9b-0c1d2e3f4a5b' },
      'next/server': { NextResponse: { json: (body,o) => ({ body: copia(body), status: o?.status ?? 200 }) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: USER } } }) } }) },
      '@supabase/supabase-js': { createClient: () => db }, '@fal-ai/client': { fal: {} },
      '@/lib/serverEvents': { writeServerEvent: async e => { eventos.push(copia(e)); return true } },
      '@/lib/credits/refund': { refundRenderCredits: assert.fail }, '@/lib/falAlert': {},
      '@/lib/kling4PaidAsyncStatus': { kling4PaidMarker: () => null },
      '@/lib/cinematic/falaPerdida2412': { filmeParadoSemFala2412: () => false },
      '@/lib/cinematic/sceneRecovery': { sceneRetryPollIdsMatch: () => false },
      '@/lib/cinematic/sceneFailureFinalizer': {}, '@/lib/kling4TrialFallback': { ensureKling4TrialFallback: assert.fail },
    },
  })
  const claim = load('lib/cinematic/claim.ts'), motor = load(M)
  if (!base) {
    assert.equal(motor.MOTOR_BOM_DE_NOVO_3012, modo3012)
    assert.equal(motor.MOTOR_CAIU_2912, off ? 'off' : 'public')
  }
  const extra = motor.MOTOR_CAIU_2912 === 'public' ? { motor_2912: { primeiro: 'gem-1', conta: true }, gemini_est_usd: 1.2285 } : {}
  const n = nascimento({ claim, m: load('lib/cinematic/geminiNaEsteira2511.ts') }, { extra, job, fala })
  db = n.db
  db.rpc = liquidar
  const args = { db, secret: SEGREDO, userId: USER, generationId: job }
  const { GET } = load('app/api/cinematic-clip-status/route.ts')
  const status = async (s,id='gem-1') => {
    agora = T0 + s * 1000
    const r = await GET({ nextUrl: new URL('https://offline.invalid/?generationId='+job+'&ids='+encodeURIComponent(JSON.stringify([id]))) })
    assert.equal(r.status,200,JSON.stringify([erros,r]))
    assert.ok(db.rpcs.every(([name,p])=>name==='settle_kling4_trial' && p.p_job_id===job && p.p_user_id===USER))
    if(off) assert.equal(db.rpcs.length,0)
    return r.body
  }
  const vigia = () => load('lib/cinematic/vigiaMotor2912.ts').vigiaMotor2912(args,T0,async ms => {
    agora += ms
    if (agora >= T0 + 160000) estado['gem-1']='pronto'
  })
  const cron = async segundo => {
    if (segundo !== undefined) agora = T0 + segundo * 1000
    const v = await claim.loadVerifiedCinematicClaim(args)
    return load('lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({ ...args, claim: v.claim })
  }
  return { ordem, conta, movimentos, args, posts, cancela, eventos, estado, status, vigia, cron, db, inicio: n.claim, motor, load }
}
async function prova(mutante, alvo) {
  for (const [s,erro] of [[31,504],[51,503],[91,504],[119,504],[120,504],[121,504],[33,422]]) {
    if (alvo && alvo !== s) continue
    const a = mundo(mutante)
    const novo = s <= 120 && erro !== 422
    a.estado['gem-1'] = erro
    await Promise.all([a.status(s), a.status(s), a.cron()])
    const pedido = novo ? a.inicio.response.scene_fal_inputs[0] : FIX.kling4_input
    assert.deepEqual(a.posts, [['https://queue.fal.run/' + (novo ? GEM : K4R), copia(pedido)]], 'envio em ' + s)
    assert.deepEqual(a.ordem,[novo?'reenvio':'kling','POST'],'enviou sem reservar')
    const ev = a.eventos.filter(e=>e.name==='gemini_esteira_reenvio_2912')
    assert.equal(ev.length,novo ? 1 : 0)
    if (novo) {
      assert.equal(ev[0].metadata.segundos,s)
      assert.ok(ev[0].metadata.erro)
      if(erro===504) assert.equal(ev[0].metadata.erro,'http_504')
      a.estado['gem-2'] = s === 31 ? 504 : 'pronto'
      const b = await a.status(s+5)
      if (s === 31) {
        assert.equal(a.posts.length,2)
        assert.equal(a.posts[1][0],'https://queue.fal.run/'+K4R)
        a.estado.kling = 'pronto'
        assert.equal((await a.status(60,'gem-2')).clips[0].url,url('kling'))
      } else assert.equal(b.clips[0].url,url('gem-2'))
    }
  }
  await corridaPorSilencio(mundo, mutante, alvo)
  if (alvo && alvo !== 'teto') return
  const b=mundo(mutante)
  b.estado['gem-1']=504
  await b.status(119)
  await b.status(150)
  assert.equal(b.posts.length,2,'os 150 s contam do primeiro envio')
  await vigiaEChaveAntiga(mutante)
}
async function corridaPorSilencio(criar, mutante, alvo) {
  for (const [segundo,ganha,empate,falha] of [[160,'gem-1'],[210,'gem-1'],[180,'kling'],[167,'gem-1',true],[170,'kling',false,true]]) {
    if (alvo && alvo !== segundo) continue
    const a = criar(mutante)
    await a.status(149)
    assert.equal(a.posts.length,0)
    await Promise.all([a.status(150),a.status(150),a.cron()])
    assert.equal(a.posts.length,1)
    assert.equal(a.cancela.length,0)
    a.estado[ganha] = 'pronto'
    if (empate) a.estado.kling = 'pronto'
    a.estado.cancelamentoFalha = falha
    await Promise.all([a.status(segundo),a.status(segundo),a.cron()])
    a.estado.kling = a.estado['gem-1'] = 'pronto'
    const filme = await a.status(segundo+1)
    assert.equal(filme.clips[0].url,url(ganha))
    assert.deepEqual(a.cancela,[ganha==='kling'?'gem-1':'kling'])
    const e = a.eventos.filter(e=>e.name==='corrida_dos_motores_2912')
    assert.equal(e.length,1)
    assert.deepEqual(e[0].metadata,{generation_id:GEN,vencedor:ganha==='kling'?'kling4':'omni',segundos:segundo,cancelado:!falha})
    assert.deepEqual(a.db.row.metadata.authorized_completed_urls,[url(ganha)])
    assert.equal(a.posts.length,1)
    assert.equal(a.db.row.metadata.credit_cost,1)
    assert.equal(a.db.row.metadata.status,'settled')
    assert.equal(a.db.row.metadata.resolution_reason,'provider_submitted_and_debited')
    const selo = a.load('lib/kling4TrialBudget.ts').seloDoFilmeGratis2511(a.db.row.metadata.response.kling4_trial,{engine_used:'kling4'})
    assert.equal(selo.cost_usd,3.584)
    assert.equal(a.conta.valor,3584)
    assert.deepEqual(a.movimentos,['reserve_race','both'])
    // O leitor de estado e o cron têm o mesmo render após a vitória.
    const {sendReadyOnce}=a.load('lib/lifecycle/sendReadyOnce1012.ts')
    const mails=[], locks=new Set()
    const mailDB={from(){return {select(){return this},eq(){return this},async in(){return {data:[]}},
      async insert({id}){if(locks.has(id))return {error:{code:'23505'}};locks.add(id);return {error:null}}}}}
    const avisar=async()=> {
      const vencedor=await a.cron()
      assert.equal(vencedor.url,url(ganha))
      return sendReadyOnce(mailDB,USER,'render-'+vencedor.url,async k=>{mails.push(k);return {status:200}})
    }
    await Promise.all([avisar(),avisar(),avisar()])
    assert.equal(mails.length,1)
  }
}
async function vigiaEChaveAntiga(mutante) {
  const c=mundo(mutante)
  let fundo
  const contexto = { [Symbol.for('@vercel/request-context')]: { get: () => ({waitUntil: p => { fundo=p }}) } }
  const pos = createOfflineLoader({globals:{globalThis: contexto}})('lib/posResposta.ts')
  assert.equal(pos.depoisDaResposta('motor-caiu-2912', c.vigia),true)
  assert.ok(fundo)
  await fundo
  assert.equal(c.posts.length,1)
  assert.equal((await c.cron()).url,url('gem-1'))
  // Interrupção do waitUntil: a aba sumiu aos 149 s. O cron com batida
  // recente ainda pula uma rodada e depois usa a mesma trava do leitor.
  const perdido=mundo()
  const {clientStillAlive}=perdido.load('lib/strandedRescue.ts')
  await perdido.status(149)
  assert.equal(clientStillAlive(T0+149000,T0+180000),true)
  assert.equal(clientStillAlive(T0+149000,T0+240000),false)
  await perdido.cron(240)
  assert.equal(perdido.posts.length,1)
  await perdido.status(241)
  assert.equal(perdido.posts.length,1)
  const d=mundo(mutante,true)
  const bytes=JSON.stringify(d.db.row)
  assert.deepEqual(await d.status(210),{pending:true,clips:[],allDone:false,anyDone:false,done:0,total:1,failed:0,retry_after_ms:3000})
  assert.equal(JSON.stringify(d.db.row),bytes)
  assert.deepEqual(d.posts,[])
  d.estado['gem-1']=504
  await d.status(211)
  assert.equal(d.posts[0][0],'https://queue.fal.run/'+K4R)
  // A RPC da reserva não troca um evento já marcado como Omni.
  // O reparo precisa registrar H3 e o teto numa única gravação.
  const B=c.load('lib/kling4TrialBudget.ts')
  const linha={id:await B.idDoEventoDoFilmeGratis(USER,GEN),name:'free_film_engine_used',user_id:USER,metadata:{engine_used:'omni',race_reserved:true}}
  const historico=bancoFalso(linha)
  const tabela=historico.from
  historico.from=()=>{const q=tabela();q.then=(s,f)=>q.maybeSingle().then(s,f);return q}
  const marker={...c.db.row.metadata.response.kling4_trial,engine_used:'seedance15_fallback',fallback_started:true}
  assert.equal(await B.gravarMotorRealDaReserva3011(historico,{userId:USER,jobId:GEN,modelo:'minimax/h3-max-turbo/text-to-video',marker}),true)
  assert.equal(historico.updates,1)
  assert.equal(historico.row.metadata.motor_real,'h3_max_turbo')
  assert.equal(historico.row.metadata.cost_usd,3.584)
}
// Exercita a guarda de nascimento da rota, inclusive a chave desligada e
// a separação dos filmes que nunca podem reservar um segundo pedido.
const rota = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const guarda = rota.slice(rota.indexOf('    const disputa2912'),rota.indexOf('    let semMargem0201'))
assert.doesNotMatch(rota,/reservarOmni2912|settle_kling4_trial/)
// Só o envio incerto do motor reserva acerta o teto na rota: os dois podem ter cobrado, e isso vem antes do segundo envio.
assert.equal(rota.match(/acertarTeto2912\(/g).length,1)
assert.match(rota,/if \(!porta\) await acertarTeto2912\(a, 'both'\)/)
assert.ok(guarda.length>0)
for (const [chave,segundos,desenho,clipe] of [
  ['public',15,false,15], ['off',15,false,15], ['public',15,true,15], ['public',30,false,15], ['public',15,false,18],
]) {
  const entrada = { MOTOR_CAIU_2912:chave, duration:segundos, desenhoInfantil:{ativo:desenho}, kling4Timing:{clipSeconds:clipe} }
  const executar = new Function(...Object.keys(entrada),guarda+';return disputa2912')
  assert.equal(executar(...Object.values(entrada)),chave==='public' && segundos===15 && !desenho && clipe===15)
}
// a99dcedf0. Cada resumo cobre os bytes de resposta, envios, cancelamentos,
// eventos e linha assinada. Relógio e UUID são fixos em mundo().
for (const [segundo,estado,esperado] of [
  [31, 504, "2147ef1968d14e22176f9952f8b6936e203ca1067e136deec471d4545297896f"],
  [51, "rede", "0d2ebd113967e7fd1f10c3a3c54deea6401b6af5db1ec79e04934f0363f2db72"],
  [119, "api", "0d2ebd113967e7fd1f10c3a3c54deea6401b6af5db1ec79e04934f0363f2db72"],
  [121, 504, "d2cc4b6ab30f215eeffc6be6480aa539bcde84ca43db1c9d9e9cbcf7759228e1"],
  [30, 422, "6681531c67784b23535b8b5ce8ca0a94f49d25944e13adfb6909624210fc286f"],
  [150, "espera", "0d2ebd113967e7fd1f10c3a3c54deea6401b6af5db1ec79e04934f0363f2db72"],
  [160, "pronto", "4d924b6e7a3ba62297e9f24c7dbe28c8a2ab18a246a702f1bb2e137f9640adf5"],
  [210, "espera", "0d2ebd113967e7fd1f10c3a3c54deea6401b6af5db1ec79e04934f0363f2db72"],
]) {
  const a=mundo(undefined,true)
  a.estado['gem-1']=estado
  const body=await a.status(segundo)
  const bytes=JSON.stringify({body,posts:a.posts,cancela:a.cancela,eventos:a.eventos,row:a.db.row})
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),esperado,'off a99dcedf0 em '+segundo)
}
async function dinheiro(mutante, alvo, criar = mundo) {
  if (!alvo || alvo==='omni') {
    const a=criar(mutante)
    a.estado['gem-1']='pronto'
    await a.status(60)
    assert.equal(a.conta.valor,1229)
    const B=a.load('lib/kling4TrialBudget.ts')
    const selo=B.seloDoFilmeGratis2511(a.inicio.response.kling4_trial,{engine_used:'omni',settled_milliusd:1229})
    assert.equal(selo.cost_usd,1.229)
  }
  if (!alvo || alvo==='cap') {
    const dia={total:56417}
    const a=criar(mutante,false,dia)
    await a.status(150)
    await a.status(155)
    assert.equal(a.posts.length,0)
    assert.deepEqual(a.movimentos,['reserve_race'])
    a.estado['gem-1']=504
    // Sem corrida, a leitura normal ainda deve ver a falha depois de 1 s.
    a.estado.atrasarConsulta=true
    await a.status(166)
    assert.equal(a.posts.length,1)
    assert.equal(a.posts[0][0],'https://queue.fal.run/'+K4R)
    a.estado.kling='pronto'
    assert.equal((await a.status(185)).clips[0].url,url('kling'))
    assert.deepEqual(a.movimentos,['reserve_race','kling4'])
    assert.equal(dia.total,58772)
    const cheio={total:56416}
    const e=criar(mutante,false,cheio)
    await e.status(150)
    assert.equal(e.posts.length,1)
    assert.equal(cheio.total,60000)
  }
  if (!alvo) {
    const a=criar()
    a.db.rpc=async()=>{throw Error('sem conexão')}
    await a.status(150)
    assert.equal(a.posts.length,0)
    a.estado['gem-1']='pronto'
    assert.equal((await a.status(154)).clips[0].url,url('gem-1'))
    assert.equal(a.conta.valor,2355)
    assert.equal(a.motor.usaTeto2912({motor_2912:{conta:true},porta_0212:'assinante'}),false)
    assert.equal(a.motor.usaTeto2912({motor_2912:{conta:true,porta:true}}),false)
    assert.equal(a.motor.usaTeto2912({motor_2912:{teto:5532}}),false)
  }
  if (!alvo) for (const [status,valor] of [[422,1229],[408,3584]]) {
    const a=criar()
    a.estado.recusaKling=status
    await a.status(150)
    a.estado['gem-1']='pronto'
    await a.status(155)
    assert.equal(a.conta.valor,valor)
    assert.equal(a.conta.fechada,true)
  }
  if (!alvo || alvo==='ausente') {
    const a=criar(mutante)
    a.conta.indisponivel=true
    await a.status(150)
    assert.equal(a.posts.length,0)
    a.estado['gem-1']='pronto'
    assert.equal((await a.status(161)).clips[0].url,url('gem-1'))
    assert.equal(a.conta.valor,2355)
    assert.equal(a.conta.fechada,false)
  }
  for (const [motor,fila,falha,valor] of [
    ['kling',true,false,2355],['gem-1',true,false,1229],['gem-1',true,true,3584],['kling',false,false,3584],
  ]) {
    if(alvo && alvo!=='fila') continue
    const a=criar(mutante)
    await a.status(150)
    a.estado[motor]='pronto'
    a.estado[motor==='kling'?'gem-1':'kling']=fila?'fila':'espera'
    a.estado.cancelamentoFalha=falha
    await a.status(160)
    assert.equal(a.conta.valor,valor,JSON.stringify({motor,fila,falha,acoes:a.movimentos}))
  }
  if (alvo) return
  const dia={total:0}
  for(let n=1;n<=40;n++){
    const job='3f1c2d3e-4b5a-4978-8a9b-0c1d2e3f4a'+String(n).padStart(2,'0')
    const a=criar(undefined,false,dia,job)
    if(n===26) assert.equal(dia.total,24*1229+3584+2355)
    if(n===5 || n===16){
      a.estado['gem-1']=504
      if (criar===publico) await a.status(26) // nos dois modos o reenvio sai aos 51 s
      await a.status(51)
      assert.equal(a.posts.length,1)
      assert.equal(a.conta.valor,2355)
      assert.deepEqual(a.movimentos,[])
      a.estado['gem-2']='pronto'
    } else {
      if(n===22) await a.status(150)
      a.estado['gem-1']='pronto'
    }
    await a.status(n===22?160:75)
    assert.equal(a.conta.valor,n===22?3584:1229)
    assert.equal(a.conta.fechada,true)
    const antes=dia.total
    await a.motor.acertarTeto2912(a.args,'omni')
    assert.equal(dia.total,antes)
    if(n===30 || n===40){
      assert.equal(dia.total,n===30?39225:51515)
      console.log(n,'filmes, duas quedas cedo com reenvio entregue e uma corrida dupla:',dia.total,'milésimos')
    }
  }
}
async function leituraCedo(mutante) {
  for (const falha of ['api','rede','timeout']) {
    const a=mundo(mutante)
    a.estado.cancelamentoFalha=true
    a.estado['gem-1']=falha
    await Promise.all([a.status(51),a.status(51),a.cron()])
    assert.equal(a.posts.length,0,'leitura cedo não reenvia nem troca de motor')
    assert.deepEqual(a.cancela,[])
    assert.deepEqual(a.movimentos,[])
    assert.equal(a.eventos.some(e=>e.name==='gemini_esteira_reenvio_2912'),false)
    a.estado['gem-1']='pronto'
    assert.equal((await a.status(65)).clips[0].url,url('gem-1'))
    assert.deepEqual(a.movimentos,['omni'])
    assert.equal(a.conta.valor,1229)
  }
}
async function leituraAntesDaCorrida(mutante) {
  for (const reenvio of [false,true]) {
    const a=mundo(mutante)
    if (reenvio) {
      a.estado['gem-1']=504
      await a.status(31)
    }
    const ativo=reenvio?'gem-2':'gem-1'
    a.estado[ativo]='api'
    await a.status(reenvio?51:121)
    a.estado[ativo]='rede'
    await a.status(149)
    assert.equal(a.posts.length,Number(reenvio),'leitura não antecipa Kling')
    assert.deepEqual(a.movimentos,[])
    await Promise.all([a.status(150),a.cron()])
    assert.deepEqual(a.movimentos,['reserve_race'])
    assert.equal(a.posts.at(-1)[0],'https://queue.fal.run/'+K4R)
    assert.equal(a.conta.aoEnviar.at(-1),3584)
    a.estado.kling='pronto'
    await a.status(170)
    assert.deepEqual(a.movimentos,['reserve_race','both'])
  }
  // O cron atrasado pede o complemento uma vez. A consulta seguinte usa a queda normal.
  const b=mundo(mutante,false,{total:56417})
  b.estado['gem-1']='api504'
  await b.cron(370)
  assert.equal(b.posts.length,0)
  await b.status(400)
  assert.deepEqual(b.movimentos,['reserve_race'])
  assert.deepEqual(b.conta.aoEnviar,[2355])
}
async function klingSozinho(a, segundo, erro) {
  const antes=a.posts.length
  await Promise.all([a.status(segundo),a.status(segundo),a.cron(segundo)])
  assert.equal(a.posts.length,antes+1,'Kling sozinho aos '+segundo+' s')
  assert.equal(a.posts.at(-1)[0],'https://queue.fal.run/'+K4R)
  assert.deepEqual(a.cancela,['gem-1'])
  await a.status(segundo+1)
  await a.cron(segundo+2)
  assert.equal(a.posts.length,antes+1)
  assert.deepEqual(a.movimentos,['reserve_race'])
  const quedas=a.eventos.filter(e=>e.name==='gemini_esteira_queda')
  assert.equal(quedas.length,1)
  if (erro) assert.equal(quedas[0].metadata.erro,erro)
  assert.equal(a.eventos.some(e=>e.name==='corrida_dos_motores_2912'),false)
  a.estado.kling='pronto'
  assert.equal((await a.status(segundo+3)).clips[0].url,url('kling'))
  assert.deepEqual(a.movimentos,['reserve_race','kling4'])
  assert.equal(a.conta.valor,2355)
}
async function complementoNegado(mutante, estado='api504', prazo=360) {
  const a=mundo(mutante,false,{total:56417})
  a.estado['gem-1']=estado
  for (const s of [51,149,150,151,240,prazo-1]) await a.status(s)
  assert.deepEqual(a.posts,[])
  assert.deepEqual(a.cancela,[])
  assert.deepEqual(a.movimentos,['reserve_race'])
  assert.equal(a.eventos.filter(e=>e.name==='gemini_esteira_queda').length,0)
  await klingSozinho(a,prazo,estado==='api504'?'api_fora · http_504':null)
}
async function reenvioSemRecibo(mutante) {
  for (const cabe of [true,false]) {
    const a=mundo(mutante,false,{total:cabe?56416:56417})
    a.estado['gem-1']='falhou504'
    a.estado.semRecibo=true
    await Promise.all([a.status(51),a.status(51),a.cron()])
    assert.deepEqual(a.movimentos,['reserve_race'],'reenvio incerto exige complemento')
    assert.equal(a.db.row.metadata.response.kling4_trial.motor_2912.reenvio,'incerto')
    assert.equal(a.posts[0][0],'https://queue.fal.run/'+GEM)
    if (!cabe) {
      assert.deepEqual(a.conta.aoEnviar,[2355])
      const consulta=await a.load('lib/cinematic/geminiNaEsteira2511.ts').pollGeminiTrialVideo('gem-1',{apiKey:'offline'})
      assert.equal(consulta.erro,'http_504 · downstream_service_unavailable · Downstream service unavailable')
      await klingSozinho(a,52,'http_504')
      assert.deepEqual(a.conta.aoEnviar,[2355,2355])
      continue
    }
    assert.deepEqual(a.conta.aoEnviar,[2355,3584])
    assert.equal(a.posts[1][0],'https://queue.fal.run/'+K4R)
    // A fila do primeiro ID não diz nada sobre o reenvio sem ID.
    a.estado['gem-1']='fila'
    a.estado.kling='pronto'
    assert.equal((await a.status(90)).clips[0].url,url('kling'))
    assert.deepEqual(a.movimentos,['reserve_race','both'])
    assert.equal(a.conta.valor,3584)
    assert.equal(a.conta.fechada,true)
  }
}
async function falaExigida(mutante, criar = mundo) {
  const novo = () => criar(mutante, false, undefined, GEN, true)
  const a = novo()
  const simultaneas = s => Promise.all([a.cron(s), a.cron(s), a.cron(s)])
  for (const [i, [fim, envio]] of [[31,31],[72,82],[115,135],[190,230]].entries()) {
    const id = 'gem-' + (i + 1)
    for (const estado of ['fila','espera','api504','rede']) {
      a.estado[id] = estado
      assert.equal((await a.cron(fim - 1)).kind, 'pending')
      assert.equal(a.posts.length, i)
    }
    a.estado[id] = 'falhou504'
    await simultaneas(fim)
    if (envio > fim) {
      await simultaneas(envio - 0.001)
      assert.equal(a.posts.length, i, 'intervalo desde a falha')
      await simultaneas(envio)
    }
    assert.equal(a.posts.length, i + 1, 'um vencedor por reenvio')
    assert.deepEqual(a.posts[i], ['https://queue.fal.run/' + GEM, copia(a.inicio.response.scene_fal_inputs[0])])
    const ev = a.eventos.filter(e => e.name === 'gemini_esteira_reenvio_2912')
    assert.equal(ev.length, i + 1)
    assert.equal(ev[i].metadata.reenvio, i + 1)
    assert.equal(ev[i].metadata.segundos, envio)
  }
  a.estado['gem-5'] = 'falhou504'
  await simultaneas(260)
  assert.equal((await a.cron(261)).kind, 'fala_perdida')
  assert.equal(a.posts.length, 4)
  const recuperado = novo()
  recuperado.estado['gem-1'] = recuperado.estado['gem-2'] = 'falhou504'
  await recuperado.cron(31)
  await recuperado.cron(72)
  await recuperado.cron(82)
  recuperado.estado['gem-3'] = 'pronto'
  assert.equal((await recuperado.cron(120)).url, url('gem-3'))
  assert.equal(recuperado.posts.length, 2)
  assert.deepEqual(recuperado.movimentos, ['omni'])
  for (const [segundo, esperado] of [[359.999, 1], [360, 0], [361, 0]]) {
    const b = novo()
    b.estado['gem-1'] = 'falhou504'
    await b.cron(segundo)
    assert.equal(b.posts.length, esperado)
    b.estado['gem-2'] = 'pronto'
    assert.equal((await b.cron(370)).kind, esperado ? 'kling_done' : 'fala_perdida')
  }
  const b = novo()
  b.estado['gem-1'] = b.estado['gem-2'] = 'falhou504'
  await b.cron(300)
  await b.cron(355)
  assert.equal((await b.cron(360)).kind, 'fala_perdida')
  assert.equal(b.posts.length, 1)
  const c = novo()
  c.estado.semRecibo = true
  c.estado['gem-1'] = 'falhou504'
  await c.cron(31)
  assert.equal((await c.cron(80)).kind, 'fala_perdida')
  assert.equal(c.posts.length, 1, 'POST sem recibo nunca se repete')
  const d = novo()
  d.estado['gem-1'] = 422
  assert.equal((await d.cron(31)).kind, 'fala_perdida')
  assert.equal(d.posts.length, 0)
}
// A aba guarda o pedido de um reenvio e o robô troca de novo: todo pedido já trocado continua achando o filme.
async function pedidoDoMeio(mutante) {
  const a = mundo(mutante, false, undefined, GEN, true), batidas = () => a.eventos.filter(e => e.name === 'cinematic_client_poll').length
  a.estado['gem-1'] = a.estado['gem-2'] = a.estado['gem-3'] = 'falhou504'
  for (const s of [31, 72, 82, 115, 135]) await a.cron(s)
  assert.equal(a.posts.length, 3)
  assert.equal(batidas(), 0)
  for (const [i, id] of ['gem-1', 'gem-2', 'gem-3', 'gem-4'].entries()) {
    const r = await a.status(140 + i, id)
    assert.equal(r.pending, true, id)
    assert.deepEqual(r.sceneRetryIds, id === 'gem-4' ? undefined : ['gem-4'], id)
    assert.equal(batidas(), i + 1, 'batida de ' + id)
  }
  // Pedido que nunca foi deste filme: não acha, e não segura o robô.
  await assert.rejects(a.status(145, 'gem-9'), e => e.code === 'ERR_ASSERTION' && e.actual === 404)
  assert.equal(batidas(), 4, 'batida de quem não achou')
  a.estado['gem-4'] = 'pronto'
  for (const id of ['gem-2', 'gem-3', 'gem-1', 'gem-4']) assert.equal((await a.status(150, id)).clips[0].url, url('gem-4'), id)
  assert.equal(a.posts.length, 3)
  assert.deepEqual(a.movimentos, ['omni'])
}
async function relogios(mutante, apenas, criar = mundo) {
  for (const [prova, estado, consulta, limite] of [
    ['P2-A','api504',361,715], ['P2-B','rede',360.5,719.999],
    ['P2-C','fila',900,1255], ['P2-D','espera',361,null], ['P2-D','espera',1800,2155],
  ]) {
    if (apenas && prova !== apenas) continue
    const a = criar(mutante, false, undefined, GEN, true)
    const envios = prova === 'P2-B' ? [[359.999]] : [[31],[72,82],[115,135],[315,355]]
    for (const [i,instantes] of envios.entries()) {
      a.estado['gem-' + (i+1)] = 'falhou504'
      for (const s of instantes) await a.cron(s)
    }
    const id = 'gem-' + (envios.length+1)
    a.estado[id] = estado
    const r = await a.cron(consulta)
    assert.equal(r.kind, 'pending', prova)
    const motor = r.claim.response.kling4_trial.motor_2912
    assert.equal(motor.desde, T0 + envios.at(-1).at(-1)*1000)
    assert.equal(motor.reenviosFala, envios.length)
    if (limite === null) {
      a.estado[id] = 'pronto'
      assert.equal((await a.cron(500)).url, url(id))
    } else {
      assert.equal((await a.cron(limite - 0.001)).kind, 'pending', prova)
      assert.equal((await a.cron(limite)).kind, 'fala_perdida', prova)
    }
    assert.equal(a.posts.length, envios.length)
  }
}
async function narrado(base, mutante) {
  const a = mundo(mutante, false, {total:56417}, GEN, false, base)
  a.estado['gem-1'] = 'falhou504'
  const resultados = [await a.cron(31)]
  a.estado['gem-2'] = 'api504'
  resultados.push(await a.cron(150))
  resultados.push(await a.cron(361))
  return JSON.stringify([resultados,a.posts,a.eventos,a.movimentos,a.cancela])
}
await relogios()
for (const [prova, quando] of [
  ['P2-A', "c.erro?.includes('http_504')"], ['P2-B', "c.erro?.includes('rede')"],
  ['P2-C', "c.status === 'pending'"], ['P2-D', "c.status === 'processing' && !c.apiFora"],
]) {
  const mutante = [A,'decisaoDoGemini(c, idadeDoPedido)',`decisaoDoGemini(c, ${quando} ? idade : idadeDoPedido)`]
  await assert.rejects(relogios(mutante, prova), {code:'ERR_ASSERTION', message:new RegExp('^'+prova)})
}
const referencia = await narrado(true)
assert.equal(await narrado(false), referencia)
assert.notEqual(await narrado(false,[A,'const idadeDoPedido = falado &&','const idadeDoPedido =']), referencia)
console.log('OK P2-A/B/C/D e narrado byte a byte vs 1eb43594f')
await falaExigida()
for (const [de, para] of [
  ['[0, 10_000, 20_000, 40_000]', '[0, 10_000, 20_000, 40_000, 0]'],
  ...['10_000','20_000','40_000'].map(n => ['[0, 10_000, 20_000, 40_000]', '[0, 10_000, 20_000, 40_000]'.replace(n, '0')]),
  ['TETO_FALA_MS = 360_000', 'TETO_FALA_MS = 360_001'],
  ['reenvio: feitos + 1', 'reenvio: 1'],
  ['!semRecibo && espera', 'espera'],
  ['if (!ini?.ok) return pendente', 'if (!ini?.ok && !falado) return pendente'],
]) {
  await assert.rejects(falaExigida([A,de,para]), e => e.code === 'ERR_ASSERTION' && !e.message.includes('alvo '), de)
}
console.log('OK fala exigida e contraprovas')
await pedidoDoMeio()
const ROTA = 'app/api/cinematic-clip-status/route.ts', T = 'lib/kling4TrialAsyncStatus.ts'
for (const m of [
  [A, ', anteriores: [...(base.anteriores ?? []), gid].slice(-6)', ''],
  [A, '[...(base.anteriores ?? []), gid].slice(-6)', '[gid]'],
  [T, 'motor.anteriores.includes(ids[0])', 'false'],
  [T, 'motor.anteriores.includes(ids[0])', 'true'],
  [ROTA, 'if (!paidMarker) abaViva()', ''],
  [ROTA, 'if (!paidMarker && !kling4TrialPollIdsMatch(requestedIds, claim)', 'abaViva(); if (!paidMarker && !kling4TrialPollIdsMatch(requestedIds, claim)'],
]) await assert.rejects(pedidoDoMeio(m), e => e.code === 'ERR_ASSERTION' && !e.message.includes('alvo '), m[1])
console.log('OK pedido do meio, dono, batida e contraprovas')
await leituraCedo()
await leituraAntesDaCorrida()
await complementoNegado()
await complementoNegado(undefined,'fila',900)
await complementoNegado(undefined,'espera',1800)
await reenvioSemRecibo()
await prova()
await dinheiro()
console.log('OK rota, relógio, duas abas, cron, vigia, débito preservado, teto, off')
const mudancas = [
  [A,"!semPedido && usaTeto2912(marker) && !await reservarEnvio0201(args, 'reenvio')","false"],
  [A,'idade <= 120_000','idade < 120_000'],
  [A,'idade <= 120_000','idade <= 121_000'],
  [A,'!motor.reenvio &&','true &&'],
  [A,'idade >= SILENCIO_2912','idade > SILENCIO_2912'],
  [A,'idade >= SILENCIO_2912','idade >= 149_000'],
  [A,'corrida || d.motivo','false || d.motivo'],
  [A,'cancelado: cancelou','cancelado: true'],
  [A,'segundos: Math.floor(idade / 1000), erro','segundos: 0, erro'],
  [A,"!await acertarTeto2912(args, 'reserve_race')","true"],
  [M,'if (http) return http.toLowerCase()',"if (http) return 'incorreto'"],
  [A,"if (pronto.status === 'done' && pronto.url)","if (pronto.status === 'done' && pronto.url && pronto.motor !== 'kling4')"],
]
for(const [i,m] of mudancas.entries()){
  const alvo = [31,120,121,31,160,160,160,170,31,160,31,180][i]
  await assert.rejects(prova(m,alvo),e=>e.code==='ERR_ASSERTION' && !e.message.includes('alvo '),'sobreviveu '+(i+1))
  console.log('reprovado',i+1)
}
const custos = [
  [A,"await acertarTeto2912(args, 'omni')","await acertarTeto2912(args, 'kling4')",'omni'],
  [A,"naFila && cancelou","cancelou",'fila'],
  [A,"naFila && cancelou","naFila",'fila'],
  [A,"? 'cancelled_kling4' : 'cancelled_omni'","? 'cancelled_omni' : 'cancelled_kling4'",'fila'],
  [M,"return !error && data?.code === 'ok'","return !error",'cap'],
  [M,"return !error && data?.code === 'ok'","return !!error || data?.code === 'ok'",'ausente'],
  [A,"!motor.semCorrida &&","true &&",'cap'],
]
for(const [i,[file,antes,depois,alvo]] of custos.entries()){
  await assert.rejects(dinheiro([file,antes,depois],alvo),e=>e.code==='ERR_ASSERTION' && !e.message.includes('alvo '),'sobreviveu custo '+(i+1))
  console.log('reprovado custo',i+1)
}
for (const [teste,arquivo,antes,depois] of [
  [leituraCedo,M,"if (c.status !== 'failed') return null",''],
  [leituraAntesDaCorrida,A,'if (erro) d =','if (erro || c.apiFora) d ='],
  [reenvioSemRecibo,A,'semRecibo || (silencio','false || (silencio'],
]) {
  await assert.rejects(teste([arquivo,antes,depois]),e=>e.code==='ERR_ASSERTION' && !e.message.includes('alvo '),'sobreviveu '+teste.name)
  console.log('reprovado',teste.name)
}
const preso=[A,'const corrida = !motor?.semCorrida &&',
  "if (motor?.semCorrida && (semRecibo || (d.acao === 'queda' && c.status !== 'failed'))) return pendente\n  const corrida ="]
for (const [teste,segundo] of [[complementoNegado,360],[reenvioSemRecibo,52]]) {
  await assert.rejects(teste(preso),e=>e.code==='ERR_ASSERTION' && e.message.includes('Kling sozinho aos '+segundo+' s'))
  console.log('reprovado filme preso',teste.name)
}

// Na política pública o 504 é do trabalho, não da consulta. Dois leitores e o
// cron disputam cada transição, inclusive no último milissegundo de espera.
async function narradoPublico(mutante) {
  const gem = 'https://queue.fal.run/' + GEM, kling = 'https://queue.fal.run/' + K4R
  for (const cabe of [true,false]) {
    const dia = {total:cabe ? 56416 : 56417}
    const a = publico(mutante,false,dia)
    const juntos = s => Promise.all([a.status(s),a.status(s),a.cron(s)])
    const pedido = [gem,copia(a.inicio.response.scene_fal_inputs[0])]
    const reserva = [kling,copia(FIX.kling4_input)]
    a.estado['gem-1'] = a.estado['gem-2'] = 'falhou504'
    await juntos(31)
    assert.deepEqual(a.posts,[])
    await juntos(55.999)
    assert.deepEqual(a.posts,[])
    await juntos(56)
    assert.deepEqual(a.posts,[pedido])
    assert.deepEqual(a.movimentos,[])
    await juntos(87)
    assert.deepEqual(a.posts,[pedido,reserva])
    assert.deepEqual(a.movimentos,['reserve_race'])
    assert.equal(dia.total,cabe ? 60000 : 58772)
    await juntos(131.999)
    assert.equal(a.posts.length,2)
    await juntos(132)
    assert.deepEqual(a.posts,cabe ? [pedido,reserva,pedido] : [pedido,reserva])
    assert.deepEqual(a.conta.aoEnviar,cabe ? [2355,2355,3584] : [2355,2355])
    const tentativas = a.eventos.filter(e=>e.name==='gemini_esteira_reenvio_2912').map(e=>e.metadata)
    const segunda = {generation_id:GEN,segundos:56,erro:'http_504',tentativa:2,esperou_ms:25000}
    assert.deepEqual(tentativas,cabe ? [segunda,{generation_id:GEN,tentativa:3,esperou_ms:45000}] : [segunda])
    if (!cabe) {
      a.estado.kling='pronto'
      assert.equal((await a.status(160,'gem-2')).clips[0].url,url('kling'))
      assert.deepEqual(a.movimentos,['reserve_race','kling4'])
      assert.equal(dia.total,58772)
      continue
    }
    a.estado.kling='fila'
    a.estado['gem-3']='pronto'
    await juntos(160)
    a.estado.kling='pronto'
    assert.equal((await a.status(161,'gem-2')).clips[0].url,url('gem-3'))
    assert.equal((await a.status(162)).clips[0].url,url('gem-3'))
    assert.deepEqual(a.cancela,['gem-1','kling'])
    assert.deepEqual(a.movimentos,['reserve_race','cancelled_kling4'])
    assert.equal(dia.total,56416+1229)
    assert.deepEqual(a.eventos.filter(e=>e.name==='corrida_dos_motores_2912').map(e=>e.metadata),
      [{generation_id:GEN,vencedor:'omni',segundos:160,cancelado:true,por:'segunda_chance'}])
  }
}

await narradoPublico()
for (const [de,para] of [['25_000','24_999'],['25_000','25_001'],['45_000','44_999'],['45_000','45_001']]) {
  await assert.rejects(narradoPublico([M,de,para]),e=>e.code==='ERR_ASSERTION' && !e.message.includes('alvo '),'sobreviveu '+para)
}
for (const recusa of ['gem-1','gem-2']) {
  const a=publico()
  a.estado['gem-1']='falhou504'
  a.estado[recusa]=422
  for (const s of [31,56,87,132,160]) await a.status(s)
  const rotas=a.posts.map(([rota])=>rota.split('/').slice(3).join('/'))
  assert.deepEqual(rotas,recusa==='gem-1' ? [K4R] : [GEM,K4R])
  assert.deepEqual(a.movimentos,[])
}
await falaExigida(undefined,publico)
await relogios(undefined,undefined,publico)
await corridaPorSilencio(publico)
await dinheiro(undefined,undefined,publico)
console.log('OK 3012 public: 25 s, Kling imediato, +45 s, 4 mutantes, recusa, fala, silêncio aos 150 s e teto')
