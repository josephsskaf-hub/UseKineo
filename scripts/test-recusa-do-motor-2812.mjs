// RECUSA-DO-MOTOR-2812 · O motor e o banco vivem em memória. A fila, os polls das duas rotas,
// o claim assinado, a troca atômica, o finalizador e o componente são os do produto.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
import { pessoa, tela, gerador, ANALISE, ESCRITOR, FILMES, CLIQUE } from './test-support/pessoa-na-tela-2712.mjs'

const historia = 'Nora crosses the salt flats at dusk. A paper wolf devours her shadow. She still hears it walking behind her.'
const cena = 'A glass submarine drifts under a frozen lake. A diver sees a red ribbon tied to its brass bell.'
const omni = 'google/gemini-omni-flash/v1.2/text-to-video', kling = 'kling/v4/text-to-video'
const privado = 'SEGREDO_DA_FILA', recusa = 'Material flagged by a content checker. ' + privado
const json = (data, status = 200) => ({ status, ok: status < 400, json: async () => data })
const recusaOmni = { detail: [{ type: 'invalid_request', msg: 'Could not generate a video with the given inputs. ' + privado }] }
const urlFinal = 'https://fixture.invalid/fim.mp4'
const bloqueio = { detail: [{ type: 'content_policy_violation', msg: privado }] }

function filme({ fim, envio, devolver = true, pago = false, cenas, blocos = false, fala = false } = {}) {
  const posts = [], eventos = [], estornos = []
  const fila = async (url, init) => {
    if (init.method === 'POST') {
      posts.push([url, JSON.parse(init.body)])
      if (envio === 'incerto') throw new TypeError('offline')
      return envio || json({ request_id: 'kling-1' })
    }
    const [, id, status] = url.match(/requests\/(omni-1|kling-1)(\/status)?$/) || []
    assert.ok(id)
    if (id === 'omni-1') return status ? json({ status: 'COMPLETED', request_id: id }) : json(recusaOmni, 422)
    if (fim === 'rede') throw new TypeError('offline')
    if (status) return json({ request_id: id, status: 'COMPLETED', ...(fim?.estado ?? {}) })
    return fim || json(bloqueio, 422)
  }
  const mocks = {
    '@/lib/falAlert': { alertFalExhausted: async () => {} },
    '@/lib/cinematic/dialogoVira2412': { DIALOGO_VIRA_2412_VERSAO: 'dialogo_vira_fala_2412_v1' },
    'next/server': { NextRequest: Request, NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200, json: async () => body }) } },
    '@/lib/serverEvents': { writeServerEvent: async e => { eventos.push(e); return true } },
    '@/lib/credits/refund': { refundRenderCredits: async ref => {
      if (!devolver || estornos.includes(ref)) return 0
      estornos.push(ref)
      cfg.debits = [{ render_id: ref, refunded_at: new Date().toISOString() }]
      return 45
    } },
    '@fal-ai/client': { fal: { config() {}, queue: {
      status: async (_, { requestId }) => ({ request_id: requestId, status: 'COMPLETED', ...cenas[requestId] }),
      result: async (_, { requestId }) => {
        if (cenas[requestId]?.http) throw Object.assign(Error('result'), { status: 422, body: cenas[requestId].http })
        return { data: { video: { url: urlFinal } } }
      },
    } } },
  }
  // Não há planejamento, criação de imagens ou roteirização no acompanhamento.
  const motor = createOfflineLoader({ evaluationTimeoutMs: 90000, mocks: {
    ...mocks, '@/lib/cinematic/shotFidelity': {}, '@/lib/cinematic/personagemAjuste': {},
    '@/lib/cinematic/folhaDePersonagem': {}, '@/lib/hollywood/realPeople': {}, '@/lib/kling4TrialScript': {},
    '@/lib/cinematic/motoresGuias0812': {}, '@/lib/cinematic/soAFotoQueVai2712': { lerReservaGuardada2712: () => null },
  }, globals: { fetch: fila, AbortSignal }, env: { FAL_KEY: 'fake' } })
  const cfg = { model: omni, notTerminal: true, noReadyClip: true, mocks: { ...mocks,
    '@/lib/kling4TrialAsyncStatus': motor('@/lib/kling4TrialAsyncStatus'),
    '@/lib/kling4PaidAsyncStatus': motor('@/lib/kling4PaidAsyncStatus'),
    '@/lib/kling4Trial': motor('@/lib/kling4Trial'),
  } }
  const f = fixture(cfg)
  f.load('@/lib/cinematic/sceneRecovery')
  f.load('@/lib/cinematic/falaPerdida2412')
  const quality = cenas ? 'cinematic_h3' : pago ? 'cinematic_hollywood' : 'cinematic_ai'
  const ids = cenas ? Object.keys(cenas) : [pago ? 'kling-1' : 'omni-1']
  const models = ids.map(() => pago ? kling : omni)
  const input = { prompt: historia, duration: '15', aspect_ratio: '9:16' }
  const marca = { engine_used: 'kling4', submitted_at: new Date().toISOString() }
  f.updateBirth(m => {
    Object.assign(m, { quality, engine: cenas ? omni : pago ? 'kling4-paid-v1' : 'seedance', fal_request_ids: ids, fal_models: models, authorized_completed_urls: ids.map(() => null) })
    Object.assign(m.response, { quality, submission_uncertain: false, duration: 15, aspect: '9:16', fal_request_ids: ids, fal_models: models, fal_model: models[0],
      voiceover_script: historia, scene_fal_inputs: ids.map(() => input), scene_prompts: ids.map(() => cena), scene_anchor_urls: ids.map(() => null), scene_seconds: ids.map(() => 15) })
    if (blocos) m.response.omni_multibloco_0612 = { versao: 'v1', blocos_segundos: [15, 15] }
    if (cenas) return
    if (pago) m.response.kling4_paid = { ...marca, version: 'kling4_paid_2810', seconds: 15, promo: false, chunk_scenes: [{ prompt: historia, duration: 15 }], fallback_prompts: [cena, cena, cena] }
    else m.response.kling4_trial = { ...marca, version: 'kling4_trial_2810', motor_do_clipe: 'gemini_omni_flash', original_request_id: ids[0], cost_usd: 2.355, kling4_reserva: { model: kling, input } }
    if (fala) m.response.fala_exigida_2412 = { ideia: historia, modo: 'ai', versao: 'dialogo_vira_fala_2412_v1' }
  })
  const caminho = 'https://fixture.invalid/?generationId=' + f.generationId
  const consultar = async (pedidos = ids) => {
    const res = await f.load('app/api/cinematic-clip-status/route').GET({ nextUrl: new URL(caminho + '&ids=' + encodeURIComponent(JSON.stringify(pedidos))) })
    assert.doesNotMatch(JSON.stringify(res.body), /SEGREDO_DA_FILA|gemini_queda|content_policy_violation|invalid_request/)
    assert.notEqual(res.status, 500, JSON.stringify(f.logs.slice(-2)))
    return res
  }
  const ativa = async () => (await f.load('app/api/compose/active/route').GET({ url: caminho })).body
  const claim = async () => (await f.claims.loadVerifiedCinematicClaim(f)).claim
  return { ...f, posts: cenas ? f.posts : posts, eventos, estornos, consultar, ativa, claim }
}

async function final(f, motivo, ids) {
  const resposta = await f.consultar(ids)
  assert.equal(resposta.status, 502)
  assert.equal(resposta.body.motivo, motivo)
  const c = await f.claim(), d = await f.ativa()
  assert.equal(c.status, 'released')
  assert.equal(c.response.motivo, motivo)
  assert.equal(c.response.voiceover_script, historia)
  assert.equal(d.state, 'failed')
  assert.equal(d.motivo, motivo)
  assert.equal(d.refunded, true)
  assert.equal(f.estornos.length, 1)
  assert.doesNotMatch(JSON.stringify(d), /SEGREDO_DA_FILA|gemini_queda/)
  return [resposta, d]
}

const duas = filme({ fim: { estado: { status: 'FAILED', error: recusa } } })
const ambos = await Promise.all([duas.consultar(), duas.consultar()])
assert.ok(ambos.every(r => r.body.pending && !r.body.motivo))
assert.equal(duas.posts.length, 1)
assert.equal(duas.posts[0][1].prompt, historia)
assert.equal((await duas.claim()).response.kling4_trial.gemini_queda.motivo, 'recusa')
assert.equal((await duas.ativa()).state, 'rendering')
const [falhou, confirmado] = await final(duas, 'conteudo')
assert.equal((await duas.consultar()).body.motivo, 'conteudo')
assert.equal((await duas.consultar(['errado'])).body.motivo, undefined)
assert.equal(duas.estornos.length, 1)
assert.equal(duas.posts.length, 1)
duas.birth.metadata.response.motivo = 'alterado'
assert.equal((await duas.ativa()).degraded, true)

for (const fim of [json(bloqueio, 422), { estado: { error: recusa } }, json({ error: recusa })]) {
  const f = filme({ fim })
  await f.consultar()
  await final(f, 'conteudo', ['kling-1'])
}
await final(filme({ pago: true }), 'conteudo')
await final(filme({ envio: json(bloqueio, 422) }), 'conteudo')
const passou = filme({ fim: json({ video: { url: urlFinal } }) })
const recebeu = await passou.consultar()
assert.equal(recebeu.body.sceneRetryIds[0], 'kling-1')
const pronto = await passou.consultar(recebeu.body.sceneRetryIds)
assert.equal(pronto.body.replacement, undefined)
assert.equal((await passou.consultar()).body.sceneRetryIds[0], 'kling-1')
assert.equal(pronto.body.clips[0].url, urlFinal)
assert.equal(pronto.body.motivo, undefined)
assert.equal(passou.estornos.length, 0)
assert.equal(passou.posts.length, 1)
let normal
for (const fim of [json({ detail: 'Exhausted balance' }, 422), { estado: { error: 'Insufficient credits. ' + recusa } },
  json({ detail: [{ type: 'invalid_request', msg: 'Wrong aspect' }] }, 422), json({ detail: 'Unsupported content type' }, 400),
  { estado: { status: 'FAILED', error: 'Content checker service unavailable' } },
  { estado: { error: 'Content moderation timed out' } }, { estado: { status: 'FAILED' } }, { estado: { error: 'downstream_service_unavailable' } }]) {
  const f = filme({ fim })
  await f.consultar()
  normal = await final(f, undefined)
}
for (const fim of ['rede', json({}, 503), { estado: { request_id: 'errado', error: recusa } }]) {
  const f = filme({ fim })
  await f.consultar()
  const r = await f.consultar()
  assert.equal(r.body.pending, true)
  assert.equal(r.body.motivo, undefined)
  assert.equal(f.estornos.length, 0)
  assert.equal(f.posts.length, 1)
}
const incerto = filme({ envio: 'incerto' })
await final(incerto, undefined)
await incerto.consultar()
assert.equal(incerto.posts.length, 1)
const semEstorno = filme({ devolver: false })
await semEstorno.consultar()
const espera = await semEstorno.consultar()
assert.equal(espera.status, 503)
assert.equal(espera.body.motivo, undefined)
assert.equal((await semEstorno.ativa()).state, 'rendering')
console.log('OK · Omni, reserva, duas abas, troca assinada, entrega, estorno, reconsulta, saldo, rede, motor e recibo incerto')

const semFala = filme({ fala: true })
{ const r = await semFala.consultar(); assert.equal(r.body.reason, 'dialogue_not_possible'); assert.equal(r.body.motivo, undefined) }
assert.equal((await semFala.ativa()).motivo, undefined)
assert.equal(semFala.posts.length, 0)
for (const [blocos, ultimo, esperado] of [
  [false, { error: recusa }, 'conteudo'], [false, { http: bloqueio }, 'conteudo'],
  [false, { http: { detail: 'Unsupported aspect ratio' } }, undefined],
  [true, { http: bloqueio }, 'conteudo'], [true, { error: 'Exhausted balance' }, undefined],
  [true, { status: 'FAILED' }, undefined],
]) {
  const cenas = blocos ? { 'old-request-id': {}, 'bloco-b': { error: recusa } } : { 'old-request-id': ultimo }
  const f = filme({ cenas, blocos })
  f.advance(121000)
  let resposta, ids = Object.keys(cenas)
  for (let i = 0; i < 5; i++) {
    resposta = await f.consultar(ids)
    if (resposta.status === 502) break
    assert.equal(resposta.body.motivo, undefined)
    if (resposta.body.sceneRetryIds) ids = resposta.body.sceneRetryIds
    if (f.posts.length) cenas['new-request-id-1'] = ultimo
    f.advance(301000)
  }
  assert.equal(resposta.status, 502)
  assert.equal(resposta.body.motivo, esperado)
  assert.equal((await f.ativa()).motivo, esperado)
  assert.equal(f.posts.length, blocos ? 1 : 0, JSON.stringify([ultimo, f.logs.slice(-3), f.eventos.slice(-2)]))
  assert.equal(f.estornos.length, 1)
}
console.log('OK · diálogo, cenas e blocos, só a última rodada decide')

const load = createOfflineLoader()
const { recusasDaRodada, semDetalheDaQueda } = load('@/lib/cinematic/recusaDoMotor2812')
const ronda = recusasDaRodada()
ronda.observar('a', bloqueio, 422)
ronda.observar('b', { error: 'Billing error' })
assert.equal(ronda.motivo(['a', 'b'], []), undefined)
assert.equal(ronda.motivo(['a', 'b'], [{ requestId: 'b' }]), 'conteudo')
assert.equal(ronda.motivo(['c'], []), undefined)
const comQueda = (await passou.claim()).response
assert.ok(comQueda.kling4_trial.gemini_queda)
assert.doesNotMatch(JSON.stringify(semDetalheDaQueda(comQueda)), /gemini_queda|SEGREDO_DA_FILA/)
assert.ok(comQueda.kling4_trial.gemini_queda)
const { avisoDeConteudo } = load('@/lib/entrega/saidaDaFalha2312')
const { INTERFACE_LANGUAGE_OPTIONS } = load('@/lib/ui/interfaceLanguage')
for (const { code } of [...INTERFACE_LANGUAGE_OPTIONS, { code: 'he' }]) {
  const msg = avisoDeConteudo(code)
  assert.ok(Object.values(msg).every(Boolean))
  if (code !== 'en') assert.notEqual(msg.titulo, avisoDeConteudo('en').titulo)
}
assert.match(avisoDeConteudo('es').detalhe, /desnudos.*heridas/)

// Gesto real da tela com respostas das rotas acima. Só o relógio de polling é adiantado.
const textoLongo = [historia, ...Array.from({ length: 15 }, (_, i) => 'Part ' + (i + 1) + '. ' + cena), 'The bell finally rings.'].join('\n')
const agendar = globalThis.setTimeout
async function naTela([resposta, confirmado], conteudo) {
  let id, proxima
  const texto = conteudo ? textoLongo : historia
  const casa = (c, corpo) => {
    if (c === FILMES) {
      id = corpo.generationId
      return [{ generationId: id, quality: 'cinematic_ai', fal_request_ids: ['omni-1'], fal_model: omni, scene_captions: ['Nora'], voiceover_script: historia, scenes: [] }]
    }
    if (c === '/api/cinematic-clip-status') return [resposta.body, resposta.status]
    if (c === '/api/compose/active' && id) return [{ ...confirmado, generation_id: id }]
    if (c === ESCRITOR) return [{ script: '[Pexels: Salt flats at dusk]\n' + historia, language: 'en' }]
    if (c === ANALISE) return [{ title: 'Nora', summary: 'A paper wolf', niche: 'mystery', scenePlan: ['a'], hook: 'Dusk', voiceover_script: historia, scenes: [{ voiceover: historia }], hashtags: [] }]
  }
  globalThis.setTimeout = (fn, ms, ...args) => {
    if (fn.name === 'pollFal') { proxima = fn; return 0 }
    return agendar(fn, ms, ...args)
  }
  const t = await gerador(pessoa(150), { texto, modo: 'ai', segundos: 15, casa,
    sessaoDeAntes: [[CLIQUE, JSON.stringify({ t: Date.now(), engine: 'seedance', prompt: texto, language: 'en' })]] })
  try {
    globalThis.requestAnimationFrame = window.requestAnimationFrame
    await t.ate(() => proxima || t.botao(/create my/i), 'pedido na fila ou prévia')
    if (!proxima) await t.clica(t.botao(/create my/i))
    await t.ate(() => proxima, 'primeira leitura')
    await proxima()
    await t.assenta()
    const pagina = t.acha((_, tipo) => tipo === 'main')[0]
    const eventos = t.aba.log.events.filter(([e]) => e === 'generation_failed_screen_shown')
    assert.equal(eventos.length, 1, t.texto(pagina))
    assert.equal(eventos[0][1].cause === 'content_refused', conteudo)
    assert.doesNotMatch(JSON.stringify(eventos), /Nora|SEGREDO_DA_FILA/)
    if (!conteudo) {
      assert.ok(t.botao(/Retry/))
      assert.doesNotMatch(t.texto(pagina), /nudity/)
      return
    }
    assert.match(t.texto(pagina), /rejected a scene.*weren’t charged.*nudity.*sexualized.*death or injury/i)
    assert.equal(t.botao(/Retry/), undefined)
    const editar = t.botao(/Edit my text/)
    assert.equal(editar.props['data-falha-botao'], 'primeiro')
    await t.clica(editar)
    assert.equal(t.de(FILMES).length, 1)
    const destino = t.idas.at(-1)
    assert.match(destino, /^\/create\/film/)
    assert.ok(!destino.includes('prompt='))
    return { destino, sessao: [...t.aba.log.sessao] }
  } finally { globalThis.setTimeout = agendar; t.fala(); await t.aba.desmontar() }
}
await naTela(normal, false)
await naTela([falhou, normal[1]], false) // O fechamento confirmado prevalece sobre um sinal anterior.
const volta = await naTela([falhou, confirmado], true)
const caixa = await tela(pessoa(150), 'components/create/StudioNaMoldura.tsx', {
  entry: { visitor: false, confirmedCountry: false, text: '', verbatim: false, adjustment: '', language: 'auto', aspect: '9:16', resumed: false },
  caixaNova: true, fluxoA: true, showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: 'create_film', ideiaInicial: '',
}, volta.destino, () => null, undefined, volta.sessao)
try {
  assert.equal(caixa.acha(p => p.id === 'cx-ideia')[0].props.value, textoLongo)
  assert.equal(caixa.de(FILMES).length, 0)
} finally { caixa.fala(); await caixa.aba.desmontar() }
console.log('OK · duas telas, evento único, idiomas, clique e texto integral no editor, sem outro envio')
