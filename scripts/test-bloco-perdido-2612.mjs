// KINEO-BLOCO-PERDIDO-2612 — guardião offline: o filme em blocos sai inteiro, ou os créditos voltam. Rotas, assinatura, retomada e finalizador REAIS; banco e motor de mentira. Zero rede.
//   A · a consulta da aba.  B · o que não ganha outro envio.  C · o resgate do cron e a montagem.  M · contraprovas. Rodar: node scripts/test-bloco-perdido-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
const I2V = 'google/gemini-omni-flash/v1.2/image-to-video', R2V = 'google/gemini-omni-flash/v1.2/reference-to-video', T2V = 'google/gemini-omni-flash/v1.2/text-to-video'
const lf = (t) => t.replace(/\r\n/g, '\n').replace(/((?:FOLGA_NO_FIM|ORDEM_DO_FIM|BLOCO_PERDIDO|FIM_DA_VOZ)_2612: Modo\w+ = )'casa'/, "$1'public'") /* aqui se prova a peça ligada; quem prova o modo casa é test-fim-casa-2612 */, puro = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)))
const troca = (t, m) => { assert.equal(t.split(m.de).length, 2, 'alvo único: ' + m.de); return t.replace(m.de, () => m.para) }
class NextRequest { constructor(url, init = {}) { this.nextUrl = new URL(url); this.body = init.body; this.headers = new Headers(init.headers) } async json() { return JSON.parse(this.body) } }
const comLeitura = fs.readFileSync
/** O carregador lê do disco: a contraprova entra por aqui. */
let legado3112 = false
function comMutante(m, rodar) { fs.readFileSync = (p, ...r) => { const t = comLeitura(p, ...r), nome = String(p).replace(/\\/g, '/'); if (typeof t !== 'string') return t; if (legado3112 && nome.endsWith('lib/cinematic/longoNaoCai3112.ts')) return t.replace("'off' = 'public'", "'off' = 'off'"); return m && nome.endsWith(m.rel) ? troca(lf(t), m) : nome.endsWith('lib/cinematic/blocoPerdido2612.ts') ? lf(t) : t }; return Promise.resolve().then(rodar).finally(() => { fs.readFileSync = comLeitura }) }

const IDS = ['old-request-id', 'bloco-1', 'bloco-2']
/** `jobs[id]` = 'pronto' | 'fila' | 'falhou' (FAILED mudo) | { erro } (COMPLETED com erro) | { http } (o resultado recusa). */
function mundo({ jobs, modelos = [I2V, R2V, R2V], emBlocos = true, outcomes, onFetch, extra } = {}) {
  const devolvidos = [], avisos = [], cfg = { model: modelos[0], noReadyClip: true, notTerminal: true, outcomes, onFetch }
  cfg.mocks = {
    'next/server': { NextRequest, NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200, json: async () => body }) } },
    '@/lib/credits/refund': { refundRenderCredits: async (ref) => { devolvidos.push(ref); cfg.debits = [{ render_id: ref, refunded_at: new Date().toISOString() }]; return devolvidos.length === 1 ? 21 : 0 } },
    '@/lib/serverEvents': { writeServerEvent: async (e) => { avisos.push(puro(e)); return true } },
    '@fal-ai/client': { fal: { config() {}, queue: {
      status: async (_m, { requestId }) => { const j = jobs[requestId] ?? 'fila'; return j === 'fila' ? { status: 'IN_PROGRESS', request_id: requestId } : j === 'falhou' ? { status: 'FAILED', request_id: requestId } : { status: 'COMPLETED', request_id: requestId, ...(j.erro ? { error: j.erro } : {}) } },
      result: async (_m, { requestId }) => { const j = jobs[requestId]; if (j?.http) throw Object.assign(Error('recusado'), { status: j.http, body: { detail: j.corpo } }); return { data: { video: { url: `https://fixture.invalid/${requestId}.mp4` } } } },
    } } },
    '@/lib/kling4Trial': { KLING4_T2V_MODEL: 'k4-t2v', KLING4_I2V_MODEL: 'k4-i2v' },
    '@/lib/kling4TrialAsyncStatus': { kling4TrialPollIdsMatch: (ids, c) => JSON.stringify(ids) === JSON.stringify(c.falRequestIds), advanceKling4TrialStatus: async (a) => ({ kind: 'ordinary', claim: a.claim }) },
    '@/lib/kling4PaidAsyncStatus': { kling4PaidMarker: () => null, kling4PaidPollIdsMatch: () => false },
  }
  const f = fixture(cfg)
  const pedidos = modelos.map((m, i) => ({ prompt: `  [0-5s] Exact signed shots of part ${i}, with sufficient description.  `, duration: '12', aspect_ratio: '9:16', resolution: '720p', ...(m === I2V ? { image_url: `https://fixture.invalid/still-${i}.jpg` } : m === R2V ? { image_urls: [`https://fixture.invalid/folha.jpg`] } : {}) }))
  f.updateBirth((md) => {
    md.fal_request_ids = IDS.slice(0, modelos.length); md.fal_models = modelos; md.authorized_completed_urls = modelos.map(() => null)
    Object.assign(md.response, { fal_request_ids: md.fal_request_ids, fal_models: modelos, fal_model: modelos[0], terminal_failed_jobs: [], scene_fal_inputs: pedidos, submission_uncertain: false, scene_prompts: pedidos.map((p) => p.prompt), scene_seconds: modelos.map(() => 12), scene_anchor_urls: modelos.map(() => null), ...(emBlocos ? { omni_multibloco_0612: { versao: 'v1', blocos_segundos: [12, 12, 11] } } : {}) })
    extra?.(md)
  })
  f.advance(120_000)
  const status = f.load('app/api/cinematic-clip-status/route.ts'), id = { db: f.db, secret: f.secret, userId: f.userId, generationId: f.generationId }
  let ids = IDS.slice(0, modelos.length)
  const consulta = async () => { const r = await status.GET(new NextRequest(`https://fixture.invalid/api/cinematic-clip-status?generationId=${f.generationId}&ids=${encodeURIComponent(JSON.stringify(ids))}`)); if (r.body.sceneRetryIds) ids = puro(r.body.sceneRetryIds); return r }
  const claim = async () => (await f.claims.loadVerifiedCinematicClaim(id)).claim
  return { ...f, id, jobs, pedidos, devolvidos, avisos, consulta, claim, rota: status }
}

async function provar(m) {
  await comMutante(m, async () => {
    // A1 — o bloco falha sem dizer por quê: é refeito uma vez, com o pedido assinado inteiro, e o filme sai com os três
    for (const falha of ['falhou', { erro: 'Unknown generation error' }, { erro: 'Rejected by content policy' }, { http: 422 }]) for (const qual of [0, 1]) {
      const jobs = { 'old-request-id': 'pronto', 'bloco-1': 'pronto', 'bloco-2': 'pronto', [IDS[qual]]: falha }, w = mundo({ jobs }), nome = JSON.stringify(falha) + ' no bloco ' + qual
      let r = await w.consulta(); if (!w.posts.length) r = await w.consulta()
      assert.equal(w.posts.length, 1, nome + ': um envio'); assert.deepEqual(puro(w.posts[0].body), puro(w.pedidos[qual]), 'o mesmo pedido, sem mudar nada'); assert.ok(w.posts[0].url.includes(qual === 0 ? I2V : R2V)); assert.ok(!r.body.allDone && r.status === 200); assert.equal(w.devolvidos.length, 0)
      assert.equal((await w.claim()).falRequestIds[qual], 'new-request-id-1'); assert.equal((await w.consulta()).body.allDone, false, 'espera o bloco novo'); assert.equal(w.posts.length, 1)
      jobs['new-request-id-1'] = 'pronto'; r = await w.consulta(); assert.ok(r.body.allDone && r.body.done === 3 && r.body.failed === 0, 'o filme sai inteiro'); assert.equal(w.devolvidos.length, 0, 'e nada é devolvido')
    }
    // A2 — falha de novo: os créditos voltam, uma vez, e o filme não sai; mesmo com 2 de 3 prontos
    { const jobs = { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'pronto', 'new-request-id-1': 'falhou' }, w = mundo({ jobs }); let r; for (let i = 0; i < 4 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(301_000) }
      assert.equal(r.status, 502); assert.match(r.body.error, /refunded/); assert.equal(w.posts.length, 1, 'um bloco, uma vez'); assert.equal(w.devolvidos.length, 1); assert.equal((await w.claim()).status, 'released')
      const a = w.avisos.filter((e) => e.name === 'bloco_perdido_2612'); assert.deepEqual(a.map((e) => [e.metadata.prontos, e.metadata.total, e.metadata.devolvido]), [[2, 3, 21]]); assert.ok(!/signed shots|still-/.test(JSON.stringify(a)), 'sem texto da pessoa') }
    // A3 — dois blocos falham: cada um é refeito uma vez
    { const jobs = { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'falhou' }, w = mundo({ jobs, modelos: [I2V, R2V, T2V] }); await w.consulta(); await w.consulta(); assert.equal(w.posts.length, 2); jobs['new-request-id-1'] = jobs['new-request-id-2'] = 'pronto'; const r = await w.consulta(); assert.ok(r.body.allDone && r.body.done === 3) }
    // B1 — envio sem resposta: nunca outro. O filme fecha e devolve
    { const jobs = { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'pronto' }, w = mundo({ jobs, outcomes: ['transport', 200, 200] }); let r; for (let i = 0; i < 5 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(301_000) }
      assert.equal(w.posts.length, 1, 'sem recibo não há segundo envio'); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B1b — dois blocos falharam e o primeiro reenvio não deu certo (sem recibo, ou recusado): o segundo nem é tentado, na mesma rodada nem nas outras
    for (const saida of ['transport', 422]) { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'falhou' }, outcomes: [saida, 200, 200] }); let r; for (let i = 0; i < 5 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(301_000) } assert.equal(w.posts.length, 1, 'só o primeiro foi tentado: ' + saida); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B1c — pelo cron, com coleta pela metade: um bloco teve um envio sem recibo e agora está sem resposta; o outro falha só agora. O segundo não é comprado
    for (const saida of ['transport', 422]) { const w = mundo({ jobs: {}, outcomes: [saida, 200, 200] }), R = w.load('@/lib/cinematic/sceneRecovery'), pronto = [{ requestId: IDS[0], model: I2V, url: 'https://fixture.invalid/a.mp4' }], falha = (i) => ({ index: i, requestId: IDS[i], model: R2V, http: null, message: '' }), roda = (failures) => R.recoverSceneFailures({ ...w.id, failures, completed: pronto, via: 'cron' })
      await roda([falha(1)]); assert.equal(w.posts.length, 1); w.advance(301_000); const r = await roda([falha(2)]); assert.equal(w.posts.length, 1, 'o vizinho não é comprado: ' + saida); assert.equal(r.reenviadas, 0) }
    { const w = mundo({ jobs: {} }), R = w.load('@/lib/cinematic/sceneRecovery'), pronto = [{ requestId: IDS[0], model: I2V, url: 'https://fixture.invalid/a.mp4' }], roda = (i, id) => R.recoverSceneFailures({ ...w.id, failures: [{ index: i, requestId: id, model: R2V, http: null, message: '' }], completed: pronto, via: 'cron' }); await roda(1, IDS[1]); w.advance(301_000); await roda(2, IDS[2]); assert.equal(w.posts.length, 2, 'envio com recibo não trava o vizinho') }
    // B1d — dois blocos falharam e o pedido assinado de um não serve: o outro não é comprado, na consulta nem no cron. Até o teto do despacho, o pedido serve inteiro
    for (const estraga of [(p) => { p.prompt = 'x'.repeat(20_001) }, (p) => { p.prompt = 'curto' }, (p) => { p.image_url = 'https://fixture.invalid/sobra.jpg' }]) { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'falhou' }, extra: (md) => estraga(md.response.scene_fal_inputs[2]) }); let r; for (let i = 0; i < 4 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(301_000) } assert.equal(w.posts.length, 0, 'nenhum envio'); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1)
      const c = mundo({ jobs: {}, extra: (md) => estraga(md.response.scene_fal_inputs[2]) }), R = c.load('@/lib/cinematic/sceneRecovery'); await R.recoverSceneFailures({ ...c.id, failures: [1, 2].map((i) => ({ index: i, requestId: IDS[i], model: R2V, http: null, message: '' })), completed: [{ requestId: IDS[0], model: I2V, url: 'https://fixture.invalid/a.mp4' }], via: 'cron' }); assert.equal(c.posts.length, 0, 'nem pelo cron') }
    for (const n of [6_001, 20_000]) { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'falhou' }, extra: (md) => { md.response.scene_fal_inputs[2].prompt = 'y'.repeat(n) } }); await w.consulta(); await w.consulta(); assert.equal(w.posts.length, 2); assert.ok(w.posts.some((p) => p.body.prompt.length === n), 'o pedido longo vai inteiro') }
    { const w = mundo({ jobs: {} }); assert.equal(w.load('@/lib/cinematic/blocoPerdido2612').LETRAS_DO_BLOCO_2612, Number(/OMNI_PROMPT_MAX_CHARS = ([\d_]+)/.exec(lf(fs.readFileSync('lib/cinematic/omniMultiBloco0612.ts', 'utf8')))[1].replace(/_/g, '')), 'o mesmo teto do despacho') }
    // B2 — sem saldo no fornecedor: não insiste
    { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': { erro: 'insufficient credits, billing' }, 'bloco-2': 'pronto' } }); let r; for (let i = 0; i < 3 && r?.status !== 502; i++) r = await w.consulta(); assert.equal(w.posts.length, 0); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B3 — nenhum bloco pronto: o filme inteiro falhou, vale a regra de sempre (devolve, sem comprar tudo de novo)
    { const w = mundo({ jobs: { 'old-request-id': 'falhou', 'bloco-1': 'falhou', 'bloco-2': 'falhou' } }); let r; for (let i = 0; i < 3 && r?.status !== 502; i++) r = await w.consulta(); assert.equal(w.posts.length, 0); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B3b conserva a prova original com a chave nova desligada. Ligada em test-longo-nao-cai-3112.
    legado3112 = true
    try {
    // B3b — todos falham por falta de capacidade: cada bloco tem UMA nova vez, nunca duas
    { const jobs = Object.fromEntries(IDS.map((x) => [x, { erro: 'Service at capacity' }])); for (let k = 1; k < 9; k++) jobs['new-request-id-' + k] = { erro: 'Service at capacity' }; const w = mundo({ jobs }); let r; for (let i = 0; i < 14 && r?.status !== 502; i++) { r = await w.consulta(); w.advance(181_000) } assert.equal(r.status, 502); assert.ok(w.posts.length >= 1 && w.posts.length <= 3, String(w.posts.length)); assert.equal(new Set(w.posts.map((p) => p.body.prompt)).size, w.posts.length, 'nenhum bloco duas vezes'); assert.equal(w.devolvidos.length, 1) }
    } finally { legado3112 = false }
    // B3c — saldo esgotado escondido num 422, e saldo num bloco com falha muda no outro: ninguém é comprado de novo
    for (const jobs of [{ 'old-request-id': 'pronto', 'bloco-1': { http: 422, corpo: 'Exhausted balance. Top up' }, 'bloco-2': 'pronto' }, { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': { erro: 'insufficient credits' } }]) { const w = mundo({ jobs }); let r; for (let i = 0; i < 3 && r?.status !== 502; i++) r = await w.consulta(); assert.equal(w.posts.length, 0, JSON.stringify(jobs)); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B3d — um falhou e outro só demorou (12 min na fila): o que ainda está no motor não ganha outro envio, nem o que falhou; o filme fecha
    for (const outro of ['falhou', 'pronto']) { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': outro, 'bloco-2': 'fila' } }); w.advance(800_000); let r; for (let i = 0; i < 3 && r?.status !== 502; i++) r = await w.consulta(); assert.equal(w.posts.length, 0, 'demora não é falha confirmada'); assert.equal(r.status, 502); assert.equal(w.devolvidos.length, 1) }
    // B4 — bloco ainda na fila: espera, sem refazer nem devolver
    { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': 'fila', 'bloco-2': 'pronto' } }); const r = await w.consulta(); assert.ok(r.status === 200 && !r.body.allDone); assert.equal(w.posts.length + w.devolvidos.length, 0) }
    // B5 — o mesmo motor fora do filme em blocos (o de 15 s) continua sem retomada
    { const w = mundo({ jobs: { 'old-request-id': 'falhou', 'bloco-1': 'pronto', 'bloco-2': 'pronto' }, emBlocos: false }); w.updateBirth((md) => { md.authorized_completed_urls = [null, 'https://fixture.invalid/b.mp4', 'https://fixture.invalid/c.mp4']; md.response.terminal_failed_jobs = [{ requestId: 'old-request-id', model: I2V }] }); assert.equal((await w.post({ model: I2V, sanitize: false })).status, 409); assert.equal(w.posts.length, 0) }
    // C1 — o finalizador só devolve quando falta mesmo
    { const w = mundo({ jobs: {} }); w.updateBirth((md) => { md.authorized_completed_urls = IDS.map((x) => `https://fixture.invalid/${x}.mp4`) }); const fin = w.load('@/lib/cinematic/sceneFailureFinalizer'), c = await w.claim(); assert.equal((await fin.finalizeSceneFailure({ ...w.id, ids: c.falRequestIds, models: c.falModels, allFailed: false })).closed, false); assert.equal(w.devolvidos.length, 0, 'três prontos: nada a devolver') }
    // C2 — o cron, pelas linhas dele: 2 de 3 deixa de ser "pronto para montar"; bloco morto por idade entra na prova; filme comum não muda
    { let t = lf(fs.readFileSync('app/api/cron/finish-stranded-renders/route.ts', 'utf8')); const a = t.indexOf('    const blocoPerdido2612 = '), b = t.indexOf('\n    // One surviving fallback scene', a); assert.ok(a > 0 && b > a); const B = mundo({ jobs: {} }).load('@/lib/cinematic/blocoPerdido2612')
      const roda = (response, prontas, total, state) => { const x = { faltaBloco2612: B.faltaBloco2612, sourceClaim: { claim: { response } }, rastroDaColeta: { prontas: Array(prontas).fill({}) }, requestIds: Array(total).fill('x'), collected: { state, clips: Array(prontas).fill({}), dead: total - prontas } }; vm.runInNewContext(ts.transpileModule(t.slice(a, b) + '\n;globalThis.saida = collected; globalThis.perdido = blocoPerdido2612', { compilerOptions: { target: 9, module: 1 } }).outputText, x); return [x.saida.state, x.perdido] }
      const emBlocos = { omni_multibloco_0612: {}, fal_model: R2V }; assert.deepEqual(roda(emBlocos, 2, 3, 'ready'), ['too_few', true]); assert.deepEqual(roda(emBlocos, 3, 3, 'ready'), ['ready', false]); assert.deepEqual(roda(emBlocos, 2, 3, 'pending'), ['pending', true]); assert.deepEqual(roda({ fal_model: R2V }, 2, 3, 'ready'), ['ready', false])
      assert.ok(t.indexOf('await retentarCenasDoFilme(', b) > b, 'o cron refaz antes de devolver'); assert.ok(t.includes('...(blocoPerdido2612 ? rastroDaColeta.mortasPorIdade ?? [] : [])')) }
    { const fonte = lf(fs.readFileSync('app/api/cron/finish-stranded-renders/route.ts', 'utf8')), no = ts.createSourceFile('c.ts', fonte, ts.ScriptTarget.Latest, true).statements.find((n) => n.name?.text === 'collectFinishedClips'), x = { console: { warn() {} }, process: { env: { FAL_KEY: 'x' } }, STALE_SCENE_MINUTES: 120, saldoNoErro2612: mundo({ jobs: {} }).load('@/lib/cinematic/blocoPerdido2612').saldoNoErro2612, quedaDoMotor2812: async () => null, fal: { config() {}, queue: { status: async (_m, { requestId }) => ({ status: 'COMPLETED', request_id: requestId }), result: async () => { throw Object.assign(Error('x'), { status: 422, body: { detail: 'Exhausted balance' } }) } } } }
      vm.runInNewContext(ts.transpileModule(no.getText() + '\nglobalThis.coleta = collectFinishedClips;', { compilerOptions: { target: 9, module: 1 } }).outputText, x); const rastro = { falhas: [], prontas: [] }; await x.coleta(['a'], [I2V], 10, rastro); assert.equal(mundo({ jobs: {} }).load('@/lib/cinematic/sceneRetryPolicy').classificarFalhaDeCena(rastro.falhas[0]), 'saldo', 'o cron também lê o saldo') }
    // C3 — a montagem tem a última porta, antes de comparar os clipes do pedido
    { const t = lf(fs.readFileSync('app/api/compose/route.ts', 'utf8')), p = t.indexOf('if (!isAvatarReq && faltaBloco2612(cinematicBirthClaim.response, authorizedUrls.length, cinematicBirthClaim.falRequestIds.length)) {'); assert.ok(p > 0 && p < t.indexOf('const inputsMatch =', p) && t.indexOf('const inputsMatch =') > p); assert.match(t.slice(p, p + 500), /status: 409/) }
    assert.ok(lf(fs.readFileSync('app/api/events/route.ts', 'utf8')).includes("  'bloco_perdido_2612',"))
  })
}
await provar()
// desligada: o filme volta a sair com um bloco a menos (o defeito de 10/12)
await comMutante({ rel: 'lib/cinematic/blocoPerdido2612.ts', de: "BLOCO_PERDIDO_2612: ModoBlocoPerdido2612 = 'public'", para: "BLOCO_PERDIDO_2612: ModoBlocoPerdido2612 = 'off'" }, async () => { const w = mundo({ jobs: { 'old-request-id': 'pronto', 'bloco-1': 'falhou', 'bloco-2': 'pronto' } }); await w.consulta(); const r = await w.consulta(); assert.ok(r.body.allDone && r.body.done === 2 && r.body.failed === 1); assert.equal(w.posts.length + w.devolvidos.length, 0) })
const muda = (rel, de, para) => ({ rel, de, para })
const MUTANTES = [
  muda('lib/cinematic/blocoPerdido2612.ts', "ModoBlocoPerdido2612 = 'public'", "ModoBlocoPerdido2612 = 'off'"), muda('lib/cinematic/blocoPerdido2612.ts', 'REFAZ_BLOCO_MAX_2612 = 1', 'REFAZ_BLOCO_MAX_2612 = 2'), muda('lib/cinematic/blocoPerdido2612.ts', 'confirmadaBasta: prontos > 0', 'confirmadaBasta: true'), muda('lib/cinematic/blocoPerdido2612.ts', 'filmeEmBlocos2612(response) ? { maximo', 'filmeEmBlocos2612(response) && prontos > 0 ? { maximo'), muda('lib/cinematic/blocoPerdido2612.ts', 'todosOuNenhum: true, serve:', 'todosOuNenhum: false as true, serve:'), muda('app/api/cinematic-clip-status/route.ts', 'message: saldoNoErro2612(error)', "message: ''"), muda('app/api/cinematic-clip-status/route.ts', 'recoveryFailures.length > 0 && refazSemRisco2612 &&', 'recoveryFailures.length > 0 &&'), muda('app/api/cron/finish-stranded-renders/route.ts', '...(saldoNoErro2612(e) ? { message: saldoNoErro2612(e) } : {})', ''),
  muda('lib/cinematic/sceneRetryPolicy.ts', ' || args.regra?.serve?.(p.falha.index, p.falha.model) === false', ''), muda('lib/cinematic/blocoPerdido2612.ts', 'LETRAS_DO_BLOCO_2612 = 20_000', 'LETRAS_DO_BLOCO_2612 = 6_000'), muda('lib/cinematic/blocoPerdido2612.ts', 'prompt.trim().length < 20 || ', ''), muda('lib/cinematic/blocoPerdido2612.ts', ': foto === undefined) ?', ': true) ?'), muda('app/api/retry-hollywood-scene/route.ts', '  if (BLOCO_GEMINI_2612.has(slot.model)) return pedidoDoBloco2612(claim.response, slot.index, slot.model)', ''),
  muda('lib/cinematic/sceneRetryPolicy.ts', "&& classe !== 'saldo')", ')'), muda('lib/cinematic/sceneRetryPolicy.ts', 'if (!novo && args.regra?.todosOuNenhum) break', ''), muda('lib/cinematic/sceneRecovery.ts', 'falhas: encerrado ? [] : candidates', 'falhas: candidates'), muda('lib/cinematic/sceneRecovery.ts', "claim.falRequestIds[r.metadata.scene_index] === r.metadata?.old_request_id && ", ''), muda('lib/cinematic/sceneFailureFinalizer.ts', 'filmeEmBlocos2612(claim.response) ? a.ids.length', 'filmeEmBlocos2612(claim.response) ? Math.ceil(submitted * 0.6)'), muda('lib/cinematic/sceneFailureFinalizer.ts', 'filmeEmBlocos2612(claim.response) ? a.ids.length', 'filmeEmBlocos2612(claim.response) ? a.ids.length + 1'),
  muda('app/api/cinematic-clip-status/route.ts', '(trechoPerdido2412 || blocoPerdido2612 ||', '(trechoPerdido2412 ||'), muda('app/api/cinematic-clip-status/route.ts', "if (status === 'FAILED' && queueIdMatches && semMotivoTambem) failures?.push(", "if (false) failures?.push("), muda('app/api/cinematic-clip-status/route.ts', 'if (semMotivoTambem) failures?.push(', 'if (false) failures?.push('), muda('app/api/retry-hollywood-scene/route.ts', 'if (BLOCO_GEMINI_2612.has(slot.model) && !filmeEmBlocos2612(loaded.claim.response)) return refused()', ''),
  muda('app/api/retry-hollywood-scene/route.ts', 'const classic = CLASSIC.has(slot.model) || BLOCO_GEMINI_2612.has(slot.model)', 'const classic = CLASSIC.has(slot.model)'), muda('app/api/cron/finish-stranded-renders/route.ts', "if (blocoPerdido2612 && collected.state === 'ready') collected =", 'if (false) collected ='),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { try { await provar(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: bloco perdido (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
