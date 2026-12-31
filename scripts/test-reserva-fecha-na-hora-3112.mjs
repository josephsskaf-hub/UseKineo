// RESERVA-FECHA-NA-HORA-3112. Somente memória, sem SDK, rede ou credenciais.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
import { semReservaFecha3112 } from './test-support/desfaz-reserva-fecha-3112.mjs'

const K = 'lib/kling4Trial.ts', G = 'lib/cinematic/motoresGuias0812.ts'
const A = 'lib/kling4TrialAsyncStatus.ts', C = 'app/api/cron/finish-stranded-renders/route.ts'
const P = 'app/api/cinematic-clip-status/route.ts'
// O texto de antes sai do de agora pelo recibo exato: vale também depois que a entrega estiver na main.
const base = new Map([K,G].map(file => [file, semReservaFecha3112(readFileSync(file,'utf8'), file)]))
for (const [file, t] of base) assert.notEqual(t, readFileSync(file,'utf8').replace(/\r\n/g,'\n'), 'recibo não aplica: ' + file)
const cp = s => Array.from(s).length
const cauda = ' Mouth closed, no speaking.', protecao = ', no readable text.'
const texto = (n, fim) => '@Image1 🎬 ' + 'a'.repeat(n - cp('@Image1 🎬 ' + fim)) + fim
const timing = { voiceovers: ['', '', ''], wordsPerSecond: 2, manualShots: true }
const guia = { shotIndex: 2, numRefs: 0, temFolhaRef: false, casaExata: true }
const antes = createOfflineLoader({ source: (f,s) => base.get(f) ?? s, evaluationTimeoutMs: 90000 })
const sufixo = ' ' + antes(G).KLING4_CLAUSULA_SEM_LEGENDA_MUSICA_0812
// Mesma aritmética do terceiro plano de 15 s. O texto privado da conta não está no repositório.
const terceiro = texto(512 - cp(sufixo), cauda)
const envio = (load, casaExata0812) => load(K).buildKling4TrialInput(['One.', 'Two.', terceiro], [], { ...timing, casaExata0812 })
assert.equal(cp(envio(antes,true).input.multi_prompt[2].prompt), 513)
function planos(source) {
  const load = createOfflineLoader({source, evaluationTimeoutMs:90000})
  const { aplicarGuiasKling4NoPlano0812: aplicar } = load(G)
  const { buildKling4TrialInput: montar } = load(K)
  assert.equal(JSON.stringify(envio(load,false)), JSON.stringify(envio(antes,false)))
  const plano = envio(load,true).input.multi_prompt[2].prompt
  assert.ok(cp(plano) <= 512 && plano.endsWith('.' + sufixo + cauda))
  for (const boca of ['', cauda]) {
    for (const n of [511,512,513,600]) {
      for (const fim of [boca, protecao + boca]) {
        const p = texto(n, fim)
        // O corte de entrada é o de hoje, letra por letra. A trava nova só age no texto que cresceu depois dele.
        assert.equal(JSON.stringify(montar([p])), JSON.stringify(antes(K).buildKling4TrialInput([p])), 'corte de hoje: ' + n)
        const t = montar(['shot'], [], { ...timing, voiceovers: [''], papelVisual2411: () => p }).input.multi_prompt[0].prompt
        assert.ok(cp(t) <= 512 && t.includes('@Image1') && t.endsWith(fim), 'teto, referência e proteção: ' + n)
        if (n <= 512) assert.equal(t,p)
      }
    }
    for (const ref of ['', ' @Image1 defines face and hair only.']) {
      for (const extra of [0, 80]) {
        const prompt = texto(512 - cp(sufixo) + extra, ref + boca)
        const t = aplicar({ ...guia, prompt })
        assert.ok(cp(t)<=512 && t.endsWith(ref + sufixo + boca), 'ponto ou referência')
      }
    }
    const pequeno = aplicar({ ...guia, prompt:'🎬'.repeat(600)+boca, teto:90 })
    assert.ok(cp(pequeno)<=90 && pequeno.endsWith(boca))
    const longo = texto(600, protecao + boca)
    const casa = montar([longo], [], { ...timing, voiceovers:[''], casaExata0812:true })
    const pago = (l) => l('lib/kling4PaidFilm.ts').prepareKling4PaidFilm({seconds:15, narration:'one', scenes:[{prompt:longo,seconds:15}]})[0]
    const bloco = (l) => l('lib/cinematic/reservaLongo3112.ts').reservaLongo3112({
      duration:15, aspectRatio:'9:16', planosCurtos:[{prompt:longo,cenaIndice:0,start:0}], input:{image_urls:['https://fixture.invalid/a']}
    }, {}, [])
    // Filme pago e bloco do longo: o pedido de hoje, letra por letra, e nunca acima do limite.
    for (const faz of [pago,bloco]) assert.equal(JSON.stringify(faz(load)), JSON.stringify(faz(antes)), 'pago/longo iguais a hoje')
    for (const r of [casa,pago(load),bloco(load)]) {
      const t = r.input.multi_prompt[0].prompt
      assert.ok(cp(t)<=512 && t.includes('@Image1') && t.endsWith(boca), 'casa/pago/longo')
    }
  }
}

const kling = 'kling/v4/text-to-video', google = 'google/gemini-omni-flash/v1.2/text-to-video'
const id = 'kling-1', recusa = { detail: [{type:'content_policy_violation'}] }
const erro = { detail: [{msg:'multi_prompt.2.prompt: String should have at most 512 characters'}] }
const json = (body,status=200) => ({ ok:status === 200, status, json:async()=>body })
const cron = readFileSync(C, 'utf8').replaceAll('\r','')
// Executa o caminho real desde a verificação do pedido até a decisão do finalizador.
// Delimitar antes da montagem impede qualquer tentativa de entrega.
function trechoCron(source) {
  const s = source(C,cron)
  const a = s.indexOf('    let trialAdvance: Kling4TrialAdvance')
  const b = s.indexOf("      if (trialAdvance?.kind === 'fallback_empty') console.warn", a)
  assert.ok(a>0 && b>a)
  return ts.transpile('async function rodada() { do {\n'+s.slice(a,b)+'\n} } while(false); return results[0]?.outcome }', {target:ts.ScriptTarget.ES2022})
}
function filme(op={}, source=(_,s)=>s) {
  const chamadas = [], eventos = [], posts = []
  const mocks = {
    '@/lib/falAlert': {}, '@fal-ai/client': {fal:{config(){}}},
    '@/lib/cinematic/dialogoVira2412': { DIALOGO_VIRA_2412_VERSAO: 'dialogo_vira_fala_2412_v1' },
    '@/lib/serverEvents': {writeServerEvent:async e=>{eventos.push(e);return true}},
    '@/lib/credits/refund': {refundRenderCredits:async ref=>{chamadas.push(ref);return 45}},
  }
  const fila = async (url,init) => {
    if (init.method === 'POST') { posts.push(url); throw Error('POST inesperado') }
    if (op.rede) throw Error('offline')
    if (url.endsWith('/status')) return json({request_id:op.id ?? id,status:'COMPLETED',...op.estado},op.httpStatus)
    return json(op.corpo ?? erro,op.http ?? 422)
  }
  const motor = createOfflineLoader({source, evaluationTimeoutMs:90000, env:{FAL_KEY:'fake'}, globals:{fetch:fila,AbortSignal},mocks:{
    ...mocks, '@/lib/cinematic/shotFidelity':{}, '@/lib/cinematic/personagemAjuste':{}, '@/lib/cinematic/folhaDePersonagem':{},
    '@/lib/hollywood/realPeople':{}, '@/lib/kling4TrialScript':{}, '@/lib/cinematic/motoresGuias0812':{},
    '@/lib/cinematic/soAFotoQueVai2712':{lerReservaGuardada2712:()=>null},
  }})
  const status = motor('@/lib/kling4TrialAsyncStatus')
  const f = fixture({source, model:kling, notTerminal:true,noReadyClip:true,mocks:{
    ...mocks, '@/lib/kling4TrialAsyncStatus':status, '@/lib/kling4Trial':motor('@/lib/kling4Trial'),
    '@/lib/kling4PaidAsyncStatus':motor('@/lib/kling4PaidAsyncStatus'),
  }})
  f.load('@/lib/cinematic/sceneRecovery')
  f.load('@/lib/cinematic/falaPerdida2412')
  const ids = [op.google ? 'g1' : id], models = [op.google ? google : kling], quality='cinematic_ai'
  f.updateBirth(m=>{
    Object.assign(m,{quality,engine:'seedance',fal_request_ids:ids,fal_models:models,authorized_completed_urls:[op.pronto ?? null]})
    Object.assign(m.response,{quality,duration:15,aspect:'9:16',fal_request_ids:ids,fal_models:models,fal_model:models[0],
      scene_prompts:['shot'],scene_seconds:[15],scene_anchor_urls:[null],scene_fal_inputs:[{duration:15}],
      kling4_trial:{version:'kling4_trial_2810',engine_used:'kling4',original_request_id:ids[0],
        submitted_at:new Date(Date.now()-(op.min ?? 2)*60000).toISOString(),
        ...(op.google ? {motor_do_clipe:'gemini_omni_flash',gemini_queda:{estado:'sem_kling4',motivo:'prazo',sem_kling4:'kling4_recusado'}} : {}),
        ...op.marca}})
  })
  if (op.entregue) f.events.push({id:f.compose.composeClaimId(f.userId,f.generationId),metadata:{status:'done',render_id:'pronto'}})
  const corpoCron = trechoCron(source)
  const robo = () => {
    const ctx = {
      ...f.claims, ...status,...f.load('@/lib/kling4TrialClaim'),...f.load('@/lib/cinematic/sceneFailureFinalizer'),
      ...f.load('@/lib/cinematic/blocoPerdido2612'),...f.load('@/lib/cinematic/recusaDoMotor2812'),
      ...mocks['@/lib/serverEvents'],admin:f.db,secret:f.secret,userId:f.userId,genId:f.generationId,gen8:'teste',
      comAviso:f.load('@/lib/cinematic/aviso3112').noDespacho3112,
      claim:f.birth,md:f.birth.metadata,paidAdvance:null,results:[],console:{log(){}},
    }
    return Function(...Object.keys(ctx),corpoCron+';return rodada()')(...Object.values(ctx))
  }
  const aba = () => f.load(P).GET({nextUrl:new URL('https://fixture.invalid/?generationId='+f.generationId+'&ids='+encodeURIComponent(JSON.stringify(ids)))})
  const ler = async () => (await f.claims.loadVerifiedCinematicClaim(f)).claim
  return {robo,aba,ler,chamadas,eventos,posts,f,status}
}

// Isole a releitura. A implementação real de reserva pode parar antes
// de retornar noAccepted se já houver um dono.
async function semProva(source) {
  const w=filme({},source)
  const claim=await w.ler()
  for(const [iniciada,ambiguous,troca] of [
    [true,false,{}],[false,true,{}],[false,false,{falRequestIds:['kling-2']}],[false,false,{falModels:[google]}],
  ]) {
    const inicio=structuredClone(claim)
    if(iniciada) inicio.response.kling4_trial.fallback_started=true
    const r=await w.status.advanceKling4TrialStatus({...w.f,claim:inicio},{
      poll:async()=>({status:'failed',url:null}),
      fallback:async()=>({ok:true,pending:false,ambiguous,noAccepted:true,claim:{...inicio,...troca}}),
    })
    assert.equal(r.kind,'pending')
    assert.equal(r.falhaKling,undefined)
  }
}

// A consulta com falha agora para antes da releitura. Verificar também o ramo
// de prazo sem a consulta extra, que ainda precisa da segunda trava.
async function semConfirmacao(source) {
  await esperar({min:13,rede:true},source)
  const w=filme({min:13},source),claim=await w.ler()
  const r=await w.status.advanceKling4TrialStatus({...w.f,claim},{
    esperaQuemRoda:false,
    fallback:async()=>({ok:true,pending:false,ambiguous:false,noAccepted:true,claim}),
  })
  assert.equal(r.kind,'pending')
  assert.equal(r.falhaKling,undefined)
}
async function fechar(op, source, corrida='robo') {
  const w=filme(op,source)
  const [r,outra]=await Promise.all([w.robo(), corrida==='duas' ? w.robo() : corrida==='aba' ? w.aba() : null])
  if(corrida==='robo') assert.equal(r,'too_few_refunded:0/1')
  if(corrida==='aba') assert.ok(outra.status===502 || outra.body.pending, JSON.stringify(outra))
  if(corrida==='duas') assert.ok([r,outra].includes('too_few_refunded:0/1'))
  const c=await w.ler()
  assert.equal(c.status,'released')
  assert.equal(c.response.motivo,op.motivo)
  assert.equal(c.response.terminal_failed_jobs.length,1)
  assert.equal(c.response.terminal_failed_jobs[0].requestId,id)
  assert.equal(c.response.terminal_failed_jobs[0].model,kling)
  await w.robo()
  assert.deepEqual(w.chamadas,[c.resolutionReference])
  assert.equal(w.posts.length,0)
  assert.equal(w.f.posts.length,0)
}
async function esperar(op,source) {
  const w=filme(op,source)
  await w.robo()
  assert.equal(w.chamadas.length,0,JSON.stringify(op))
  assert.equal((await w.ler()).status,'settled')
  assert.equal((await w.ler()).response.terminal_failed_jobs.length,0)
  assert.equal(w.posts.length,0)
}
planos()
await semProva()
for(const op of [{},{http:400},{estado:{status:'FAILED'}},{estado:{error:'internal'}},{min:13},
  {corpo:recusa,motivo:'conteudo'},{min:13,estado:{error:'content policy violation'},motivo:'conteudo'}]) await fechar(op)
for(const op of [{min:13,estado:{status:'IN_QUEUE'}},{min:13,estado:{status:'IN_PROGRESS'}},{min:13,rede:true},
  {httpStatus:503},{min:13,http:503},{httpStatus:422},{id:'outro'},{http:200,corpo:{}},{http:200,corpo:{request_id:'outro',error:'x'}},
  {marca:{fallback_started:true,fallback_reason:'provider_failed'}},{google:true},{entregue:true},{pronto:'https://fixture.invalid/pronto.mp4'}]) await esperar(op)
for (const corrida of ['duas','aba']) await fechar({},undefined,corrida)
{
  const w=filme({entregue:true})
  assert.equal((await w.aba()).body.pending,true)
  assert.equal(w.chamadas.length,0)
}
console.log('OK 513 na base, bordas, cliente, pago e longo. Cron, aba, entrega, concorrência e falhas incertas.')

const mutantes=[
  [G,'cps.length + ponto.length','cps.length', planos],
  [G,'cps.slice(0, teto - 1)','cps.slice(0, teto)', planos],
  [K,'plano.prompt = cabeComProtecao2611(plano.prompt)','plano.prompt = plano.prompt', planos],
  [K,'plano.prompt = cabeComProtecao2611(plano.prompt)','plano.prompt = plano.prompt.slice(0,512)', planos],
  [C,'trialAdvance?.falhaKling ?','false ?', s=>fechar({},s)],
  [A,"reason !== 'provider_failed' || storedMarker?.fallback_started === true ||","storedMarker?.fallback_started === true ||", semConfirmacao],
  [A,'|| storedMarker?.fallback_started === true ||','||',semProva],
  [A,'|| fallback.ambiguous ||','||',semProva],
  [A,'atual.falRequestIds[0] !== requestId ||','',semProva],
  [A,'atual.falModels[0] !== claim.falModels[0] ||','',semProva],
  [K,'state.request_id !== requestId','false',s=>esperar({id:'outro'},s)],
  [K,'result.status === 422','result.status >= 422',s=>esperar({http:503},s)],
  [P,'trial.falhaKling || !durableClaim','!durableClaim',async s=>{const w=filme({entregue:true},s);await w.aba();assert.equal(w.chamadas.length,0)}],
]
for(const [file,from,to,test] of mutantes){
  let trocou=false
  const source=(f,s)=>{if(f!==file)return s; trocou=s.includes(from);return s.replace(from,to)}
  await assert.rejects(async()=>test(source),e=>e.code==='ERR_ASSERTION',from)
  assert.ok(trocou,from)
}
console.log(mutantes.length+' mutantes rejeitados')
