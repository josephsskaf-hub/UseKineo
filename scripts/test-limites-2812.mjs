#!/usr/bin/env node
// LIMITES-2812 — o que cada rota confere antes de gastar com fornecedor: saldo, um pedido por vídeo, uma cobrança por tentativa, posse do clipe,
// voz e tamanho da prévia, e teto por conta em 24 h. As rotas de verdade rodam sobre um banco em memória: sem rede, sem banco, sem fornecedor.
// Cada regra tem um estrago: a mesma prova roda sem a regra e precisa reprovar.
// Rodar: node --max-old-space-size=900 scripts/test-limites-2812.mjs
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const EU = '11111111-2222-4333-8444-555555555555', OUTRA = '99999999-8888-4777-8666-555555555555'
const V1 = 'aaaaaaaa-0000-4000-8000-000000000001', V2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const HORA = 3_600_000, atras = (ms) => new Date(Date.now() - ms).toISOString()
const tique = () => new Promise((r) => setImmediate(r))
/** Relógio da prova: 10 ms de espera da rota viram uma volta do laço, na mesma ordem. */
const espera = (fn, ms = 0) => { let n = Math.ceil(ms / 10); const passo = () => (n-- > 0 ? setImmediate(passo) : fn()); setImmediate(passo) }

/** O Postgres aceita o mesmo uuid em maiúsculas ou sem hífens. */
const uuid = (v) => String(v).toLowerCase().replace(/-/g, '').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
// ── Banco em memória: filtros, chave primária e as duas funções de crédito como no Postgres (o débito para em zero; o estorno vale uma vez) ──
function banco(semente) {
  const t = { profiles: [], videos: [], credit_debits: [], events: [], ...structuredClone(semente) }, fora = new Set(), depois = {} /* o que outra aba faz logo depois desta leitura */
  const chave = { events: 'id', credit_debits: 'render_id' }
  const ler = (r, k) => (k.includes('->>') ? r[k.split('->>')[0]]?.[k.split('->>')[1]] : r[k])
  const parece = (p) => new RegExp('^' + p.split('%').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$')
  function roda(q) {
    if (fora.has(`${q.op}:${q.tabela}`)) return { data: null, count: null, error: { message: 'offline' } }
    const linhas = t[q.tabela], serve = (r) => q.filtros.every((f) => f(r))
    if (q.op === 'insert') {
      const nova = { id: `${q.tabela}-${linhas.length}-${Math.random()}`, created_at: new Date().toISOString(), ...structuredClone(q.dado) }, pk = chave[q.tabela]
      if (pk && linhas.some((r) => r[pk] === nova[pk])) return { data: null, error: { code: '23505', message: 'duplicate key' } }
      linhas.push(nova)
      return { data: null, error: null }
    }
    const achou = linhas.filter(serve)
    if (q.op === 'update') for (const r of achou) Object.assign(r, structuredClone(q.dado))
    if (q.op === 'delete') t[q.tabela] = linhas.filter((r) => !achou.includes(r))
    if (q.conta) return { data: null, count: achou.length, error: null }
    const copia = structuredClone(achou)
    return { data: q.um ? copia[0] ?? null : copia, error: null }
  }
  const from = (tabela) => {
    const q = { tabela, op: 'select', filtros: [], dado: null, conta: false, um: false }, põe = (f) => { q.filtros.push(f); return api }
    const api = {
      select: (_c, o) => { if (o?.head) q.conta = true; return api },
      insert: (d) => { q.op = 'insert'; q.dado = d; return api }, update: (d) => { q.op = 'update'; q.dado = d; return api }, delete: () => { q.op = 'delete'; return api },
      eq: (k, v) => põe((r) => ler(r, k) != null && (String(ler(r, k)) === String(v) || (k === 'id' && tabela === 'videos' && uuid(v) === ler(r, k)))), is: (k, v) => põe((r) => (ler(r, k) ?? null) === v), not: (k, _op, v) => põe((r) => (ler(r, k) ?? null) !== v),
      in: (k, v) => põe((r) => v.includes(ler(r, k))), like: (k, p) => { const re = parece(p); return põe((r) => re.test(String(ler(r, k) ?? ''))) },
      gte: (k, v) => põe((r) => ler(r, k) >= v), gt: (k, v) => põe((r) => ler(r, k) > v), lt: (k, v) => põe((r) => ler(r, k) < v),
      order: () => api, limit: () => api, maybeSingle: () => { q.um = true; return api }, single: () => { q.um = true; return api },
      then: (ok, erro) => tique().then(() => { const r = roda(q), g = depois[`${q.op}:${tabela}`]; if (g) { delete depois[`${q.op}:${tabela}`]; g() } return r }).then(ok, erro),
    }
    return api
  }
  const funcoes = {
    debit_video_credits_service: ({ p_render, p_cost, p_user }) => {
      const conta = t.profiles.find((p) => p.id === p_user)
      if (!t.credit_debits.some((d) => d.render_id === p_render)) {
        t.credit_debits.push({ render_id: p_render, user_id: p_user, kind: 'video', amount: p_cost, created_at: new Date().toISOString(), refunded_at: null })
        conta.video_credits = Math.max(conta.video_credits - p_cost, 0)
      }
      return conta.video_credits
    },
    refund_render_credits: ({ p_render }) => {
      const d = t.credit_debits.find((x) => x.render_id === p_render && !x.refunded_at)
      if (!d) return 0
      d.refunded_at = new Date().toISOString()
      t.profiles.find((p) => p.id === d.user_id).video_credits += d.amount
      return d.amount
    },
  }
  return { t, fora, depois, from, rpc: async (nome, a) => { await tique(); return fora.has(`rpc:${nome}`) ? { data: null, error: { message: 'offline' } } : { data: funcoes[nome](a), error: null } } }
}

class NextResponse { constructor(body, init) { this.body = body; this.status = init?.status ?? 200 } static json(body, init) { return new NextResponse(body, init) } }

/** Uma conta, um banco, um fornecedor de mentira e as rotas de verdade. `estrago` = { arquivo: [trecho, troca] }. */
function mundo({ saldo = 100, quem = EU, estrago = {}, ...semente } = {}) {
  const w = { envios: [], estado: {}, vozes: [], recortes: [], montagens: 0, avisos: [], recusaEnvio: false, quem }
  w.bd = banco({ profiles: [{ id: EU, video_credits: saldo, plan: 'creator', voice_clone_id: 'minha-voz' }, { id: OUTRA, video_credits: 100, plan: 'creator' }], ...semente })
  const cliente = { from: w.bd.from, rpc: w.bd.rpc, storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: 'https://x.test/hd.mp4' } }) }) } }
  const fala = async (texto) => { w.vozes.push(texto); return Buffer.from('mp3') }
  const fila = {
    submit: async (slug, { input }) => { await tique(); if (w.recusaEnvio) throw Object.assign(Error('offline'), { status: 500 }); const request_id = `req-${w.envios.length + 1}`; w.envios.push({ slug, input, request_id }); return { request_id } },
    status: async (_s, { requestId }) => { const e = w.estado[requestId] ?? 'IN_PROGRESS'; if (e instanceof Error) throw e; return { status: e } },
    result: async () => ({ data: { video: { url: 'https://fal.media/hd.mp4' } } }),
  }
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE_KEY: 'offline', FAL_KEY: 'offline', OPENAI_API_KEY: 'offline' },
    globals: { console: { log() {}, warn() {}, error: (...a) => w.avisos.push(a.join(' ')) }, setTimeout: espera, AbortSignal: { timeout: () => undefined }, fetch: async () => { const a = w.arquivo?.shift() ?? 503, ok = typeof a === 'object'; if (ok) await a.antes?.(); return { ok, status: ok ? 200 : a, headers: { get: () => (ok ? String(a.bytes) : null) }, arrayBuffer: async () => new ArrayBuffer(8) } } },
    source: (arquivo, texto) => {
      if (!estrago[arquivo]) return texto
      const [de, para] = estrago[arquivo]
      if (texto.split(de).length !== 2) throw new Error(`o estrago não achou o trecho em ${arquivo}: ${de}`)
      return texto.replace(de, () => para)
    },
    mocks: {
      'next/server': { NextResponse },
      '@supabase/supabase-js': { createClient: () => cliente },
      '@/lib/supabase/server': { createClient: () => ({ ...cliente, auth: { getUser: async () => ({ data: { user: { id: w.quem, email: 'a@x.test' } } }) } }) },
      '@fal-ai/client': { fal: { config() {}, queue: fila } },
      '@/lib/reverseTrial': { REVERSE_TRIAL_ENABLED: false, recordReverseTrialRefundForRender: async () => {} },
      '@/lib/composeClaim': {}, '@/lib/avatar/reservation': {}, '@/lib/avatar/claim': {}, '@/lib/credits/composeHold': {}, '@/lib/pixabay': {}, '@/lib/stockLibrary': {}, '@/lib/broll/broll-engine': {}, '@/lib/renderAssets': {},
      '@/lib/cinematic/claim': { loadVerifiedCinematicClaim: async () => ({ ok: true, claim: {} }) }, '@/lib/audioNoClique': { lerAquecimento: async () => null }, '@/lib/narration/generoDoNarrador0112': { generoDoNarradorNoClaim: () => null },
      '@/lib/narration/elevenlabs': { ttsModelForTier: () => 'voz' }, '@/lib/whisperNaEscrita': { transcreverNaEscritaDoRoteiro: async () => [] },
      '@/lib/ads/producao': { producaoVoice: () => null, PRODUCAO_VOICE_IDS: {} }, '@/lib/ads/access': { isAdsInternalEmail: () => false }, '@/lib/aiModels': { AI_SPEECH_MODELS: { ttsLegacy: 'voz' } },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) }, '@/lib/safety/moderationPolicy': {}, '@/lib/kidsCartoon/kidsCartoon': { KIDS_REFUSAL_MESSAGE: {}, kidsContentRefusal: () => null },
      '@/lib/spaces/spacesCopy': { spacesVideoLabels: () => ({}) }, '@/lib/spaces/spaces': { SPACES_PUBLIC: true, SPACE_MAX_PHOTOS: 4, SPACE_SIGNATURE_MAX: 80, SPACE_CONTACT_MAX: 80, spacesVisibleFor: () => true, isOwnedSpaceAssetUrl: () => true, cleanLine: () => '', buildSpacesMontageSource: () => ({ duration: 10 }) },
      '@/lib/openai': { OPENAI_TTS_TIMEOUT_MS: 1, openai: { audio: { speech: { create: async ({ input }) => { await fala(input); return { arrayBuffer: async () => new ArrayBuffer(3) } } } } } },
      '@/lib/avatar/voice': { synthesizeWithVoice: async ({ voiceId, text }) => { w.vozUsada = voiceId; return fala(text) } },
      '@/lib/avatar/veed': {
        checkAvatarJob: async (id) => { w.consultas = (w.consultas ?? 0) + 1; await tique(); return w.estado[id] ?? { status: 'processing', videoUrl: null } },
        checkMatteJob: async (id) => ({ status: 'done', videoUrl: `https://x.test/${id}.webm` }),
        submitMatteJob: async (url) => { await tique(); w.recortes.push(url); return `recorte-${w.recortes.length}` },
      },
      '@/lib/compose': {
        generateTTS: fala, estimateMp3DurationSeconds: () => 30, scaleVoiceoverScript: async (t) => t, targetWordCount: () => 130, uploadVoiceoverToSupabase: async () => 'https://x.test/voz.mp3',
        submitCreatomateRender: async () => `montagem-${++w.montagens}`, VOICEOVER_ENGINE_VERSION: '1', computeVoiceoverCacheKey: ({ script }) => script, resolveTtsVoiceIdentity: () => ({ voice: 'a', speed: 1 }),
        lookupCachedVoiceover: async (k) => (k.includes('guardada') ? {} : null), storeCachedVoiceover: async () => {},
      },
    },
  })
  const rota = (caminho) => load(`app/api/${caminho}/route.ts`)
  w.post = (caminho, corpo) => rota(caminho).POST({ json: async () => corpo })
  w.get = (caminho, busca) => rota(caminho).GET({ nextUrl: { searchParams: new URLSearchParams(busca) } })
  w.hd = (videoId, quality) => w.post('enhance', { videoId, quality })
  w.varre = () => load('lib/credits/refund.ts').sweepAbandonedEnhanceDebits()
  w.entrega = () => load('lib/enhance/deliver.ts').deliverFinishedEnhances()
  w.saldo = () => w.bd.t.profiles[0].video_credits
  w.video = (id = V1) => w.bd.t.videos.find((v) => v.id === id)
  w.abertos = () => w.bd.t.credit_debits.filter((d) => !d.refunded_at).map((d) => `${d.render_id}:${d.amount}`)
  return w
}
const filme = (id, mais = {}) => ({ id, user_id: EU, video_url: `https://x.test/${id}.mp4`, enhanced_url: null, enhance_request_id: null, enhanced_at: null, ...mais })
const cobranca = (render_id, amount, mais = {}) => ({ render_id, user_id: EU, kind: 'video', amount, created_at: atras(3 * HORA), refunded_at: null, ...mais })
const usos = (name, n, mais = {}) => Array.from({ length: n }, (_, i) => ({ id: `${name}-${i}`, user_id: EU, name, created_at: atras(HORA), ...mais }))
const SEM_VIDEO = () => Object.assign(Error('Unprocessable Entity'), { status: 422 })
const nada = (w, m) => { assert.equal(w.envios.length, 0, m); assert.equal(w.bd.t.credit_debits.length, 0, m); assert.equal(w.video().enhance_request_id, null, m) }

// ── As provas. Cada uma recebe o estrago (ou nenhum) e lança quando a regra não vale ───────────────────────────────────────────────────────
const provas = {
  async saldoAntesDoVideo(estrago) {
    const w = mundo({ saldo: 5, videos: [filme(V1)], estrago })
    for (const q of [undefined, '4k']) { const r = await w.hd(V1, q); assert.equal(r.status, 402); assert.equal(r.body.code, 'credits'); nada(w, 'saldo menor que o preço não envia') }
    const exato = mundo({ saldo: 40, videos: [filme(V1)], estrago })
    assert.equal((await exato.hd(V1, '4k')).body.status, 'processing'); assert.equal(exato.envios.length, 1); assert.equal(exato.saldo(), 0)
    assert.equal(exato.envios[0].input.upscale_factor, 2); assert.equal(exato.video().enhance_request_id, 'req-1'); assert.deepEqual(exato.abertos(), [`enhance4k-${V1}:40`])
  },
  async saldoSemLeitura(estrago) {
    const w = mundo({ videos: [filme(V1)], estrago }); w.bd.t.profiles[0].video_credits = null
    const r = await w.hd(V1, '4k'); assert.equal(r.status, 503); assert.match(r.body.error, /try again/i); nada(w, 'sem ler o saldo não envia')
  },
  async doisCliquesUmPedido(estrago) {
    const w = mundo({ videos: [filme(V1)], estrago }), rs = await Promise.all([w.hd(V1), w.hd(V1), w.hd(V1)])
    assert.equal(w.envios.length, 1); assert.deepEqual(rs.map((r) => r.body.status), ['processing', 'processing', 'processing']); assert.equal(w.saldo(), 90)
  },
  async doisVideosUmSaldo(estrago) {
    const w = mundo({ saldo: 40, videos: [filme(V1), filme(V2)], estrago }), rs = await Promise.all([w.hd(V1, '4k'), w.hd(V2, '4k')])
    assert.equal(w.envios.length, 1); assert.deepEqual(rs.map((r) => r.status).sort(), [200, 402]); assert.equal(w.abertos().length, 1)
  },
  async refazerCobraDeNovo(estrago) {
    const w = mundo({ videos: [filme(V1)], estrago })
    await w.hd(V1); assert.equal(w.saldo(), 90)
    w.estado['req-1'] = SEM_VIDEO()
    const [a, b] = await Promise.all([w.get('enhance', { videoId: V1 }), w.get('enhance', { videoId: V1 })])
    assert.equal(a.body.status, 'failed'); assert.equal(b.body.status, 'failed'); assert.equal(w.saldo(), 100, 'devolve uma vez'); assert.equal(w.video().enhance_request_id, null)
    await w.hd(V1); assert.equal(w.saldo(), 90, 'a segunda tentativa cobra'); assert.deepEqual(w.abertos(), [`enhance-${V1}-r2:10`]); assert.equal(w.envios.length, 2)
    w.estado['req-2'] = 'COMPLETED'
    const pronto = await w.get('enhance', { videoId: V1 }); assert.equal(pronto.body.status, 'done'); assert.equal(w.saldo(), 90); assert.ok(w.video().enhanced_url)
    assert.equal((await w.hd(V1, '4k')).body.status, 'done'); assert.equal(w.envios.length, 2, 'vídeo pronto não é pedido outra vez')
  },
  async envioRecusadoDevolve(estrago) {
    const w = mundo({ videos: [filme(V1)], estrago }); w.recusaEnvio = true
    const r = await w.hd(V1, '4k'); assert.equal(r.status, 502); assert.match(r.body.error, /refunded/i); assert.equal(w.saldo(), 100); assert.equal(w.video().enhance_request_id, null)
    w.recusaEnvio = false; await w.hd(V1, '4k'); assert.equal(w.saldo(), 60); assert.deepEqual(w.abertos(), [`enhance4k-${V1}-r2:40`])
  },
  async preparoInterrompido(estrago) {
    const parado = (min) => ({ saldo: 90, videos: [filme(V1, { enhance_request_id: `hold:${Date.now() - min * 60_000}:x` })], credit_debits: [cobranca(`enhance-${V1}`, 10)], estrago })
    const novo = mundo(parado(1)); assert.equal((await novo.get('enhance', { videoId: V1 })).body.status, 'processing'); assert.equal((await novo.hd(V1)).body.status, 'processing'); assert.equal(novo.envios.length, 0)
    const velho = mundo(parado(7)); assert.equal((await velho.get('enhance', { videoId: V1 })).body.status, 'failed'); assert.equal(velho.saldo(), 100); assert.equal(velho.video().enhance_request_id, null)
    const retoma = mundo(parado(7)); await retoma.hd(V1, '4k'); assert.equal(retoma.saldo(), 60, 'devolve os 10 parados e cobra os 40'); assert.deepEqual(retoma.abertos(), [`enhance4k-${V1}:40`])
  },
  async varreduraSoDevolveSemVideo(estrago) {
    const caso = (marca) => mundo({ saldo: 0, videos: [filme(V1, { enhance_request_id: marca })], credit_debits: [cobranca(`enhance-${V1}`, 10, { refunded_at: atras(5 * HORA) }), cobranca(`enhance-${V1}-r2`, 10)], estrago })
    const anda = caso('req-9'); assert.equal((await anda.varre()).pending, 1, 'em andamento no fornecedor: ninguém devolve'); assert.equal(anda.video().enhance_request_id, 'req-9')
    for (const estado of ['IN_PROGRESS', 'COMPLETED', Error('fetch failed')]) { const v = caso('req-9'); v.estado['req-9'] = estado; v.bd.t.credit_debits[1].created_at = atras(21 * HORA); assert.equal((await v.varre()).refunded, 1, 'depois de 20 h sem entrega, volta'); assert.equal(v.saldo(), 10); assert.equal(v.video().enhance_request_id, null) }
    const pronto = caso('req-9'); pronto.estado['req-9'] = 'COMPLETED'; assert.equal((await pronto.varre()).refunded, 0); assert.equal(pronto.saldo(), 0); assert.equal(pronto.video().enhance_request_id, 'req-9', 'o vídeo pronto espera a pessoa')
    const mudo = caso('req-9'); mudo.estado['req-9'] = Error('fetch failed'); assert.equal((await mudo.varre()).refunded, 0, 'sem resposta do fornecedor ninguém decide')
    const agora = caso(`hold:${Date.now()}:x`); assert.equal((await agora.varre()).pending, 1)
    const sumiu = caso('req-9'); sumiu.estado['req-9'] = 'COMPLETED'; sumiu.arquivo = [404, 404]
    const demorou = caso('req-9'); demorou.estado['req-9'] = 'COMPLETED'; demorou.arquivo = [404]; assert.equal((await demorou.get('enhance', { videoId: V1 })).body.status, 'done', 'uma falta só não encerra o pedido')
    assert.equal((await sumiu.get('enhance', { videoId: V1 })).body.status, 'failed'); assert.equal(sumiu.saldo(), 10, 'voltou tarde e o arquivo não existe mais: devolve'); assert.equal(sumiu.video().enhanced_url, null)
    for (const marca of ['req-9', null, `hold:${Date.now() - HORA}:x`]) {
      const w = caso(marca); w.estado['req-9'] = SEM_VIDEO()
      const r = await w.varre(); assert.equal(r.refunded, 1); assert.equal(r.creditsReturned, 10); assert.equal(w.saldo(), 10); assert.equal(w.video().enhance_request_id, null, 'devolvido, o vídeo volta ao começo')
      assert.equal((await w.varre()).refunded, 0)
    }
  },
  async entregaComAbaFechada(estrago) {
    const caso = (marca, mais = {}) => mundo({ saldo: 0, videos: [filme(V1, { enhance_request_id: marca })], credit_debits: [cobranca(`enhance-${V1}`, 10)], estrago, ...mais })
    const pronto = caso('req-9'); pronto.estado['req-9'] = 'COMPLETED'; pronto.arquivo = [{ bytes: 9e6 }]
    assert.deepEqual({ ...(await pronto.entrega()) }, { asked: 1, delivered: 1, released: 0 }); assert.equal(pronto.video().enhanced_url, 'https://x.test/hd.mp4', 'a cópia é do nosso bucket')
    assert.ok(pronto.video().enhanced_at); assert.equal(pronto.video().enhance_request_id, null); assert.equal((await pronto.varre()).delivered, 1); assert.equal(pronto.saldo(), 0, 'entregue, segue cobrado')
    const grande = caso('req-9'); grande.estado['req-9'] = 'COMPLETED'; grande.arquivo = [{ bytes: 2e8 }]; assert.equal((await grande.entrega()).delivered, 1); assert.equal(grande.video().enhanced_url, 'https://fal.media/hd.mp4', 'grande demais para a memória fica no fornecedor, como na rota')
    const lento = caso('req-9'); lento.estado['req-9'] = 'COMPLETED'; assert.equal((await lento.entrega()).delivered, 0); assert.equal(lento.video().enhance_request_id, 'req-9'); assert.equal((await lento.varre()).pending, 1, 'o arquivo não veio agora: a próxima rodada tenta')
    const volta = caso('req-9'); volta.estado['req-9'] = 'COMPLETED'; volta.arquivo = [404, { bytes: 9e6 }]; assert.equal((await volta.entrega()).delivered, 1, 'uma falta só não encerra o pedido')
    const sumiu = caso('req-9'); sumiu.estado['req-9'] = 'COMPLETED'; sumiu.arquivo = [404, 404]; assert.equal((await sumiu.entrega()).released, 1); assert.equal((await sumiu.varre()).creditsReturned, 10); assert.equal(sumiu.saldo(), 10, 'sem arquivo, o crédito volta')
    const preparo = caso(`hold:${Date.now()}:x`); assert.equal((await preparo.entrega()).asked, 0, 'o pedido em preparo é da rota')
    const falhou = caso('req-9'); falhou.estado['req-9'] = SEM_VIDEO(); await falhou.entrega(); assert.equal(falhou.video().enhance_request_id, 'req-9', 'com cobrança aberta, quem solta é a varredura'); assert.equal((await falhou.varre()).refunded, 1); assert.equal(falhou.video().enhance_request_id, null)
    const incluido = caso('req-9', { credit_debits: [] }); incluido.estado['req-9'] = SEM_VIDEO(); assert.equal((await incluido.entrega()).released, 1); assert.equal(incluido.saldo(), 0)
    const juntos = caso('req-9'); juntos.estado['req-9'] = 'COMPLETED'; juntos.arquivo = [{ bytes: 9e6 }, { bytes: 9e6 }]; await Promise.all([juntos.entrega(), juntos.get('enhance', { videoId: V1 })]); assert.equal(juntos.video().enhanced_url, 'https://x.test/hd.mp4'); assert.equal(juntos.saldo(), 0)
  },
  async rotinaEPessoaJuntas(estrago) {
    const velho = () => { const w = mundo({ saldo: 0, videos: [filme(V1, { enhance_request_id: 'req-9' })], credit_debits: [cobranca(`enhance-${V1}`, 10, { created_at: atras(21 * HORA) })], estrago }); w.estado['req-9'] = 'COMPLETED'; return w }
    // a aba entrega logo depois que a rotina leu a linha: a pessoa fica com o vídeo, e só com o vídeo
    const a = velho(); a.bd.depois['select:videos'] = () => Object.assign(a.video(), { enhanced_url: 'https://x.test/hd.mp4', enhance_request_id: null })
    assert.equal((await a.varre()).refunded, 0); assert.equal(a.saldo(), 0); assert.ok(a.video().enhanced_url)
    // a pessoa encerrou o pedido velho e pagou outro enquanto a rotina andava: o novo continua de pé
    const b = velho(); b.bd.depois['select:credit_debits'] = () => { b.bd.t.credit_debits[0].refunded_at = atras(0); b.bd.t.credit_debits.push(cobranca(`enhance-${V1}-r2`, 10, { created_at: atras(0) })); b.video().enhance_request_id = 'req-10' }
    assert.equal((await b.varre()).refunded, 0); assert.equal(b.video().enhance_request_id, 'req-10', 'o pedido novo não é apagado'); assert.equal(b.saldo(), 0)
    // sem ninguém no meio, devolve uma vez e solta o vídeo
    const c = velho(); assert.equal((await c.varre()).refunded, 1); assert.equal(c.saldo(), 10); assert.equal(c.video().enhance_request_id, null)
  },
  async duasAbasUmaEntrega(estrago) {
    const novo = () => mundo({ saldo: 0, videos: [filme(V1, { enhance_request_id: 'req-9' })], credit_debits: [cobranca(`enhance-${V1}`, 10)], estrago })
    // a fila cheia do fornecedor não encerra o pedido
    const cheia = novo(); cheia.estado['req-9'] = Object.assign(Error('Too Many Requests (429)'), { status: 429 }); assert.equal((await cheia.get('enhance', { videoId: V1 })).body.status, 'processing'); assert.equal(cheia.saldo(), 0); assert.equal(cheia.video().enhance_request_id, 'req-9')
    // enquanto uma aba copia, o pedido foi devolvido e outro começou: a cópia atrasada não entrega nem apaga o novo
    for (const como of ['get', 'entrega']) {
      const w = novo(); w.estado['req-9'] = 'COMPLETED'; w.arquivo = [{ bytes: 9e6, antes: () => { w.video().enhance_request_id = 'req-10' } }]
      if (como === 'get') assert.equal((await w.get('enhance', { videoId: V1 })).body.status, 'failed'); else assert.equal((await w.entrega()).delivered, 0)
      assert.equal(w.video().enhanced_url, null); assert.equal(w.video().enhance_request_id, 'req-10')
    }
    // a rotina entregou enquanto a aba copiava: a aba recebe o que já está gravado
    const r = novo(); r.estado['req-9'] = 'COMPLETED'; r.arquivo = [{ bytes: 9e6, antes: () => Object.assign(r.video(), { enhance_request_id: null, enhanced_url: 'https://x.test/ja.mp4' }) }]
    const resposta = await r.get('enhance', { videoId: V1 }); assert.equal(resposta.body.status, 'done'); assert.equal(resposta.body.url, 'https://x.test/ja.mp4'); assert.equal(r.saldo(), 0)
    // o id em maiúsculas ou sem hífens é o mesmo vídeo e a mesma cobrança
    for (const escrito of [V1.toUpperCase(), V1.replace(/-/g, '')]) { const m = mundo({ saldo: 100, videos: [filme(V1)], estrago }); await m.hd(escrito); assert.deepEqual(m.abertos(), [`enhance-${V1}:10`]) }
  },
  async previaTamanho(estrago) {
    const w = mundo({ estrago }), pede = (prompt, mais) => w.post('generate-avatar', { prompt, dryRun: true, ...mais })
    for (const [texto, mais] of [['a'.repeat(1501), { scriptMode: 'verbatim' }], ['a'.repeat(5001), {}]]) { const r = await pede(texto, mais); assert.equal(r.status, 400); assert.match(r.body.error, /under [\d,]+ characters/) }
    assert.equal(w.vozes.length, 0)
    assert.equal((await pede('a'.repeat(1500), { scriptMode: 'verbatim' })).status, 200)
    assert.equal((await pede('palavra '.repeat(600))).status, 200, 'texto que a IA encurta pode ter até 5.000 letras')
    assert.ok(w.vozes.every((t) => t.length <= 1500), 'o que é falado cabe no tamanho')
  },
  async previaVoz(estrago) {
    const w = mundo({ estrago }), pede = (voiceId) => w.post('generate-avatar', { prompt: 'Oi, tudo bem?', scriptMode: 'verbatim', dryRun: true, voiceId })
    const r = await pede('voz-de-outra-conta'); assert.equal(r.status, 400); assert.equal(w.vozes.length, 0); assert.equal(w.bd.t.events.length, 0, 'a recusa pela voz não conta uso')
    for (const v of ['minha-voz', 'English_PlayfulGirl']) { assert.equal((await pede(v)).status, 200); assert.equal(w.vozUsada, v) }
    assert.equal((await pede(undefined)).status, 200)
  },
  previaTeto: (estrago) => teto(estrago, { evento: 'voice_preview_requested', cabem: 20, gasto: (w) => w.vozes.length, pede: (w, i) => w.post('generate-avatar', { prompt: `Oi ${i}`, scriptMode: 'verbatim', dryRun: true }), diz: /Daily limit/ }),
  montagemTeto: (estrago) => teto(estrago, { evento: 'spaces_montage_requested', cabem: 40, gasto: (w) => w.montagens, pede: (w) => w.post('spaces/montage', { pairs: [{ before_url: 'a', clip_url: 'b' }] }), certo: 202, diz: /daily_limit/ }),
  vozTeto: (estrago) => teto(estrago, { evento: 'voiceover_requested', cabem: 40, gasto: (w) => w.vozes.length, pede: (w, i) => w.post('voiceover', { script: `Uma frase ${i}.` }), diz: /Daily limit/ }),
  async aquecimentoTeto(estrago) {
    await teto(estrago, { evento: 'voiceover_prewarm_requested', cabem: 40, gasto: (w) => w.vozes.length, pede: (w, i) => w.post('prewarm-voiceover', { script: `Uma frase ${i}.`, speed: 1 }), diz: /daily_limit/ })
    const w = mundo({ events: usos('voiceover_prewarm_requested', 40), estrago }); assert.equal((await w.post('prewarm-voiceover', { script: 'Uma frase guardada.', speed: 1 })).body.cached, true, 'voz já guardada não gasta nem conta')
  },
  async tetoSemLeitura(estrago) {
    for (const op of ['select:events', 'insert:events']) {
      const w = mundo({ events: usos('voiceover_requested', 40), estrago }); w.bd.fora.add(op)
      assert.equal((await w.post('voiceover', { script: 'Uma frase.' })).status, 200); assert.ok(w.avisos.some((a) => a.includes('[daily-cap] voiceover_requested')), 'passa e registra')
    }
  },
  async clipeDaPessoa(estrago) {
    const w = mundo({ credit_debits: [cobranca('gesture-clipe', 15, { user_id: OUTRA })], estrago }); w.estado.clipe = { status: 'done', videoUrl: 'https://x.test/c.mp4' }
    const r = await w.get('gesture-clip-status', { request_id: 'clipe' }); assert.equal(r.status, 404); assert.equal(w.recortes.length, 0); assert.equal(w.consultas ?? 0, 0)
    w.quem = OUTRA; assert.equal((await w.get('gesture-clip-status', { request_id: 'clipe' })).body.matte_request_id, 'recorte-1')
  },
  async umRecortePorClipe(estrago) {
    const w = mundo({ credit_debits: [cobranca('gesture-clipe', 15)], estrago }), pede = (mais) => w.get('gesture-clip-status', { request_id: 'clipe', ...mais }); w.estado.clipe = { status: 'done', videoUrl: 'https://x.test/c.mp4' }
    const juntos = await Promise.all([pede(), pede(), pede()]); assert.equal(w.recortes.length, 1, 'consultas juntas mandam um recorte'); assert.ok(juntos.every((r) => r.body.status === 'processing'))
    for (let i = 0; i < 3; i++) { const r = await pede({ stage: 'animate' }); assert.equal(r.body.matte_request_id, 'recorte-1'); assert.equal(r.body.raw_video_url, 'https://x.test/c.mp4') }
    assert.equal(w.recortes.length, 1); const fim = await pede({ stage: 'matte', matte_id: 'recorte-1' }); assert.equal(fim.body.status, 'done'); assert.equal(fim.body.video_url, 'https://x.test/recorte-1.webm')
  },
}
/** O teto de uma rota: o último uso passa, o seguinte não gasta nem ocupa vaga; uso de ontem e de outra conta não contam; pedidos juntos não passam do número. */
async function teto(estrago, { evento, cabem, gasto, pede, certo = 200, diz }) {
  const antes = [...usos(evento, cabem - 1), ...usos(evento, 9, { created_at: atras(25 * HORA) }).map((u) => ({ ...u, id: u.id + 'o' })), ...usos(evento, 9, { user_id: OUTRA }).map((u) => ({ ...u, id: u.id + 'n' }))]
  const w = mundo({ events: antes, estrago })
  assert.equal((await pede(w, 0)).status, certo, 'o último uso do dia passa'); assert.equal(gasto(w), 1)
  for (let i = 1; i < 4; i++) { const r = await pede(w, i); assert.equal(r.status, 429); assert.match(JSON.stringify(r.body), diz) }
  assert.equal(gasto(w), 1, 'acima do teto não gasta'); assert.equal(w.bd.t.events.filter((e) => e.name === evento && e.user_id === EU && e.created_at > atras(24 * HORA)).length, cabem, 'a recusa não ocupa vaga')
  const junto = mundo({ events: usos(evento, cabem - 2), estrago }); await Promise.all(Array.from({ length: 6 }, (_, i) => pede(junto, i))); assert.ok(gasto(junto) <= 2, 'pedidos juntos não passam do número')
}

// ── Um estrago por regra: [regra, prova que precisa reprovar, arquivo, trecho, troca] ──────────────────────────────────────────────────────
const HD = 'app/api/enhance/route.ts', REF = 'lib/credits/refund.ts', AV = 'app/api/generate-avatar/route.ts', GES = 'app/api/gesture-clip-status/route.ts', CAP = 'lib/usage/dailyCap.ts', ENT = 'lib/enhance/deliver.ts'
const estragos = [
  ['o saldo é lido antes de cobrar', 'saldoAntesDoVideo', HD, 'refusal = await mediaBalanceRefusal(user.id, cost)', 'refusal = null'],
  ['o preço conferido é o real', 'saldoAntesDoVideo', HD, 'await mediaBalanceRefusal(user.id, cost)', 'await mediaBalanceRefusal(user.id, 1)'],
  ['sem ler o saldo não gera', 'saldoSemLeitura', 'lib/credits/mediaBalance.ts', "if (error || typeof balance !== 'number' || !Number.isFinite(balance)) return falhou", 'if (error || balance == null) return null'],
  ['um pedido por vídeo', 'doisCliquesUmPedido', HD, 'return error ? null : (data?.length ?? 0) > 0', 'return true'],
  ['um clique da conta por vez', 'doisVideosUmSaldo', HD, 'const turn = admin ? await accountTurn(admin, user.id) : null', 'const turn = { liberar: async () => {} }'],
  ['uma chave por tentativa', 'refazerCobraDeNovo', 'lib/credits/sweepScope.ts', 'return used + 1', 'return 1'],
  ['resposta que encerra o pedido devolve', 'refazerCobraDeNovo', HD, ' || enhanceJobOver(e)', ''],
  ['envio recusado devolve o que cobrou', 'envioRecusadoDevolve', HD, 'const refunded = billingKey ? await refundRenderCredits(billingKey).catch(() => 0) : 0', 'const refunded = 1'],
  ['o preparo tem prazo', 'preparoInterrompido', 'lib/credits/sweepScope.ts', 'ENHANCE_HOLD_MS = 6 * 60 * 1000', 'ENHANCE_HOLD_MS = 6 * 60 * 60 * 1000'],
  ['o que ficou parado volta antes de cobrar', 'preparoInterrompido', HD, 'const amount = await refundRenderCredits(debit.render_id).catch(() => 0)', 'const amount = debit.render_id.length'],
  ['vídeo pronto no fornecedor segue cobrado', 'varreduraSoDevolveSemVideo', REF, 'if (waiting) { result.pending += 1; continue }', ''],
  ['sem o arquivo não há entrega', 'varreduraSoDevolveSemVideo', HD, "if (gone) throw new Error('not found: the supplier no longer keeps the finished file')", ''],
  ['o arquivo é conferido duas vezes', 'varreduraSoDevolveSemVideo', HD, 'gone = missing()', 'gone = true'],
  ['devolvido, o pedido sai do vídeo', 'varreduraSoDevolveSemVideo', REF, "if (mark && video) await db.from('videos').update({ enhance_request_id: null })", "if (mark && video) await db.from('videos').update({})"],
  ['a rotina toma a vez antes de devolver', 'rotinaEPessoaJuntas', REF, "if (!mine?.length) { result.pending += 1; continue }", ''],
  ['cobrança já devolvida não mexe no pedido novo', 'rotinaEPessoaJuntas', REF, "if (!open || (open as { refunded_at: string | null }).refunded_at) continue", ''],
  ['a chave numerada é do mesmo vídeo', 'varreduraSoDevolveSemVideo', 'lib/credits/sweepScope.ts', '(.+?)(?:-r\\d+)?$/', '(.+)$/'],
  ['pedido em andamento não é devolvido', 'varreduraSoDevolveSemVideo', REF, ".enhanceJobState(mark)) !== 'over'", ".enhanceJobState(mark)) === 'ready'"],
  ['depois de 20 h o crédito volta', 'varreduraSoDevolveSemVideo', REF, ': !late && (await', ': (await'],
  ['fila cheia não devolve', 'duasAbasUmaEntrega', HD, 'not found|no video url/i', 'not found|no video url|4\\d\\d/i'],
  ['só o dono da marca entrega', 'duasAbasUmaEntrega', HD, ".eq('id', videoId).eq('enhance_request_id', video.enhance_request_id).is('enhanced_url', null).select('id')", ".eq('id', videoId).select('id')"],
  ['a rotina só entrega o próprio pedido', 'duasAbasUmaEntrega', ENT, ".eq('enhance_request_id', mark)", ''],
  ['o id é o do banco', 'duasAbasUmaEntrega', HD, 'const videoId = String(video.id) // LIMITES-2812', 'const videoId = askedId // LIMITES-2812'],
  ['o HD pronto chega com a aba fechada', 'entregaComAbaFechada', ENT, 'if (finalUrl && await put({ enhanced_url: finalUrl, enhanced_at: new Date().toISOString() })) result.delivered += 1', ''],
  ['o arquivo que sumiu solta o vídeo', 'entregaComAbaFechada', ENT, 'if (gone) { if (await put({})) result.released += 1; continue }', 'if (gone) continue'],
  ['a entrega confere o arquivo duas vezes', 'entregaComAbaFechada', ENT, 'gone = missing()', 'gone = true'],
  ['o pedido em preparo é da rota', 'entregaComAbaFechada', ENT, 'if (enhanceHoldAge(mark) !== null) continue', ''],
  ['arquivo grande não entra na memória', 'entregaComAbaFechada', ENT, 'bytes > 0 && bytes <= COPY_MAX_BYTES', 'bytes > 0'],
  ['com cobrança aberta quem solta é a varredura', 'entregaComAbaFechada', ENT, '(open?.length ?? 0) === 0 && ', ''],
  ['tamanho máximo do texto falado', 'previaTamanho', 'lib/avatar/voicePreview.ts', 'return spoken.length > VOICE_PREVIEW_SPOKEN_MAX ?', 'return false ?'],
  ['tamanho máximo do que a IA encurta', 'previaTamanho', AV, 'if (dryRun) narration = narration.slice(0, VOICE_PREVIEW_SPOKEN_MAX)', ''],
  ['voz da casa ou da própria conta', 'previaVoz', 'lib/avatar/voicePreview.ts', '?.voice_clone_id !== voiceId)', '?.voice_clone_id === null)'],
  ['teto da prévia da voz', 'previaTeto', AV, 'dryRun ? await voicePreviewRefusal(supabase, userId, body.voiceId) : null', 'null'],
  ['teto da montagem', 'montagemTeto', 'app/api/spaces/montage/route.ts', "if (await overDailyCap(user.id, 'spaces_montage_requested', '/api/spaces/montage'))", 'if (false)'],
  ['teto da voz avulsa', 'vozTeto', 'app/api/voiceover/route.ts', "if (await overDailyCap(user.id, 'voiceover_requested', '/api/voiceover'))", 'if (false)'],
  ['teto do aquecimento', 'aquecimentoTeto', 'app/api/prewarm-voiceover/route.ts', "if (await overDailyCap(user.id, 'voiceover_prewarm_requested', '/api/prewarm-voiceover'))", 'if (false)'],
  ['a janela é de 24 h', 'vozTeto', CAP, 'Date.now() - 24 * 60 * 60 * 1000', '0'],
  ['cada conta tem o seu', 'vozTeto', CAP, ".eq('user_id', userId)", ''],
  ['a recusa não ocupa vaga', 'vozTeto', CAP, "await db.from('events').delete().eq('id', id)", ''],
  ['sem contar, deixa passar', 'tetoSemLeitura', CAP, "if (error || typeof count !== 'number') return passa(error?.message ?? 'no count')", 'if (error) return true'],
  ['sem gravar, deixa passar', 'tetoSemLeitura', CAP, 'if (gravou.error) return passa(gravou.error.message)', 'if (gravou.error) return true'],
  ['o clipe é de quem pagou', 'clipeDaPessoa', GES, ".eq('user_id', user.id)", ''],
  ['um recorte por clipe', 'umRecortePorClipe', 'lib/avatar/gestureMatte.ts', "if (nova.error.code !== '23505') return 'busy'", "if (nova.error.code === '23505') return { id: await a.submit() ?? '', rawUrl: a.rawUrl }"],
  ['o recorte guardado responde', 'umRecortePorClipe', 'lib/avatar/gestureMatte.ts', 'matte_request_id: matteId, raw_video_url: a.rawUrl', 'enviado: true'],
]
let erros = 0
const diz = (certo, texto) => { if (!certo) erros += 1; console.log(`${certo ? '  ok  ' : '  FALHA'} ${texto}`) }
for (const [nome, prova] of Object.entries(provas)) { try { await prova({}); diz(true, nome) } catch (e) { diz(false, `${nome}: ${e.stack?.split('\n').slice(0, 6).join('\n')}`) } }
for (const [regra, prova, arquivo, de, para] of estragos) {
  let e = null
  try { await provas[prova]({ [arquivo]: [de, para] }) } catch (x) { e = x }
  diz(e?.code === 'ERR_ASSERTION', `sem a regra "${regra}", ${prova} reprova${e && e.code !== 'ERR_ASSERTION' ? ` (parou antes: ${e.message})` : ''}`)
}
console.log(`\n${Object.keys(provas).length} provas e ${estragos.length} estragos · ${erros} falha(s)`)
process.exit(erros ? 1 : 0)
