// KINEO-CONECTOR-TRAVA-2512 — guardião OFFLINE do conector Kineo Studio: um filme por pedido, a duração que cabe no saldo e o texto das ferramentas.
// EXECUTA os módulos reais (lib/mcp/studioTools.ts, lib/mcp/studioMcp.ts e a rota app/api/mcp/studio/route.ts) com dublês: um banco em memória que impõe
// os índices únicos da migration e devolve só as colunas pedidas, a rota do site com demora controlada e um relógio de mentira. Nada sai para a rede.
//   (A) um filme por pedido   (B) tetos e medição   (C) a duração e o saldo   (D) o texto das ferramentas   (M) mutantes, em memória
import fs from 'node:fs'
import path from 'node:path'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

Object.assign(process.env, { KLING4_PAID_LIVE: 'true', MCP_STUDIO_LIVE: 'true' }) // como em produção
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TOOLS = 'lib/mcp/studioTools.ts', MCP = 'lib/mcp/studioMcp.ts', ROUTE = 'app/api/mcp/studio/route.ts'
const lf = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

// ─── carregador: '@/', os três arquivos em teste (com o mutante da vez) e os dublês de fora ───
const DUBLES = {
  '@/lib/mcp/studioOauthStore': `export const studioAdmin = () => globalThis.__mundo.ctx.db
    export const findByAccess = async () => ({ id: 'tok', user_id: globalThis.__mundo.ctx.userId, scope: 'kineo:studio', revoked_at: null, access_expires_at: '2100-01-01T00:00:00Z' })
    export const revokeToken = async () => {}, touchToken = async () => {}`,
  '@/lib/mcp/studioSession': `export const mintUserSession = async (...a) => globalThis.__mundo.io.mint(...a)`,
  '@/lib/serverEvents': `export const writeServerEvent = async (e) => { globalThis.__mundo.grava(e); return true }`,
}
const mutantes = new Map()
const acha = (abs) => [abs, `${abs}.ts`, `${abs}.tsx`, path.join(abs, 'index.ts')].find((c) => fs.existsSync(c) && fs.statSync(c).isFile())
registerHooks({
  resolve(spec, ctx, next) {
    if (Object.hasOwn(DUBLES, spec)) return { url: `duble:${encodeURIComponent(spec)}`, shortCircuit: true }
    if (spec.startsWith('file:') && new URL(spec).searchParams.has('mut')) return { url: spec, shortCircuit: true } // vale com node e com tsx
    if (spec === 'next/server') return next(pathToFileURL(path.join(ROOT, 'node_modules/next/server.js')).href, ctx)
    const deLib = spec.startsWith('.') && ctx.parentURL?.startsWith('file:') && /\/(lib|app)\//.test(ctx.parentURL)
    const file = spec.startsWith('@/') ? acha(path.join(ROOT, spec.slice(2))) : deLib ? acha(path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec)) : null
    if (!file) return next(spec, ctx)
    const volta = new URL(pathToFileURL(file).href), mut = ctx.parentURL?.startsWith('file:') ? new URL(ctx.parentURL).searchParams.get('mut') : null
    if (mut && [TOOLS, MCP].includes(path.relative(ROOT, file).split(path.sep).join('/'))) volta.searchParams.set('mut', mut)
    return { url: volta.href, shortCircuit: true }
  },
  load(url, ctx, next) {
    if (url.startsWith('duble:')) return { format: 'module', source: DUBLES[decodeURIComponent(url.slice(6))], shortCircuit: true }
    const mut = url.startsWith('file:') ? mutantes.get(new URL(url).searchParams.get('mut')) : null
    const rel = mut ? path.relative(ROOT, fileURLToPath(url)).split(path.sep).join('/') : null
    return mut?.[rel] ? { format: 'module', source: stripTypeScriptTypes(mut[rel]), shortCircuit: true } : next(url, ctx)
  },
})
const carrega = (rel, mut) => import(`${pathToFileURL(path.join(ROOT, rel)).href}${mut ? `?mut=${mut}` : ''}`)
const modulos = async (mut) => ({ T: await carrega(TOOLS, mut), M: await carrega(MCP, mut), R: await carrega(ROUTE, mut) })

const { CINEMATIC_CLAIM_EVENT, cinematicClaimId } = await carrega('lib/cinematic/claim.ts')
const { COMPOSE_CLAIM_EVENT } = await carrega('lib/composeClaim.ts')
const { UNAVAILABLE_ENGINE_KEYS } = await carrega('lib/engineLaunch.ts')
const { PARKED_EVENT, PARKED_CLOSED_EVENT, PARKED_MESSAGE, PARKED_HARD_STOP_MS } = await carrega('lib/filaQuedaFal.ts')
const { filmeGratisPermitido } = await carrega('lib/freeFilmPolicy.ts')
const { TRIAL_CREDIT_CAP } = await carrega('lib/reverseTrial.ts')

// ─── o mundo de mentira ───
const USER = '11111111-1111-4111-8111-111111111111', OUTRA = '22222222-2222-4222-8222-222222222222'
const MIN = 60_000, relogioReal = Date.now
let relogio = null
Date.now = () => (relogio ? relogio.t : relogioReal())
const espera = () => new Promise((r) => setImmediate(r))
const porta = () => { let abre; const p = new Promise((r) => { abre = r }); return { p, abre } }

function mundo(mods, { creditos = 500, plano = 'pro', user = USER, tabelas = null, inicio = '2026-12-25T12:00:00.000Z' } = {}) {
  const clock = tabelas ? relogio : (relogio = { t: Date.parse(inicio) })
  const tables = tabelas ?? { profiles: [], mcp_studio_jobs: [], events: [], videos: [], credit_debits: [] }
  tables.profiles.push({ id: user, email: `${user.slice(0, 4)}@example.test`, video_credits: creditos, plan: plano, has_paid: plano !== 'free', trial_status: null, trial_ends_at: null, trial_credits_used: 0 })
  const falhas = []
  const falha = (table, op, mais = {}) => falhas.push({ table, op, vezes: 1, quando: () => true, ...mais })
  let antes = null // ordena duas chamadas ao mesmo tempo: roda antes de cada comando do banco
  const le = (r, c) => { const [a, k] = c.split('->>'); const v = k ? r[a]?.[k] : r[a]; return v === undefined ? null : k && v !== null ? String(v) : v }
  const ocupada = (r, fora) => tables.mcp_studio_jobs.some((x) => x !== fora && x.user_id === r.user_id && ((r.idempotency_key !== null && x.idempotency_key === r.idempotency_key) || x.generation_id === r.generation_id))
  const duplicada = { code: '23505', message: 'duplicate key value violates unique constraint "mcp_studio_jobs_user_idem_key"' }
  function from(table) {
    const q = { op: 'select', filtros: [], cols: '*', one: false, head: false, ordem: null, lim: Infinity }
    const passa = (r) => q.filtros.every((f) => f(r))
    const roda = () => {
      const f = falhas.find((x) => x.table === table && x.op === q.op && x.vezes > 0 && x.quando(q))
      if (f) { f.vezes--; if (f.vazio) return { data: q.one ? null : [], count: 0, error: null }; if (f.grava) tables[table].push({ id: 'linha-orfa', created_at: new Date(clock.t).toISOString(), ...q.row }); return { data: null, count: null, error: { code: '57014', message: 'offline: falha do banco' } } }
      const rows = tables[table]
      if (!rows) throw new Error(`tabela ${table}`)
      if (q.op === 'insert') {
        const row = { id: `linha-${rows.length}-${Math.random().toString(16).slice(2)}`, created_at: new Date(clock.t++).toISOString(), ...q.row }
        if (table === 'mcp_studio_jobs' && ocupada(row, null)) return { data: null, error: duplicada }
        rows.push(row); return { data: null, error: null }
      }
      const achadas = rows.filter(passa)
      if (q.op === 'delete') { for (const r of achadas) rows.splice(rows.indexOf(r), 1); return { data: null, error: null } }
      if (q.op === 'update') {
        for (const r of achadas) { if (table === 'mcp_studio_jobs' && ocupada({ ...r, ...q.row }, r)) return { data: null, error: duplicada }; Object.assign(r, structuredClone(q.row)) }
        return { data: null, error: null }
      }
      if (q.head) return { data: null, count: achadas.length, error: null }
      const ordenadas = q.ordem ? achadas.slice().sort((a, b) => (le(a, q.ordem) < le(b, q.ordem) ? 1 : -1)) : achadas
      const cols = q.cols === '*' ? null : q.cols.split(',').map((c) => c.trim())
      const saida = ordenadas.slice(0, q.lim).map((r) => structuredClone(cols ? Object.fromEntries(cols.map((c) => [c, le(r, c)])) : r))
      return { data: q.one ? saida[0] ?? null : saida, error: null }
    }
    const api = {
      select(c, o) { q.cols = c; q.head = o?.head === true; return api },
      eq(c, v) { q.filtros.push((r) => le(r, c) === v || String(le(r, c)) === String(v)); return api },
      in(c, v) { q.filtros.push((r) => v.includes(le(r, c))); return api },
      is(c, v) { q.filtros.push((r) => le(r, c) === v); return api },
      like(c, v) { if (!/^[^%_]*%$/.test(v)) throw new Error('só prefixo'); q.filtros.push((r) => String(le(r, c) ?? '').startsWith(v.slice(0, -1))); return api },
      gte(c, v) { q.filtros.push((r) => String(le(r, c)) >= String(v)); return api },
      order(c, o) { if (o?.ascending !== false) throw new Error('só decrescente'); q.ordem = c; return api },
      limit(n) { q.lim = n; return api }, maybeSingle() { q.one = true; return api }, single() { q.one = true; return api },
      insert(row) { q.op = 'insert'; q.row = structuredClone(row); return api }, update(row) { q.op = 'update'; q.row = row; return api }, delete() { q.op = 'delete'; return api },
      then(ok, erro) { return espera().then(() => antes?.(table, q)).then(roda).then(ok, erro) },
    }
    return api
  }
  // O site: um registro (claim) e um débito por geração, como a rota do filme faz.
  const posts = [], respostas = [], debitos = new Map()
  const perfil = tables.profiles.find((p) => p.id === user)
  const json = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => { if (data === undefined) throw new Error('não é JSON'); return data } })
  const registro = (gen, status, extra = {}) => {
    const r = tables.events.find((e) => e.name === CINEMATIC_CLAIM_EVENT && e.session_id === gen)
    if (r) Object.assign(r.metadata, { status, ...extra })
    else tables.events.push({ id: cinematicClaimId(user, gen), user_id: user, name: CINEMATIC_CLAIM_EVENT, session_id: gen, created_at: new Date(clock.t).toISOString(), metadata: { status, ...extra } })
  }
  const doDebito = (gen) => tables.credit_debits.find((d) => d.render_id === `cinematic-${cinematicClaimId(user, gen)}`)
  const debita = (gen, n) => { if (!debitos.has(gen)) { debitos.set(gen, n); perfil.video_credits -= n; tables.credit_debits.push({ user_id: user, render_id: `cinematic-${cinematicClaimId(user, gen)}`, amount: n, refunded_at: null }) } }
  const estorna = (gen) => { perfil.video_credits += debitos.get(gen) ?? 0; debitos.delete(gen); const d = doDebito(gen); if (d) d.refunded_at = new Date(clock.t).toISOString() }
  const devolve = (gen) => { estorna(gen); registro(gen, 'released', { resolution_reason: 'provider_failed_refunded' }) }
  const custo = (b) => mods.M.estimateCredits(b.engine, b.duration)
  const aceita = (b) => { registro(b.generationId, 'settled', { credit_cost: custo(b), resolution_reason: 'provider_submitted_and_debited' }); debita(b.generationId, custo(b)); return json(200, { credits_charged: custo(b), falRequestIds: ['a', 'b'], quality: 'cinematic_ai' }) }
  const rota = (b) => {
    const estado = tables.events.find((e) => e.name === CINEMATIC_CLAIM_EVENT && e.session_id === b.generationId)?.metadata.status
    return estado === 'pending' ? json(409, { error: 'This AI generation is already being submitted.', pending: true, retry_after_ms: 2500 }) : estado === 'released' ? json(409, { error: 'That attempt was closed and no film was made.' }) : aceita(b)
  }
  const pronto = (gen, url = `https://x.test/${gen}.mp4`, status = 'completed') => {
    tables.events.push({ id: `compose-${gen}`, user_id: user, name: COMPOSE_CLAIM_EVENT, session_id: gen, created_at: new Date(clock.t).toISOString(), metadata: { render_id: `r-${gen}` } })
    tables.videos.push({ id: `v-${gen}`, user_id: user, render_id: `r-${gen}`, title: null, status, video_url: url, final_video_url: null, duration: 15, quality_mode: 'cinematic_ai', created_at: new Date(clock.t).toISOString(), published_at: null, engine_used: 'omni' })
  }
  const io = {
    now: () => clock.t, sleep: async (ms) => { clock.t += ms },
    mint: async () => ({ ok: true, session: { cookie: 'sb=x', accessToken: 'a', dispose: async () => {} } }),
    fetch: async (_url, init) => { const b = JSON.parse(init.body); posts.push(b); await espera(); return (respostas.shift() ?? rota)(b) },
  }
  const ctx = { db: { from, auth: { admin: { getUserById: async id => ({ data: { user: { id } }, error: null }) } } }, userId: user, email: perfil.email, origin: 'http://site.test', publicOrigin: 'https://www.usekineo.com' }
  const { T, M, R } = mods
  const deps = {
    user: { id: user, email: ctx.email }, pausedEngines: UNAVAILABLE_ENGINE_KEYS, plansUrl: `${ctx.publicOrigin}/pricing?utm_source=claude_studio_connector`,
    counts: () => T.studioCounts(ctx), balance: () => T.studioBalance(ctx), account: () => T.studioAccount(ctx, UNAVAILABLE_ENGINE_KEYS),
    replay: (i) => T.studioRepeatedRequest(ctx, i, io), createVideo: (i, e) => T.studioCreateVideo(ctx, i, e, io),
    videoStatus: (id) => T.studioVideoStatus(ctx, id, io), listVideos: (n) => T.studioListVideos(ctx, n),
  }
  const traduz = (r, trace = {}) => ({ erro: r.isError === true, d: r.structuredContent, txt: r.content[0].text.split('\n\n{')[0], trace })
  const w = {
    clock, tables, falha, posts, respostas, debitos, perfil, json, registro, debita, estorna, devolve, aceita, pronto, io, ctx, deps,
    falhou: (gen) => pronto(gen, null, 'failed'), // a montagem falhou; o crédito volta depois
    fila: (b) => { // o site guardou o pedido na fila, com o crédito de volta
      registro(b.generationId, 'released', { resolution_reason: 'provider_balance_rejected_refunded' })
      tables.events.push({ id: `fila-${b.generationId}`, user_id: user, name: PARKED_EVENT, session_id: b.generationId, metadata: {}, created_at: new Date(clock.t).toISOString() })
      return json(503, { queued: true, parked: true, error: PARKED_MESSAGE, reason: 'balance_quota', retryable: false, charged: false, refunded: true })
    },
    fecha: (id, metadata) => tables.events.push({ id: `fecho-${id}`, user_id: user, name: PARKED_CLOSED_EVENT, session_id: id, metadata, created_at: new Date(clock.t).toISOString() }),
    pedido: () => Date.parse(tables.mcp_studio_jobs[0].created_at),
    jobs: () => tables.mcp_studio_jobs.filter((j) => j.user_id === user), passa: (ms) => { clock.t += ms }, antes: (fn) => { antes = fn },
    grava: (e) => tables.events.push({ id: `ev-${tables.events.length}`, user_id: e.userId, name: e.name, session_id: null, metadata: e.metadata, created_at: new Date(clock.t).toISOString() }),
    cria: (args) => M.handleStudioMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'kineo_create_video', arguments: args } }, deps).then(({ response, trace }) => traduz(response.result, trace)),
    status: (id) => M.handleStudioMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'kineo_video_status', arguments: { job_id: id } } }, deps).then(({ response, trace }) => traduz(response.result, trace)),
    // A mesma chamada pela rota de verdade (token, medição e tudo).
    pelaRota: async (args) => {
      globalThis.__mundo = w; globalThis.fetch = io.fetch
      const { NextRequest } = await import('next/server')
      const res = await R.POST(new NextRequest('https://www.usekineo.com/api/mcp/studio', { method: 'POST', headers: { authorization: 'Bearer kst_teste', 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'kineo_create_video', arguments: args } }) }))
      return traduz((await res.json()).result)
    },
  }
  globalThis.__mundo = w
  return w
}

// ─── a bateria: devolve o que falhou ───
async function bateria(mods) {
  const ruins = [], bons = []
  const ok = (c, nome) => (c ? bons : ruins).push(nome)
  const { M, T } = mods
  const IDEIA = { idea: 'A lighthouse keeper finds a bottle with a map inside.', duration: 15 }
  const CHAVE = { ...IDEIA, idempotency_key: 'pedido-0001' }
  const so1 = (w) => w.posts.length === 1 && w.debitos.size === 1
  const revisao = (b, p) => ({ generationId: b.generationId, qualityCheckFailed: true, reason: 'scene_description_requires_review', review_required: true, retryable: false, refunded: true, refundConfirmed: true, claimReleased: true, ...p })
  const novos = (w, id) => w.posts.filter((b) => b.generationId !== id).length
  /** Pedir igual devolve o mesmo filme: nenhum envio novo, nenhum débito novo. */
  const mesmo = async (w, id, nome, confere = () => true) => { const n = novos(w, id), d = w.debitos.size, r = await w.cria(IDEIA); ok(!r.erro && r.d.job_id === id && r.d.replayed === true && novos(w, id) === n && w.debitos.size === d && confere(r), nome) }
  /** Pedir igual três vezes ao mesmo tempo faz um filme novo, e um só. */
  const outro = async (w, id, nome) => { const n = novos(w, id), rs = await Promise.all([w.cria(IDEIA), w.cria(IDEIA), w.cria(IDEIA)]); ok(novos(w, id) === n + 1 && new Set(rs.map((r) => r.d.job_id)).size === 1 && rs[0].d.job_id !== id && rs.every((r) => !r.erro), nome) }
  const bloco = async (nome, fn) => { try { await fn() } catch (e) { ruins.push(`${nome}: ${e?.message}`) } }

  // ═══ (A) um filme por pedido ═══
  for (const [rotulo, args] of [['com a mesma chave', CHAVE], ['sem chave', IDEIA], ['sem chave e sem duração', { idea: IDEIA.idea }]]) {
    await bloco(`A1 ${rotulo}`, async () => {
      const w = mundo(mods)
      const rs = await Promise.all([1, 2, 3, 4, 5].map(() => w.cria(args)))
      ok(so1(w) && new Set(rs.map((r) => r.d.job_id)).size === 1 && rs.every((r) => !r.erro), `(A1) 5 chamadas ao mesmo tempo ${rotulo}: 1 filme, 1 débito, o mesmo job_id em todas`)
      ok(rs.filter((r) => r.d.replayed === true && r.d.reused === true).length === 4 && rs.filter((r) => r.trace.credits !== undefined).length === 1, `(A1b) ${rotulo}: as 4 repetições dizem replayed e não contam crédito`)
      ok(w.jobs().length === 1 && w.jobs()[0].status === 'processing' && w.jobs()[0].credits === rs.find((r) => !r.d.replayed).d.credits_charged && w.jobs()[0].dispatch.http_status === 200 && !w.jobs()[0].dispatch.replay, `(A1c) ${rotulo}: uma linha só, completada com o crédito e o despacho`)
    })
    await bloco(`A2 ${rotulo}`, async () => {
      const w = mundo(mods), p = porta()
      w.respostas.push(async (b) => { w.registro(b.generationId, 'pending'); await p.p; return w.aceita(b) })
      const primeira = w.cria(args)
      while (!w.posts.length) await espera()
      const reserva = structuredClone(w.jobs()[0])
      ok(reserva && reserva.status === 'reserved' && reserva.generation_id === w.posts[0].generationId && reserva.dispatch.replay.generationId === reserva.generation_id && reserva.credits === null, `(A2) ${rotulo}: a linha já está gravada quando a rota é chamada`)
      w.passa(40_000)
      const segunda = await w.cria(args)
      ok(!segunda.erro && segunda.d.job_id === reserva.generation_id && segunda.d.status === 'processing' && segunda.d.stage === 'submitting' && w.posts.length === 1 && /send it again to see why/.test(segunda.d.next_step), `(A2b) ${rotulo}: repetida com a 1ª em andamento: o mesmo job_id na hora, sem outra chamada`)
      p.abre(); const r = await primeira
      ok(so1(w) && !r.erro && r.d.job_id === segunda.d.job_id, `(A2c) ${rotulo}: a 1ª termina normal; no fim, 1 filme`)
      const depois = await w.cria(args)
      ok(so1(w) && depois.d.job_id === r.d.job_id && depois.d.stage === 'generating_scenes' && depois.d.credits_charged === r.d.credits_charged && /nothing charged again/.test(depois.txt), `(A2d) ${rotulo}: repetida depois do sucesso: o mesmo filme, nada cobrado`)
      w.pronto(r.d.job_id)
      const pronta = await w.cria(args)
      ok(so1(w) && pronta.d.status === 'completed' && pronta.d.video_url.endsWith('.mp4') && /make_another: true/.test(pronta.txt), `(A2e) ${rotulo}: com o filme pronto, a repetição traz o link e diz como pedir mais um`)
    })
  }
  await bloco('A3', async () => {
    const w = mundo(mods, { creditos: 10, plano: 'free' })
    const a = await w.cria({ idea: IDEIA.idea }), b = await w.cria({ idea: IDEIA.idea })
    ok(so1(w) && w.perfil.video_credits === 0 && !b.erro && b.d.job_id === a.d.job_id, '(A3) conta de 10 créditos: a repetição devolve o filme mesmo com o saldo já em zero')
  })
  await bloco('A4', async () => {
    const w = mundo(mods, { creditos: 31 })
    const a = await w.cria({ idea: IDEIA.idea }), b = await w.cria({ idea: IDEIA.idea })
    ok(so1(w) && w.posts[0].duration === 35 && b.d.job_id === a.d.job_id, '(A4) sem duração: o saldo mudou depois do 1º filme e a repetição ainda é o mesmo pedido')
    const c = await w.cria({ idea: IDEIA.idea, duration: 35 })
    ok(so1(w) && c.d.job_id === a.d.job_id, '(A4b) repetida com a duração que o Kineo tinha escolhido: o mesmo filme')
    const d = await w.cria({ idea: IDEIA.idea, duration: 15 })
    ok(w.posts.length === 2 && !d.erro && d.d.job_id !== a.d.job_id, '(A4c) outra duração = outro filme')
  })
  await bloco('A5', async () => {
    const w = mundo(mods)
    await w.cria(IDEIA)
    const variacoes = [{ idea: 'Another idea.' }, { language: 'de' }, { aspect: '16:9', duration: 30 }, { duration: 30 }, { engine: 'hollywood' }, { script_mode: 'verbatim' }]
    for (const [i, v] of variacoes.entries()) { w.jobs().forEach((j) => { j.status = 'completed' }); await w.cria({ ...IDEIA, ...v }); ok(w.posts.length === i + 2, `(A5) pedido diferente (${JSON.stringify(v)}) = filme novo`) }
    const o = mundo(mods, { user: OUTRA, tabelas: w.tables })
    await o.cria(IDEIA)
    ok(o.posts.length === 1 && o.jobs().length === 1, '(A5b) o mesmo texto em outra conta = filme da outra conta')
    const z = mundo(mods)
    await z.cria(IDEIA); await z.cria({ ...IDEIA, idea: `  ${IDEIA.idea.replace(/ /g, '\n ')} ` })
    ok(so1(z), '(A5c) só espaço e quebra de linha diferentes = o mesmo pedido')
  })
  for (const [nome, status, corpo, texto] of [
    ['402', 402, { error: 'This engine needs a plan.', reason: 'plan_ai_engine', balance: 0 }, /^This engine needs a plan\. Nothing was charged\. Plans: https:\/\/www\.usekineo\.com\/pricing/],
    ['termo', 400, { error: 'Kineo doesn’t make sexual or explicit videos. Replace “naked” and try again. Nothing was charged.', reason: 'sexual_content_refused', charged: false, retryable: false }, /^Kineo doesn’t make sexual or explicit videos\. Replace “naked” and try again\. Nothing was charged\.$/],
    ['422', 422, { error: 'Your script is too long.', charged: false }, /^Your script is too long\. Nothing was charged\.$/],
    ['422 com estorno confirmado', 422, { error: 'The narration went over 15 seconds. Your credits were returned.', refunded: true, refundConfirmed: true, claimReleased: true }, /Nothing was charged\.$/],
    ['410', 410, { error: 'Engine retired.', charged: false }, /Nothing was charged\.$/], ['429', 429, { error: 'Too many requests.' }, /Nothing was charged\.$/],
  ]) for (const [comChave, args] of [['sem chave', IDEIA], ['com chave', CHAVE]]) await bloco(`A6 ${nome}`, async () => {
    const w = mundo(mods)
    w.respostas.push(() => w.json(status, corpo))
    const r = await w.cria(args)
    ok(r.erro && texto.test(r.txt) && w.jobs().length === 0, `(A6) recusa ${nome} ${comChave}: a mensagem de sempre e a reserva sai`)
    const d = await w.cria(args)
    ok(!d.erro && !d.d.replayed && w.posts.length === 2 && w.debitos.size === 1 && w.posts[1].generationId !== w.posts[0].generationId, `(A6b) recusa ${nome} ${comChave}: o mesmo texto pode ser pedido de novo na hora`)
  })
  for (const [nome, status, corpo] of [['cenas já enviadas', 402, { error: 'Your AI scenes were reserved. Add credits and retry this same generation.', resume_same_generation: true, balance: 0 }], ['estorno sem confirmação', 422, { error: 'We could not confirm your credit balance.', refundConfirmed: false }]]) await bloco(`A7 ${nome}`, async () => {
    const w = mundo(mods)
    w.respostas.push((b) => { w.registro(b.generationId, 'done'); return w.json(status, corpo) })
    const r = await w.cria(IDEIA), d = await w.cria(IDEIA)
    ok(r.erro && !/Nothing was charged/.test(r.txt) && r.d.job_id === w.posts[0].generationId && w.posts.length === 1 && d.d.job_id === r.d.job_id, `(A7) recusa com a cobrança em aberto (${nome}): a linha fica e a repetição não chama a rota`)
    w.passa(3 * MIN); await w.status(r.d.job_id)
    ok(w.posts.length === 2 && w.posts[1].generationId === w.posts[0].generationId, `(A7b) ${nome}: o status reconecta a MESMA geração`)
  })
  // Erro do banco: para, sem chamar a rota.
  for (const [comChave, args] of [['sem chave', IDEIA], ['com chave', CHAVE]]) for (const [onde, op, vezes, grava] of [['na leitura', 'select', 1], ['na gravação', 'insert', 1], ['na gravação que entrou mesmo assim', 'insert', 1, true]]) await bloco(`A8 ${onde}`, async () => {
    const w = mundo(mods)
    if (op === 'select') { w.deps.replay = undefined; w.deps.counts = async () => ({ toolCallsLastHour: 0, createsLastHour: 0, activeJobs: 0 }) }
    w.falha('mcp_studio_jobs', op, { vezes, grava })
    const r = await w.cria(args)
    ok(r.erro && w.posts.length === 0 && w.debitos.size === 0 && /Nothing was charged\. Try again in a minute\.$/.test(r.txt) && r.trace.refused === 'reservation_unavailable', `(A8) banco falha ${onde} da reserva ${comChave}: para, diz que nada foi cobrado, e a rota não é chamada`)
    const d = await w.cria(args)
    ok(!d.erro && so1(w), `(A8b) ${onde} ${comChave}: um minuto depois funciona`)
  })
  await bloco('A8c', async () => {
    const w = mundo(mods)
    w.deps.counts = async () => ({ toolCallsLastHour: 0, createsLastHour: 0, activeJobs: 0 })
    w.falha('mcp_studio_jobs', 'select')
    const r = await w.cria(CHAVE)
    ok(r.erro && w.posts.length === 0 && r.trace.refused === 'reservation_unavailable' && /Nothing was charged/.test(r.txt), '(A8c) o despachante também para quando não consegue ler o pedido repetido')
    const p = porta(), z = mundo(mods)
    z.respostas.push(async (b) => { await p.p; return z.aceita(b) })
    const primeira = z.cria(CHAVE)
    while (!z.posts.length) await espera()
    z.deps.replay = undefined
    z.falha('mcp_studio_jobs', 'select', { vazio: true, quando: (q) => !q.head }); z.falha('mcp_studio_jobs', 'select', { quando: (q) => !q.head })
    const r2 = await z.cria(CHAVE)
    ok(r2.erro && z.posts.length === 1 && r2.trace.refused === 'reservation_unavailable', '(A8d) chave ocupada e a leitura de quem a tem falha: para, sem chamar a rota')
    p.abre(); await primeira
    const y = mundo(mods), a = await y.cria(IDEIA); y.pronto(a.d.job_id); y.passa(11 * MIN)
    y.falha('mcp_studio_jobs', 'update', { quando: (q) => 'idempotency_key' in q.row })
    const r3 = await y.cria(IDEIA)
    ok(r3.erro && y.posts.length === 1 && r3.trace.refused === 'reservation_unavailable' && y.jobs()[0].generation_id === a.d.job_id, '(A8f) não conseguiu soltar a chave antiga: para, sem chamar a rota')
  })
  await bloco('A8e', async () => {
    const w = mundo(mods)
    w.io.mint = async () => { throw new Error('sem sessão') }
    const r = await w.cria(IDEIA)
    ok(r.erro && r.d.reason === 'session_mint_failed' && w.jobs().length === 0 && w.posts.length === 0, '(A8e) sem sessão da pessoa: a reserva sai e nada é chamado')
    const z = mundo(mods), entra = z.io.mint
    z.io.mint = async () => { z.passa(45_000); return entra() }
    const l = await z.cria(IDEIA)
    ok(l.erro && l.d.reason === 'session_mint_failed' && /nothing was charged/.test(l.txt) && z.jobs().length === 0 && z.posts.length === 0, '(A8g) a entrada na conta demorou demais: não envia tarde, e a reserva sai')
    ok(T.STUDIO_SEND_WITHIN_MS + 300_000 < T.STUDIO_RESERVATION_DEAD_MS, '(A8h) um envio no limite acaba antes de a reserva ser dada como morta')
  })
  await bloco('A9', async () => {
    const w = mundo(mods)
    w.falha('mcp_studio_jobs', 'update')
    const r = await w.cria(IDEIA)
    ok(!r.erro && so1(w) && w.jobs()[0].status === 'reserved', '(A9) cobrou e a gravação do job falhou: a resposta segue certa e a reserva continua lá')
    const s = await w.status(r.d.job_id)
    ok(s.d.status === 'processing' && s.d.stage === 'generating_scenes' && s.d.credits_charged === r.d.credits_charged, '(A9b) …o status acha o filme e o crédito pelo registro do site')
    const d = await w.cria(IDEIA)
    ok(so1(w) && d.d.job_id === r.d.job_id, '(A9c) …e a repetição devolve o mesmo filme')
    w.pronto(r.d.job_id); const f = await w.status(r.d.job_id)
    ok(f.d.status === 'completed' && w.jobs()[0].status === 'completed', '(A9d) …que fica pronto normalmente')
  })
  // Em produção, o mesmo pedido é sempre o mesmo filme. Os 10 minutos contam do filme pronto.
  for (const inicio of ['2026-12-25T12:09:59.500Z', '2026-12-25T12:59:59.900Z', '2026-12-25T23:59:59.000Z']) await bloco(`A10 ${inicio}`, async () => {
    const w = mundo(mods, { inicio }), hora = inicio.slice(11, 19), id = (await w.cria(IDEIA)).d.job_id
    w.passa(1000); await mesmo(w, id, `(A10) 1 s depois, atravessando a virada de ${hora}: o mesmo pedido`)
    w.passa(12 * MIN)
    const rs = await Promise.all([w.cria(IDEIA), w.cria(IDEIA), w.cria(IDEIA)])
    ok(so1(w) && rs.every((r) => r.d.job_id === id), `(A10c) ${hora}: passados 12 min com o filme em produção, 3 ao mesmo tempo = o mesmo`)
    w.pronto(id)
    w.passa(9 * MIN + 56_000); await mesmo(w, id, `(A10b) ${hora}: pronto há 9 min 56 s: o mesmo`, (r) => r.d.status === 'completed')
    w.passa(5_000); await outro(w, id, `(A10h) ${hora}: pronto há mais de 10 min: 1 filme novo`)
    ok((await w.status(id)).d.status === 'completed', '(A10d) o filme antigo continua no status')
  })
  await bloco('A10f', async () => {
    // O segundo leu o pedido antigo, mas só vai soltar a chave depois que o primeiro já gravou o filme novo.
    const w = mundo(mods), a = await w.cria(IDEIA); w.pronto(a.d.job_id); w.passa(11 * MIN)
    let soltas = 0
    w.antes(async (table, q) => { if (table === 'mcp_studio_jobs' && q.op === 'update' && 'idempotency_key' in q.row && ++soltas === 2) while (w.jobs().length < 2) await espera() })
    const rs = await Promise.all([w.cria(IDEIA), w.cria(IDEIA)])
    ok(w.posts.length === 2 && w.debitos.size === 2 && rs[0].d.job_id === rs[1].d.job_id && rs[0].d.job_id !== a.d.job_id, '(A10f) quem chega atrasado não solta a chave do filme novo: 1 filme novo')
    // A reserva do primeiro foi recusada e saiu entre a gravação e a leitura do segundo.
    const z = mundo(mods); let tirou = false
    z.respostas.push(() => z.json(422, { error: 'Your script is too long.' }))
    z.antes((table, q) => { if (!tirou && table === 'mcp_studio_jobs' && q.op === 'select' && q.one && z.jobs().length) { tirou = true; z.tables.mcp_studio_jobs.length = 0 } })
    const qs = await Promise.all([z.cria(CHAVE), z.cria(CHAVE)])
    ok(tirou && qs.filter((r) => !r.erro).length === 1 && z.debitos.size === 1 && z.jobs().length === 1, '(A10g) a linha de quem tinha a chave sumiu no meio: o segundo faz o filme dele')
  })
  await bloco('A10e', async () => {
    const w = mundo(mods), a = await w.cria(CHAVE); w.pronto(a.d.job_id)
    for (const h of [3, 72]) { w.passa(h * 60 * MIN); ok((await w.cria(CHAVE)).d.job_id === a.d.job_id && w.posts.length === 1, `(A10e) a chave do cliente vale sempre: ${h} h depois, com o filme pronto, o mesmo`) }
  })
  // Mais um, a pedido da pessoa.
  await bloco('A11', async () => {
    const w = mundo(mods), MAIS = { ...IDEIA, make_another: true }
    const a = await w.cria(IDEIA)
    const rs = await Promise.all([w.cria(MAIS), w.cria(MAIS)])
    ok(w.posts.length === 2 && rs[0].d.job_id === rs[1].d.job_id && rs[0].d.job_id !== a.d.job_id, '(A11) make_another: um filme novo, e a chamada dobrada não vira o terceiro')
    const c = await w.cria(MAIS)
    ok(w.posts.length === 2 && c.d.job_id === rs[0].d.job_id && c.d.replayed, '(A11b) repetido com o 2º em andamento: o mesmo 2º filme')
    w.pronto(rs[0].d.job_id); await w.status(rs[0].d.job_id)
    const d = await w.cria(MAIS)
    ok(w.posts.length === 3 && !d.d.replayed, '(A11c) com o 2º pronto, a pessoa pode pedir mais um')
    ok((await w.cria(IDEIA)).d.replayed && w.posts.length === 3, '(A11d) sem make_another, a repetição continua sem filme novo')
    const z = mundo(mods), k = await z.cria(CHAVE)
    ok((await z.cria({ ...CHAVE, make_another: true })).d.job_id === k.d.job_id && z.posts.length === 1, '(A11e) make_another com a MESMA chave: a chave manda')
    ok(!(await z.cria({ ...CHAVE, make_another: true, idempotency_key: 'pedido-0002' })).d.replayed && z.posts.length === 2, '(A11f) make_another com chave nova: filme novo')
    ok((await z.cria({ ...IDEIA, make_another: 'yes' })).trace.refused === 'invalid_input', '(A11g) make_another só aceita true ou false')
  })
  await bloco('A11h', async () => {
    const w = mundo(mods), MAIS = { ...IDEIA, make_another: true }
    const a = await w.cria(MAIS), b = await w.cria(MAIS)
    ok(so1(w) && b.d.job_id === a.d.job_id && /already being made/.test(b.txt), '(A11h) make_another já na 1ª chamada: repetida igual, ainda é 1 filme')
  })
  // Desfecho incerto: a linha fica, como sempre.
  for (const [nome, resp] of [['sem resposta', () => { throw new Error('socket hang up') }], ['504 da rede', (w) => w.json(504, undefined)], ['503 com registro aberto', (w, b) => { w.registro(b.generationId, 'pending'); w.debita(b.generationId, 10); return w.json(503, { error: 'Scene planning failed.' }) }]]) await bloco(`A12 ${nome}`, async () => {
    const w = mundo(mods)
    w.respostas.push((b) => resp(w, b))
    const r = await w.cria(IDEIA), j = w.jobs()[0]
    ok(r.erro && !!j && r.d.job_id === j.generation_id && j.status === 'processing' && j.credits === 10 && j.dispatch.replay.generationId === j.generation_id && /returned automatically/.test(r.txt), `(A12) ${nome}: o job fica com o corpo, como antes`)
    w.passa(MIN); const d = await w.cria(IDEIA)
    ok(w.posts.length === 1 && d.d.job_id === r.d.job_id && d.d.status === 'processing', `(A12b) ${nome}: a repetição não chama a rota`)
  })
  await bloco('A13', async () => {
    const w = mundo(mods)
    w.respostas.push(() => w.json(503, { error: 'AI generation safety is temporarily unavailable. Nothing was submitted.' }))
    const r = await w.cria(IDEIA), s = await w.status(r.d.job_id)
    ok(s.d.status === 'failed' && /nothing stays charged/.test(s.d.message), '(A13) a própria rota respondeu falha e não há registro: o status diz na hora que nada foi cobrado')
    ok(!(await w.cria(IDEIA)).d.replayed && w.posts.length === 2, '(A13b) sem chave, pedir de novo começa de novo')
    const z = mundo(mods)
    z.respostas.push(() => z.json(503, { error: 'x' }))
    const k = await z.cria(CHAVE), kk = await z.cria(CHAVE)
    ok(z.posts.length === 1 && kk.d.job_id === k.d.job_id && /send a new idempotency_key/.test(kk.txt), '(A13c) com chave, o mesmo job (como antes) e a resposta diz como recomeçar')
    const y = mundo(mods), a = await y.cria(IDEIA)
    y.devolve(a.d.job_id)
    const b = await y.cria(IDEIA)
    ok(y.posts.length === 2 && !b.d.replayed && y.debitos.size === 1 && y.perfil.video_credits === 490, '(A13d) o 1º filme falhou e o crédito voltou: pedir de novo faz o filme, com 1 débito de pé')
  })
  // Processo que morreu com a reserva feita.
  for (const [comChave, args] of [['sem chave', IDEIA], ['com chave', CHAVE]]) await bloco(`A14 ${comChave}`, async () => {
    const w = mundo(mods)
    w.respostas.push(() => new Promise(() => {})) // a rota nunca responde e este processo some
    void w.cria(args)
    while (!w.posts.length) await espera()
    const id = w.jobs()[0].generation_id
    for (const min of [1, 3, 5.5]) {
      w.clock.t = Date.parse(w.jobs()[0].created_at) + min * MIN
      const s = await w.status(id), d = await w.cria(args)
      ok(s.d.status === 'processing' && d.d.job_id === id && w.posts.length === 1, `(A14) reserva sem desfecho ${comChave}, aos ${min} min: em andamento, e a repetição não começa outro`)
    }
    w.clock.t = Date.parse(w.jobs()[0].created_at) + 6 * MIN + 1000
    const s = await w.status(id)
    ok(s.d.status === 'failed' && /nothing is being rendered and nothing stays charged/.test(s.d.message), `(A14b) ${comChave}, aos 6 min e sem registro no site: o status diz que nada ficou cobrado`)
    const rs = await Promise.all([w.cria(args), w.cria(args)])
    ok(w.posts.length === 2 && rs[0].d.job_id === rs[1].d.job_id && rs[0].d.job_id !== id && rs.every((r) => !r.erro) && w.debitos.size === 1, `(A14c) ${comChave}: pedir de novo faz o filme (dois ao mesmo tempo = um)`)
    const z = mundo(mods)
    z.respostas.push((b) => { z.aceita(b); return new Promise(() => {}) }) // o site começou o filme; este processo sumiu
    void z.cria(args)
    while (!z.debitos.size) await espera()
    const g = z.jobs()[0].generation_id
    z.passa(8 * MIN)
    const v = await z.status(g), r = await z.cria(args)
    ok(v.d.status === 'processing' && v.d.stage === 'generating_scenes' && v.d.credits_charged === 10 && r.d.job_id === g && z.posts.length === 1, `(A14d) ${comChave}: o site começou o filme antes de o processo sumir: o status e a repetição acham esse filme`)
  })
  await bloco('A14i', async () => {
    const w = mundo(mods)
    w.respostas.push(() => new Promise(() => {}))
    void w.cria(IDEIA)
    while (!w.posts.length) await espera()
    const id = w.jobs()[0].generation_id
    w.passa(7 * MIN)
    w.falha('events', 'select', { quando: (q) => q.cols === 'metadata' }); const s = await w.status(id)
    w.falha('events', 'select', { quando: (q) => q.cols === 'metadata' }); const d = await w.cria(IDEIA)
    ok(s.d.status === 'processing' && d.d.job_id === id && w.posts.length === 1, '(A14i) sem conseguir ler o registro do site: não diz que falhou nem começa outro')
  })
  // O site abriu o registro e os dois processos sumiram.
  for (const [comChave, args] of [['sem chave', IDEIA], ['com chave', CHAVE]]) await bloco(`A14j ${comChave}`, async () => {
    const some = async (w, comDebito) => {
      w.respostas.push((b) => { w.registro(b.generationId, 'pending'); if (comDebito) w.debita(b.generationId, 10); return new Promise(() => {}) })
      void w.cria(args)
      while (!w.tables.events.length) await espera()
      return w.jobs()[0].generation_id
    }
    const w = mundo(mods), id = await some(w, false), t0 = Date.parse(w.jobs()[0].created_at)
    w.clock.t = t0 + 5.5 * MIN
    ok((await w.status(id)).d.status === 'processing' && (await w.cria(args)).d.job_id === id && w.posts.length === 1, `(A14j) registro aberto e nada cobrado ${comChave}, aos 5,5 min: ainda pode estar vivo`)
    w.clock.t = t0 + 6 * MIN
    const s = await w.status(id), r = await w.cria(args)
    ok(s.d.status === 'failed' && /nothing stays charged/.test(s.d.message) && !r.erro && r.d.job_id !== id && w.debitos.size === 1, `(A14k) ${comChave}, aos 6 min: diz que nada ficou cobrado, e pedir de novo faz o filme`)
    const z = mundo(mods), g = await some(z, true)
    z.passa(7 * MIN)
    const fechando = () => z.respostas.push(() => z.json(409, { error: 'This AI generation is already being submitted.', pending: true }))
    fechando(); const v = await z.status(g); fechando(); const q = await z.cria(args)
    ok(v.d.status === 'processing' && /has not started yet\. If it cannot start, Kineo returns the credits of this attempt automatically/.test(v.d.message) && q.d.job_id === g && z.debitos.size === 1 && z.posts.every((b) => b.generationId === g), `(A14l) ${comChave}, com o crédito tirado: diz a verdade e não faz outro por cima`)
    z.falha('credit_debits', 'select'); fechando()
    ok((await z.status(g)).d.status === 'processing', `(A14m) ${comChave}: sem conseguir ler o débito, não diz que nada foi cobrado`)
    z.estorna(g) // a varredura do site devolve o crédito e deixa o registro aberto
    const f = await z.status(g), n = await z.cria(args)
    ok(f.d.status === 'failed' && /nothing stays charged/.test(f.d.message) && n.d.job_id !== g && z.debitos.size === 1, `(A14n) ${comChave}: o crédito voltou: diz isso, e pedir de novo faz o filme`)
  })
  await bloco('A14e', async () => {
    const w = mundo(mods)
    w.respostas.push((b) => { w.registro(b.generationId, 'pending'); w.debita(b.generationId, 10); return new Promise(() => {}) })
    void w.cria(IDEIA)
    while (!w.tables.events.length) await espera()
    const id = w.jobs()[0].generation_id
    w.passa(3 * MIN); await w.status(id)
    ok(w.posts.length === 1, '(A14e) o status não reenvia enquanto o primeiro envio ainda pode estar vivo')
    w.passa(4 * MIN); await w.status(id)
    ok(w.posts.length === 2 && w.posts[1].generationId === id, '(A14f) …depois, reconecta a mesma geração')
    w.registro(id, 'released', { resolution_reason: 'hold_audit_failed' })
    ok(/no credits are held for it/.test((await w.status(id)).d.message), '(A14g) encerrado sem cobrança: o status não fala em crédito devolvido')
    w.registro(id, 'released', { resolution_reason: 'stale_pending_refunded' })
    ok(/credits were returned/.test((await w.status(id)).d.message), '(A14h) encerrado com estorno: diz que o crédito voltou')
  })
  // Revisão das cenas (PEDIDO-MCP-2610).
  await bloco('A15', async () => {
    const w = mundo(mods)
    w.respostas.push((b) => w.json(422, revisao(b)))
    const r = await w.cria(CHAVE)
    ok(r.erro && /Review the scene descriptions before explicitly starting a new attempt/.test(r.txt) && r.d.job_id, '(A15) revisão com o crédito de volta: a mensagem de sempre')
    const d = await w.cria(CHAVE)
    ok(!d.erro && !d.d.replayed && w.posts.length === 2, '(A15b) …o mesmo texto pode ser pedido de novo na hora')
    ok((await w.status(r.d.job_id)).d.review_required === true, '(A15c) …e o job parado continua explicado no status')
    const z = mundo(mods)
    z.respostas.push((b) => z.json(503, revisao(b, { refunded: false, refundConfirmed: false, claimReleased: false })))
    await z.cria(IDEIA); const e = await z.cria(IDEIA)
    ok(z.posts.length === 1 && e.d.review_required === true && e.d.refund_pending === true, '(A15d) com o estorno pendente, a repetição não começa outro')
    const y = mundo(mods); y.respostas.push((b) => y.json(422, revisao(b, { claimReleased: false })))
    const g = (await y.cria(IDEIA)).d.job_id
    y.passa(MIN); await mesmo(y, g, '(A15e) crédito de volta e tentativa ainda presa: a resposta pede o suporte antes de começar outro', (r) => r.d.claim_released === false)
    y.passa(10 * MIN); await outro(y, g, '(A15f) …e, passados 10 min, o pedido encerrado dá lugar a outro')
  })
  // O filme na fila do site.
  await bloco('A16', async () => {
    const w = mundo(mods)
    w.respostas.push(w.fila)
    const r = await w.cria(IDEIA), id = r.d.job_id
    ok(!r.erro && r.d.status === 'processing' && r.d.stage === 'waiting_in_line' && r.d.credits_charged === 0 && /starts by itself/.test(r.txt) && r.trace.credits === undefined, '(A16) filme na fila: a resposta diz que começa sozinho e que nada foi cobrado')
    ok(w.jobs()[0].dispatch.parked === true && !w.jobs()[0].dispatch.replay && w.jobs()[0].status === 'processing', '(A16b) o job guarda que está na fila')
    for (const min of [2, 90, 20 * 60]) { w.clock.t = Date.parse(w.jobs()[0].created_at) + min * MIN; const s = await w.status(id), d = await w.cria(IDEIA); ok(s.d.status === 'processing' && s.d.stage === 'waiting_in_line' && d.d.job_id === id && w.posts.length === 1, `(A16c) na fila há ${min} min: espera, e pedir de novo não faz outro`) }
    const nova = 'parked-0123456789abcdef01234567'
    w.fecha(id, { outcome: 'resumed', resume_generation_id: nova })
    const antesDoRegistro = await w.status(id)
    ok(antesDoRegistro.d.status === 'processing' && antesDoRegistro.d.stage === 'submitting', '(A16l) retomado agora mesmo: em andamento, sem herdar a recusa que o pôs na fila')
    w.registro(nova, 'settled', { credit_cost: 10 })
    const s = await w.status(id)
    ok(s.d.job_id === id && s.d.status === 'processing' && s.d.stage === 'generating_scenes' && s.d.credits_charged === 10, '(A16d) retomado: o mesmo job_id mostra o filme em produção e o crédito cobrado')
    w.pronto(nova, 'https://x.test/retomado.mp4')
    const f = await w.status(id)
    ok(f.d.status === 'completed' && f.d.video_url === 'https://x.test/retomado.mp4' && w.jobs()[0].status === 'completed' && w.posts.length === 1, '(A16e) …e entrega o filme retomado')
    for (const [outcome, status, texto, prazo] of [['expired', 'failed', /could not start\. Nothing was charged/, 24 * 60 * MIN], ['superseded', 'failed', /newer film.*Nothing was charged/, 40 * MIN], ['failed', 'failed', /Nothing was charged/, 90 * MIN], ['expired_unverified', 'stalled', /could not confirm/, PARKED_HARD_STOP_MS]]) {
      const z = mundo(mods); z.respostas.push(z.fila)
      const q = await z.cria(IDEIA); z.passa(prazo); z.fecha(q.d.job_id, { outcome })
      const t = await z.status(q.d.job_id)
      ok(t.d.status === status && texto.test(t.d.message), `(A16f) fila fechada (${outcome}): ${status}, com a verdade sobre o crédito`)
      const n = await z.cria(IDEIA)
      ok((n.d.job_id !== q.d.job_id) === (status === 'failed') && z.posts.length === (status === 'failed' ? 2 : 1), `(A16f2) (${outcome}): ${status === 'failed' ? 'pedir de novo faz o filme' : 'sem certeza, pedir de novo não faz outro'}`)
    }
    const y = mundo(mods); y.respostas.push(y.fila); y.falha('mcp_studio_jobs', 'update') // a marca não foi gravada
    const q = await y.cria(IDEIA)
    ok((await y.status(q.d.job_id)).d.stage === 'waiting_in_line', '(A16g) mesmo sem a marca no job, o status acha a fila pelo registro do site')
    y.falha('events', 'select', { quando: (c) => c.cols.startsWith('name') }); const semLer = await y.cria(IDEIA)
    ok(semLer.erro && y.posts.length === 1 && /Nothing was charged/.test(semLer.txt), '(A16i) sem conseguir ler a fila: para, sem começar outro')
    const outra = 'parked-76543210fedcba9876543210'
    y.fecha(q.d.job_id, { outcome: 'resumed', resume_generation_id: outra })
    const cedo = await y.status(q.d.job_id)
    ok(cedo.d.status === 'processing' && cedo.d.stage === 'submitting', '(A16j) retomado agora, com o registro ainda por aparecer: em andamento, não falha')
    y.registro(outra, 'pending'); y.passa(8 * MIN); await y.status(q.d.job_id)
    ok(y.posts.length === 1, '(A16k) o filme retomado é do robô da fila: o status não reenvia o pedido original')
    const v = mundo(mods); v.respostas.push(v.fila)
    const p = await v.cria(IDEIA); v.passa(30 * 60 * MIN)
    ok((await v.status(p.d.job_id)).d.status === 'stalled', '(A16h) mais de um dia sem fechamento: não promete mais que começa sozinho')
  })

  // Só o pedido encerrado (pronto, ou sem filme e sem crédito por devolver) dá lugar a outro. O resto é o mesmo filme, até 48 h.
  const HORA = 60 * MIN, NOVA = 'parked-0123456789abcdef01234567'
  await bloco('A17a', async () => {
    const w = mundo(mods); w.respostas.push(w.fila)
    const id = (await w.cria(IDEIA)).d.job_id, t0 = w.pedido()
    w.clock.t = t0 + 90 * MIN; w.fecha(id, { outcome: 'resumed', resume_generation_id: NOVA }); w.registro(NOVA, 'settled', { credit_cost: 10 }); w.debita(NOVA, 10)
    for (const min of [91, 101, 130]) { w.clock.t = t0 + min * MIN; await mesmo(w, id, `(A17a) saiu da fila aos 90 min e está em produção aos ${min}: o mesmo`, (r) => r.d.status === 'processing') }
    w.pronto(NOVA)
    w.passa(5 * MIN); await mesmo(w, id, '(A17a2) pronto há 5 min, depois de 90 na fila: o mesmo', (r) => r.d.status === 'completed')
    w.passa(6 * MIN); await outro(w, id, '(A17a3) pronto há 11 min: 1 filme novo')
  })
  await bloco('A17b', async () => {
    const w = mundo(mods); w.respostas.push(w.fila)
    const id = (await w.cria(IDEIA)).d.job_id, t0 = w.pedido()
    w.clock.t = t0 + PARKED_HARD_STOP_MS; w.fecha(id, { outcome: 'expired_unverified' })
    await mesmo(w, id, '(A17b) a fila fechou sem confirmar a cobrança, em 29 h: não faz outro', (r) => r.d.status === 'stalled')
    w.clock.t = t0 + 47 * HORA; await mesmo(w, id, '(A17b2) caso incerto há 47 h: o mesmo', (r) => r.d.status === 'stalled')
    w.clock.t = t0 + 49 * HORA; await outro(w, id, '(A17b3) caso incerto há 49 h: 1 filme novo')
    ok(T.STUDIO_REPEAT_LIMIT_MS - PARKED_HARD_STOP_MS >= 12 * HORA, '(A17b4) o teto passa com folga do maior prazo do robô da fila')
  })
  await bloco('A17c', async () => {
    const cai = async (w) => { w.respostas.push((b) => { w.registro(b.generationId, 'pending'); w.debita(b.generationId, 10); return new Promise(() => {}) }); void w.cria(IDEIA); while (!w.debitos.size) await espera(); return w.jobs()[0].generation_id }
    const w = mundo(mods), id = await cai(w), t0 = w.pedido()
    for (const min of [11, 45, 75, 5 * 60]) { w.clock.t = t0 + min * MIN; await mesmo(w, id, `(A17c) caiu com o crédito tirado, aos ${min} min: o mesmo`) }
    w.estorna(id); await outro(w, id, '(A17c2) o crédito voltou: 1 filme novo')
    const z = mundo(mods), g = await cai(z); z.clock.t = z.pedido() + 49 * HORA
    await outro(z, g, '(A17c3) o crédito nunca voltou, 49 h depois: 1 filme novo')
  })
  await bloco('A17d', async () => {
    const w = mundo(mods)
    w.respostas.push((b) => { w.registro(b.generationId, 'pending'); w.debita(b.generationId, 10); return w.json(503, revisao(b, { refunded: false, refundConfirmed: false, claimReleased: false })) })
    const id = (await w.cria(IDEIA)).d.job_id, t0 = w.pedido()
    for (const min of [11, 5 * 60]) { w.clock.t = t0 + min * MIN; await mesmo(w, id, `(A17d) em revisão com o estorno pendente, aos ${min} min: o mesmo`, (r) => r.d.refund_pending === true) }
    w.estorna(id); await outro(w, id, '(A17d2) estorno confirmado: 1 filme novo')
  })
  await bloco('A17e', async () => {
    const w = mundo(mods); w.respostas.push(w.fila); w.falha('mcp_studio_jobs', 'update') // a marca não foi gravada
    const id = (await w.cria(IDEIA)).d.job_id, t0 = w.pedido()
    for (const min of [11, 3 * 60]) { w.clock.t = t0 + min * MIN; await mesmo(w, id, `(A17e) na fila sem a marca no job, aos ${min} min: o mesmo`, (r) => r.d.stage === 'waiting_in_line') }
  })
  await bloco('A17f', async () => {
    const w = mundo(mods); w.respostas.push(w.fila)
    const id = (await w.cria(IDEIA)).d.job_id, mais = (await w.cria({ ...IDEIA, make_another: true })).d.job_id
    ok(mais !== id && w.posts.length === 2, '(A17f) mais um filme enquanto o primeiro espera na fila')
    w.pronto(mais)
    w.passa(5 * MIN); ok((await w.cria(IDEIA)).d.job_id === mais && w.posts.length === 2, '(A17f2) pedir igual devolve o que acabou de ficar pronto')
    w.passa(6 * MIN); await mesmo(w, id, '(A17f3) …e, passados 10 min, o primeiro, que ainda vai começar', (r) => r.d.stage === 'waiting_in_line')
  })
  await bloco('A17g', async () => {
    const w = mundo(mods), id = (await w.cria(IDEIA)).d.job_id
    w.falhou(id); w.passa(11 * MIN)
    await mesmo(w, id, '(A17g) o filme falhou e o crédito ainda não voltou: não faz outro por cima', (r) => r.d.status === 'failed' && r.d.refund_pending === true && /still being returned/.test(r.txt))
    w.estorna(id); await outro(w, id, '(A17g2) o crédito voltou: 1 filme novo')
    const z = mundo(mods); z.respostas.push(z.fila)
    const g = (await z.cria(IDEIA)).d.job_id
    z.passa(90 * MIN); z.fecha(g, { outcome: 'resumed', resume_generation_id: NOVA }); z.registro(NOVA, 'settled', { credit_cost: 10 }); z.debita(NOVA, 10); z.falhou(NOVA); z.passa(MIN)
    await mesmo(z, g, '(A17g3) o retomado falhou com o crédito dele ainda fora: não faz outro por cima', (r) => r.d.refund_pending === true)
    z.estorna(NOVA); await outro(z, g, '(A17g4) o crédito do retomado voltou: 1 filme novo')
  })
  await bloco('A17h', async () => {
    const w = mundo(mods), id = (await w.cria(IDEIA)).d.job_id
    w.passa(3 * MIN); w.pronto(id); w.tables.videos[0].created_at = new Date(w.pedido() - 5 * MIN).toISOString()
    w.clock.t = w.pedido() + 6 * MIN; await mesmo(w, id, '(A17h) relógio do vídeo atrasado: vale o que for mais tarde, o pedido ou o filme pronto')
    w.tables.videos[0].created_at = null
    w.clock.t = w.pedido() + 11 * MIN; await mesmo(w, id, '(A17h2) sem a hora do filme pronto: na dúvida, o mesmo')
    w.clock.t = w.pedido() + 49 * HORA; await outro(w, id, '(A17h3) …até o teto')
  })

  // ═══ (B) tetos e medição ═══
  await bloco('B1', async () => {
    const w = mundo(mods), a = await w.cria(IDEIA)
    w.deps.counts = async () => ({ toolCallsLastHour: 9, createsLastHour: M.CREATES_PER_HOUR, activeJobs: M.MAX_ACTIVE_JOBS })
    const b = await w.cria(IDEIA), c = await w.cria({ ...IDEIA, idea: 'Another one.' })
    ok(!b.erro && b.d.job_id === a.d.job_id && b.trace.replayed === true, '(B1) com os tetos cheios, a repetição ainda devolve o filme')
    ok(c.erro && c.trace.refused === 'create_rate' && w.posts.length === 1, '(B1b) …e o pedido novo é recusado')
    w.deps.counts = async () => ({ toolCallsLastHour: M.TOOL_CALLS_PER_HOUR, createsLastHour: 0, activeJobs: 0 })
    ok((await w.cria(IDEIA)).trace.refused === 'tool_rate', '(B1c) o teto de chamadas por hora vale para tudo')
  })
  await bloco('B2', async () => {
    const w = mundo(mods, { creditos: 10, plano: 'free' }) // depois do 1º filme o saldo é zero: só a leitura do pedido repetido responde
    const rs = [await w.pelaRota(IDEIA), await w.pelaRota(IDEIA), await w.pelaRota(IDEIA)]
    const ev = w.tables.events.filter((e) => e.name === T.STUDIO_TOOL_EVENT).map((e) => e.metadata)
    ok(so1(w) && new Set(rs.map((r) => r.d.job_id)).size === 1 && ev.length === 3, '(B2) pela rota de verdade, com o saldo já em zero: 3 chamadas, 1 filme, o mesmo job_id')
    ok(ev[0].charged === true && ev[0].credits === 10 && !('replayed' in ev[0]) && ev.slice(1).every((e) => e.charged === false && e.credits === null && e.replayed === true), '(B2b) a medição marca replayed e não conta cobrança')
    const n = await T.studioCounts(w.ctx)
    ok(n.createsLastHour === 1 && n.activeJobs === 1 && n.toolCallsLastHour === 3, '(B2c) o teto por hora conta 1 filme')
  })
  await bloco('B3', async () => {
    const w = mundo(mods), p = porta()
    w.respostas.push(async (b) => { await p.p; return w.aceita(b) })
    const a = w.cria(IDEIA)
    while (!w.posts.length) await espera()
    ok((await T.studioCounts(w.ctx)).activeJobs === 1, '(B3) o pedido em envio já conta como filme em andamento')
    p.abre(); await a
  })

  await bloco('B4', async () => {
    const w = mundo(mods), nunca = () => new Promise(() => {})
    w.respostas.push(nunca, nunca)
    void w.cria({ ...IDEIA, idea: 'First idea.' }); void w.cria({ ...IDEIA, idea: 'Second idea.' })
    while (w.posts.length < 2) await espera()
    w.passa(3 * MIN)
    ok((await w.cria(IDEIA)).trace.refused === 'too_many_active', '(B4) dois envios em andamento enchem o teto de simultâneos')
    w.passa(3 * MIN)
    ok(!(await w.cria(IDEIA)).erro && w.posts.length === 3, '(B4b) aos 6 min os dois envios que morreram já não ocupam vaga')
  })

  // ═══ (C) a duração e o saldo ═══
  await bloco('C1', async () => {
    ok(TRIAL_CREDIT_CAP === 10 && ['US', 'GB', 'DE', 'CA'].every((c) => filmeGratisPermitido(c)) && !filmeGratisPermitido('IN') && !filmeGratisPermitido('PK'), '(C1) a política real: país atendido ganha 10 créditos; os outros, nenhum')
    const w = mundo(mods, { creditos: TRIAL_CREDIT_CAP, plano: 'free' })
    const r = await w.cria({ idea: IDEIA.idea })
    ok(!r.erro && w.posts[0].duration === 15 && r.d.credits_charged === 10 && r.d.duration_seconds === 15 && /Kineo chose 15 seconds/.test(r.txt), '(C1b) conta nova de país atendido, sem dizer a duração: sai o filme de 15 s por 10 créditos')
    const z = mundo(mods, { creditos: 0, plano: 'free' }), s = await z.cria({ idea: IDEIA.idea })
    ok(s.erro && z.posts.length === 0 && /no credits right now.*costs 10 credits\. Nothing was charged\. No film length fits this balance\. Plans with more credits: \S+$/.test(s.txt), '(C1c) conta nova de fora (0 crédito): diz a verdade, com os planos por último')
  })
  await bloco('C2', async () => {
    for (const [creditos, plano, args, seg] of [[21, 'pro', {}, 35], [20, 'pro', {}, 30], [17, 'pro', {}, 15], [500, 'pro', {}, 35], [25, 'free', {}, 15], [25, 'creator_trial', {}, 15], [500, 'pro', { engine: 'hollywood' }, 30], [50, 'pro', { engine: 'hollywood' }, 15], [18, 'pro', { aspect: '16:9' }, 30]]) {
      const w = mundo(mods, { creditos, plano }); await w.cria({ idea: IDEIA.idea, ...args })
      ok(w.posts[0]?.duration === seg, `(C2) sem duração, ${creditos} créditos, plano ${plano}, ${JSON.stringify(args)}: ${seg} s (${w.posts[0]?.duration})`)
    }
    const w = mundo(mods); await w.cria({ ...IDEIA, duration: 60 })
    ok(w.posts[0].duration === 60, '(C2b) duração pedida e com saldo: é a que vale')
  })
  await bloco('C3', async () => {
    const pede = async (creditos, plano, args) => { const w = mundo(mods, { creditos, plano }); const r = await w.cria({ idea: IDEIA.idea, ...args }); ok(r.erro && w.posts.length === 0 && r.trace.refused === 'no_balance' && r.txt.endsWith(w.deps.plansUrl) && /Nothing was charged\./.test(r.txt), `(C3) ${creditos} créditos, ${JSON.stringify(args)}: recusa sem cobrar, planos por último`); return r }
    const a = await pede(10, 'free', { duration: 35 })
    ok(/^This 35-second film costs 21 credits and the account has 10\. Nothing was charged\. The longest film this balance covers is 15 seconds for 10 credits \(send duration 15\)\. Plans/.test(a.txt) && a.d.credits_needed === 21 && a.d.longest_that_fits.duration === 15, '(C3b) quanto custa, quanto tem, nada cobrado e o maior que cabe')
    ok(/15 seconds for 10 credits/.test((await pede(20, 'free', { duration: 60 })).txt), '(C3c) sem plano pago ativo, só oferece o que o site faz para a conta (15 s)')
    ok(/30 seconds for 18 credits/.test((await pede(20, 'pro', { duration: 60 })).txt), '(C3d) com plano pago, o maior que cabe é 30 s')
    ok(/No film length fits this balance\./.test((await pede(4, 'free', {})).txt), '(C3e) nada cabe: diz isso')
    ok(/send duration 15, engine seedance\)/.test((await pede(10, 'free', { engine: 'hollywood' })).txt), '(C3f) no motor caro nada cabe: aponta o filme que cabe')
    ok(/send duration 15, aspect 9:16\)/.test((await pede(10, 'free', { aspect: '16:9' })).txt), '(C3g) na horizontal nada cabe: aponta o de 9:16')
  })

  // ═══ (D) o texto das ferramentas ═══
  await bloco('D', async () => {
    const t = Object.fromEntries(M.buildStudioTools({ pausedEngines: UNAVAILABLE_ENGINE_KEYS }).map((x) => [x.name, x])), cria = t.kineo_create_video
    ok(cria.annotations.destructiveHint === true && cria.annotations.idempotentHint === true && cria.annotations.readOnlyHint === false, '(D1) criar filme: gasta crédito e não repete')
    ok(['kineo_account', 'kineo_video_status', 'kineo_list_videos'].every((n) => t[n].annotations.readOnlyHint === true && t[n].annotations.destructiveHint === false), '(D2) as outras três continuam só leitura')
    const dur = cria.inputSchema.properties.duration, aceitas = [...new Set(M.engineCatalog(UNAVAILABLE_ENGINE_KEYS).flatMap((c) => c.durations.map((d) => d.seconds)))].sort((a, b) => a - b)
    ok(JSON.stringify(dur.enum) === JSON.stringify(aceitas) && !dur.enum.includes(90) && !('default' in dur) && !/90/.test(dur.description), '(D3) só oferece duração que algum motor aceita, sem padrão que o cliente preencha sozinho')
    ok(cria.inputSchema.properties.make_another?.type === 'boolean' && /make_another/.test(cria.description) && /idempotency_key/.test(cria.description) && /plans page/.test(cria.description) && /longest film up to 35s/.test(cria.description), '(D4) a descrição explica a repetição, o make_another e a duração em branco')
    ok(/While the film of a request is being made, and up to 10 minutes after it is ready, the same request returns the same job_id and is not charged again/.test(cria.description) && /ended without a film can be sent again once its credits are back/.test(cria.description), '(D10) a descrição diz até quando o mesmo pedido é o mesmo filme')
    const textos = `${JSON.stringify(Object.values(t))} ${M.STUDIO_INSTRUCTIONS}`, prazo = /\b(under|in|within)\s+(about\s+)?(one|two|three|four|five|ten|\d+)(\s+to\s+\d+)?\s+minutes?\b/i
    ok(!/\bfree\b/i.test(textos), '(D7) nenhum texto de ferramenta diz "free"')
    ok(!prazo.test(textos), '(D8) nenhum texto de ferramenta promete prazo fixo')
    const w = mundo(mods), r = await w.cria(IDEIA)
    ok(!/\d+ minutes?/.test(r.d.next_step) && !prazo.test(r.txt), '(D9) a resposta de criar também não promete prazo')
    const c = await T.studioAccount(mundo(mods).ctx, UNAVAILABLE_ENGINE_KEYS)
    ok(!('email' in c.data) && !JSON.stringify(c.data).includes('@'), '(D5) kineo_account não devolve o e-mail da pessoa')
    ok(/film costs 10 credits\.$/.test(c.data.note) && !/cheapest/.test(c.data.note), '(D6) a nota diz o custo')
  })
  return { ruins, bons }
}

// ─── roda ───
const silencio = (fn) => { const e = console.error; console.error = () => {}; return fn().finally(() => { console.error = e }) }
const comPrazo = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r({ ruins: ['parou no meio'], bons: [] }), 20_000).unref())])
const real = await silencio(async () => bateria(await modulos()))
for (const n of real.bons) console.log(`  ok  ${n}`)
for (const n of real.ruins) console.log(`  FALHA ${n}`)

// (M) cada proteção tirada de uma vez: a bateria tem de ficar vermelha.
const MUTANTES = [
  ['a reserva não é gravada', TOOLS, `    if (!error) return null
    if (error.code`, `    return null
    if (error.code`],
  ['chave ocupada segue em frente', TOOLS, "    if (!error) return null\n    if (error.code", "    if (!error || error.code === '23505') return null\n    if (error.code"],
  ['erro na leitura vira "não achei" (chave)', TOOLS, "return error ? { ok: false } : { ok: true, job: (data as JobRow | null) ?? null }", 'return { ok: true, job: (data as JobRow | null) ?? null }'],
  ['erro na leitura vira "não achei" (sem chave)', TOOLS, "console.error('[mcp-studio] job lookup failed:', error.message); return { ok: false } }\n  return { ok: true, jobs: ((data", "return { ok: true, jobs: [] } }\n  return { ok: true, jobs: ((data"],
  ['erro na gravação segue em frente', TOOLS, "      await releaseRequest(ctx, generationId) // a linha pode ter entrado apesar do erro, e esta geração nunca foi enviada\n      return reservationUnavailable()\n    }\n    const holder", '      return null\n    }\n    const holder'],
  ['sem chave do cliente, sem trava', TOOLS, "return input.idempotencyKey ?? `${requestFingerprint(userId, input)}${input.autoDuration ? 'auto' : input.duration}`", "return input.idempotencyKey ?? `${requestFingerprint(userId, input)}${randomUUID()}`"],
  ['a chave leva a hora cheia', TOOLS, "      idempotency_key: key,\n", "      idempotency_key: input.idempotencyKey ? key : `${key}/${Math.floor(io.now() / 600000)}`,\n"],
  ['a impressão esquece a língua', TOOLS, 'input.scriptMode, input.engine, input.language, input.aspect]', 'input.scriptMode, input.engine, input.aspect]'],
  ['a impressão esquece o motor', TOOLS, 'input.scriptMode, input.engine, input.language, input.aspect]', 'input.scriptMode, input.language, input.aspect]'],
  ['a impressão esquece o modo do roteiro', TOOLS, 'text, input.scriptMode, input.engine', 'text, input.engine'],
  ['a impressão esquece o texto', TOOLS, 'input.format, text, input.scriptMode', 'input.format, input.scriptMode'],
  ['a repetição esquece a duração', TOOLS, '.filter((j) => input.autoDuration || j.duration === input.duration)', ''],
  ['a chave em branco usa a duração do saldo', TOOLS, "${input.autoDuration ? 'auto' : input.duration}`", '${input.duration}`', [[TOOLS, '(j) => input.autoDuration || j.duration === input.duration', '(j) => j.duration === input.duration']]],
  // a regra do pedido encerrado, uma parte por vez
  ['o prazo é visto antes do estado', TOOLS, '  const current = await studioVideoStatus(ctx, job.generation_id, io) // antes', '  if (!input.idempotencyKey && io.now() - Date.parse(job.created_at) >= STUDIO_REPEAT_WINDOW_MS) return null\n  const current = await studioVideoStatus(ctx, job.generation_id, io) // antes'],
  ['em aberto também vence em 10 min', TOOLS, ': over ? askedMs : Number.NaN', ': askedMs'],
  ['sem desfecho conhecido conta como encerrado', TOOLS, "const over = (status === 'failed' || status === 'refunded')", "const over = (status === 'failed' || status === 'refunded' || status === 'stalled')"],
  ['estorno pendente conta como encerrado', TOOLS, "status === 'refunded') && !refundPending", "status === 'refunded')"],
  ['o prazo do filme pronto conta do pedido', TOOLS, "Math.max(askedMs, Date.parse(String(current.data.completed_at)))", 'askedMs'],
  ['o prazo do filme pronto esquece o pedido', TOOLS, "Math.max(askedMs, Date.parse(String(current.data.completed_at)))", 'Date.parse(String(current.data.completed_at))'],
  ['o filme pronto nunca vence', TOOLS, "Math.max(askedMs, Date.parse(String(current.data.completed_at)))", 'Number.NaN'],
  ['sem a hora do filme pronto, vence', TOOLS, "Math.max(askedMs, Date.parse(String(current.data.completed_at)))", 'Math.max(askedMs, Date.parse(String(current.data.completed_at)) || 0)'],
  ['o caso incerto não tem teto', TOOLS, ' || io.now() - askedMs >= STUDIO_REPEAT_LIMIT_MS', ''],
  ['o teto fica abaixo do prazo do robô', TOOLS, 'STUDIO_REPEAT_LIMIT_MS = 48 * 60', 'STUDIO_REPEAT_LIMIT_MS = 24 * 60'],
  ['só olha o pedido igual mais novo', TOOLS, '{ ascending: false }).limit(20)', '{ ascending: false }).limit(1)'],
  ['mais um filme apaga o rastro do primeiro', TOOLS, 'const freed = input.idempotencyKey || input.makeAnother ?', 'const freed = input.idempotencyKey ?'],
  ['filme que falhou não olha o crédito', TOOLS, 'const refundPending = !(await nothingDebited(ctx, filmGeneration))', 'const refundPending = false'],
  ['filme retomado que falhou olha o crédito errado', TOOLS, 'nothingDebited(ctx, filmGeneration)', 'nothingDebited(ctx, job.generation_id)'],
  ['os prazos valem para a chave do cliente', TOOLS, '  if (noClientKey) {\n    // O prazo', '  if (true) {\n    // O prazo'],
  ['make_another é ignorado', TOOLS, "if (noClientKey && input.makeAnother && !(dispatch.make_another === true && status === 'processing')) return null", ''],
  ['make_another repetido faz outro', TOOLS, "&& !(dispatch.make_another === true && status === 'processing')) return null", ') return null'],
  ['a marca de mais um não é gravada', TOOLS, '...(input.makeAnother ? { make_another: true } : {})', ''],
  ['a chave é solta sem conferir de quem é', TOOLS, ".eq('idempotency_key', key).eq('generation_id', holder.job.generation_id)", ".eq('idempotency_key', key)"],
  ['não soltou a chave e segue em frente', TOOLS, "console.error('[mcp-studio] job key release failed:', freeErr.message); return reservationUnavailable() }", '}'],
  ['a chave ocupada que sumiu trava', TOOLS, '    if (!holder.job) continue\n', '    if (!holder.job) return reservationUnavailable()\n'],
  ['a linha que entrou com erro fica', TOOLS, '      await releaseRequest(ctx, generationId) // a linha pode ter entrado apesar do erro, e esta geração nunca foi enviada\n', ''],
  ['registro ilegível vale como "não há registro"', TOOLS, 'if (!claim.error && ((!claimStatus', 'if (((!claimStatus'],
  ['fila ilegível vale como "não está na fila"', TOOLS, "    if (!queue.ok) return { ok: false, error: 'Kineo could not read this job right now. Try again in a minute.' }\n    if (queue.waiting", "    if (!queue.ok) { await finish('refunded'); return { ok: true, data: { ...base, status: 'refunded' } } }\n    if (queue.waiting"],
  ['o prazo do filme retomado conta da fila', TOOLS, '      if (Number.isFinite(queue.closedMs)) waitMs = Math.max(0, io.now() - queue.closedMs)\n', ''],
  ['o retomado herda a falha da fila', TOOLS, 'const routeFailed = !resumed && ', 'const routeFailed = '],
  ['o status reenvia o pedido que está com o robô', TOOLS, 'const replay = resumed ? null : dispatch.replay', 'const replay = dispatch.replay'],
  ['a recusa não solta a reserva', TOOLS, '  if (!res.ok) await releaseRequest(ctx, generationId)\n', ''],
  ['sem sessão, a reserva fica', TOOLS, "    await releaseRequest(ctx, generationId)\n    return { ok: false, error: 'Kineo could not sign in", "    return { ok: false, error: 'Kineo could not sign in"],
  ['o envio sai a qualquer hora', TOOLS, '!minted.ok || io.now() - startedAt > STUDIO_SEND_WITHIN_MS', '!minted.ok'],
  ['cobrança em aberto solta a reserva', TOOLS, "if (!res.ok && (data.resume_same_generation === true || data.charged === true || data.refundConfirmed === false)) {", 'if (false) {'],
  ['desfecho incerto solta a reserva', TOOLS, "    await complete('processing', estimate, { outcome: reason", "    await releaseRequest(ctx, generationId); await complete('processing', estimate, { outcome: reason"],
  ['reserva sem desfecho trava a chave para sempre', TOOLS, '(noClientKey || unanswered)) return null', 'noClientKey) return null'],
  ['reserva sem desfecho recomeça cedo', TOOLS, 'export const STUDIO_RESERVATION_DEAD_MS = 6 * 60 * 1000', 'export const STUDIO_RESERVATION_DEAD_MS = 60 * 1000'],
  ['o status reenvia com o primeiro envio vivo', TOOLS, '(unanswered ? STUDIO_RESERVATION_DEAD_MS : STUDIO_STATUS_REPLAY_AFTER_MS)', 'STUDIO_STATUS_REPLAY_AFTER_MS'],
  ['falha da rede vale como falha da rota', TOOLS, "route_answer: res?.ok === true || typeof data.error === 'string'", 'route_answer: true'],
  ['a falha da rota não é definitiva', TOOLS, '(!claimStatus && (routeFailed || nothingAlive))', '(!claimStatus && nothingAlive)'],
  ['registro aberto sem cobrança trava o pedido', TOOLS, '(leftOpen && (await nothingDebited(ctx, job.generation_id)))', 'false'],
  ['com o crédito tirado, diz que nada foi cobrado', TOOLS, '(leftOpen && (await nothingDebited(ctx, job.generation_id)))', 'leftOpen'],
  ['débito ilegível vale como "não há débito"', TOOLS, "return !error && (!data || typeof data.refunded_at === 'string')", "return !data || typeof data.refunded_at === 'string'"],
  ['parado, o status diz que está renderizando', TOOLS, "const message = leftOpen ? 'This film", "const message = false ? 'This film"],
  ['o envio morto ocupa vaga', TOOLS, 'j.status !== RESERVED || Date.now() - Date.parse(j.created_at) < STUDIO_RESERVATION_DEAD_MS', 'true'],
  ['o crédito do registro não aparece', TOOLS, "if (base.credits_charged === null && claimMeta.status === 'settled'", 'if (false'],
  ['encerrado sem cobrança diz que devolveu', TOOLS, "!why || why.endsWith('_refunded')", 'true'],
  ['a revisão prende o pedido', TOOLS, 'review.refundConfirmed && review.claimReleased)\n', 'false)\n'],
  ['a revisão que pede o suporte recomeça', TOOLS, 'if (over && current.data.review_required !== true && ', 'if (over && '],
  ['a fila não é marcada no job', TOOLS, "{ outcome: 'parked', parked: true, ", "{ outcome: 'parked', "],
  ['a fila vira erro', TOOLS, 'if (res && data.parked === true) {', 'if (false) {'],
  ['o status não olha a fila', TOOLS, "if (dispatch.parked === true || claimMeta.status === 'released') {", 'if (false) {'],
  ['o status só acredita na marca do job', TOOLS, "if (dispatch.parked === true || claimMeta.status === 'released') {", 'if (dispatch.parked === true) {'],
  ['o filme retomado não é seguido', TOOLS, '    if (queue.resumedAs) {', '    if (false) {'],
  ['a fila promete para sempre', TOOLS, '(elapsedMs === null || elapsedMs < PARKED_TTL_MS + 60 * 60 * 1000)', 'true'],
  ['o envio não conta como ativo', TOOLS, "['processing', RESERVED]", "['processing']"],
  ['a repetição vem depois dos tetos', MCP, "if (limit && !limit.ok && limit.reason === 'tool_rate')", 'if (limit && !limit.ok)'],
  ['a repetição conta como filme', MCP, "if (known) return { ok: true, replayed: true, result:", 'if (known) return { ok: true, credits: 10, result:'],
  ['a disputa perdida conta como filme', MCP, '  if (r.data.replayed === true) return { ok: true, replayed: true, result: toolText(r.data, false, r.summary) }\n', ''],
  ['a fila conta como cobrança', MCP, "  if (r.data.parked === true) return { ok: true, result: toolText(r.data, false, r.summary) } // na fila: nada cobrado ainda\n", ''],
  ['a rota não liga a repetição', ROUTE, '    replay: (input) => studioRepeatedRequest(ctx, input), // KINEO-CONECTOR-TRAVA-2512\n', ''],
  ['a repetição não se identifica', TOOLS, '...current.data, reused: true, replayed: true,', '...current.data, reused: true,'],
  ['a medição não marca a repetição', ROUTE, '...(trace.replayed ? { replayed: true } : {}), ', ''],
  ['sem duração, sempre 35 s', MCP, '    input.duration = best?.duration ??', '    void best; input.duration = input.duration ??'],
  ['oferece o que a conta não faz', MCP, "(d === 15 ? aspect === '9:16' : payingPlan !== false)", "(d === 15 ? aspect === '9:16' : true)"],
  ['oferece 15 s na horizontal', MCP, "(d === 15 ? aspect === '9:16' : payingPlan !== false)", '(d === 15 || payingPlan !== false)'],
  ['a régua do plano não é lida', TOOLS, 'return { credits, plan, canRender: true, payingPlan, regra }', 'return { credits, plan, canRender: true, regra }'],
  ['a recusa não diz o que cabe', MCP, "Nothing was charged. ${fits} Plans", 'Nothing was charged. Plans'],
  ['criar filme diz que não gasta', MCP, "destructiveHint: true, idempotentHint: true, openWorldHint: true }", "destructiveHint: false, idempotentHint: true, openWorldHint: true }"],
  ['oferece 90 s', MCP, "duration: { type: 'integer', enum: lengths,", "duration: { type: 'integer', enum: [...STUDIO_DURATIONS],"],
  ['a descrição não diz até quando', MCP, 'up to ${REPEAT_WINDOW_MINUTES} minutes after it is ready', 'for a while'],
  ['promete prazo ao criar', MCP, 'The call returns a job_id; the film', 'The call returns a job_id in under two minutes; the film'],
  ['promete prazo no status', MCP, 'how long a film takes depends on the engine and the length.', 'most films finish within 3 to 15 minutes.'],
  ['promete prazo na resposta', TOOLS, 'about once a minute until it is completed.', 'about once a minute; it takes ${minutes} minutes.'],
  ['diz "free"', MCP, "'Read-only; call it before kineo_create_video", "'Free and read-only; call it before kineo_create_video"],
  ['o e-mail volta', TOOLS, '  const data = {\n    plan:', '  const data = {\n    email: ctx.email,\n    plan:'],
]
const vivos = []
for (const [i, [nome, arquivo, de, para, mais = []]] of MUTANTES.entries()) {
  const fontes = {}
  for (const [rel, a, b] of [[arquivo, de, para], ...mais]) {
    const src = fontes[rel] ?? lf(rel)
    if (src.split(a).length !== 2) { vivos.push(`${nome}: trecho não achado uma vez em ${rel}`); break }
    fontes[rel] = src.replace(a, () => b)
  }
  mutantes.set(String(i + 1), fontes)
  const r = await silencio(() => comPrazo(modulos(String(i + 1)).then(bateria).catch((e) => ({ ruins: [`não carregou: ${e?.message}`], bons: [] }))))
  if (process.argv.includes('--mutantes')) console.log(`  ${r.ruins.length ? 'morto' : 'VIVO '} (${i + 1}) ${nome}: ${r.ruins[0]?.slice(0, 140) ?? ''}`)
  if (!r.ruins.length || r.ruins[0].startsWith('não carregou')) vivos.push(`${nome}${r.ruins.length ? ` (${r.ruins[0]})` : ''}`)
}
for (const v of vivos) console.log(`  FALHA (M) o mutante sobreviveu: ${v}`)
console.log(`\n${real.bons.length} verificações ok, ${real.ruins.length} falhas; ${MUTANTES.length - vivos.length} de ${MUTANTES.length} mutantes pegos; nenhuma chamada de rede`)
process.exit(real.ruins.length || vivos.length ? 1 : 0)
