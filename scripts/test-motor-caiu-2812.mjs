// MOTOR-CAIU-2812 — guardião offline: o motor que encerra o trabalho com erro 5xx dele mesmo é falha na hora, e a rede que cai continua sendo espera.
//   A · a leitura do erro.  B · o filme de 15 s no Gemini.  C · o Kling 4.  D · o filme em blocos, pela consulta da aba.  E · o resgate do cron.  M · contraprovas.
// Rodar: node scripts/test-motor-caiu-2812.mjs · Zero rede: as respostas são as que o fornecedor deu em 28/12.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), puro = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x))), leitura = fs.readFileSync
const LIB = 'lib/cinematic/motorCaiu2812.ts', GEM = 'lib/cinematic/geminiNaEsteira2511.ts', K4 = 'lib/kling4Trial.ts', ABA = 'app/api/cinematic-clip-status/route.ts', CRON = 'app/api/cron/finish-stranded-renders/route.ts'
const I2V = 'google/gemini-omni-flash/v1.2/image-to-video', R2V = 'google/gemini-omni-flash/v1.2/reference-to-video', IDS = ['old-request-id', 'bloco-1', 'bloco-2']
const FORA = { detail: [{ loc: ['body'], msg: 'Downstream service unavailable', type: 'downstream_service_unavailable', url: 'https://docs.fal.ai/errors#downstream_service_unavailable', input: { prompt: 'TEXTO DO CLIENTE' } }] }
const PRAZO = { detail: [{ loc: ['body'], msg: 'Generation timed out', type: 'generation_timeout' }] }, HTML = Symbol('html')

/** A contraprova entra na leitura do disco: o alvo tem de existir uma vez. */
function com(m, rodar) {
  fs.readFileSync = (p, ...r) => { const t = leitura(p, ...r), nome = String(p).replace(/\\/g, '/'); if (typeof t !== 'string' || !m || !nome.endsWith(m.rel)) return t; const u = lf(t); assert.equal(u.split(m.de).length, 2, 'alvo único: ' + m.de); return u.replace(m.de, () => m.para) }
  return Promise.resolve().then(rodar).finally(() => { fs.readFileSync = leitura })
}
/** Um módulo real, com os irmãos dele; `troca` põe um de mentira no lugar. */
function modulo(rel, troca = {}) {
  const js = ts.transpileModule(fs.readFileSync(rel, 'utf8'), { compilerOptions: { module: 1, target: 9, esModuleInterop: true } }).outputText, exports = {}, mod = { exports }
  const pede = (id) => troca[id] ?? (id === '@/lib/cinematic/motorCaiu2812' ? modulo(LIB) : new Proxy({}, { get: (_t, k) => (k === '__esModule' ? true : () => null) }))
  vm.runInNewContext(js, { exports, module: mod, require: pede, console, process: { env: {} }, URL, AbortSignal, Date, setTimeout, fetch: () => { throw new Error('rede proibida') } })
  return mod.exports
}
/** A fila de mentira: uma resposta por consulta do resultado; a última se repete. HTML = corpo que não é JSON. */
const fila = (id, resultados, { status = 200, estado = 'COMPLETED', deQuem = id } = {}) => { let n = 0; const f = async (u) => { f.vezes++; const resp = (http, corpo) => ({ ok: http >= 200 && http < 300, status: http, json: async () => { if (corpo === HTML) throw new SyntaxError('html'); return corpo } })
  if (String(u).endsWith('/status')) return status === 200 ? resp(200, { request_id: deQuem, status: estado }) : resp(status, FORA)
  const [http, corpo] = resultados[Math.min(n++, resultados.length - 1)]; return resp(http, corpo) }; f.vezes = 0; return f }

/** O filme em três blocos, com as rotas de verdade. */
function mundo(jobs) {
  const devolvidos = [], cfg = { model: I2V, noReadyClip: true, notTerminal: true, outcomes: [200, 200, 200] }
  class NextRequest { constructor(url, init = {}) { this.nextUrl = new URL(url); this.body = init.body; this.headers = new Headers(init.headers) } async json() { return JSON.parse(this.body) } }
  cfg.mocks = {
    'next/server': { NextRequest, NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200, json: async () => body }) } },
    '@/lib/credits/refund': { refundRenderCredits: async (ref) => { devolvidos.push(ref); cfg.debits = [{ render_id: ref, refunded_at: new Date().toISOString() }]; return devolvidos.length === 1 ? 21 : 0 } },
    '@/lib/serverEvents': { writeServerEvent: async () => true },
    '@fal-ai/client': { fal: { config() {}, queue: {
      status: async (_m, { requestId }) => { const j = jobs[requestId] ?? 'fila'; return { status: j === 'fila' ? 'IN_PROGRESS' : 'COMPLETED', request_id: (Array.isArray(j) ? j[0] : j).deQuem ?? requestId } },
      result: async (_m, { requestId }) => { let j = jobs[requestId]; if (Array.isArray(j)) j = j.length > 1 ? j.shift() : j[0]; if (j?.http) throw Object.assign(new Error('x'), { status: j.http, body: j.corpo }); return { data: { video: { url: `https://fixture.invalid/${requestId}.mp4` } } } },
    } } },
    '@/lib/kling4Trial': { KLING4_T2V_MODEL: 'k4-t2v', KLING4_I2V_MODEL: 'k4-i2v' },
    '@/lib/kling4TrialAsyncStatus': { kling4TrialPollIdsMatch: (ids, c) => JSON.stringify(ids) === JSON.stringify(c.falRequestIds), advanceKling4TrialStatus: async (a) => ({ kind: 'ordinary', claim: a.claim }) },
    '@/lib/kling4PaidAsyncStatus': { kling4PaidMarker: () => null, kling4PaidPollIdsMatch: () => false },
  }
  const f = fixture(cfg), modelos = [I2V, R2V, R2V]
  const pedidos = modelos.map((m, i) => ({ prompt: `[0-5s] Exact signed shots of part ${i}, with sufficient description.`, duration: '12', aspect_ratio: '9:16', resolution: '720p', ...(m === I2V ? { image_url: `https://fixture.invalid/still-${i}.jpg` } : { image_urls: ['https://fixture.invalid/folha.jpg'] }) }))
  f.updateBirth((md) => {
    md.fal_request_ids = [...IDS]; md.fal_models = modelos; md.authorized_completed_urls = modelos.map(() => null)
    Object.assign(md.response, { fal_request_ids: md.fal_request_ids, fal_models: modelos, fal_model: modelos[0], terminal_failed_jobs: [], scene_fal_inputs: pedidos, submission_uncertain: false, scene_prompts: pedidos.map((p) => p.prompt), scene_seconds: modelos.map(() => 12), scene_anchor_urls: modelos.map(() => null), omni_multibloco_0612: { versao: 'v1', blocos_segundos: [12, 12, 11] } })
  })
  f.advance(120_000)
  const rota = f.load(ABA); let ids = [...IDS]
  const consulta = async () => { const r = await rota.GET(new NextRequest(`https://fixture.invalid/api/cinematic-clip-status?generationId=${f.generationId}&ids=${encodeURIComponent(JSON.stringify(ids))}`)); if (r.body.sceneRetryIds) ids = puro(r.body.sceneRetryIds); return r }
  return { ...f, devolvidos, pedidos, consulta }
}

async function provar(m) {
  await com(m, async () => {
    // A — só o erro do próprio motor, em 5xx
    { const { motorCaiu2812: le } = modulo(LIB)
      for (const http of [500, 502, 503, 504]) assert.equal(le(http, FORA), 'downstream_service_unavailable')
      assert.equal(le(504, PRAZO), 'generation_timeout'); assert.equal(le(500, { detail: [{ type: 'internal_server_error', msg: 'x' }] }), 'internal_server_error')
      for (const [http, corpo] of [[422, FORA], [400, FORA], [404, FORA], [429, FORA], [200, FORA], [600, FORA], ['504', FORA], [null, FORA], [504, null], [504, undefined], [504, {}], [504, '<html>504 Gateway Time-out</html>'], [504, { detail: 'Gateway Timeout' }], [504, { detail: [] }], [504, { detail: ['x'] }], [504, { detail: [{ msg: 'sem tipo' }] }], [504, { detail: [{ type: '' }] }], [504, { detail: [{ type: 'Two Words' }] }], [504, { detail: { type: 'internal_server_error' } }], [502, { error: 'bad gateway' }]]) assert.equal(le(http, corpo), null, JSON.stringify([http, corpo])) }
    // B — o filme de 15 s: a troca de motor sai no primeiro acompanhamento, e nada mais mudou
    { const g = modulo(GEM, { '@/lib/cinematic/trialOmni0212': { TRIAL_OMNI_0212: 'on' } }), le = (f) => g.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: f }).then(puro), MIN = 60_000
      const f = fila('g-1', [[504, FORA]]), r = await le(f); assert.deepEqual(r, { status: 'failed', url: null, erro: 'http_504 · downstream_service_unavailable · Downstream service unavailable', apiFora: true }); assert.equal(f.vezes, 4, 'duas leituras'); assert.ok(!JSON.stringify(r).includes('CLIENTE'))
      assert.deepEqual(puro(g.decisaoDoGemini(r, 1000)), { acao: 'queda', motivo: 'api_fora', erro: r.erro }, 'na hora, e como queda do motor'); assert.deepEqual(puro(g.decisaoDoGemini({ status: 'failed', url: null, erro: 'x' }, 1000)), { acao: 'queda', motivo: 'recusa', erro: 'x' })
      assert.equal((await le(fila('g-1', [[504, FORA], [200, { video: { url: 'https://v3.fal.media/a.mp4' } }]]))).status, 'done', 'a segunda leitura trouxe o filme: entrega')
      for (const [nome, x] of [['HTML', fila('g-1', [[504, HTML]])], ['sem corpo', fila('g-1', [[500, {}]])], ['a primeira do motor, a segunda da rede', fila('g-1', [[504, FORA], [502, HTML]])], ['dois erros diferentes', fila('g-1', [[504, FORA], [504, PRAZO]])], ['o mesmo erro com outro código', fila('g-1', [[504, FORA], [500, FORA]])], ['a primeira da rede, a segunda do motor', fila('g-1', [[502, HTML], [504, FORA]])], ['a fila é que não responde', fila('g-1', [[504, FORA]], { status: 504 })]]) {
        const y = await le(x); assert.equal(y.status, 'processing', nome); assert.equal(y.apiFora, true, nome); assert.deepEqual(puro(g.decisaoDoGemini(y, 5 * MIN)), { acao: 'esperar' }, nome); assert.equal(g.decisaoDoGemini(y, 6 * MIN).acao, 'queda', nome) }
      assert.equal((await le(fila('g-1', [[504, FORA]], { estado: 'IN_PROGRESS' }))).status, 'processing', 'ainda rodando'); assert.equal((await le(fila('g-1', [[504, FORA]], { deQuem: 'outro' }))).status, 'processing', 'pedido de outro') }
    // C — o Kling 4, a mesma regra
    { const k = modulo(K4), le = (f) => k.pollKling4TrialVideo('k-1', { apiKey: 'k', fetchImpl: f })
      for (const [r, quer] of [[[504, FORA], 'failed'], [[500, PRAZO], 'failed'], [[422, {}], 'failed'], [[504, HTML], 'processing'], [[503, {}], 'processing'], [[404, FORA], 'processing'], [[200, { video: { url: 'https://v3.fal.media/k.mp4' } }], 'done']]) assert.equal((await le(fila('k-1', [r]))).status, quer, JSON.stringify(r[0]) + quer)
      for (const [r, quer] of [[[[504, FORA], [200, { video: { url: 'https://v3.fal.media/k.mp4' } }]], 'done'], [[[504, FORA], [504, PRAZO]], 'processing'], [[[504, FORA], [502, HTML]], 'processing'], [[[504, FORA], [422, {}]], 'failed']]) assert.equal((await le(fila('k-1', r))).status, quer, 'a segunda leitura: ' + quer) }
    // D — o filme em blocos: o bloco que o motor derrubou é refeito uma vez, e o filme sai inteiro
    { const jobs = { 'old-request-id': 'pronto', 'bloco-1': { http: 504, corpo: FORA }, 'bloco-2': 'pronto' }, w = mundo(jobs); let r = await w.consulta(); if (!w.posts.length) r = await w.consulta()
      assert.equal(w.posts.length, 1); assert.deepEqual(puro(w.posts[0].body), puro(w.pedidos[1]), 'o mesmo pedido'); assert.equal(w.devolvidos.length, 0); jobs['new-request-id-1'] = 'pronto'; r = await w.consulta(); assert.ok(r.body.allDone && r.body.done === 3 && r.body.failed === 0) }
    // a segunda leitura traz o filme: vale, e ninguém compra outro. Um erro diferente na segunda: espera
    { const w = mundo({ 'old-request-id': 'pronto', 'bloco-1': [{ http: 504, corpo: FORA }, 'pronto'], 'bloco-2': 'pronto' }), r = await w.consulta(); assert.ok(r.body.allDone && r.body.done === 3); assert.equal(w.posts.length, 0); assert.equal(w.devolvidos.length, 0) }
    { const w = mundo({ 'old-request-id': 'pronto', 'bloco-1': [{ http: 504, corpo: FORA }, { http: 504, corpo: PRAZO }], 'bloco-2': 'pronto' }), r = await w.consulta(); assert.equal(r.body.clips[1].status, 'processing'); assert.equal(w.posts.length, 0) }
    // os três caíram: refeitos uma vez; caíram de novo, os créditos voltam uma vez e a pessoa é avisada
    { const caiu = { http: 504, corpo: FORA }, jobs = Object.fromEntries([...IDS, 'new-request-id-1', 'new-request-id-2', 'new-request-id-3'].map((x) => [x, caiu])), w = mundo(jobs); let r; for (let i = 0; i < 6 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(301_000) }
      assert.equal(r.status, 502); assert.match(r.body.error, /refunded/); assert.ok(w.posts.length >= 1 && w.posts.length <= 3); assert.equal(new Set(w.posts.map((p) => p.body.prompt)).size, w.posts.length, 'nenhum bloco duas vezes'); assert.equal(w.devolvidos.length, 1) }
    // a rede caiu na leitura: ninguém refaz, ninguém devolve
    for (const corpo of [undefined, {}, { detail: 'Gateway Timeout' }]) { const w = mundo({ 'old-request-id': 'pronto', 'bloco-1': { http: 504, corpo }, 'bloco-2': 'pronto' }); const r = await w.consulta(); await w.consulta(); assert.equal(w.posts.length, 0); assert.equal(w.devolvidos.length, 0); assert.equal(r.body.allDone, false); assert.equal(r.body.clips[1].status, 'processing') }
    { const w = mundo({ 'old-request-id': 'pronto', 'bloco-1': { http: 504, corpo: FORA, deQuem: 'outro' }, 'bloco-2': 'pronto' }); await w.consulta(); assert.equal(w.posts.length, 0, 'a resposta de outro pedido não derruba o bloco') }
    // E — o resgate do cron, pela coleta dele
    { const no = ts.createSourceFile('c.ts', lf(fs.readFileSync(CRON, 'utf8')), ts.ScriptTarget.Latest, true).statements.find((n) => n.name?.text === 'collectFinishedClips'), js = ts.transpileModule(no.getText() + '\nglobalThis.coleta = collectFinishedClips;', { compilerOptions: { target: 9, module: 1 } }).outputText
      const coleta = async (...erros) => { let vez = 0; const rastro = { falhas: [], prontas: [] }, x = { console: { warn() {} }, process: { env: { FAL_KEY: 'x' } }, STALE_SCENE_MINUTES: 120, saldoNoErro2612: () => '', quedaDoMotor2812: modulo(LIB).quedaDoMotor2812, fal: { config() {}, queue: { status: async (_m, { requestId }) => ({ status: 'COMPLETED', request_id: requestId }), result: async () => { const erro = erros[Math.min(vez++, erros.length - 1)]; if (erro.video) return { data: erro }; throw Object.assign(new Error('x'), erro) } } } }
        vm.runInNewContext(js, x); return { fim: puro(await x.coleta(['a'], [I2V], 10, rastro)), falhas: puro(rastro.falhas), prontas: rastro.prontas.length } }
      const caiu = await coleta({ status: 504, body: FORA }); assert.deepEqual([caiu.fim.state, caiu.falhas], ['too_few', [{ index: 0, requestId: 'a', model: I2V, http: 504, errorType: 'downstream_service_unavailable', message: '' }]])
      assert.equal(modulo('lib/cinematic/sceneRetryPolicy.ts').classificarFalhaDeCena(caiu.falhas[0]), 'retentavel', 'a política de sempre pode refazer')
      const voltou = await coleta({ status: 504, body: FORA }, { video: { url: 'https://v3.fal.media/a.mp4' } }); assert.deepEqual([voltou.fim.state, voltou.falhas, voltou.prontas], ['ready', [], 1], 'a segunda leitura trouxe o filme')
      assert.deepEqual(await coleta({ status: 504, body: FORA }, { status: 504, body: PRAZO }).then((r) => [r.fim.state, r.falhas]), ['pending', []])
      for (const erro of [{ status: 504, body: {} }, { status: 504 }, {}]) assert.deepEqual(await coleta(erro).then((r) => [r.fim.state, r.falhas]), ['pending', []], JSON.stringify(erro)) }
  })
}

await provar()
const muda = (rel, de, para) => ({ rel, de, para })
const MUTANTES = [
  muda(LIB, 'http < 500 || http > 599', 'http < 400 || http > 599'), muda(LIB, "typeof http !== 'number' || ", ''), muda(LIB, 'Array.isArray(detalhe) ? detalhe[0] : null', 'Array.isArray(detalhe) ? detalhe[0] : detalhe'), muda(LIB, "/^[a-z][a-z_]{2,79}$/.test(tipo)", 'true'),
  muda(GEM, 'if (primeira.caiu) {', 'if (false) {'), muda(GEM, "return segunda.caiu === primeira.caiu ? { status: 'failed'", "return segunda.caiu ? { status: 'failed'"), muda(GEM, 'return segunda.caiu === primeira.caiu ?', 'return true ?'), muda(GEM, "caiu: erroDaFal(corpo, res.status) }", 'caiu: JSON.stringify(corpo) }'), muda(GEM, "if (c.status === 'failed' && c.apiFora) return", 'if (false) return'), muda(GEM, 'if (motorCaiu2812(res.status, corpo)) return', 'if (true) return'),
  muda(K4, '=== caiu) return { status:', '!== null) return { status:'), muda(K4, '      if (!caiu) return processing\n', "      if (!caiu) return { status: 'failed', url: null }\n"), muda(K4, '    if (result.status >= 500) { // MOTOR', '    if (false) { // MOTOR'),
  muda(LIB, 'return doErro(e) === caiu ? { caiu } : null', 'return { caiu }'), muda(LIB, "return typeof url === 'string' && url ? { url } : null", 'return { caiu }'), muda(LIB, '  if (!caiu) return null\n', ''),
  muda(ABA, "const queda = pollStage === 'result' && queueIdMatches ?", 'const queda = false ?'), muda(ABA, 'failures?.push({ index: sceneIndex, requestId, model, http: status, errorType: queda.caiu, message: \'\' })\n', ''), muda(ABA, "if (queda && 'url' in queda) return { id: requestId, status: 'done', url: queda.url }\n", ''),
  muda(CRON, '} else if (queda) {', '} else if (false) {'), muda(CRON, "if (queda && 'url' in queda) { rastro.prontas.push({ requestId: id, model, url: queda.url }); return }\n", ''),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { try { await provar(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: o motor que cai troca na hora, a rede que cai espera (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
