// KINEO-TRIAL-OMNI-0212 [dono 02/12 ~00h50: "o filme grátis de 15 s sai do h3_max_turbo e vai 100% para o Gemini Omni Flash 1.2"; fallback SÓ em erro ou
// queda de API do Gemini] — guardião OFFLINE (sem rede, sem fal, sem banco de verdade, sem chave). Executa as libs REAIS (lib/cinematic/trialOmni0212.ts,
// geminiNaEsteira2511.ts, geminiNaEsteiraAsync2511.ts, lib/kling4TrialAsyncStatus.ts, o claim assinado de lib/cinematic/claim.ts com um banco falso que faz a
// CAS pela assinatura, o montador real do Kling 4 em lib/kling4Trial.ts) e o trecho REAL da rota que tenta o Gemini:
//   1. grátis de 15 s SEM foto nenhuma → Omni t2v (google/gemini-omni-flash/v1.2/text-to-video), os planos do Kling 4 byte a byte, 15 s, 720p, 9:16;
//   2. com a imagem-chave aprovada → Omni i2v (a imagem do 1º plano é o 1º quadro); com a foto de referência → Omni reference (o caminho de 25/11, intacto);
//   3. erro de API → a queda: 4xx no envio = o Kling 4 na hora; FAILED/422 depois do envio = UM POST do Kling 4 i2v/t2v com a entrada EXATA guardada;
//      a API fora (rede/5xx) depois do prazo + o extra = a mesma queda (motivo api_fora);
//   4. prazo → NÃO troca até os tetos [revisor 02/12]: na fila até 15 min, rodando ou com status ilegível até 30 min = espera; no teto = cancela o Gemini
//      na fal e UMA queda para o Kling 4; um soluço (rede, timeout, 5xx, 200 sem JSON) não derruba: a consulta repete uma vez e só cai com as duas falhas;
//   5. o filme pago não muda: a tentativa do Gemini só existe dentro do bloco do Kling 4 grátis (candidato = não pagante), o montador só é chamado ali, e
//      nada do caminho novo toca crédito; o nome público diz a verdade (Gemini primeiro, Kling 4.0 e H3 Turbo só de reserva); custo 15 × 0,0819 = 1,2285.
// Mutantes no fim: cada um precisa derrubar pelo menos uma asserção.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { transpileModule } from './test-support/transpile-cache.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nativeRequire = createRequire(import.meta.url)
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n')
const proibido = (o) => () => { throw new Error(`proibido no guardião: ${o}`) }
const T = 'lib/cinematic/trialOmni0212.ts', M = 'lib/cinematic/geminiNaEsteira2511.ts', A = 'lib/cinematic/geminiNaEsteiraAsync2511.ts'
const S = 'lib/kling4TrialAsyncStatus.ts', C = 'lib/cinematic/claim.ts', K = 'lib/kling4Trial.ts', NOME = 'lib/freeFilmEngine.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts', STATUS = 'app/api/cinematic-clip-status/route.ts'
const GREF = 'google/gemini-omni-flash/v1.2/reference-to-video', GI2V = 'google/gemini-omni-flash/v1.2/image-to-video', GT2V = 'google/gemini-omni-flash/v1.2/text-to-video'
const KREF = 'kling/v4/reference-to-video', KI2V = 'kling/v4/image-to-video', KT2V = 'kling/v4/text-to-video'
const FIX = JSON.parse(read('scripts/test-support/gemini-499143ac.json'))
// G2 is public. Keep the original shot-for-shot fixture intact and also
// require the exact new header on the live path, independently of the adapter.
const G2 = 'No dialogue. No on-screen text, no white text boxes, no subtitles.'
const narratedReference = { ...FIX.gemini_input_nota_10,
  prompt: FIX.gemini_input_nota_10.prompt.replace('\n', ' '+G2+'\n') }
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const CLIENTE = 'cliente@example.org'

function loader(over, mocks = {}) {
  const cache = new Map()
  const load = (path) => {
    if (cache.has(path)) return cache.get(path).exports
    const module = { exports: {} }; cache.set(path, module)
    const req = (name) => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name.startsWith('node:')) return nativeRequire(name)
      const base = name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), name)) : null
      const t = base && [base, `${base}.ts`, `${base}.tsx`].find((p) => existsSync(join(root, p)))
      if (!t) return nativeRequire(name)
      return load(t)
    }
    const src = (over[path] ?? read(path)) + (path === C ? '\nexport const __teste = { withSignature, metadataForClaim }\n' : '')
    const js = transpileModule(src, { fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
    new Function('require', 'module', 'exports', 'process', 'fetch', js)(req, module, module.exports, { env: {} }, proibido('rede'))
    return module.exports
  }
  return load
}

// banco falso: UMA linha de events; o update só passa com a assinatura anterior (a CAS real de updateClaim)
function bancoFalso(row) {
  const db = { row, updates: 0 }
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
  db.rpc = async () => ({ data: null, error: { message: 'rpc falsa' } })
  return db
}

const GEN = '7a1c2d3e-4b5a-4978-8a9b-0c1d2e3f0212', USER = '00000000-0000-0000-0000-00000000b0b0', SEGREDO = 'segredo-de-teste-0212'
const T0 = Date.parse('2026-12-02T03:00:00.000Z'), MIN = 60_000
const PLANOS = ['A lighthouse keeper on a stormy cliff at dusk, waves crashing on the rocks below.', 'Close-up of an old handwritten letter trembling in his hands, rain on the window.', 'The keeper looks up from the letter toward the sea, the beam sweeping the dark water.']
const STILL0 = 'https://v3b.fal.media/files/b/0ab4/start.jpg', STILL1 = 'https://v3b.fal.media/files/b/0ab4/meio.jpg'

function nascimento(c, { gid = 'gem-t2v', gModel = GT2V, kModel = KT2V, kInput, entrada }) {
  const marker = { version: 'kling4_trial_2810', engine_used: 'kling4', cost_usd: 2.355, country: 'US', original_request_id: gid, submitted_at: new Date(T0).toISOString(),
    fallback_scenes: [0, 1, 2].map((i) => ({ prompt: 'Scene ' + i, duration: 6 })), fallback_response: { scenes: ['a', 'b', 'c'], scene_captions: ['', '', ''], scene_prompts: ['a', 'b', 'c'], clip_seconds: [6, 6, 6], clip_word_starts: [0, 0, 0] },
    motor_do_clipe: 'gemini_omni_flash', kling4_reserva: { model: kModel, input: kInput }, gemini_est_usd: 1.2285, gemini_modelo: gModel, trial_omni: 'trial_omni_0212_v1' }
  const response = { generationId: GEN, quality: 'cinematic_ai', duration: 15, aspect: '9:16', fal_request_ids: [gid], fal_model: gModel, fal_models: [gModel], scene_fal_inputs: [entrada], terminal_failed_jobs: [], kling4_trial: marker }
  const claim = c.claim.__teste.withSignature(SEGREDO, { id: c.claim.cinematicClaimId(USER, GEN), userId: USER, generationId: GEN, status: 'settled', fingerprint: 'b'.repeat(64), creditCost: 9, quality: 'cinematic_ai', engine: 'seedance',
    falRequestIds: [gid], falModels: [gModel], authorizedCompletedUrls: [null], response, responseHash: c.claim.cinematicValueHash(response), resolutionReason: 'provider_submitted_and_debited', resolutionReference: '', startedAt: new Date(T0).toISOString(), completedAt: new Date(T0).toISOString(), resolvedAt: new Date(T0).toISOString() })
  const row = { id: claim.id, name: c.claim.CINEMATIC_CLAIM_EVENT, user_id: USER, path: c.claim.CINEMATIC_CLAIM_PATH, session_id: GEN, metadata: c.claim.__teste.metadataForClaim(claim), created_at: new Date(T0).toISOString() }
  return { claim, db: bancoFalso(row) }
}

async function suite(over = {}) {
  const falhas = []
  const no = (ruim, msg) => { if (ruim) falhas.push(msg) }
  const eventos = []
  let c
  try {
    const load = loader(over, { '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } } })
    c = { t: load(T), m: load(M), s: load(S), claim: load(C), k: load(K) }
  } catch (e) { return ['as libs não carregam: ' + (e?.stack ?? e).toString().split('\n').slice(0, 3).join(' | ')] }
  const { t, m, s, claim: CL, k } = c
  try {
    // ── 0. a chave e a rota pura ──
    no(t.TRIAL_OMNI_0212 !== 'on', "0a a chave do código está 'on' (dono 02/12)")
    igual([KREF, KI2V, KT2V, 'kling/v3/x', null].map((x) => t.rotaDoGratis0212('on', x)), ['gemini_ref', 'gemini_i2v', 'gemini_t2v', 'kling4', 'kling4'], "0b 'on': ref, i2v e t2v vão ao Gemini; o resto não")
    igual([KREF, KI2V, KT2V].map((x) => t.rotaDoGratis0212('off', x)), ['gemini_ref', 'kling4', 'kling4'], "0c 'off' = o de antes (só a referência no Gemini)")
    igual([GREF, GI2V, GT2V, 'google/gemini-omni-flash/image-to-video', 'minimax/h3-max-turbo/text-to-video'].map(t.ehModeloGeminiDoGratis), [true, true, true, false, false], '0d a lista: só os três endpoints v1.2')

    // ── 1/2. o pedido: o montador REAL do Kling 4 (sem foto, com a imagem-chave) vira o pedido do Gemini ──
    const k4t2v = k.buildKling4TrialInput(PLANOS, [null, null, null])
    const k4i2v = k.buildKling4TrialInput(PLANOS, [STILL0, STILL1, null])
    no(k4t2v.model !== KT2V || k4i2v.model !== KI2V, '1a o montador do Kling 4: sem foto = t2v; com a imagem-chave = i2v')
    const segs = (k4t2v.input.multi_prompt).map((x) => x.duration)
    const linhas = (ps) => { let a = 0; return ps.map((p, i) => { const l = `${a}-${a + segs[i]} s (shot ${i + 1}, hard cut): ${p}`; a += segs[i]; return l }) }
    const t2v = m.geminiDoGratis0212('on', k4t2v.model, k4t2v.input)
    igual(t2v, { model: GT2V, entrada: { prompt: ['15-second vertical 9:16 film, 3 shots with hard cuts. '+G2, ...linhas(PLANOS)].join('\n'), duration: 15, resolution: '720p', aspect_ratio: '9:16' } }, '1b sem foto: Omni t2v com os planos do Kling 4 byte a byte, 15 s, 720p, 9:16')
    const i2v = m.geminiDoGratis0212('on', k4i2v.model, k4i2v.input)
    igual(i2v, { model: GI2V, entrada: { prompt: ['15-second vertical 9:16 film, 3 shots with hard cuts. The provided image is the first frame of shot 1. '+G2, ...linhas(PLANOS)].join('\n'), image_url: STILL0, duration: 15, resolution: '720p', aspect_ratio: '9:16' } }, '2a com a imagem-chave: Omni i2v, o 1º quadro é a imagem do 1º plano, sem as etiquetas do Kling 4')
    no(m.geminiDoGratis0212('on', KREF, FIX.kling4_input) !== null, '2b a referência não passa por aqui (segue o adaptador de 25/11)')
    igual(m.geminiDoKling4(FIX.kling4_input, FIX.nomes, {modoG2:"off"}), FIX.gemini_input_nota_10, '2c G2 off, com a foto de referência: o pedido da nota 10, byte a byte (Omni reference)')
    igual(m.geminiDoKling4(FIX.kling4_input, FIX.nomes), narratedReference, '2d com a foto, G2 e os mesmos planos')
    for (const [nome, model, inp] of [["'off'", KT2V, k4t2v.input], ['10 s', KT2V, { ...k4t2v.input, duration: 10 }], ['1080p', KT2V, { ...k4t2v.input, resolution: '1080p' }], ['t2v 16:9', KT2V, { ...k4t2v.input, aspect_ratio: '16:9' }],
      ['i2v foto http', KI2V, { ...k4i2v.input, start_image_url: 'http://x/a.jpg' }], ['i2v sem foto', KI2V, { ...k4i2v.input, start_image_url: undefined }], ['soma ≠ 15', KT2V, { ...k4t2v.input, multi_prompt: k4t2v.input.multi_prompt.slice(0, 2) }],
      ['plano vazio', KT2V, { ...k4t2v.input, multi_prompt: [{ prompt: 'Scene 1: use the start image. ', duration: 15 }] }], ['@Image1', KT2V, { ...k4t2v.input, multi_prompt: [{ prompt: 'Keep @Image1', duration: 15 }] }], ['7 planos', KT2V, { ...k4t2v.input, multi_prompt: Array.from({ length: 7 }, () => ({ prompt: 'x', duration: 2 })) }]])
      no(m.geminiDoGratis0212(nome === "'off'" ? 'off' : 'on', model, inp) !== null, '2d fora do formato (ou off) = null, o Kling 4 de sempre: ' + nome)
    no(t2v.entrada.prompt.length > 20000, '2e o texto cabe no teto do schema (20 000)')

    // ── 3a. o envio: o POST vai ao endpoint certo; 4xx = recusa (o Kling 4 na hora); 5xx/408 = ambíguo; modelo fora da lista = nenhum POST ──
    const resp = (status, corpo) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo })
    for (const g of [t2v, i2v]) {
      const posts = []
      const job = await m.submitGeminiTrialVideo(g.entrada, { apiKey: 'k', now: () => T0, fetchImpl: async (u, o) => { posts.push([u, JSON.parse(o.body)]); return resp(200, { request_id: 'g-1' }) } }, g.model)
      igual([job, posts], [{ requestId: 'g-1', model: g.model, submittedAt: new Date(T0).toISOString() }, [['https://queue.fal.run/' + g.model, g.entrada]]], '3a o POST vai ao ' + g.model)
    }
    for (const [st, recusa] of [[422, true], [403, true], [408, false], [500, false], [503, false]]) {
      let e = null; try { await m.submitGeminiTrialVideo(t2v.entrada, { apiKey: 'k', fetchImpl: async () => resp(st, {}) }, GT2V) } catch (x) { e = x }
      no(!e || (e instanceof m.GeminiRecusadoNoEnvio) !== recusa, `3b HTTP ${st}: ${recusa ? 'recusa' : 'ambíguo'}`)
    }
    { let posts = 0, e = null; try { await m.submitGeminiTrialVideo(t2v.entrada, { apiKey: 'k', fetchImpl: async () => { posts++; return resp(200, { request_id: 'x' }) } }, 'kling/v4/text-to-video') } catch (x) { e = x }
      no(!e || posts !== 0, '3c modelo fora da lista: lança antes de qualquer POST') }
    // ── 3b. a consulta: a API fora fica marcada (rede, 5xx); a fila e o rodando, não ──
    const consulta = (status, http = 200) => async (u) => u.endsWith('/status') ? resp(http, { request_id: 'g-1', status }) : resp(200, {})
    const fila = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: consulta('IN_QUEUE') })
    const rodando = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: consulta('IN_PROGRESS') })
    const rede = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: async () => { throw new Error('rede') } })
    const http503 = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: consulta('x', 503) })
    const http404 = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: consulta('x', 404) })
    igual([fila.apiFora, rodando.apiFora, rede.apiFora, http503.apiFora, http404.apiFora, rede.status, http503.erro], [undefined, undefined, true, true, undefined, 'processing', 'api_fora · http_503'], '3d a API fora só com rede ou 5xx (a fila, o rodando e o 404 não)')
    // [revisor 02/12, conserto 2] um soluço não derruba: a consulta repete UMA vez e só marca apiFora se as duas falharem
    const roteiro = (...passos) => { const urls = []; let i = 0; return { urls, f: async (u, o) => { urls.push([o?.method ?? 'GET', u]); const p = passos[Math.min(i++, passos.length - 1)]; return p(u) } } }
    const cai = () => { throw new Error('rede') }, st = (status, http = 200) => () => resp(http, { request_id: 'g-1', status }), naoJson = () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('html') } })
    for (const [rotulo, primeiro] of [['rede', cai], ['timeout', () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }) }], ['5xx', st('x', 502)], ['200 sem JSON', naoJson]]) {
      const r1 = roteiro(primeiro, st('IN_PROGRESS')); const x1 = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r1.f })
      igual([x1, r1.urls.length], [{ status: 'processing', url: null, erro: null }, 2], `3i um soluço (${rotulo}) e a 2ª consulta responde: rodando, sem apiFora`)
      const r2 = roteiro(primeiro); const x2 = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r2.f })
      igual([x2.apiFora, r2.urls.length], [true, 2], `3j duas falhas seguidas (${rotulo}): apiFora, com duas consultas`)
    }
    { const r = roteiro(st('x', 404)); const x = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r.f })
      igual([x.status, x.apiFora, x.ilegivel, x.erro, r.urls.length], ['processing', undefined, true, 'status_ilegivel · http_404', 1], '3k o 404 é status ilegível (entra no teto), não "rodando" puro nem API fora') }
    { const r = roteiro(() => resp(200, { request_id: 'outro', status: 'IN_PROGRESS' })); const x = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r.f })
      igual([x.ilegivel, x.erro], [true, 'status_ilegivel · outro_id'], '3l outro id é status ilegível') }
    { const r = roteiro(() => resp(200, { request_id: 'g-1', status: 'WAT' })); const x = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r.f })
      igual([x.ilegivel, x.erro], [true, 'status_ilegivel · status_desconhecido'], '3m status desconhecido é ilegível') }
    { const r = roteiro(st('COMPLETED'), naoJson, st('COMPLETED'), () => resp(200, { video: { url: 'https://v3.fal.media/g.mp4' } })); const x = await m.pollGeminiTrialVideo('g-1', { apiKey: 'k', fetchImpl: r.f })
      igual([x.status, x.url, r.urls.length], ['done', 'https://v3.fal.media/g.mp4', 4], '3n o resultado sem JSON uma vez: a 2ª consulta entrega') }
    // o cancelamento na fal: PUT no endpoint de cancelamento da fila do Gemini; nunca lança
    { const r = roteiro(() => resp(202, { status: 'CANCELLATION_REQUESTED' })); const ok = await m.cancelarGeminiNaFal('g-1', { apiKey: 'k', fetchImpl: r.f })
      igual([ok, r.urls], [true, [['PUT', 'https://queue.fal.run/google/gemini-omni-flash/requests/g-1/cancel']]], '3o o cancelamento: PUT .../requests/<id>/cancel')
      igual([await m.cancelarGeminiNaFal('g-1', { apiKey: 'k', fetchImpl: cai }), await m.cancelarGeminiNaFal('g-1', { apiKey: 'k', fetchImpl: async () => resp(400, {}) }), await m.cancelarGeminiNaFal('g-1', { apiKey: '', fetchImpl: proibido('cancel sem chave') })], [false, false, false], '3p o cancelamento é best-effort: rede, 400 ou sem chave = false, sem lançar') }

    // ── 4. o prazo NÃO troca, até os tetos [revisor 02/12, conserto 1]: na fila 15 min; rodando ou ilegível 30 min (bem abaixo dos 100 min do refund-sweep) ──
    no(m.GEMINI_TETO_FILA_MS !== 15 * MIN || m.GEMINI_TETO_RODANDO_MS !== 30 * MIN || m.GEMINI_TETO_RODANDO_MS + 8 * MIN >= 100 * MIN, '4t os tetos: fila 15 min, rodando 30 min; teto + o prazo do Kling 4 abaixo do refund-sweep')
    for (const min of [4, 6, 10, 14.9]) no(m.decisaoDoGemini({ status: 'pending', url: null, erro: null }, min * MIN).acao !== 'esperar', `4a pending aos ${min} min: espera (era a queda por prazo)`)
    for (const min of [4, 6, 10, 15, 29.9]) no(m.decisaoDoGemini({ status: 'processing', url: null, erro: null }, min * MIN).acao !== 'esperar', `4a processing aos ${min} min: espera`)
    for (const min of [15, 20, 90]) igual(m.decisaoDoGemini({ status: 'pending', url: null, erro: null }, min * MIN), { acao: 'queda', motivo: 'prazo', erro: 'teto_fila_15min' }, `4u na fila aos ${min} min: a queda pelo teto da fila`)
    for (const min of [30, 90, 24 * 60]) igual(m.decisaoDoGemini({ status: 'processing', url: null, erro: null }, min * MIN), { acao: 'queda', motivo: 'prazo', erro: 'teto_30min' }, `4v rodando aos ${min} min: a queda pelo teto (nunca espera para sempre)`)
    { const IL = { status: 'processing', url: null, erro: 'status_ilegivel · http_404', ilegivel: true }
      igual([m.decisaoDoGemini(IL, 29 * MIN), m.decisaoDoGemini(IL, 30 * MIN), m.decisaoDoGemini(IL, 24 * 60 * MIN)], [{ acao: 'esperar' }, { acao: 'queda', motivo: 'prazo', erro: 'teto_30min · status_ilegivel · http_404' }, { acao: 'queda', motivo: 'prazo', erro: 'teto_30min · status_ilegivel · http_404' }], '4w o status ilegível (404/outro id) entra no mesmo teto de 30 min') }
    no(m.decisaoDoGemini({ status: 'processing', url: null, erro: 'api_fora · rede', apiFora: true }, 5 * MIN).acao !== 'esperar', '4b a API fora antes do prazo + o extra: ainda espera')
    no(m.decisaoDoGemini({ status: 'pending', url: null, erro: null }, 5 * MIN, 'off').acao !== 'queda', "4c 'off' = a queda por prazo de antes (a reversão)")

    // ── 3c/4d. o acompanhamento real, com o claim assinado: o prazo espera; a recusa e a API fora caem UMA vez para o Kling 4 i2v/t2v guardado ──
    const fb = []
    const fallback = async (a) => { fb.push(a.reason); return { ok: true, claim: a.claim, pending: false, ambiguous: false, noAccepted: false } }
    const avanca = (n, now, deps) => s.advanceKling4TrialStatus({ db: n.db, secret: SEGREDO, userId: USER, generationId: GEN, claim: n.claim, now }, { fallback, gemini: deps })
    for (const [rotulo, gm, km, kin, ent] of [['t2v', GT2V, KT2V, k4t2v.input, t2v.entrada], ['i2v', GI2V, KI2V, k4i2v.input, i2v.entrada]]) {
      // prazo: na fila até 14 min e rodando até 29 min: nada enviado, nada trocado, nenhuma reserva, nada cancelado
      { const n = nascimento(c, { gModel: gm, kModel: km, kInput: kin, entrada: ent }); const posts = [], cancel = []; fb.length = 0
        for (const [min, st] of [[10, 'pending'], [14, 'pending'], [20, 'processing'], [29, 'processing']]) {
          const x = await avanca(n, T0 + min * MIN, { pollGemini: async () => ({ status: st, url: null, erro: null }), submitKling: async () => { posts.push(1); return 'k' }, cancelGemini: async (id) => { cancel.push(id); return true } })
          no(x.kind !== 'pending', `4d ${rotulo} ${st} aos ${min} min: pendente`)
        }
        igual([posts.length, n.db.updates, fb.length, cancel.length], [0, 0, 0, 0], `4e ${rotulo} o prazo não troca: nenhum POST do Kling 4, claim intacto, nenhuma reserva H3`) }
      // [revisor 02/12, conserto 2] um soluço na consulta real (rede, depois rodando) 7 min depois: nenhuma queda, nenhum Kling 4 pago por cima
      { const n = nascimento(c, { gModel: gm, kModel: km, kInput: kin, entrada: ent }); const posts = []; let chamadas = 0
        const soluco = async (u) => { chamadas++; if (chamadas === 1) throw new Error('rede'); return resp(200, u.endsWith('/status') ? { request_id: 'gem-t2v', status: 'IN_PROGRESS' } : {}) }
        const x = await avanca(n, T0 + 7 * MIN, { pollGemini: (id) => m.pollGeminiTrialVideo(id, { apiKey: 'k', fetchImpl: soluco }), submitKling: async () => { posts.push(1); return 'k' }, cancelGemini: proibido('cancelar num soluço') })
        igual([x.kind, posts.length, n.db.updates, chamadas], ['pending', 0, 0, 2], `4f ${rotulo} um soluço de rede depois de 6 min: espera (a 2ª consulta respondeu), nenhum Kling 4`) }
      // [revisor 02/12, conserto 1] os tetos: na fila 15 min / rodando 30 min / ilegível 30 min = cancela o Gemini na fal e UMA queda para o Kling 4 guardado
      for (const [rotTeto, min, cons, erroEsperado] of [['fila', 15, { status: 'pending', url: null, erro: null }, 'teto_fila_15min'], ['rodando', 30, { status: 'processing', url: null, erro: null }, 'teto_30min'], ['ilegível', 31, { status: 'processing', url: null, erro: 'status_ilegivel · http_404', ilegivel: true }, 'teto_30min · status_ilegivel · http_404']]) {
        eventos.length = 0
        const n = nascimento(c, { gModel: gm, kModel: km, kInput: kin, entrada: ent }); const posts = [], cancel = []
        const x = await avanca(n, T0 + min * MIN, { pollGemini: async () => cons, submitKling: async (model, input) => { posts.push([model, input]); return 'k4-teto' }, cancelGemini: async (id) => { cancel.push(id); return true } })
        const lido = await CL.loadVerifiedCinematicClaim({ db: n.db, secret: SEGREDO, userId: USER, generationId: GEN })
        const mk = lido.claim?.response?.kling4_trial
        igual([x.kind, posts, cancel, lido.claim?.falModels, mk?.gemini_queda?.motivo, mk?.gemini_queda?.erro], ['pending', [[km, kin]], ['gem-t2v'], [km], 'prazo', erroEsperado], `4g ${rotulo} teto ${rotTeto} (${min} min): cancela o Gemini na fal e UM POST do Kling 4 com a entrada guardada`)
        no(eventos.filter((e) => e.name === 'gemini_esteira_queda' && e.metadata?.motivo === 'prazo' && e.metadata?.gemini_cancelado === true).length !== 1, `4h ${rotulo} teto ${rotTeto}: o evento da queda diz que o Gemini foi cancelado`)
      }
      // pronto = entrega
      { const n = nascimento(c, { gModel: gm, kModel: km, kInput: kin, entrada: ent })
        const x = await avanca(n, T0 + 3 * MIN, { pollGemini: async () => ({ status: 'done', url: 'https://v3.fal.media/g.mp4', erro: null }), submitKling: proibido('POST') })
        igual([x.kind, x.url], ['kling_done', 'https://v3.fal.media/g.mp4'], `3e ${rotulo} o Gemini pronto: entrega`) }
      // erro de API provado (422): UM POST do Kling 4 com a entrada EXATA; o claim troca e segue o Kling 4
      for (const [motivo, consultaRuim, quando] of [['recusa', async () => ({ status: 'failed', url: null, erro: 'http_422 · invalid_request' }), T0 + 2 * MIN], ['api_fora', async () => ({ status: 'processing', url: null, erro: 'api_fora · http_502', apiFora: true }), T0 + 7 * MIN]]) {
        eventos.length = 0
        const n = nascimento(c, { gModel: gm, kModel: km, kInput: kin, entrada: ent }); const posts = [], cancel = []
        const x = await avanca(n, quando, { pollGemini: consultaRuim, submitKling: async (model, input) => { posts.push([model, input]); return 'k4-' + rotulo }, cancelGemini: async (id) => { cancel.push(id); return false } })
        igual(cancel, motivo === 'recusa' ? [] : ['gem-t2v'], `3i2 ${rotulo} ${motivo}: ${motivo === 'recusa' ? 'a falha provada não pede cancelamento' : 'a API fora: tenta cancelar o Gemini (best-effort) antes do Kling 4'}`)
        const lido = await CL.loadVerifiedCinematicClaim({ db: n.db, secret: SEGREDO, userId: USER, generationId: GEN })
        const mk = lido.claim?.response?.kling4_trial
        igual(posts, [[km, kin]], `3f ${rotulo} ${motivo}: UM POST do Kling 4 ${km} com a entrada guardada, byte a byte`)
        igual([x.kind, lido.ok, lido.claim?.falModels, lido.claim?.falRequestIds, mk?.reserva_de, mk?.gemini_queda?.estado, mk?.gemini_queda?.motivo], ['pending', true, [km], ['k4-' + rotulo], 'gemini_omni_flash', 'feita', motivo], `3g ${rotulo} ${motivo}: o claim assinado aponta para o Kling 4 e diz o motivo`)
        no(eventos.filter((e) => e.name === 'gemini_esteira_queda' && e.metadata?.motivo === motivo).length !== 1, `3h ${rotulo} ${motivo}: o evento da queda (nunca em silêncio)`)
      }
    }

    // ── 5. a rota real: o trecho que tenta o Gemini, com dublês ──
    const rota = over[ROUTE] ?? read(ROUTE)
    const ini = rota.indexOf('    const gemini2511: {'), fim = rota.indexOf('    if (kling4TrialCandidate && scenes.length === 3', ini)
    no(ini < 0 || fim < 0, '5a o trecho da tentativa do Gemini')
    const trecho = rota.slice(ini, fim)
    const rodar = async ({ model, input, modo = 'on', envio = null, timing = {} }) => {
      const envios = []
      let reservas = 0
      const escopo = { porta0212: false, retomadaSemH3_1012: false, reservarEnvio0201: async (a, etapa) => {
        if (a.generationId === GEN && a.userId === USER && etapa === 'inicio') reservas++
        return true
      }, motorDoFilmeGratis2511: async () => null, cinematicAdmin: {}, geminiNaEsteiraLigado: m.geminiNaEsteiraLigado, GEMINI_NA_ESTEIRA_2511: 'public', user: { email: CLIENTE, id: USER }, kling4PorSecao: (x) => x, kling4Prompts: [], kling4ApprovedStills: [], kling4Timing: timing,
        buildKling4TrialInput: () => ({ model, input }), KLING4_REFERENCE_MODEL: KREF, geminiDoKling4: m.geminiDoKling4, geminiDoGratis0212: m.geminiDoGratis0212, TRIAL_OMNI_0212: modo,
        submitGeminiTrialVideo: async (e, _d, mod) => { if (--reservas !== 0) no(true, 'envio sem reserva'); envios.push([mod ?? GREF, e]); if (envio) return envio(); return { requestId: 'g-1', model: mod ?? GREF, submittedAt: 'x' } },
        GeminiRecusadoNoEnvio: m.GeminiRecusadoNoEnvio, writeServerEvent: async (e) => { eventos.push(e); return true }, GEMINI_ENVIO_EVENTO: 'gemini_esteira_envio', generationId: GEN, ctxDespacho: () => ({ totalPosts: 0 }), process: { env: {} } }
      const corpo = ts.transpile('let kling4Posts = 0\n' + trecho + '\nreturn (async () => ({ job: await tentarGemini2511(), gemini2511 }))()', { target: ts.ScriptTarget.ES2022 })
      const r = await Function(...Object.keys(escopo), corpo)(...Object.values(escopo))
      return { ...r, envios }
    }
    { eventos.length = 0; const x = await rodar({ model: k4t2v.model, input: k4t2v.input })
      igual([x.job?.model, x.envios, x.gemini2511.entrada, x.gemini2511.kling4], [GT2V, [[GT2V, t2v.entrada]], t2v.entrada, { model: KT2V, input: k4t2v.input }], '5b grátis sem foto → Omni t2v; a entrada do Kling 4 t2v guardada para a queda')
      no(!eventos.some((e) => e.name === 'gemini_esteira_envio' && e.metadata?.aceito === true && e.metadata?.modelo === GT2V && e.metadata?.fotos === 0), '5c o evento do envio diz o modelo') }
    { const x = await rodar({ model: k4i2v.model, input: k4i2v.input })
      igual([x.job?.model, x.envios, x.gemini2511.kling4], [GI2V, [[GI2V, i2v.entrada]], { model: KI2V, input: k4i2v.input }], '5d grátis com a imagem-chave → Omni i2v; a entrada do Kling 4 i2v guardada') }
    { const x = await rodar({ model: KREF, input: FIX.kling4_input, timing: { referenciaUnica: { nomes: ['Elias Ward', 'Elias'], segundo: { nomes: ['Mara Quinn'] } } } })
      igual([x.job?.model, x.envios], [GREF, [[GREF, narratedReference]]], '5e com a foto de referência → Omni reference, os mesmos planos com G2') }
    { const x = await rodar({ model: k4t2v.model, input: k4t2v.input, modo: 'off' })
      no(x.job !== null || x.envios.length !== 0, "5f 'off': o Kling 4 de sempre (nenhum pedido ao Gemini)") }
    { const x = await rodar({ model: k4t2v.model, input: k4t2v.input, envio: () => { throw new m.GeminiRecusadoNoEnvio(422) } })
      igual([x.job, x.gemini2511.recusaNoEnvio, x.envios.length], [null, 422, 1], '5g a recusa no envio (erro de API): o Kling 4 na hora') }
    { let lancou = false; try { await rodar({ model: k4t2v.model, input: k4t2v.input, envio: () => { throw new Error('gemini_http_503') } }) } catch { lancou = true }
      no(!lancou, '5h o envio ambíguo lança (nenhum Kling 4 por cima de um Gemini talvez aceito)') }
    // o marcador e o que foi à fal valem para i2v/t2v; a rota de status aceita os dois endpoints novos
    no(!rota.includes("(kling4Trial.job.model === GEMINI_OMNI_REF_MODEL || (typeof ehModeloGeminiDoGratis === 'function' && ehModeloGeminiDoGratis(kling4Trial.job.model))) /* KINEO-TRIAL-OMNI-0212: + i2v e t2v */ && gemini2511.entrada && gemini2511.kling4) Object.assign(response.kling4_trial as Record<string, unknown>, { motor_do_clipe: 'gemini_omni_flash'"), '5i o marcador do Gemini também no i2v/t2v')
    no(!rota.includes("ehModeloGeminiDoGratis(kling4Trial.job.model))) && gemini2511.entrada) response.scene_fal_inputs = [gemini2511.entrada]"), '5j o claim registra o pedido do Gemini i2v/t2v')
    no(!rota.includes("gemini_est_usd: Math.round(15 * GEMINI_OMNI_REF_USD_PER_S_720P * 10000) / 10000"), '5k o custo estimado: 15 s × o preço por segundo')
    const status = over[STATUS] ?? read(STATUS)
    no(!status.includes(`'${GI2V}',`) || !status.includes(`'${GT2V}',`), '5l a consulta do filme aceita o Omni i2v e t2v')
    // ── 6. o pago não muda; nada de crédito; o custo; o nome público ──
    no((rota.match(/geminiDoGratis0212\(/g) ?? []).length !== 1 || (rota.match(/tentarGemini2511\(\)/g) ?? []).length !== 1, '6a o montador e a tentativa aparecem UMA vez (só no envio do grátis)')
    const blocoGratis = rota.slice(rota.indexOf('    if (kling4TrialCandidate && scenes.length === 3'), rota.indexOf('    } else if (kling4TrialCandidate) {'))
    no(!blocoGratis.includes('const viaGemini2511 = await tentarGemini2511()'), '6b a tentativa do Gemini só dentro do bloco do Kling 4 grátis')
    no(!rota.includes('    else if (KLING4_TRIAL_LIVE && seedanceShortFilm && !isPaidUser && currentProfile.has_paid !== true &&'), '6c o candidato ao grátis continua só para quem não paga')
    no(/debit|credit/i.test(trecho.replace(/\/\/.*$/gm, '')) || /debit|credit/i.test(over[T] ?? read(T)), '6d nada do caminho novo toca crédito (débito só por debitVideoCredits, créditos iguais)')
    no(Math.round(15 * m.GEMINI_OMNI_REF_USD_PER_S_720P * 10000) / 10000 !== 1.2285, '6e o custo: 15 × US$ 0,0819 = US$ 1,2285 por filme')
    const nome = loader(over)(NOME)
    no(nome.FREE_FILM_ALL_GEMINI !== true || nome.FREE_FILM_ON_KLING4_CLAUSE !== ', on Gemini Omni Flash 1.2 when the story fits 15 seconds, with Kling 4.0 as a backup' || nome.FREE_FILM_ENGINE_NAME !== 'Gemini Omni Flash 1.2 / Kling 4.0', '6f o selo honesto: o Gemini primeiro para todo filme que cabe em 15 s; apenas Kling 4.0 de reserva')
    // o selo por filme: o modelo que entregou
    const fe = loader(over)('lib/filmEngineUsed.ts')
    const sel = (models) => fe.filmEngineUsed({ response: { kling4_trial: { engine_used: 'kling4' } }, falModels: models, falRequestIds: models.map(() => 'r'), authorizedCompletedUrls: models.map(() => 'https://v') })
    no(sel([GT2V]) !== 'omni' || sel([GI2V]) !== 'omni' || sel([KT2V]) !== 'kling4', '6g o selo do filme: Omni no Gemini i2v/t2v, Kling 4 depois da queda')
  } catch (e) { falhas.push('lançou: ' + (e?.stack ?? e).toString().split('\n').slice(0, 3).join(' | ')) }
  return falhas
}

const real = await suite()
for (const x of real) console.error('FALHOU ' + x)
const MUTANTES = [
  [ROUTE, 'await antesDoEnvio0201(), await submitGeminiTrialVideo(simples0212.entrada,', 'await submitGeminiTrialVideo(simples0212.entrada,'],
  [M, 'const cabeca = aplicarCabecalhoSemDialogoOmni0812(cabecaBase,', 'const cabeca = aplicarCabecalhoSemDialogoOmni0812(cabecaBase + " Extra.",'],
  [NOME, "Kling 4.0 as a backup", "Kling 4.0 or MiniMax H3 Turbo only as a backup"],
  [T, "export const TRIAL_OMNI_0212: ModoTrialOmni0212 = 'on'", "export const TRIAL_OMNI_0212: ModoTrialOmni0212 = 'off'"],
  [T, "  if (kling4Model === 'kling/v4/image-to-video') return 'gemini_i2v'\n", ''],
  [T, "  if (kling4Model === 'kling/v4/text-to-video') return 'gemini_t2v'\n", ''],
  [T, "  if (modo !== 'on') return 'kling4'\n", ''],
  [T, 'export const MODELOS_GEMINI_DO_GRATIS: readonly string[] = [GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL]', 'export const MODELOS_GEMINI_DO_GRATIS: readonly string[] = [GEMINI_OMNI_REF_MODEL_0212]'],
  [T, "export const MODELOS_KLING4_DA_QUEDA: readonly string[] = ['kling/v4/reference-to-video', 'kling/v4/image-to-video', 'kling/v4/text-to-video']", "export const MODELOS_KLING4_DA_QUEDA: readonly string[] = ['kling/v4/reference-to-video']"],
  [T, "export const GEMINI_OMNI_T2V_MODEL = 'google/gemini-omni-flash/v1.2/text-to-video'", "export const GEMINI_OMNI_T2V_MODEL = 'google/gemini-omni-flash/text-to-video'"],
  [M, "s.prompt.replace(ETIQUETA_DO_KLING4, '').trim()", 's.prompt.trim()'],
  [M, "image_url: foto as string, duration: 15", 'image_url: STILL_ERRADA, duration: 15'.replace('STILL_ERRADA', "'https://x/y.jpg'")],
  [M, "{ model: GEMINI_OMNI_T2V_MODEL, entrada: { prompt, duration: 15, resolution: '720p', aspect_ratio: '9:16' } }", "{ model: GEMINI_OMNI_T2V_MODEL, entrada: { prompt, duration: 15, resolution: '720p', aspect_ratio: '16:9' } }"],
  [M, "  if (!i || i.duration !== 15 || i.resolution !== '720p') return null\n  const tiros = i.multi_prompt", "  if (!i) return null\n  const tiros = i.multi_prompt"],
  [M, "    if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || !p || /@Image\\d|<IMAGE_REF_\\d+>/.test(p)) return null", "    if (typeof d !== 'number') return null"],
  [M, " The provided image is the first frame of shot 1.", ''],
  [M, "const r = await (deps.fetchImpl ?? fetch)(filaComAviso3112(`https://queue.fal.run/${model}`), {", "const r = await (deps.fetchImpl ?? fetch)(filaComAviso3112(`https://queue.fal.run/${GEMINI_OMNI_REF_MODEL}`), {"],
  [M, "  return { requestId, model, submittedAt }", '  return { requestId, model: GEMINI_OMNI_REF_MODEL, submittedAt }'],
  [M, "  if (!ehModeloGeminiDoGratis(model)) throw new Error('gemini_modelo_fora_da_lista')", ''],
  [M, "  if (modo === 'on') {\n", "  if (modo === 'on') { return { acao: 'esperar' }\n"],
  [M, "    if (c.apiFora === true && idadeMs >= GEMINI_PRAZO_MS + GEMINI_ESPERA_EXTRA_MS) return", '    if (idadeMs >= GEMINI_PRAZO_MS + GEMINI_ESPERA_EXTRA_MS) return'],
  [M, "    if (c.apiFora === true && idadeMs >= GEMINI_PRAZO_MS + GEMINI_ESPERA_EXTRA_MS) return", '    if (c.apiFora === true) return'],
  [M, "    if (!st.ok) return st.status >= 500 ? fora(`http_${st.status}`) : ilegivel(`http_${st.status}`)", '    if (!st.ok) return rodando'],
  [M, "    if (!st.ok) return st.status >= 500 ? fora(`http_${st.status}`) : ilegivel(`http_${st.status}`)", '    if (!st.ok) return fora(`http_${st.status}`)'],
  [M, "  } catch { return fora('rede') }", '  } catch { return rodando }'],
  // [revisor 02/12] conserto 1: os tetos e o status ilegível
  [M, "    if (c.status === 'pending' && idadeMs >= GEMINI_TETO_FILA_MS) return", '    if (false) return'],
  [M, "    if (idadeMs >= GEMINI_TETO_RODANDO_MS) return", '    if (false) return'],
  [M, "    if (idadeMs >= GEMINI_TETO_RODANDO_MS) return", "    if (c.status === 'processing' && !c.ilegivel && idadeMs >= GEMINI_TETO_RODANDO_MS) return"],
  [M, 'export const GEMINI_TETO_FILA_MS = 15 * 60_000', 'export const GEMINI_TETO_FILA_MS = 150 * 60_000'],
  [M, 'export const GEMINI_TETO_RODANDO_MS = 30 * 60_000', 'export const GEMINI_TETO_RODANDO_MS = 300 * 60_000'],
  [M, "    if (s?.request_id !== requestId) return ilegivel('outro_id')", '    if (s?.request_id !== requestId) return rodando'],
  [M, "    if (s.status !== 'COMPLETED') return ilegivel('status_desconhecido')", "    if (s.status !== 'COMPLETED') return rodando"],
  // conserto 2: a consulta repetida e o cancelamento
  [M, "  if (primeira.apiFora !== true) return primeira\n", '  return primeira\n'],
  [M, "  return umaConsultaDoGemini(requestId, deps) // KINEO-TRIAL-OMNI-0212", "  return primeira // KINEO-TRIAL-OMNI-0212"],
  [M, "    if (s === undefined) return fora('sem_json')\n    if (s?.request_id", '    if (s?.request_id'],
  [M, "    if (data === undefined) return fora('sem_json')\n", ''],
  [M, "/cancel`, { method: 'PUT'", "/cancel`, { method: 'POST'"],
  [M, "    return r.ok\n  } catch { return false }", '    return r.ok\n  } catch { throw new Error(\'cancel\') }'],
  [A, "const geminiCancelado = corrida || d.motivo === 'recusa' ? null : await", 'const geminiCancelado = true ? null : await'],
  [A, "const geminiCancelado = corrida || d.motivo === 'recusa' ? null : await", 'const geminiCancelado = corrida ? null : await'],
  [A, "gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: true", 'gemini_request_id: gid, kling4_aceito: true'],
  [A, "ehModeloGeminiDoGratis(claim.falModels[0]) // KINEO-TRIAL-OMNI-0212", "claim.falModels[0] === 'google/gemini-omni-flash/v1.2/reference-to-video' // KINEO-TRIAL-OMNI-0212"],
  [C, "!MODELOS_GEMINI_DO_GRATIS.includes(current.falModels[0]) /* KINEO-TRIAL-OMNI-0212: era só GEMINI_OMNI_REF_MODEL */", "current.falModels[0] !== GEMINI_OMNI_REF_MODEL"],
  [C, "!MODELOS_KLING4_DA_QUEDA.includes(reserva.model) /* KINEO-TRIAL-OMNI-0212: + i2v e t2v */", "reserva.model !== 'kling/v4/reference-to-video'"],
  [ROUTE, "        const simples0212 = typeof geminiDoGratis0212 === 'function' && typeof TRIAL_OMNI_0212 !== 'undefined' ? geminiDoGratis0212(TRIAL_OMNI_0212, wire.model, wire.input) : null", '        const simples0212 = null'],
  [ROUTE, "          gemini2511.entrada = simples0212.entrada; gemini2511.kling4 = { model: wire.model, input: wire.input }", '          gemini2511.entrada = simples0212.entrada'],
  [ROUTE, "await submitGeminiTrialVideo(simples0212.entrada, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { tempos2912.envio(); kling4Posts++; ctxDespacho().totalPosts++ }, ...(typeof anotarRecusa2512 === 'function' ? { onRecusa: anotarRecusa2512 } : {}) }, simples0212.model)", "await submitGeminiTrialVideo(simples0212.entrada, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { tempos2912.envio(); kling4Posts++; ctxDespacho().totalPosts++ } })"],
  [ROUTE, "if (disputa2912 && vidu3112.ativo) return viaVidu(originalVidu0101 ?? simples0212.entrada, 'queda')\n          return null", "if (disputa2912 && vidu3112.ativo) return viaVidu(originalVidu0101 ?? simples0212.entrada, 'queda')\n          throw err"],
  [ROUTE, "          if (!(err instanceof GeminiRecusadoNoEnvio)) throw err\n          gemini2511.recusaNoEnvio = err.http", '          gemini2511.recusaNoEnvio = (err as GeminiRecusadoNoEnvio).http'],
  [ROUTE, "|| (typeof ehModeloGeminiDoGratis === 'function' && ehModeloGeminiDoGratis(kling4Trial.job.model))) /* KINEO-TRIAL-OMNI-0212: + i2v e t2v */ && gemini2511.entrada", ') && gemini2511.entrada'],
  [STATUS, "  'google/gemini-omni-flash/v1.2/text-to-video', // KINEO-TRIAL-OMNI-0212 — o filme grátis sem imagem nenhuma\n", ''],
  [NOME, "export const FREE_FILM_ALL_GEMINI = FREE_FILM_TRIES_GEMINI && TRIAL_OMNI_0212 === 'on'", 'export const FREE_FILM_ALL_GEMINI = false'],
]
let mortos = 0; const vivos = []
for (const [file, de, para] of MUTANTES) {
  const src = read(file)
  if (!src.includes(de)) { vivos.push(file + ' (trecho não encontrado): ' + de.slice(0, 80)); continue }
  const f = await suite({ [file]: src.split(de).join(para) })
  if (f.length) mortos++; else vivos.push(file + ': ' + de.slice(0, 90))
}
for (const v of vivos) console.error('MUTANTE VIVO · ' + v)
console.log(`${real.length ? 'FALHOU' : 'PASS'} KINEO-TRIAL-OMNI-0212: grátis de 15 s sem foto → Omni t2v; com a imagem-chave → Omni i2v; com a referência → Omni reference (nota 10, byte a byte); erro de API (4xx no envio, FAILED/422, API fora depois do prazo + extra) → UMA queda para o Kling 4 com a entrada guardada e o evento; prazo → NÃO troca até os tetos (fila 15 min, rodando/ilegível 30 min: cancela o Gemini e cai); um soluço não paga dois motores (consulta repetida); o pago e o crédito intactos; selo honesto; US$ 1,2285 por filme; ${mortos}/${MUTANTES.length} mutantes mortos.`)
if (real.length || vivos.length) process.exit(1)
