import * as asyncHooks from 'node:async_hooks'
// Rotas, claim HMAC, CAS, mutex e wire reais. Relógio, fal, banco e estorno em memória.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
const plain = x => JSON.parse(JSON.stringify(x))
const read = path => fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const ids = ['old-request-id', 'meio', 'fim']
const omni = 'google/gemini-omni-flash/v1.2/reference-to-video'
const status = 'app/api/cinematic-clip-status/route.ts'
const cron = read('app/api/cron/finish-stranded-renders/route.ts')
const nodes = ts.createSourceFile('cron.ts', cron, ts.ScriptTarget.Latest, true).statements
const coleta = ts.transpileModule(nodes.filter(n => ['collectFinishedClips','retentarCenasDoFilme'].includes(n.name?.text))
  .map(n => n.getText()).join('\n'), { compilerOptions: { target: 9, module: 1 } }).outputText
class NextRequest {
  constructor(url, init = {}) { this.nextUrl = new URL(url); this.headers = new Headers(init.headers); this.body = init.body }
  async json() { return JSON.parse(this.body) }
}
const original = (n) => ({ duration: n, prompt: 'A woman opens the front door and walks into a sunny garden.',
  aspect_ratio: '9:16', image_urls: ['https://fixture.invalid/folha.jpg'], resolution: '720p' })
let mutante
function mundo({ falhas = [1], outcomes, legado, semRecibo, off, onFetch } = {}) {
  let refunds = 0
  const jobs = Object.fromEntries(ids.map((id,i) => [id, falhas.includes(i) ? 504 : 'ok']))
  const fal = { config() {}, queue: {
    async status(model, { requestId: id }) {
      return { request_id: id, status: !jobs[id] ? 'IN_PROGRESS' : 'COMPLETED' }
    },
    async result(model, { requestId: id }) {
      const code = jobs[id]
      if (code === 'ok') return { data: { video: { url: 'https://fixture.invalid/' + id + '.mp4' } } }
      throw Object.assign(Error('fixture'), { status: code, body: { detail: code === 504 ? [{ type: 'downstream_service_unavailable' }] :
        code === 422 ? 'content policy' : code === 400 ? 'insufficient credits' : '' } })
    },
  } }
  const w = fixture({ model: omni, outcomes, onFetch, noRequestId: semRecibo, noReadyClip: true, notTerminal: true,
    source(file, text) {
      if (off && file.endsWith('/longoNaoCai3112.ts')) text = text.replace("'off' = 'public'", "'off' = 'off'")
      if (mutante && file.endsWith('/' + mutante[0] + '.ts')) text = text.replace(mutante[1], mutante[2])
      return text
    },
    mocks: {
      'next/server': { NextRequest, NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200, json: async () => body }) } },
      '@/lib/openai': { pickHighlightWord: text => text.split(' ')[0] },
      '@fal-ai/client': { fal }, 'node:async_hooks':asyncHooks,
      '@/lib/serverEvents': { writeServerEvent: async () => true },
      '@/lib/credits/refund': { refundRenderCredits: async () => (++refunds, 21) },
      '@/lib/kling4TrialAsyncStatus': { kling4TrialPollIdsMatch: (a,c) => JSON.stringify(a) === JSON.stringify(c.falRequestIds), advanceKling4TrialStatus: async ({claim}) => ({ kind: 'ordinary', claim }) },
      '@/lib/kling4PaidAsyncStatus': { kling4PaidMarker: () => null, kling4PaidPollIdsMatch: () => false },
    },
  })
  const identity = { db: w.db, secret: w.secret, generationId: w.generationId, userId: w.userId }
  const segundos = [12,12,11]
  const reserva = w.load('@/lib/cinematic/reservaLongo3112').reservaLongo3112
  const reservas = segundos.map(n => reserva({ duration: n, aspectRatio: '9:16', input: original(n),
    planosCurtos: [0,1].map(i => ({ cenaIndice: i, start: i*6, end: i ? n : 6, prompt: 'The woman walks down the path, shot ' + i })) },
    original(n), [{ stillUrl: 'https://fixture.invalid/cena.jpg' }]))
  w.updateBirth(md => {
    md.fal_request_ids = ids.slice(); md.fal_models = ids.map(() => omni); md.authorized_completed_urls = ids.map(() => null)
    md.quality = 'cinematic_ai'
    Object.assign(md.response, { quality: md.quality, duration: 35, fal_model: omni, fal_models: md.fal_models, fal_request_ids: md.fal_request_ids,
      scene_fal_inputs: segundos.map(original), clip_seconds: segundos, clip_word_starts: [0,2,4], voiceover_script: 'First scene. Middle scene. Final scene.',
      omni_multibloco_0612: { blocos_segundos: segundos }, ...(!legado && !off && { reservas_3112: reservas }) })
  })
  w.advance(90000)
  const claim = async () => (await w.claims.loadVerifiedCinematicClaim(identity)).claim
  const rota = w.load(status)
  const poll = async () => rota.GET(new NextRequest('https://fixture.invalid/?generationId=' + w.generationId + '&ids=' + encodeURIComponent(JSON.stringify(ids))))
  const ctx = { fal, process: {env:{FAL_KEY:'fixture'}}, console: {warn(){}}, STALE_SCENE_MINUTES: 120,
    ...w.load('@/lib/cinematic/motorCaiu2812'), ...w.load('@/lib/cinematic/blocoPerdido2612'), ...w.load('@/lib/cinematic/sceneRecovery') }
  vm.runInNewContext(coleta, ctx)
  const rotina = async () => {
    const c = await claim(), rastro = { prontas: [], falhas: [], mortasPorIdade: [] }
    const coleta = await ctx.collectFinishedClips(c.falRequestIds, c.falModels, 3, rastro, false, c.authorizedCompletedUrls)
    if (!rastro.falhas.length) return coleta
    return ctx.retentarCenasDoFilme({ ...identity, admin: w.db, genId: w.generationId, claimAgeMin: 3, rastro })
  }
  return { ...w, identity, jobs, claim, reservas, poll, rotina, refunds: () => refunds,
    sinais: () => w.events.filter(e => e.name === 'longo_nao_cai_3112').map(e => e.metadata) }
}
async function onda() {
  const w = mundo({ falhas: [0,1,2] })
  let r = await w.poll()
  assert.equal(r.status, 200, JSON.stringify(w.logs))
  assert.ok(r.body.recuperandoLongo && r.body.failed === 0 && !r.body.allDone)
  w.advance(24999); await w.poll(); assert.equal(w.posts.length,0)
  w.advance(1); await Promise.all([w.poll(),w.poll(),w.rotina()])
  assert.equal(w.posts.length,3, JSON.stringify(w.logs))
  assert.deepEqual(w.posts.map(p=>p.body),[12,12,11].map(original))
  w.advance(92000)
  for(const id of (await w.claim()).falRequestIds) w.jobs[id] = 504
  await Promise.all([w.rotina(), w.poll(), w.poll()])
  assert.equal(w.posts.length,6, JSON.stringify(w.logs))
  const c = await w.claim()
  assert.deepEqual(plain(c.response.scene_fal_inputs), plain(w.reservas.map(r=>r.input)))
  for(const [i,id] of c.falRequestIds.entries()) {
    assert.equal(c.falModels[i], 'kling/v4/reference-to-video')
    const b = w.posts[3+i].body
    assert.equal(b.duration, [12,12,11][i]); assert.equal(b.generate_audio,false)
    assert.equal(b.aspect_ratio,'9:16'); assert.equal(b.multi_prompt.reduce((s,p)=>s+p.duration,0),b.duration)
    assert.deepEqual(b.image_urls, ['https://fixture.invalid/folha.jpg','https://fixture.invalid/cena.jpg'])
    w.jobs[id] = 'ok'
  }
  w.advance(90000)
  r = await w.poll()
  assert.ok(r.body.allDone && r.body.done === 3 && !w.refunds(),JSON.stringify(r))
  assert.equal(w.sinais().length,6)
  for(const m of w.sinais()) {
    assert.deepEqual(Object.keys(m).sort(),['bloco','esperou_ms','http','passo'])
    assert.equal(m.http,504)
    if(m.passo === 'omni_2') assert.equal(m.esperou_ms,25000)
  }
  assert.equal(w.load('@/lib/filmEngineUsed').filmEngineUsed(await w.claim()),'mixed:kling4,omni')
}
async function duas(w) {
  await w.poll()
  w.advance(25000)
  await w.poll()
  assert.equal(w.posts.length,1)
  w.jobs['new-request-id-1'] = 504
  w.advance(80000)
  await w.poll()
}
async function misto() {
  const w = mundo()
  await duas(w)
  assert.equal(w.posts.length,2)
  assert.deepEqual(plain((await w.claim()).falModels),[omni,'kling/v4/reference-to-video',omni])
  w.jobs['new-request-id-2'] = 'ok'
  assert.equal((await w.poll()).body.done,3)
  const c = await w.claim()
  const code = w.load('@/lib/filmEngineUsed').filmEngineUsed(c)
  assert.equal(code,'mixed:kling4,omni')
  const label = w.load('@/lib/engineLabel').engineLabelFor(c.quality,code)
  assert.match(label,/Kling 4/); assert.match(label,/Omni/)
  const urls = c.authorizedCompletedUrls
  const plan = w.load('@/lib/cinematic/klingShots').alignSignedClipPlanWith(c.response,urls,urls,[11,12])
  assert.deepEqual(plain(plan.seconds),[12,12,11])
  assert.deepEqual(plain(plan.wordStarts),[0,2,4])
  const source = w.load('@/lib/compose').buildCreatomateSource({
    clipUrls: urls, clipSeconds: plan.seconds, clipSpeech: plan, omniMultiBloco: true, sceneCaptions:['A','B','C'],
    aspect:'9:16', duration:35, realAudioDuration:34.7, quality:c.quality, voiceoverScript:c.response.voiceover_script,
    voiceoverUrl:'https://fixture.invalid/voice.mp3',
    whisperWords: plan.narrationWords.map((word,i)=>({word,start:i*5,end:i*5+1})),
  })
  const videos = source.elements.filter(e=>e.type === 'video' && e.track === 2)
  assert.deepEqual(plain(videos.map(e=>e.source)),plain(urls))
  assert.ok(videos.every((e,i)=>e.volume === '0%' && !e.loop && (!i || e.time > videos[i-1].time) && parseFloat(e.speed ?? '100') >= 80))
  assert.ok(source.height > source.width && source.elements.some(e=>e.type === 'audio' && e.source.endsWith('voice.mp3')))
  assert.ok(source.elements.some(e=>e.type === 'text'))
  assert.equal(w.load('@/lib/cinematic/blocoPerdido2612').faltaBloco2612(c.response,2,3),true)
}


async function finalKling(outcome) {
  const w = mundo({ outcomes: [200,outcome] })
  await duas(w)
  assert.equal(w.posts.length,2)
  if (outcome === 200) {
    w.jobs['new-request-id-2'] = 504
    await w.poll()
  }
  w.advance(59999); await w.poll(); assert.equal(w.posts.length,2)
  w.advance(1); await w.poll(); assert.equal(w.posts.length,3)
  assert.deepEqual(w.posts[2].body,original(12))
  assert.equal((await w.claim()).falModels[1], omni)
  w.jobs['new-request-id-3'] = 504
  assert.equal((await w.poll()).status,502)
  w.advance(40*60000); await w.poll()
  assert.equal(w.posts.length,3); assert.equal(w.refunds(),1)
  assert.equal(w.sinais().at(-1).passo,'devolveu')
}
async function teto(tipo) {
  const w = mundo({legado: tipo === 'legado'})
  if (tipo === 'cheio') w.events.push({name:'kling4_longo_reserva_3112',id:'outra',user_id:'outra',metadata:{custo:19000},created_at:new Date(Date.now()+90000).toISOString()})
  if (tipo === 'leitura') {
    const from = w.db.from
    w.db.from = t => { const q = from(t); q.lt = () => { throw Error('offline') }; return q }
  }
  await duas(w)
  assert.equal(w.posts.length,1)
  if (tipo !== 'legado') assert.equal(w.sinais().at(-1).passo,'teto')
  for (const [i,ms] of [60000,120000,180000].entries()) {
    w.advance(ms-1); await w.poll()
    assert.equal(w.posts.length,i+1,tipo)
    w.advance(1); await w.poll()
    assert.equal(w.posts.length,i+2,tipo)
    assert.deepEqual(w.posts.at(-1).body,original(12))
    w.jobs['new-request-id-'+(i+2)] = 504
    await w.poll()
  }
  assert.equal(w.refunds(),1)
}
async function quedaDepois() {
  const w = mundo()
  await w.poll()
  delete w.jobs.meio
  w.advance(25000)
  await w.poll()
  assert.equal(w.posts.length,1)
  assert.equal(w.refunds(),0)
  assert.equal(w.sinais()[0].http,504)
}
async function irmao() {
  const w = mundo()
  delete w.jobs.fim; delete w.jobs[ids[0]]
  await w.rotina(); w.advance(25000); await w.rotina()
  assert.equal(w.posts.length,1)
  w.jobs['new-request-id-1'] = 504; w.jobs.fim = 504
  await w.rotina(); assert.equal(w.posts.length,3)
  assert.ok(w.posts.slice(1).every(x=>x.url.includes('kling/v4/')))
  w.jobs[ids[0]] = 504
  w.jobs['new-request-id-2'] = 'ok'; w.jobs['new-request-id-3'] = 'ok'
  await w.rotina(); assert.equal(w.posts.length,4)
  assert.ok(w.posts[3].url.includes('kling/v4/'))
  w.jobs['new-request-id-4'] = 'ok'
  assert.equal((await w.rotina()).state,'ready')
}
async function casos() {
  for (const tipo of ['legado','cheio','leitura']) await teto(tipo)
  for (const code of [422,429,200]) await finalKling(code)
  { const w = mundo({legado:true}); await duas(w); w.advance(700000); await w.poll(); assert.equal(w.posts.length,1); assert.equal(w.refunds(),1) }
  { const w = mundo({off:true,falhas:[0,1,2]}); await w.poll(); assert.equal(w.posts.length,1); assert.equal(w.sinais().length,0) }
  for(const code of [400,422,503]) {
    const w = mundo(); w.jobs.meio = code; await w.poll(); w.advance(90000); await w.poll()
    assert.equal(w.posts.length,code === 422 ? 1 : 0)
    assert.equal(w.sinais().filter(x=>x.passo==='kling').length,0)
  }
  for(const opts of [{semRecibo:true},{outcomes:[200,'transport']},{outcomes:[200,503]}]) {
    const w = mundo(opts)
    await w.poll(); w.advance(25000); await w.poll()
    if(!opts.semRecibo) { w.jobs['new-request-id-1'] = 504; await w.poll() }
    w.advance(181000); await w.poll()
    assert.equal(w.posts.length,opts.semRecibo ? 1 : 2); assert.equal(w.refunds(),1)
  }
  await irmao()
  await quedaDepois()
  { const w = mundo(); w.birth.metadata.response.reservas_3112[1].input.duration = 14; await w.poll()
    assert.equal(await w.claim(),undefined); assert.equal(w.posts.length,0) }
}


async function quedaServidor() {
  const w = mundo()
  await w.poll(); w.advance(25000); await w.poll()
  const c = await w.claim()
  const trava = await w.load('@/lib/cinematic/sceneRetry').acquireSceneRetryMutex({ ...w.identity,
    quality: c.quality, cost: c.creditCost, sceneIndex: 1, model: omni, oldRequestId: c.falRequestIds[1] })
  assert.equal(trava.kind,'acquired')
  const { reservarLongo3112 } = w.load('@/lib/cinematic/tetoLongo3112')
  assert.ok(await reservarLongo3112(w.identity,1,12))
  w.jobs['new-request-id-1'] = 504
  w.advance(119999); await w.poll(); assert.equal(w.posts.length,1)
  w.advance(1); await w.rotina()
  assert.equal(w.posts.length,2)
  assert.ok(w.posts[1].url.includes('kling/v4/'))
  assert.equal(w.events.filter(e=>e.name === 'kling4_longo_reserva_3112').length,1)
  await w.poll(); assert.equal(w.posts.length,2)
}
async function concorrenciaTeto() {
  const w = mundo()
  const { reservarLongo3112 } = w.load('@/lib/cinematic/tetoLongo3112')
  const ontem = new Date(Date.now()+90000-86400000).toISOString()
  w.events.push({name:'kling4_longo_reserva_3112',id:'ontem',user_id:'outra',metadata:{custo:20000},created_at:ontem})
  const reservar = i => reservarLongo3112({...w.identity, userId:'u'+i,generationId:'g'+i},0,15)
  for(let i=0;i<8;i++)assert.equal(await reservar(i),true)
  const mais = await Promise.all([8,9,10,11].map(reservar))
  assert.equal(mais.filter(Boolean).length,0)
  assert.equal(w.events.filter(e=>e.name === 'kling4_longo_reserva_3112' && e.id!=='ontem').reduce((s,e)=>s+e.metadata.custo,0),18840)
}
await onda()
await misto()
await casos()
await quedaServidor()
await concorrenciaTeto()
console.log('ok escada, legado, teto, retomada e rotina')

async function nascimento() {
  const w = mundo()
  const {despacharOmniMultiBloco0612} = w.load('@/lib/cinematic/omniMultiBlocoDespacho0612')
  const cenas = Array.from({ length: 5 },(_,i)=>({ prompt:'Clara walks down a street and opens a green gate at dusk. Scene '+i,
    voiceover:'Clara found a hidden path behind a green gate.', seconds:7, stillUrl:'https://fixture.invalid/ok'+i+'.jpg' }))
  let posts = 0
  const d = await despacharOmniMultiBloco0612({casaExata:true,ehStandard:true,estrelaAtiva:false,segundosAlvo:35,aspecto:'16:9',
    cenas, narracaoCompleta:cenas.map(c=>c.voiceover).join(' '),
    referencias:[{url:'https://fixture.invalid/folha.jpg',descricao:'Clara'}],
    reservar3112:w.load('@/lib/cinematic/reservaLongo3112').reservaLongo3112,
    submit:async (_,model)=>({requestId:'q'+(++posts),model,submittedAt:'2026-12-31T00:00:00Z'})})
  assert.ok(d?.ok,JSON.stringify(d))
  assert.equal(posts,3)
  assert.equal(d.reservas3112?.length,posts)
  for(const [i,k] of d.reservas3112.entries()) {
    assert.ok(k); assert.equal(k.input.duration,d.clipSeconds[i]); assert.equal(k.input.aspect_ratio,'16:9')
    assert.ok(k.input.multi_prompt.length && k.input.generate_audio===false)
  }
  const {longo3112} = w.load('@/lib/cinematic/longoNaoCai3112')
  const r = (await w.claim()).response
  for(const campo of [{duration:15},{narrado_3112:false},{kling4_trial:{}},{kling4_paid:{}},{fala_longa_2412:{}},
    {estrela_sobretaxa_cr:1},{submission_uncertain:true},{fal_model:'minimax/h3/text-to-video'}])
    assert.equal(longo3112({...r,...campo}),false)
}
await nascimento()
async function onda40() {
  const w = mundo({falhas:[0,1,2]})
  w.advance(-18000)
  let tempo = 72000
  const avancar = ms => { tempo+=ms; w.advance(ms) }
  delete w.jobs.meio; delete w.jobs.fim
  await w.poll()
  avancar(10000); w.jobs.meio=504; await w.poll()
  avancar(10000); w.jobs.fim=504; await w.poll()
  for(const ms of [5000,10000,10000]) { avancar(ms); await w.poll() }
  assert.equal(w.posts.length,3)
  avancar(92000)
  for(const id of (await w.claim()).falRequestIds) w.jobs[id]=504
  await w.rotina()
  assert.equal(w.posts.length,6)
  avancar(90000)
  for(const id of (await w.claim()).falRequestIds) w.jobs[id]='ok'
  assert.equal((await w.poll()).body.done,3)
  assert.equal(tempo,299000)
  avancar(40*60000-tempo)
  await w.poll()
  assert.equal(w.posts.length,6); assert.equal(w.refunds(),0)
}
await onda40()
async function limite() {
  const w = mundo({legado:true})
  await duas(w); w.advance(700000); await w.poll()
  assert.equal(w.posts.length,1); assert.equal(w.refunds(),1)
}
async function envioInterrompido() {
  const w = mundo()
  await w.poll()
  w.events.push({name:'cinematic_scene_retry', user_id:w.userId, session_id:w.generationId,
    metadata:{fase:'envio_3112', passo:'omni_2', scene_index:1, old_request_id:'meio'}})
  w.advance(130000); await w.poll()
  assert.equal(w.posts.length,0); assert.equal(w.refunds(),1)
}
async function semRecibo() {
  const w = mundo({outcomes:[200,'transport']})
  await duas(w); w.advance(70000); await w.poll()
  assert.equal(w.posts.length,2); assert.equal(w.refunds(),1)
}
async function desligada() {
  const w = mundo({off:true,falhas:[0,1,2]})
  await w.poll(); assert.equal(w.posts.length,1); assert.equal(w.sinais().length,0)
}
async function reservaAntes() {
  let viu = false
  const w = mundo({onFetch(f) {
    if (f.posts.at(-1).url.includes('kling/v4/')) viu = f.events.some(x=>x.name==='kling4_longo_reserva_3112')
  }})
  await duas(w)
  assert.ok(viu)
}
await reservaAntes()
await envioInterrompido()
await semRecibo()
const R='recuperarLongo3112', T='tetoLongo3112', K='reservaLongo3112', L='longoNaoCai3112'
// Gemini F13: sem folha, a foto de abertura dá o formato; reserva com som nunca vai ao motor.
async function reservaSemFolha() {
  const w = mundo()
  const reserva = w.load('@/lib/cinematic/reservaLongo3112').reservaLongo3112
  const entrada = { duration: 12, prompt: 'A woman opens the front door.', image_url: 'https://fixture.invalid/abre.jpg', resolution: '720p' }
  const k = reserva({ duration: 12, aspectRatio: '9:16', input: entrada, planosCurtos: [{ cenaIndice: 0, start: 0, end: 12, prompt: 'The woman walks down the path' }] },
    entrada, [{ stillUrl: 'https://fixture.invalid/abre.jpg' }])
  assert.equal(k.model, 'kling/v4/image-to-video')
  assert.equal(k.input.start_image_url, 'https://fixture.invalid/abre.jpg')
  assert.ok(!('aspect_ratio' in k.input))
}
async function somForjado() {
  const w = mundo()
  const { destino3112 } = w.load('@/lib/cinematic/longoNaoCai3112')
  const claim = structuredClone(await w.claim())
  claim.response.terminal_failed_jobs = [{ requestId: claim.falRequestIds[1], model: claim.falModels[1] }]
  assert.ok(destino3112(claim, 1, 'kling'))
  claim.response.reservas_3112[1].input.generate_audio = true
  assert.equal(destino3112(claim, 1, 'kling'), null)
}
await reservaSemFolha()
await somForjado()
console.log('ok reserva sem folha e som')
const mutants = [
  [K,"...(model.endsWith('/image-to-video') ? {} : { aspect_ratio: b.aspectRatio })",'aspect_ratio: b.aspectRatio',reservaSemFolha],
  [L,'k.input?.generate_audio === false','true',somForjado],
  ['omniMultiBlocoDespacho0612','args.reservar3112 &&','false &&',nascimento],
  [L,'r.narrado_3112 !== false','true',nascimento],
  [L,'r.submission_uncertain !== true','true',nascimento],
  [L,'Number(r.duration) > 15','Number(r.duration) >= 15',nascimento],
  [R,"'omni_2', 25_000","'omni_2', 0",onda],
  [R,"'omni_2', 25_000","'omni_2', 26_000",onda],
  [R,'for (const p of planos)','for (const p of planos.slice(0,1))',onda],
  [R,'!h.length && !onda','!h.length',irmao],
  [R,'if (k.alvo) return k','if (false) return k',misto],
  [R,"'omni_3', 60_000","'omni_3', 0",()=>finalKling(422)],
  [R,"ultimo === 'omni_3' || ","",()=>finalKling(200)],
  [R,'60_000, 120_000, 180_000','60_000, 100_000, 100_000',()=>teto('legado')],
  [R,'180_000]','170_000]',()=>teto('cheio')],
  [R," || ultimo === 'teto_3'","",()=>teto('legado')],
  [R,'limiteTetoMs = 900_000','limiteTetoMs = 1900_000',limite],
  [R,"e.metadata.fase === 'envio_3112'","false",envioInterrompido],
  [R,"if (passo === 'kling' && !await","if (false && !await",reservaAntes],
  [T,'<= 20_000','<= 40_000',concorrenciaTeto],
  [T,".gte('created_at', inicioDoDiaUtc0212(dia))","",concorrenciaTeto],
  [T,"/* sem prova, sem Kling */","return true",()=>teto('leitura')],
  ['sceneRetry','>= 120_000','>= 600_000',quedaServidor],
  ['claim','if (alvo) falModels[index] = alvo.model','',misto],
  ['claim','inputs[index] = alvo.input','',onda],
  ['filmEngineUsed',"engines.add('omni')","engines.add('kling4')",onda],
  [K,'generate_audio: false','generate_audio: true',onda],
  [K,'duration: b.duration','duration: 15',onda],
  [K,'image_urls: imagens','image_urls: []',onda],
  [L,"LONGO_NAO_CAI_3112 === 'public'","true",desligada],
  [R,'http: f.http','texto: f.message',onda],
  [R,"e.metadata.classe === 'retentavel'","false",irmao],
  [R,'if (!faltam.length) return []','return []',quedaDepois],
]
const vivos=[]
for(const m of mutants) {
  const path = 'lib/' + (m[0]==='filmEngineUsed'?'':'cinematic/') + m[0]+'.ts'
  assert.equal(read(path).split(m[1]).length,2,'alvo único '+m[1])
  mutante=m
  try { await assert.rejects(m[3],{name:'AssertionError'}) }
  catch(e) { if (e.code !== 'ERR_ASSERTION') throw e; vivos.push(m[1]) }
  finally { mutante=null }
}
assert.ok(read('app/api/events/route.ts').split('const SERVER_ONLY_EVENTS = new Set([')[1].split('])')[0].includes("'longo_nao_cai_3112'"))
assert.deepEqual(vivos,[])
console.log('ok '+mutants.length+' mutantes')
