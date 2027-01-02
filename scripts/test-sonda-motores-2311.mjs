import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
// KINEO-SONDA-MOTORES-2311 — guardião OFFLINE do modo "sonda" de app/api/admin/engine-test/route.ts.
// EXECUTA a rota (transpilada e rodada num vm) com a fal, o login e o banco trocados por dublês: nenhuma rede, chave, envio ou escrita real.
// Confere o pedido de cada perfil, o acesso administrativo, os dois limites de gasto e os modos antigos.
// Depois roda a MESMA bateria contra mutantes da rota: cada mutante tem de derrubar pelo menos uma asserção.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROUTE = readFileSync(join(root, 'app/api/admin/engine-test/route.ts'), 'utf8').replace(/\r\n/g, '\n')
const SUPA = 'https://fixture-project.supabase.co'
const OUR_IMG = `${SUPA}/storage/v1/object/public/probe/ref-1.png`
const FAL_IMG = 'https://v3.fal.media/files/x/ref-2.png'
const ADMIN = { id: '00000000-0000-0000-0000-00000000a0a0', email: 'josephsskaf@gmail.com' }
const STRANGER = { id: '00000000-0000-0000-0000-00000000b0b0', email: 'someone@example.com' }
const REQ_ID = '7f1c2d3e-4b5a-6978-8a9b-0c1d2e3f4a5b'
// A rota roda noutro realm (vm): tudo que sai dela é copiado para objetos deste realm antes da comparação estrita.
const plain = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)))

const compiled = new Map()
function load(source, deps, env, clock) {
  if (!compiled.has(source)) {
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
    compiled.set(source, new vm.Script(out))
  }
  const exports = {}
  compiled.get(source).runInNewContext({
    exports, Date: class extends Date { static now() { return clock } }, URL, URLSearchParams, console: { log() {}, warn() {}, error() {} },
    process: { env },
    require(id) {
      if (Object.hasOwn(deps, id)) return deps[id]
      throw new Error('dependência sem dublê: ' + id)
    },
  }, { timeout: 5000 })
  return exports
}

// Banco falso: só a tabela events, com os filtros que a rota usa. Cada leitura e escrita fica registrada.
function fakeDb({ rows = [], readError = false, readThrows = false, insertError = false } = {}) {
  const reads = [], inserts = [], lockWrites = []
  let lock = null
  return {
    reads, inserts, lockWrites,
    from(table) {
      const preds = []
      let insertion = null, update = null, cap = Infinity, wasRead = false
      const q = {
        select() { wasRead = true; return q },
        eq(k, v) { preds.push((r) => r[k] === v); return q },
        update(row) { update = plain(row); return q },
        is(k, v) { return q.eq(k, v) },
        maybeSingle() { return q },
        gte(k, v) { preds.push((r) => r[k] >= v); return q },
        limit(n) { cap = n; return q },
        insert(row) { insertion = plain(row); return q },
        then(resolve, reject) {
          return Promise.resolve().then(() => {
            if (insertion?.name === 'admin_engine_probe_mutex') {
              if (lock) return { data: null, error: { code: '23505' } }
              lock = insertion
              lockWrites.push('insert')
              return { data: null, error: null }
            }
            if (update) {
              if (!lock || !preds.every(matches => matches(lock))) return { data: null, error: null }
              Object.assign(lock, update)
              lockWrites.push(update.session_id === null ? 'release' : 'acquire')
              return { data: { id: lock.id }, error: null }
            }
            if (insertion) { inserts.push({ table, row: insertion }); return insertError ? { data: null, error: { message: 'fixture insert failed' } } : { data: null, error: null } }
            if (wasRead) reads.push({ table })
            if (readThrows) throw new Error('fixture network down')
            if (readError) return { data: null, error: { message: 'fixture read failed' } }
            return { data: rows.filter((r) => table === 'events' && preds.every((p) => p(r))).slice(0, cap).map((r) => ({ metadata: r.metadata })), error: null }
          }).then(resolve, reject)
        },
      }
      return q
    },
  }
}

function fakeFal({ submitThrows = false, status = 'COMPLETED', resultThrows = false } = {}) {
  const submits = [], configs = []
  return {
    submits, configs,
    fal: {
      config(c) { configs.push(c) },
      queue: {
        async submit(model, opts) { submits.push({ model, input: plain(opts.input) }); if (submitThrows) throw Object.assign(new Error('Unprocessable'), { body: { detail: 'bad' } }); return { request_id: REQ_ID } },
        async status() { return { status } },
        async result() { if (resultThrows) throw Object.assign(new Error('content_policy_violation: refused'), { body: { detail: [{ type: 'content_policy_violation' }] } }); return { data: { video: { url: 'https://v3.fal.media/files/out.mp4' } } } },
      },
    },
  }
}

const offModules = createOfflineLoader()
// O H3 foi aposentado em 03/12: a política de verdade o recusa com 410 antes de tudo. As travas da ficha dele seguem provadas com a política aberta.
function harness(source, { user = ADMIN, db = fakeDb(), fal = fakeFal(), dbNull = false, aposentado = () => false, clock = now } = {}) {
  const deps = {
    'node:crypto': offModules('node:crypto'),
    '@/lib/cinematic/geminiBlocos2611': offModules('@/lib/cinematic/geminiBlocos2611.ts'),
    '@/lib/cinematic/newFilmPolicy': { retiredVideoModel: aposentado },
    '@/lib/cinematic/geminiNaEsteira2511': offModules('@/lib/cinematic/geminiNaEsteira2511.ts'),
    'next/server': { NextResponse: { json: (body, init) => Object.defineProperties({ status: init?.status ?? 200, body: plain(body) }, { ok: { value: (init?.status ?? 200) < 300 }, clone: { value: () => ({ json: async () => plain(body) }) } }) }, NextRequest: class {} },
    '@fal-ai/client': { fal: fal.fal },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
    '../_shared/db': { serviceClient: () => (dbNull ? null : db) },
  }
  const route = load(source, deps, { FAL_KEY: 'fixture-not-a-key', NEXT_PUBLIC_SUPABASE_URL: SUPA }, clock)
  const req = (query, body) => ({ nextUrl: { searchParams: new URLSearchParams(query) }, json: async () => (body === undefined ? null : JSON.parse(JSON.stringify(body))) })
  return {
    db, fal,
    post: (query, body) => route.POST(req(query, body)),
    get: (query) => route.GET(req(query)),
  }
}

const now = Date.parse('2027-01-03T12:00:00-03:00')
const ev = (est_usd, minutesAgo = 30, name = 'admin_engine_probe', clock = now) => ({ name, created_at: new Date(clock - minutesAgo * 60000).toISOString(), metadata: { est_usd } })
const kling = (extra = {}) => ({ prompt: 'A woman in a red coat walks through rain, handheld.', duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: [OUR_IMG, FAL_IMG], ...extra })
const probe = (endpoint, input) => ({ endpoint, input })
const K4 = 'kling/v4/reference-to-video', K4F = 'kling/v4/flash/reference-to-video', GEM = 'google/gemini-omni-flash/v1.2/reference-to-video'

const cases = []
const test = (name, run) => cases.push({ name, run })

async function refusedWithoutSend(h, query, body, status, error) {
  const r = await h.post(query, body)
  assert.equal(r.status, status, `status ${r.status} ${JSON.stringify(r.body)}`)
  if (error) assert.equal(r.body.error, error)
  assert.equal(h.fal.submits.length, 0, 'nada pode chegar à fal')
  assert.equal(h.db.inserts.length, 0, 'nenhum evento pode ser gravado')
  return r
}

// ── Pedidos válidos dos 3 endpoints ──
for (const [endpoint, seconds, est] of [[K4, 15, 2.355], [K4F, 10, 0.94], [GEM, 8, 0.6552]]) {
  test(`válido ${endpoint} chega à fal com a entrada idêntica, grava o evento e responde o custo`, async () => {
    const h = harness(ROUTE, { db: fakeDb({ rows: [ev(1.5), ev(9, 60 * 30), ev(3, 10, 'other_event')] }) })
    const input = kling({ duration: seconds })
    const r = await h.post('probe=1', probe(endpoint, input))
    assert.equal(r.status, 200, JSON.stringify(r.body))
    assert.deepEqual(h.fal.submits, [{ model: endpoint, input }])
    assert.deepEqual(Object.keys(h.fal.submits[0].input).sort(), Object.keys(input).sort())
    assert.deepEqual(r.body, { model: endpoint, request_id: REQ_ID, est_usd: est, day_total_usd: Math.round((1.5 + est) * 10000) / 10000 })
    assert.deepEqual(h.db.lockWrites, ['insert', 'release'])
    assert.equal(h.db.inserts.length, 1)
    assert.deepEqual(h.db.inserts[0], { table: 'events', row: { user_id: ADMIN.id, name: 'admin_engine_probe', path: '/api/admin/engine-test', metadata: { endpoint, seconds, est_usd: est, request_id: REQ_ID } } })
  })
}
test('multi_prompt válido no Kling 4 (soma = duração) chega idêntico', async () => {
  const h = harness(ROUTE)
  const input = { multi_prompt: [{ prompt: 'Wide shot, street.', duration: 4 }, { prompt: 'Close on face.', duration: 3 }, { prompt: 'Walks away.', duration: 3 }], duration: 10, resolution: '720p', aspect_ratio: '9:16', image_urls: [OUR_IMG] }
  const r = await h.post('probe=1', probe(K4, input))
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.deepEqual(h.fal.submits, [{ model: K4, input }])
  assert.equal(r.body.est_usd, 1.57)
})

// ── Guarda de administrador ──
test('sem login: 403 e nada enviado', async () => { const h = harness(ROUTE, { user: null }); await refusedWithoutSend(h, 'probe=1', probe(K4, kling()), 403); assert.equal(h.db.reads.length, 0) })
test('logado sem ser administrador: 403 e nada enviado', async () => { const h = harness(ROUTE, { user: STRANGER }); await refusedWithoutSend(h, 'probe=1', probe(K4, kling()), 403); assert.equal(h.db.reads.length, 0) })
test('GET da sonda sem ser administrador: 403 e a fal não é consultada', async () => {
  const h = harness(ROUTE, { user: STRANGER })
  const r = await h.get(`engine=probe&endpoint=${K4}&request_id=${REQ_ID}`)
  assert.equal(r.status, 403); assert.equal(h.fal.configs.length, 0)
})

// ── Entrada recusada sem envio ──
test('endpoint fora da lista: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe('fal-ai/kling-video/v3/pro/text-to-video', kling()), 400, 'unknown_endpoint') })
test('endpoint parecido (prefixo) fora da lista: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe('kling/v4/reference-to-video/extra', kling()), 400, 'unknown_endpoint') })
test('chave a mais na entrada: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ negative_prompt: 'x' })), 400, 'unknown_input_key') })
test('1080p: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4F, kling({ resolution: '1080p' })), 400, 'bad_resolution') })
test('sem resolução: 400 (o padrão do fornecedor podia custar mais)', async () => { const i = kling(); delete i.resolution; await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4F, i), 400, 'bad_resolution') })
test('16:9: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(GEM, kling({ aspect_ratio: '16:9' })), 400, 'bad_aspect_ratio') })
test('16 s: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ duration: 16 })), 400, 'bad_duration') })
test('2 s e 7,5 s: 400', async () => {
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ duration: 2 })), 400, 'bad_duration')
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ duration: 7.5 })), 400, 'bad_duration')
})
test('imagem de outro domínio: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ image_urls: [OUR_IMG, 'https://evil.example.com/x.png'] })), 400, 'image_not_allowed') })
test('4 imagens e lista vazia: 400', async () => {
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ image_urls: [OUR_IMG, OUR_IMG, OUR_IMG, OUR_IMG] })), 400, 'image_not_allowed')
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ image_urls: [] })), 400, 'image_not_allowed')
})
test('prompt de 4.001 caracteres: 400', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ prompt: 'a'.repeat(4001) })), 400, 'bad_prompt') })
test('prompt e multi_prompt juntos, ou nenhum: 400', async () => {
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, kling({ multi_prompt: [{ prompt: 'x', duration: 15 }] })), 400, 'prompt_xor_multi_prompt')
  const i = kling(); delete i.prompt
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, i), 400, 'prompt_xor_multi_prompt')
})
test('multi_prompt com soma errada: 400', async () => {
  const i = kling({ duration: 10, multi_prompt: [{ prompt: 'a', duration: 4 }, { prompt: 'b', duration: 4 }] }); delete i.prompt
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, i), 400, 'multi_prompt_duration_mismatch')
})
test('multi_prompt no Gemini e no Flash: 400', async () => {
  for (const ep of [GEM, K4F]) {
    const i = kling({ duration: 6, multi_prompt: [{ prompt: 'a', duration: 3 }, { prompt: 'b', duration: 3 }] }); delete i.prompt
    await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(ep, i), 400, 'multi_prompt_not_supported')
  }
})
test('plano com chave a mais ou prompt de 513: 400', async () => {
  const a = kling({ duration: 6, multi_prompt: [{ prompt: 'a', duration: 6, camera: 'x' }] }); delete a.prompt
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, a), 400, 'bad_multi_prompt')
  const b = kling({ duration: 6, multi_prompt: [{ prompt: 'a'.repeat(513), duration: 6 }] }); delete b.prompt
  await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(K4, b), 400, 'bad_multi_prompt')
})

// ── Trava de dinheiro ──
test('teto do dia: já há US$ 42,00 e chega um pedido de US$ 2,355 → 429 sem envio', async () => {
  const h = harness(ROUTE, { db: fakeDb({ rows: [ev(34), ev(8)] }) })
  const r = await refusedWithoutSend(h, 'probe=1', probe(K4, kling()), 429, 'daily_cap')
  assert.equal(r.body.day_total_usd, 42); assert.equal(r.body.est_usd, 2.355); assert.equal(r.body.cap_usd, 43.30)
})
test('exatamente US$ 43,30 no total ainda passa (o teto é "passar de")', async () => {
  const h = harness(ROUTE, { db: fakeDb({ rows: [ev(40.945)] }) })
  const r = await h.post('probe=1', probe(K4, kling()))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.day_total_usd, 43.30); assert.equal(h.fal.submits.length, 1)
})
test('um centavo acima de US$ 43,30 no total é recusado sem envio', async () => {
  const r = await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ rows: [ev(40.955)] }) }), 'probe=1', probe(K4, kling()), 429, 'daily_cap')
  assert.equal(r.body.day_total_usd, 40.955); assert.equal(r.body.cap_usd, 43.30)
})
test('o teto volta a US$ 13,30 na virada de 04 para 05/01 em Brasília', async () => {
  const end = Date.parse('2027-01-05T00:00:00-03:00')
  const rows = [ev(10.955, 30, undefined, end)]
  const before = harness(ROUTE, { clock: end - 1, db: fakeDb({ rows }) })
  assert.equal((await before.post('probe=1', probe(K4, kling()))).status, 200)
  const after = harness(ROUTE, { clock: end, db: fakeDb({ rows }) })
  const r = await refusedWithoutSend(after, 'probe=1', probe(K4, kling()), 429, 'daily_cap')
  assert.equal(r.body.cap_usd, 13.30)
})
test('a conta de 31/12 (KINEO-SONDA-COM-VOZ-3112): 7,9605 na janela; dois Gemini e dois Vidu com voz de 15 s cabem; o quinto pedido não', async () => {
  const clock = Date.parse('2026-12-31T18:00:00-03:00')
  const rows = [ev(7.9605, 120, undefined, clock)]
  for (const [e, i] of [[GEM, kling({ duration: 15 })], [VIDU, vidu({ audio: true })], [VIDU, vidu({ audio: true })], [GEM, kling({ duration: 15 })]]) {
    const h = harness(ROUTE, { clock, db: fakeDb({ rows }) })
    const r = await h.post('probe=1', probe(e, i))
    assert.equal(r.status, 200, JSON.stringify(r.body)); assert.ok(r.body.day_total_usd <= 13.3, String(r.body.day_total_usd)); assert.equal(h.fal.submits.length, 1)
    rows.push(ev(r.body.est_usd, 1, undefined, clock)) }
  for (const [e, i] of [[GEM, kling({ duration: 15 })], [VIDU, vidu()], [H3, h3()], [K4F, kling({ duration: 5 })]]) await refusedWithoutSend(harness(ROUTE, { clock, db: fakeDb({ rows }) }), 'probe=1', probe(e, i), 429, 'daily_cap')
})
test('sonda de mais de 24 h não conta para o teto', async () => {
  const h = harness(ROUTE, { db: fakeDb({ rows: [ev(14, 24 * 60 + 5)] }) })
  const r = await h.post('probe=1', probe(K4, kling()))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.day_total_usd, 2.355)
})
test('leitura da soma com erro: recusa sem envio', async () => { await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ readError: true }) }), 'probe=1', probe(K4F, kling({ duration: 5 })), 503, 'spend_unreadable') })
test('leitura da soma estourando exceção: recusa sem envio', async () => { await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ readThrows: true }) }), 'probe=1', probe(K4F, kling({ duration: 5 })), 503, 'spend_unreadable') })
test('evento antigo com est_usd ilegível: recusa sem envio', async () => { await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ rows: [{ ...ev(1), metadata: { est_usd: '1' } }] }) }), 'probe=1', probe(K4F, kling({ duration: 5 })), 503, 'spend_unreadable') })
test('sem cliente de serviço: recusa sem envio', async () => { await refusedWithoutSend(harness(ROUTE, { dbNull: true }), 'probe=1', probe(K4F, kling({ duration: 5 })), 503, 'spend_unreadable') })
test('fila recusou: 502 e nenhum evento gravado', async () => {
  const h = harness(ROUTE, { fal: fakeFal({ submitThrows: true }) })
  const r = await h.post('probe=1', probe(GEM, kling({ duration: 5 })))
  assert.equal(r.status, 502); assert.equal(h.db.inserts.length, 0)
})
test('evento não gravado depois de a fila aceitar: devolve o request_id com aviso', async () => {
  const h = harness(ROUTE, { db: fakeDb({ insertError: true }) })
  const r = await h.post('probe=1', probe(GEM, kling({ duration: 5 })))
  assert.equal(r.status, 200); assert.equal(r.body.request_id, REQ_ID); assert.equal(r.body.warning, 'event_not_logged')
})

// ── GET da sonda ──
test('GET da sonda pronto: status e URL do vídeo', async () => {
  const h = harness(ROUTE)
  const r = await h.get(`engine=probe&endpoint=${encodeURIComponent(GEM)}&request_id=${REQ_ID}`)
  // KINEO-GEMINI-NA-ESTEIRA-2511: o resultado inteiro volta junto (para ver se a fal traz o uso de tokens)
  assert.deepEqual(r, { status: 200, body: { status: 'COMPLETED', model: GEM, video_url: 'https://v3.fal.media/files/out.mp4', resultado: { video: { url: 'https://v3.fal.media/files/out.mp4' } } } })
})
test('GET da sonda na fila: status sem URL', async () => {
  const h = harness(ROUTE, { fal: fakeFal({ status: 'IN_QUEUE' }) })
  assert.deepEqual(await h.get(`engine=probe&endpoint=${K4}&request_id=${REQ_ID}`), { status: 200, body: { status: 'IN_QUEUE', video_url: null } })
})
test('GET da sonda com recusa de conteúdo: failed com mensagem curta, sem 500', async () => {
  const h = harness(ROUTE, { fal: fakeFal({ resultThrows: true }) })
  const r = await h.get(`engine=probe&endpoint=${K4F}&request_id=${REQ_ID}`)
  assert.equal(r.status, 200); assert.equal(r.body.status, 'failed'); assert.match(r.body.error, /content_policy_violation/); assert.ok(r.body.error.length <= 300)
})
test('GET da sonda com endpoint fora da lista: 400 sem consultar a fal', async () => {
  const h = harness(ROUTE)
  const r = await h.get(`engine=probe&endpoint=fal-ai/wan-3/image-to-video&request_id=${REQ_ID}`)
  assert.equal(r.status, 400); assert.equal(h.fal.configs.length, 0)
})

// ── Modos antigos continuam iguais ──
test('modo antigo (engine kling4_flash) envia a mesma entrada de antes e não toca no banco', async () => {
  const h = harness(ROUTE)
  const r = await h.post('', { engine: 'kling4_flash', prompt: 'walk', image_url: OUR_IMG, seconds: 5 })
  assert.deepEqual(r, { status: 200, body: { model: 'kling/v4/flash/image-to-video', request_id: REQ_ID } })
  assert.deepEqual(h.fal.submits, [{ model: 'kling/v4/flash/image-to-video', input: { prompt: 'walk', start_image_url: OUR_IMG, duration: 5, resolution: '720p' } }])
  assert.equal(h.db.reads.length + h.db.inserts.length, 0)
})
test('modo antigo recusa motor desconhecido e não-administrador como antes', async () => {
  const h = harness(ROUTE)
  const r = await h.post('', { engine: 'kling/v4/reference-to-video', prompt: 'walk', image_url: OUR_IMG, seconds: 5 })
  assert.equal(r.status, 400); assert.equal(r.body.error, 'unknown_engine'); assert.deepEqual(r.body.engines, ['h3_max_turbo', 'kling4_flash', 'wan3', 'kling4_loop'])
  const s = harness(ROUTE, { user: STRANGER })
  assert.deepEqual(await s.post('', { engine: 'wan3', prompt: 'walk', image_url: OUR_IMG, seconds: 5 }), { status: 403, body: { error: 'Forbidden' } })
})
test('modo motion=1 continua no Kling 3 com os mesmos campos', async () => {
  const h = harness(ROUTE)
  const r = await h.post('motion=1', { shots: [{ prompt: 'a', seconds: 3 }, { prompt: 'b', seconds: 2 }] })
  assert.deepEqual(r, { status: 200, body: { model: 'fal-ai/kling-video/v3/pro/text-to-video', request_id: REQ_ID } })
  assert.deepEqual(h.fal.submits[0].input.multi_prompt, [{ prompt: 'a', duration: '3' }, { prompt: 'b', duration: '2' }])
})
test('GET antigo (engine=wan3) e (engine=motion) respondem como antes; erro vira ERROR', async () => {
  const h = harness(ROUTE)
  assert.deepEqual(await h.get(`engine=wan3&request_id=${REQ_ID}`), { status: 200, body: { status: 'COMPLETED', model: 'fal-ai/wan-3/image-to-video', video_url: 'https://v3.fal.media/files/out.mp4' } })
  assert.deepEqual(await h.get(`engine=motion&request_id=${REQ_ID}`), { status: 200, body: { status: 'COMPLETED', model: 'fal-ai/kling-video/v3/pro/text-to-video', video_url: 'https://v3.fal.media/files/out.mp4' } })
  const e = harness(ROUTE, { fal: fakeFal({ resultThrows: true }) })
  const r = await e.get(`engine=wan3&request_id=${REQ_ID}`)
  assert.equal(r.body.status, 'ERROR'); assert.equal(r.body.video_url, null)
})

async function runSuite(source) {
  const failed = []
  for (const c of cases) {
    try { await c.run.call(null) } catch (e) { failed.push(c.name + ': ' + (e?.message ?? e).toString().slice(0, 160)) }
  }
  return failed
}

// A bateria usa ROUTE por fechamento; para os mutantes, troca a fonte e roda de novo.
let CURRENT = ROUTE
// ── KINEO-SONDA-DOIS-MOTORES-2511: Vidu Q4 e H3 Max Turbo com referência (dono 25/11, opção A, teto US$ 4,00) ──
const VIDU = 'fal-ai/vidu/q4/reference-to-video', H3 = 'minimax/h3-max-turbo/reference-to-video'
const vidu = (extra = {}) => ({ prompt: '0-3s: [@reference_image_1] climbs the lighthouse stairs. Hard cut. 3-7s: [@reference_image_2] answers the radio.', duration: 15, resolution: '720p', aspect_ratio: '9:16', reference_image_urls: [OUR_IMG, FAL_IMG], audio: false, ...extra })
const h3 = (extra = {}) => ({ prompt: '0-3s: Image 1 climbs the lighthouse stairs. Hard cut. 3-7s: Image 2 answers the radio.', duration: 15, resolution: '768P', aspect_ratio: '9:16', reference_image_urls: [OUR_IMG, FAL_IMG], prompt_expansion_mode: 'disabled', ...extra })
const EM_PROMO_VIDU = now < Date.UTC(2026, 10, 30)
for (const [endpoint, input, est] of [[VIDU, vidu(), EM_PROMO_VIDU ? 0.9975 : 1.425], [H3, h3(), 1.411], [H3, h3({ reference_image_urls: [OUR_IMG], prompt: 'Image 1 walks.' , duration: 10 }), 0.9455]]) {
  test(`válido ${endpoint} (${input.duration} s, ${input.reference_image_urls.length} foto) chega à fal com a entrada idêntica e o custo da ficha`, async () => {
    const h = harness(ROUTE, { db: fakeDb({ rows: [ev(1.5)] }) })
    const r = await h.post('probe=1', probe(endpoint, input))
    assert.equal(r.status, 200, JSON.stringify(r.body))
    assert.deepEqual(h.fal.submits, [{ model: endpoint, input }])
    assert.deepEqual(r.body, { model: endpoint, request_id: REQ_ID, est_usd: est, day_total_usd: Math.round((1.5 + est) * 10000) / 10000 })
    assert.deepEqual(h.db.inserts[0], { table: 'events', row: { user_id: ADMIN.id, name: 'admin_engine_probe', path: '/api/admin/engine-test', metadata: { endpoint, seconds: input.duration, est_usd: est, request_id: REQ_ID } } })
  })
}
test('Vidu depois do desconto (01/12): US$ 0,095/s', async () => {
  const depois = CURRENT.replace('const VIDU_Q4_PROMO_ATE_2511 = Date.UTC(2026, 10, 30)', 'const VIDU_Q4_PROMO_ATE_2511 = Date.UTC(2020, 0, 1)')
  assert.notEqual(depois, CURRENT)
  const h = origHarness(depois)
  const r = await h.post('probe=1', probe(VIDU, vidu()))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.est_usd, 1.425)
})
test('a conta do teste A (revisora §9.2): 0,658 + 1,2285 na janela; o Vidu e o H3 de 15 s com 2 fotos cabem (e ainda um Gemini)', async () => {
  const rows = [ev(0.658, 300), ev(1.2285, 60)]
  let h = harness(ROUTE, { db: fakeDb({ rows }) })
  let r = await h.post('probe=1', probe(VIDU, vidu()))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.day_total_usd, Math.round((1.8865 + r.body.est_usd) * 10000) / 10000)
  rows.push(ev(r.body.est_usd, 10))
  h = harness(ROUTE, { db: fakeDb({ rows }) })
  r = await h.post('probe=1', probe(H3, h3()))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.est_usd, 1.411); assert.ok(r.body.day_total_usd <= 13.3, String(r.body.day_total_usd))
  rows.push(ev(1.411, 5))
  h = harness(ROUTE, { db: fakeDb({ rows }) }); r = await h.post('probe=1', probe(GEM, kling({ duration: 15 })))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.ok(r.body.day_total_usd <= 13.3, String(r.body.day_total_usd))
})
test('Vidu e H3 no mesmo teto do dia: passar de US$ 43,30 recusa sem envio', async () => {
  await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ rows: [ev(42)] }) }), 'probe=1', probe(VIDU, vidu()), 429, 'daily_cap')
  await refusedWithoutSend(harness(ROUTE, { db: fakeDb({ rows: [ev(42)] }) }), 'probe=1', probe(H3, h3()), 429, 'daily_cap')
})
test('Vidu com fala: vai como pedido e custa o mesmo que mudo', async () => {
  const custos = []
  for (const audio of [true, false]) {
    const h = harness(ROUTE), r = await h.post('probe=1', probe(VIDU, vidu({ audio })))
    assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(h.fal.submits.length, 1)
    assert.ok(JSON.stringify(h.fal.submits[0]).includes('"audio":' + audio), JSON.stringify(h.fal.submits[0]).slice(0, 200))
    custos.push(r.body.est_usd)
  }
  assert.equal(custos[0], custos[1])
})
test('motor aposentado: 410 sem envio; os que ficaram passam', async () => {
  const aposentado = offModules('@/lib/cinematic/newFilmPolicy.ts').retiredVideoModel
  await refusedWithoutSend(harness(ROUTE, { aposentado }), 'probe=1', probe(H3, h3()), 410, 'engine_retired')
  for (const [e, i] of [[VIDU, vidu({ audio: true })], [GEM, kling({ duration: 15 })], [K4, kling()]]) assert.equal((await harness(ROUTE, { aposentado }).post('probe=1', probe(e, i))).status, 200, e)
})
test('Vidu e H3: cliente 403, nada enviado', async () => {
  for (const [e, i] of [[VIDU, vidu()], [H3, h3()]]) { const h = harness(ROUTE, { user: STRANGER }); await refusedWithoutSend(h, 'probe=1', probe(e, i), 403); assert.equal(h.db.reads.length, 0) }
})
test('fora da lista segue recusado (os irmãos image-to-video e text-to-video)', async () => {
  for (const e of ['fal-ai/vidu/q4/image-to-video', 'fal-ai/vidu/q4/reference-to-video/extra', 'minimax/h3-max-turbo/image-to-video', 'minimax/h3-max-turbo/text-to-video']) await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(e, vidu()), 400, 'unknown_endpoint')
})
for (const [nome, e, input, erro] of [
  ['Vidu com a chave antiga image_urls', VIDU, (() => { const i = vidu(); delete i.reference_image_urls; return { ...i, image_urls: [OUR_IMG] } })(), 'unknown_input_key'],
  ['Vidu sem audio', VIDU, (() => { const i = vidu(); delete i.audio; return i })(), 'missing_input_key'],
  ['Vidu com audio que não é sim nem não', VIDU, vidu({ audio: 'true' }), 'bad_audio'],
  ['Vidu com audio vazio', VIDU, vidu({ audio: null }), 'bad_audio'],
  ['Vidu com o filtro de segurança desligado', VIDU, vidu({ enable_safety_checker: false }), 'unknown_input_key'],
  ['Vidu 1080p', VIDU, vidu({ resolution: '1080p' }), 'bad_resolution'],
  ['Vidu 768P', VIDU, vidu({ resolution: '768P' }), 'bad_resolution'],
  ['Vidu 16 s', VIDU, vidu({ duration: 16 }), 'bad_duration'],
  ['Vidu 16:9', VIDU, vidu({ aspect_ratio: '16:9' }), 'bad_aspect_ratio'],
  ['Vidu sem citar a foto', VIDU, vidu({ prompt: 'Image 1 climbs the stairs.' }), 'prompt_sem_a_foto'],
  ['Vidu com multi_prompt', VIDU, vidu({ multi_prompt: [{ prompt: 'x', duration: 15 }] }), 'unknown_input_key'],
  ['Vidu 4 fotos', VIDU, vidu({ reference_image_urls: [OUR_IMG, FAL_IMG, OUR_IMG, FAL_IMG] }), 'image_not_allowed'],
  ['Vidu foto de outro domínio', VIDU, vidu({ reference_image_urls: [OUR_IMG, 'https://evil.example.com/x.png'] }), 'image_not_allowed'],
  ['H3 sem prompt_expansion_mode', H3, (() => { const i = h3(); delete i.prompt_expansion_mode; return i })(), 'missing_input_key'],
  ['H3 com expansão balanced', H3, h3({ prompt_expansion_mode: 'balanced' }), 'bad_prompt_expansion_mode'],
  ['H3 720p', H3, h3({ resolution: '720p' }), 'bad_resolution'],
  ['H3 1080P', H3, h3({ resolution: '1080P' }), 'bad_resolution'],
  ['H3 7,5 s', H3, h3({ duration: 7.5 }), 'bad_duration'],
  ['H3 sem citar a foto', H3, h3({ prompt: '[@reference_image_1] climbs.' }), 'prompt_sem_a_foto'],
  ['H3 com vídeo de referência', H3, h3({ reference_video_urls: [FAL_IMG] }), 'unknown_input_key'],
  ['H3 com audio (chave do Vidu)', H3, h3({ audio: false }), 'unknown_input_key'],
  ['H3 sem fotos', H3, h3({ reference_image_urls: [] }), 'image_not_allowed'],
]) test(nome + ': 400 sem envio', async () => { await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(e, input), 400, erro) })
test('GET da sonda com o Vidu: o vídeo volta', async () => {
  const h = harness(ROUTE)
  const r = await h.get(`engine=probe&endpoint=${encodeURIComponent(VIDU)}&request_id=${REQ_ID}`)
  // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 2]: o GET da sonda devolve o resultado inteiro da fal para TODO endpoint (é como se vê se a fal traz o uso
  // de tokens); o caso do Vidu entrou pela sonda dos dois motores (c0c3f8a31) antes disso e passa a esperar o mesmo corpo que o do Gemini
  assert.deepEqual(r, { status: 200, body: { status: 'COMPLETED', model: VIDU, video_url: 'https://v3.fal.media/files/out.mp4', resultado: { video: { url: 'https://v3.fal.media/files/out.mp4' } } } })
})
// KINEO-BANCADA-MOTORES-0201 — os exemplos são independentes das fichas usadas pela rota.
const scene = { prompt: 'A lighthouse keeper opens a box and finds a tiny whale.', duration: 12 }
const shots = [
  ['meta/muse-video-2/image-to-video', { ...scene, resolution: '720p', image_url: OUR_IMG, aspect_ratio: '9:16' }, 0.96],
  ['pixverse/v7/image-to-video', { ...scene, resolution: '720p', image_url: OUR_IMG, generate_audio_switch: true }, 0.85248],
  ['kling/v4.5-preview/image-to-video', { ...scene, resolution: '480p', start_image_url: OUR_IMG }, 0.792],
  ['kling/v4.5-preview/image-to-video', { ...scene, resolution: '1080p', start_image_url: OUR_IMG }, 2.952],
  ['alibaba/happy-wan/image-to-video', { ...scene, resolution: '720p', start_image_url: OUR_IMG, aspect_ratio: '9:16', audio: true }, 1.2],
  ['sand-ai/magi-2/image-to-video', { ...scene, image_url: OUR_IMG, aspect_ratio: '9:16', generate_audio: true, enable_prompt_expansion: false }, 1.2],
]
for (const [endpoint, input, cost] of shots) {
  const label = endpoint + ' ' + (input.resolution ?? 'sem resolução')
  const photo = 'image_url' in input ? 'image_url' : 'start_image_url'
  test(label + ': 12 s, entrada idêntica, gasto registrado e vídeo no GET', async () => {
    const h = harness(ROUTE, { db: fakeDb({ rows: [ev(12.285)] }), aposentado: offModules('@/lib/cinematic/newFilmPolicy.ts').retiredVideoModel })
    const r = await h.post('probe=1', probe(endpoint, input))
    assert.equal(r.status, 200)
    assert.deepEqual(h.fal.submits, [{ model: endpoint, input }])
    assert.deepEqual(r.body, { model: endpoint, request_id: REQ_ID, est_usd: cost, day_total_usd: Math.round((12.285 + cost) * 100000) / 100000 })
    assert.deepEqual(h.db.inserts[0].row.metadata, { endpoint, seconds: 12, est_usd: cost, request_id: REQ_ID })
    const get = await h.get(`engine=probe&endpoint=${encodeURIComponent(endpoint)}&request_id=${REQ_ID}`)
    const url = 'https://v3.fal.media/files/out.mp4'
    assert.deepEqual(get, { status: 200, body: { status: 'COMPLETED', model: endpoint, video_url: url, resultado: { video: { url } } } })
  })
  const reject = (bad, reason) => refusedWithoutSend(harness(ROUTE), 'probe=1', probe(endpoint, bad), 400, reason)
  test(label + ': chave extra', () => reject({ ...input, enable_safety_checker: false }, 'unknown_input_key'))
  test(label + ': resolução inválida', () => reject({ ...input, resolution: '2160p' }, input.resolution ? 'bad_resolution' : 'unknown_input_key'))
  test(label + ': foto externa', () => reject({ ...input, [photo]: 'https://example.org/photo.png' }, 'image_not_allowed'))
  test(label + ': nenhuma chave opcional e valores fixos obrigatórios', async () => {
    for (const [key, value] of Object.entries(input)) {
      const partial = { ...input }
      delete partial[key]
      await reject(partial, 'missing_input_key')
      if (typeof value === 'boolean') await reject({ ...input, [key]: !value }, 'bad_' + key)
    }
    if ('aspect_ratio' in input) await reject({ ...input, aspect_ratio: '1:1' }, 'bad_aspect_ratio')
    if ('aspect_ratio' in input && endpoint !== shots[0][0]) await reject({ ...input, aspect_ratio: '16:9' }, 'bad_aspect_ratio')
    await reject({ ...input, [photo]: [OUR_IMG, FAL_IMG] }, 'image_not_allowed')
  })
}
test('uma foto da fal, duração inteira de 4 a 15 s e texto de até 4000 caracteres', async () => {
  const [endpoint, input] = shots[0]
  for (const duration of [4, 15]) {
    const valid = { ...input, duration, image_url: FAL_IMG, prompt: 'a'.repeat(4000) }
    assert.equal((await harness(ROUTE).post('probe=1', probe(endpoint, valid))).status, 200)
  }
  for (const duration of [3, 16, 4.5, '12']) {
    await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(endpoint, { ...input, duration }), 400, 'bad_duration')
  }
  for (const prompt of [' ', 'a'.repeat(4001)]) {
    await refusedWithoutSend(harness(ROUTE), 'probe=1', probe(endpoint, { ...input, prompt }), 400, 'bad_prompt')
  }
})
test('o Muse grava também deitado, com o mesmo preço', async () => {
  const [endpoint, input] = shots[0]
  const h = harness(ROUTE), deitado = { ...input, aspect_ratio: '16:9' }
  const r = await h.post('probe=1', probe(endpoint, deitado))
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(h.fal.submits[0].input.aspect_ratio, '16:9')
})
test('a quinta casa do PixVerse conta no teto das 24 h', async () => {
  const [endpoint, input] = shots[1]
  const exact = harness(ROUTE, { db: fakeDb({ rows: [ev(42.44752)] }) })
  assert.equal((await exact.post('probe=1', probe(endpoint, input))).body.day_total_usd, 43.30)
  const above = harness(ROUTE, { db: fakeDb({ rows: [ev(42.44753)] }) })
  await refusedWithoutSend(above, 'probe=1', probe(endpoint, input), 429, 'daily_cap')
})
test('US$ 31 uma vez só entre os cinco motores, inclusive depois de 24 h', async () => {
  const [endpoint, input] = shots[0]
  const withSpend = amount => {
    const row = ev(amount, 25 * 60)
    row.metadata.endpoint = shots[1][0]
    return harness(ROUTE, { db: fakeDb({ rows: [row, ev(12.285)] }) })
  }
  assert.equal((await withSpend(30.04).post('probe=1', probe(endpoint, input))).status, 200)
  await refusedWithoutSend(withSpend(30.05), 'probe=1', probe(endpoint, input), 429, 'bench_cap')
})
test('os quatro pedidos antigos mantêm os campos e a ordem', async () => {
  for (const [engine, model, input] of [
    ['h3_max_turbo', 'minimax/h3-max-turbo/image-to-video', { prompt: 'walk', image_url: OUR_IMG, duration: 5, resolution: '768P', prompt_expansion_mode: 'disabled' }],
    ['kling4_flash', 'kling/v4/flash/image-to-video', { prompt: 'walk', start_image_url: OUR_IMG, duration: 5, resolution: '720p' }],
    ['wan3', 'fal-ai/wan-3/image-to-video', { prompt: 'walk', start_image_url: OUR_IMG, duration: 5, resolution: '720p', audio: false }],
    ['kling4_loop', 'kling/v4/image-to-video', { prompt: 'walk', start_image_url: OUR_IMG, end_image_url: OUR_IMG, duration: 5, resolution: '720p' }],
  ]) {
    const h = harness(ROUTE)
    await h.post('', { engine, prompt: 'walk', image_url: OUR_IMG, seconds: 5 })
    assert.equal(JSON.stringify(h.fal.submits), JSON.stringify([{ model, input }]))
    assert.equal(h.db.reads.length + h.db.inserts.length, 0)
  }
})

const origHarness = harness
// eslint-disable-next-line no-func-assign
harness = (_src, opts) => origHarness(CURRENT, opts)

const MUTANTS = [
  ['guarda aceita qualquer login (sem a lista de administradores)', 'ADMIN_EMAILS.has((user.email ?? \'\').toLowerCase()) ? user : null', 'user'],
  ['sonda antes da guarda do POST e sem a guarda própria', "if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })\n  if (req.nextUrl.searchParams.get('probe') === '1') return probePost(req)", "if (req.nextUrl.searchParams.get('probe') === '1') return probePost(req)\n  if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })", ["const admin = await adminUser()\n  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })\n  const userId = admin.id", "const userId = 'intruso'"]],
  ['tirar a guarda de administrador do GET da sonda', "if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })\n  if (req.nextUrl.searchParams.get('engine') === 'probe') return probeGet(req)", "if (req.nextUrl.searchParams.get('engine') === 'probe') return probeGet(req)\n  if (!(await adminUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })"],
  ['tirar a lista de endpoints', 'const endpoint = probeEndpointFrom(body?.endpoint)', 'const endpoint = probeEndpointFrom(body?.endpoint) ?? { usdPerSecond: 0.157, multiPrompt: true }'],
  ['repassar chave desconhecida', "if (Object.keys(input).some((k) => !PROBE_INPUT_KEYS.has(k))) return 'unknown_input_key'", ''],
  ['tirar o teto do dia', 'if (spent + estUnits > toProbeUnits(cap)) {', 'if (false) {'],
  ['trocar "passar de" por "chegar a" (> por >=)', 'if (spent + estUnits > toProbeUnits(cap)) {', 'if (spent + estUnits >= toProbeUnits(cap)) {'],
  ['abrir por padrão quando a soma falha', "if (spent === null) return NextResponse.json({ error: 'spend_unreadable' }, { status: 503 })", ''],
  ['aceitar resolução qualquer', "if (input.resolution !== '720p') return 'bad_resolution'", ''],
  ['duração até 16', 'd < 3 || d > 15', 'd < 3 || d > 16'],
  ['aceitar imagem de qualquer domínio', '!imgs.every((u) => imageAllowed(u, storageBase))', 'false'],
  ['não conferir a soma dos planos', "return sum === d ? null : 'multi_prompt_duration_mismatch'", 'return null'],
  ['multi_prompt em qualquer endpoint', "if (!endpoint.multiPrompt) return 'multi_prompt_not_supported'", ''],
  ['preço do Kling 4 errado', 'KLING4_REF_USD_PER_S_720P_2311 = 0.157', 'KLING4_REF_USD_PER_S_720P_2311 = 0.1'],
  ['somar eventos de qualquer nome', ".eq('name', PROBE_EVENT)", ''],
  ['janela sem limite de tempo', ".gte('created_at', since)", ''],
  ['gravar o evento com outro nome', 'name: PROBE_EVENT, path', "name: 'admin_engine_test', path"],
  ['erro do fornecedor no GET vira 500', "return NextResponse.json({ status: 'failed', error: falDetail(e).slice(0, 300) })", "return NextResponse.json({ error: 'x' }, { status: 500 })"],
  // KINEO-SONDA-DOIS-MOTORES-2511
  ['o perfil novo cai na regra antiga', '  if (endpoint.perfil) return probePerfilInputError(endpoint.perfil, input) // KINEO-SONDA-DOIS-MOTORES-2511', ''],
  ['perfil aceita chave desconhecida', "  if (chaves.some((k) => !p.chaves.includes(k))) return 'unknown_input_key'\n", ''],
  ['perfil aceita chave faltando', "  if (p.chaves.some((k) => !Object.prototype.hasOwnProperty.call(input, k))) return 'missing_input_key'\n", ''],
  ['perfil sem os valores fixos (audio, expansão)', "  for (const [k, v] of Object.entries(p.fixas)) if (input[k] !== v) return 'bad_' + k\n", ''],
  ['perfil sem a resolução', "  if (input.resolution !== p.resolution) return 'bad_resolution'\n", ''],
  ['perfil até 16 s', '  if (typeof d !== \'number\' || !Number.isInteger(d) || d < 3 || d > 15) return \'bad_duration\'\n  if (input.resolution !== p.resolution)', '  if (typeof d !== \'number\' || d < 3 || d > 16) return \'bad_duration\'\n  if (input.resolution !== p.resolution)'],
  ['perfil até 12 fotos', "imgs.length < 1 || imgs.length > 3 || !imgs.every((u) => imageAllowed(u, storageBase))) return 'image_not_allowed'\n  if (!probeText(input.prompt, PROBE_PROMPT_MAX))", "imgs.length < 1 || imgs.length > 12 || !imgs.every((u) => imageAllowed(u, storageBase))) return 'image_not_allowed'\n  if (!probeText(input.prompt, PROBE_PROMPT_MAX))"],
  ['perfil sem conferir a citação da foto', "  return (input.prompt as string).includes(p.citaFoto) ? null : 'prompt_sem_a_foto'", '  return null'],
  ['Vidu sempre no preço do desconto', 'agora < VIDU_Q4_PROMO_ATE_2511 ? VIDU_Q4_REF_USD_PER_S_720P_PROMO_2511 : VIDU_Q4_REF_USD_PER_S_720P_2511', 'VIDU_Q4_REF_USD_PER_S_720P_PROMO_2511'],
  ...(EM_PROMO_VIDU ? [['Vidu sempre no preço cheio', 'agora < VIDU_Q4_PROMO_ATE_2511 ? VIDU_Q4_REF_USD_PER_S_720P_PROMO_2511 : VIDU_Q4_REF_USD_PER_S_720P_2511', 'VIDU_Q4_REF_USD_PER_S_720P_2511']] : []), // o desconto acabou em 30/11: depois disso o preço cheio é o certo
  ['H3 sem a reserva das fotos', ' + (input.reference_image_urls as unknown[]).length * H3_REF_RESERVA_USD_POR_FOTO_2511', ''],
  ['H3 sem o 1 s a mais da saída (§9.1)', '(seconds + 1) * H3_MAX_TURBO_REF_USD_PER_S_768P_2511', 'seconds * H3_MAX_TURBO_REF_USD_PER_S_768P_2511'],
  ...[20.75, 4, 4.66, 6.1, 8.3, 13.3, 27.3].map(cap => ['teto antigo de US$ ' + cap, 'const BENCH_CAP_USD = 43.30', 'const BENCH_CAP_USD = ' + cap]),
  ['um centavo acima do aprovado', 'const BENCH_CAP_USD = 43.30', 'const BENCH_CAP_USD = 43.31'],
  ['aumento sem data de fim', 'now < BENCH_END', 'true'],
  ['deitado para todos os motores', 'profile.horizontal && ', ''],
  ['renovar a verba da rodada', 'if (bench && endpoint.singleImage)', 'if (false)'],
  ['preço do PixVerse sem a quinta casa', 'usdPerSecond: 0.07104', 'usdPerSecond: 0.071'],
  ['Kling 1080p cobrado como rascunho', 'usdPerSecond1080p: 0.246', 'usdPerSecond1080p: 0.066'],
  ['o Vidu no preço do desconto até 01/12 (§9.3)', 'const VIDU_Q4_PROMO_ATE_2511 = Date.UTC(2026, 10, 30)', 'const VIDU_Q4_PROMO_ATE_2511 = Date.UTC(2026, 11, 1)'],
  ['H3 no preço de 1080P', 'const H3_MAX_TURBO_REF_USD_PER_S_768P_2511 = 0.08', 'const H3_MAX_TURBO_REF_USD_PER_S_768P_2511 = 0.16'],
  ['H3 deixa a expansão do texto', "fixas: { prompt_expansion_mode: 'disabled' }", "fixas: {}"],
  ['motor aposentado volta a gastar', "if (retiredVideoModel(model)) return NextResponse.json({ error: 'engine_retired' }, { status: 410 })", ''],
  ['Vidu com qualquer coisa no áudio', "typeof input.audio !== 'boolean'", 'false'],
  ['Vidu sempre mudo', "typeof input.audio !== 'boolean'", 'input.audio !== false'],
  ['sonda engole o modo antigo', "if (req.nextUrl.searchParams.get('probe') === '1') return probePost(req)", 'return probePost(req)'],
]

const realFailures = await runSuite(ROUTE)
for (const c of cases) if (!realFailures.some((f) => f.startsWith(c.name + ':'))) console.log('OK ' + c.name)
for (const f of realFailures) console.error('FALHOU ' + f)
let dead = 0
const alive = []
for (const [name, from, to, extra] of MUTANTS) {
  const edits = [[from, to], ...(extra ? [extra] : [])]
  if (edits.some(([a]) => !ROUTE.includes(a))) { alive.push(name + ' (trecho não encontrado na rota)'); continue }
  CURRENT = edits.reduce((src, [a, b]) => src.split(a).join(b), ROUTE)
  const f = await runSuite(CURRENT)
  if (f.length) { dead++; console.log(`MUTANTE MORTO · ${name} · ${f.length} asserção(ões), ex.: ${f[0].slice(0, 110)}`) } else alive.push(name)
}
CURRENT = ROUTE
for (const a of alive) console.error('MUTANTE VIVO · ' + a)
console.log(`\n${cases.length - realFailures.length}/${cases.length} casos verdes · ${dead}/${MUTANTS.length} mutantes mortos`)
if (realFailures.length || alive.length || dead < 8) process.exit(1)
