// Relógio, conta, linha assinada e fila locais. Executa GET real, CAS e os dois adaptadores HTTP.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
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
function nascimento(c, { gid = 'gem-1', extra = {} } = {}) {
  const gem = c.m.geminiDoKling4(FIX.kling4_input, FIX.nomes)
  const marker = { version: 'kling4_trial_2810', engine_used: 'kling4', cost_usd: 2.355, country: 'BR', original_request_id: gid, submitted_at: new Date(T0).toISOString(),
    fallback_scenes: [0, 1, 2].map((i) => ({ prompt: 'Scene ' + i, duration: 6 })), fallback_response: { scenes: ['a', 'b', 'c'], scene_captions: ['', '', ''], scene_prompts: ['a', 'b', 'c'], clip_seconds: [6, 6, 6], clip_word_starts: [0, 0, 0] },
    motor_do_clipe: 'gemini_omni_flash', kling4_reserva: { model: K4R, input: FIX.kling4_input }, ...extra }
  const response = { generationId: GEN, quality: 'cinematic_ai', duration: 15, aspect: '9:16', fal_request_ids: [gid], fal_model: GEM, fal_models: [GEM], scene_fal_inputs: [gem], terminal_failed_jobs: [], kling4_trial: marker }
  const claim = c.claim.__teste.withSignature(SEGREDO, { id: c.claim.cinematicClaimId(USER, GEN), userId: USER, generationId: GEN, status: 'settled', fingerprint: 'a'.repeat(64), creditCost: 1, quality: 'cinematic_ai', engine: 'seedance',
    falRequestIds: [gid], falModels: [GEM], authorizedCompletedUrls: [null], response, responseHash: c.claim.cinematicValueHash(response), resolutionReason: 'provider_submitted_and_debited', resolutionReference: '', startedAt: new Date(T0).toISOString(), completedAt: new Date(T0).toISOString(), resolvedAt: new Date(T0).toISOString() })
  const row = { id: claim.id, name: c.claim.CINEMATIC_CLAIM_EVENT, user_id: USER, path: c.claim.CINEMATIC_CLAIM_PATH, session_id: GEN, metadata: c.claim.__teste.metadataForClaim(claim), created_at: new Date(T0).toISOString() }
  return { claim, db: bancoFalso(row) }
}

const A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts', M = 'lib/cinematic/motorCaiu2912.ts'
const url = id => 'https://v3.fal.media/' + id + '.mp4'
function mundo(mutante, off = false) {
  const posts = [], cancela = [], eventos = [], erros = []
  let agora = T0, db
  const estado = { 'gem-1': 'espera', 'gem-2': 'espera', kling: 'espera' }
  const resposta = (status, body) => ({ ok: status === 200, status, json: async () => body })
  const fetch = async (u, op = {}) => {
    if (op.method === 'POST') {
      posts.push([u, JSON.parse(op.body)])
      return resposta(200, { request_id: u.endsWith(GEM) ? 'gem-2' : 'kling' })
    }
    const id = u.split('/requests/')[1].split('/')[0]
    if (op.method === 'PUT') {
      cancela.push(id)
      if (estado.cancelamentoFalha) throw Error('indisponível')
      return resposta(200, {})
    }
    const st = estado[id]
    if (st === 'rede') throw Error('rede')
    if (st === 'api') return resposta(503, {})
    if (u.endsWith('/status')) return resposta(200, { request_id: id, status: st === 'espera' ? 'IN_PROGRESS' : 'COMPLETED' })
    return st === 'pronto' ? resposta(200, { video: { url: url(id) } })
      : resposta(st, { detail: [{ type: st === 422 ? 'content_policy' : 'downstream_service_unavailable' }] })
  }
  const load = createOfflineLoader({
    env: { FAL_KEY: 'offline', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: SEGREDO },
    globals: { setTimeout, clearTimeout, Date: class extends Date { static now() { return agora } }, fetch, AbortSignal,
      console: { error(...args) { erros.push(args) }, warn(){}, log(){} } },
    source(f,s) {
      if (f === 'lib/cinematic/claim.ts') s += '\nexport const __teste = { withSignature, metadataForClaim }'
      if (mutante && f === mutante[0]) {
        assert.equal(s.split(mutante[1]).length, 2, 'alvo ' + mutante[1])
        s = s.replace(mutante[1], mutante[2])
      }
      if (off && f === M) s = s.replace("= 'public'", "= 'off'")
      return s
    },
    mocks: {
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
  const extra = motor.MOTOR_CAIU_2912 === 'public' ? { motor_2912: { primeiro: 'gem-1', teto: motor.tetoMotor2912([{},{},{}]) }, gemini_est_usd: 1.2285 } : {}
  const n = nascimento({ claim, m: load('lib/cinematic/geminiNaEsteira2511.ts') }, { extra })
  db = n.db
  const args = { db, secret: SEGREDO, userId: USER, generationId: GEN }
  const { GET } = load('app/api/cinematic-clip-status/route.ts')
  const status = async (s,id='gem-1') => {
    agora = T0 + s * 1000
    const r = await GET({ nextUrl: new URL('https://offline.invalid/?generationId='+GEN+'&ids='+encodeURIComponent(JSON.stringify([id]))) })
    assert.equal(r.status,200,JSON.stringify([erros,r]))
    assert.equal(db.rpcs.length,0)
    return r.body
  }
  const vigia = () => load('lib/cinematic/vigiaMotor2912.ts').vigiaMotor2912(args,T0,async ms => {
    agora += ms
    if (agora >= T0 + 160000) estado['gem-1']='pronto'
  })
  const cron = async () => {
    const v = await claim.loadVerifiedCinematicClaim(args)
    return load('lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({ ...args, claim: v.claim })
  }
  return { posts, cancela, eventos, estado, status, vigia, cron, db, inicio: n.claim, motor, load }
}
async function prova(mutante, alvo) {
  for (const [s,erro] of [[31,504],[51,'rede'],[91,'api'],[119,504],[120,504],[121,504],[33,422]]) {
    if (alvo && alvo !== s) continue
    const a = mundo(mutante)
    const novo = s <= 120 && erro !== 422
    a.estado['gem-1'] = erro
    await Promise.all([a.status(s), a.status(s), a.cron()])
    const pedido = novo ? a.inicio.response.scene_fal_inputs[0] : FIX.kling4_input
    assert.deepEqual(a.posts, [['https://queue.fal.run/' + (novo ? GEM : K4R), copia(pedido)]], 'envio em ' + s)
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
  for (const [segundo,ganha,empate,falha] of [[160,'gem-1'],[210,'gem-1'],[180,'kling'],[167,'gem-1',true],[170,'kling',false,true]]) {
    if (alvo && alvo !== segundo) continue
    const a = mundo(mutante)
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
    assert.equal(selo.cost_usd,5.532)
  }
  if (alvo && alvo !== 'teto') return
  const b=mundo(mutante)
  b.estado['gem-1']=504
  await b.status(119)
  await b.status(150)
  assert.equal(b.posts.length,2,'os 150 s contam do primeiro envio')
  const c=mundo(mutante)
  await c.vigia()
  assert.equal(c.posts.length,1)
  assert.equal((await c.cron()).url,url('gem-1'))
  const d=mundo(mutante,true)
  const bytes=JSON.stringify(d.db.row)
  assert.deepEqual(await d.status(210),{pending:true,clips:[],allDone:false,anyDone:false,done:0,total:1,failed:0,retry_after_ms:3000})
  assert.equal(JSON.stringify(d.db.row),bytes)
  assert.deepEqual(d.posts,[])
  d.estado['gem-1']=504
  await d.status(211)
  assert.equal(d.posts[0][0],'https://queue.fal.run/'+K4R)
  const teto = c.motor.tetoMotor2912([{clipSeconds:8},{clipSeconds:8},{clipSeconds:8}])
  assert.equal(teto,5772)
  let total = 56583
  const fake = { from(t) {
    let antigo,novo
    return { select(){return this},eq(k,v){if(k==='reserved_milliusd') antigo=v;return this},update(v){novo=v.reserved_milliusd;return this},
      async maybeSingle(){
        if(t==='kling4_trial_films')return {data:{request_day:'2026-12-29',reserved_milliusd:2355}}
        if(novo!==undefined){if(antigo!==total)return {data:null};total=novo}
        return {data:{reserved_milliusd:total}}
      } }
  } }
  const ok=await Promise.all(['a','b'].map(id=>c.motor.reservarOmni2912(fake,USER,id,teto)))
  assert.equal(ok.filter(Boolean).length,1)
  assert.equal(total,60000)
  // A RPC da reserva não troca um evento já marcado como Omni.
  // O reparo precisa registrar H3 e o teto numa única gravação.
  const B=c.load('lib/kling4TrialBudget.ts')
  const linha={id:await B.idDoEventoDoFilmeGratis(USER,GEN),name:'free_film_engine_used',user_id:USER,metadata:{engine_used:'omni'}}
  const historico=bancoFalso(linha)
  const tabela=historico.from
  historico.from=()=>{const q=tabela();q.then=(s,f)=>q.maybeSingle().then(s,f);return q}
  const marker={...c.inicio.response.kling4_trial,engine_used:'seedance15_fallback',fallback_started:true}
  assert.equal(await B.gravarMotorRealDaReserva3011(historico,{userId:USER,jobId:GEN,modelo:'minimax/h3-max-turbo/text-to-video',marker}),true)
  assert.equal(historico.updates,1)
  assert.equal(historico.row.metadata.motor_real,'h3_max_turbo')
  assert.equal(historico.row.metadata.cost_usd,5.532)
}
// Exercita a guarda de nascimento da rota, inclusive a chave desligada e
// a separação dos filmes que nunca podem reservar um segundo pedido.
const rota = readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const guarda = rota.slice(rota.indexOf('    let disputa2912'),rota.indexOf('    const tentarGemini2511'))
assert.equal(rota.split('if (!await cabeOmni2912()) return null').length,3)
for (const [chave,segundos,desenho,clipe,autoriza] of [
  ['public',15,false,15,true], ['public',15,false,15,false], ['off',15,false,15,true],
  ['public',15,true,15,true], ['public',30,false,15,true], ['public',15,false,18,true],
]) {
  let reservas=0
  const entrada = { MOTOR_CAIU_2912:chave, duration:segundos, desenhoInfantil:{ativo:desenho}, kling4Timing:{clipSeconds:clipe},
    tetoMotor2912:mundo().motor.tetoMotor2912, scenes:[{},{},{}], porta0212:false, retomadaSemH3_1012:false,
    reservarOmni2912:async(db,uid,id,teto)=>{reservas++;assert.equal(teto,5532);return autoriza},
    cinematicAdmin:{},user:{id:USER},generationId:GEN }
  const executar = new Function(...Object.keys(entrada),guarda+';return cabeOmni2912().then(ok=>[ok,disputa2912])')
  const elegivel=chave==='public' && segundos===15 && !desenho && clipe===15
  assert.deepEqual(await executar(...Object.values(entrada)),[!elegivel||autoriza,elegivel&&autoriza])
  assert.equal(reservas,Number(elegivel))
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
await prova()
console.log('OK rota, relógio, duas abas, cron, vigia, débito preservado, teto, off')
const mudancas = [
  [A,'idade <= 120_000','idade < 120_000'],
  [A,'idade <= 120_000','idade <= 121_000'],
  [A,'!motor.reenvio &&','true &&'],
  [A,'idade >= SILENCIO_2912','idade > SILENCIO_2912'],
  [A,'idade >= SILENCIO_2912','idade >= 149_000'],
  [A,'corrida || d.motivo','false || d.motivo'],
  [A,'cancelado: cancelou','cancelado: true'],
  [A,'segundos: Math.floor(idade / 1000), erro','segundos: 0, erro'],
  [M,'n + extra > 60000','n + extra >= 60000'],
  [M,'if (http) return http.toLowerCase()',"if (http) return 'incorreto'"],
  [A,"if (pronto.status === 'done' && pronto.url)","if (pronto.status === 'done' && pronto.url && pronto.motor !== 'kling4')"],
]
for(const [i,m] of mudancas.entries()){
  const alvo = [120,121,31,160,160,160,170,31,'teto',31,180][i]
  await assert.rejects(prova(m,alvo),e=>e.code==='ERR_ASSERTION' && !e.message.includes('alvo '),'sobreviveu '+(i+1))
  console.log('reprovado',i+1)
}
