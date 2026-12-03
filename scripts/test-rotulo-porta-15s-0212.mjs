// KINEO-ROTULO-PORTA-15S-0212 [CEO 02/12: selo honesto com a porta do filme padrão de 15 s em 'public'] — guardião OFFLINE do rótulo do motor no conector
// Kineo Studio (lib/mcp/studioMcp.ts e studioTools.ts). EXECUTA as ferramentas reais com dublês (banco em memória, rota do site falsa, sessão falsa) nos 3
// estados da chave FILME_15S_SEM_H3_0212 (off, internal, public), trocada só na fonte carregada:
//   (O) a oferta do kineo_account: com 'public' diz a ordem real (Gemini → Kling 4 → H3 Turbo); com 'off'/'internal', o texto de antes, byte a byte;
//   (R) o "render iniciado" (engine_label e summary) do kineo_create_video: idem, só no 15 s, 9:16, 'seedance', formato film;
//   (P) o filme PRONTO (kineo_video_status e kineo_list_videos): o motor que fez o filme (videos.engine_used), igual nos 3 estados; sem engine_used, a regra
//       de antes (data de corte); leitura com engine_used que falha volta às colunas de antes;
//   (N) nada muda em 16:9, 35/60/90 s, outros motores e formatos, no valor do parâmetro, nos créditos e no contrato congelado do app do ChatGPT.
// Nomes de motor vêm de lib/engineLabel (nada digitado). Mutantes no fim.
import { createRequire } from 'node:module'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PORTA = 'lib/cinematic/filme15sSemH30212.ts', MCP = 'lib/mcp/studioMcp.ts', TOOLS = 'lib/mcp/studioTools.ts', HAND = 'lib/gptHandoff.ts'
const LINHA = "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public'"
const comChave = (modo, over = {}) => { const src = over[PORTA] ?? lf(PORTA); if (src.split(LINHA).length !== 2) throw new Error('chave não achada'); return { ...over, [PORTA]: src.replace(LINHA, `export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = '${modo}'`) } }
const USER = '11111111-1111-4111-8111-111111111111'

function mundo(opts = {}) {
  const tables = { profiles: [{ id: USER, video_credits: 100, plan: 'creator', has_paid: true, email: 'teste01@shortsforgeai.com' }], mcp_studio_jobs: [], events: [], videos: [], credit_debits: [] }
  const get = (row, col) => row[col] === undefined ? null : row[col]
  function from(table) {
    const st = { filters: [], op: 'select', single: false, head: false, cols: null, lim: null }
    const run = () => {
      const rows = (tables[table] ??= [])
      if (st.op === 'insert') { rows.push({ id: 'row-' + rows.length, created_at: opts.agora ?? '2026-12-03T03:00:00Z', ...st.row }); return { data: null, error: null } }
      if (st.op === 'update') { rows.filter((r) => st.filters.every(([c, v]) => String(get(r, c)) === String(v))).forEach((r) => Object.assign(r, st.patch)); return { data: null, error: null } }
      if (table === 'videos' && opts.semColunaMotor && String(st.cols).includes('engine_used')) return { data: null, error: { message: 'column videos.engine_used does not exist' } }
      let out = rows.filter((r) => st.filters.every(([c, v]) => String(get(r, c)) === String(v)))
      if (st.lim) out = out.slice(0, st.lim)
      if (table === 'videos' && st.cols) { const cs = String(st.cols).split(',').map((c) => c.trim()); out = out.map((r) => Object.fromEntries(cs.map((c) => [c, get(r, c)]))) } // a leitura só devolve as colunas pedidas
      if (st.head) return { count: out.length, error: null }
      if (st.single) return { data: out[0] ?? null, error: null }
      return { data: out, error: null }
    }
    const api = {
      select(c, o) { st.cols = c; if (o?.head) st.head = true; return api },
      eq(c, v) { if (!c.includes('->>')) st.filters.push([c, v]); return api },
      in() { return api }, is() { return api }, gte() { return api }, like() { return api },
      order() { return api }, limit(n) { st.lim = n; return api },
      maybeSingle() { st.single = true; return api }, single() { st.single = true; return api },
      insert(row) { st.op = 'insert'; st.row = row; return api }, update(p) { st.op = 'update'; st.patch = p; return api },
      then(res, rej) { return Promise.resolve(run()).then(res, rej) },
    }
    return api
  }
  const io = {
    mint: async () => ({ ok: true, session: { cookie: 'x', accessToken: 'a', dispose: async () => {} } }),
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ cost: 10, falRequestIds: ['a'], quality: 'cinematic_ai' }) }),
    sleep: async () => {}, now: () => Date.parse('2026-12-03T03:00:00Z'),
  }
  const ctx = { db: { from }, userId: USER, email: 'teste01@shortsforgeai.com', origin: 'http://internal', publicOrigin: 'https://www.usekineo.com' }
  return { tables, io, ctx }
}
const pedido = (o = {}) => ({ format: 'film', prompt: 'A lighthouse keeper finds a bottle.', scriptMode: 'ai', engine: 'seedance', duration: 15, language: 'en', aspect: '9:16', idempotencyKey: null, title: null, ...o })

async function bateria(over = {}) {
  const p = []
  const ok = (c, n) => { if (!c) p.push(n) }
  const stubs = {
    '@supabase/supabase-js': { createClient: () => ({}) }, 'server-only': {},
    '@/lib/serverEvents': { writeServerEvent: async () => true },
    '@/lib/mcp/studioSession': { mintUserSession: async () => ({ ok: false, error: 'stub' }) },
    '@/lib/plan': { fetchUserPlan: async () => ({ tier: 'creator' }) },
  }
  const carrega = (modo) => { const r = loader(stubs, modo ? comChave(modo, over) : over); return { S: r('lib/mcp/studioMcp'), T: r('lib/mcp/studioTools'), H: r('lib/gptHandoff'), E: r('lib/engineLabel'), M: r('lib/cinematic/filme15sSemH30212') } }
  let base
  try { base = carrega(null) } catch (e) { return ['carregar: ' + e.message] }
  const { E, H } = base
  const ordem = `${E.engineLabelFor(null, 'omni')} (falls back to ${E.engineLabelFor(null, 'kling4')}, then ${E.engineLabelFor(null, 'h3_max_turbo')})`
  const hoje = H.ENGINE_LABELS.seedance
  ok(base.M.FILME_15S_SEM_H3_0212 === 'public', '(0) a chave real é public')
  ok(E.engineLabelFor(null, 'omni') === 'Gemini Omni Flash 1.2' && E.engineLabelFor(null, 'kling4') === 'Kling 4.0' && E.engineLabelFor(null, 'h3_max_turbo') === 'MiniMax H3 Turbo', '(0b) os nomes vêm de lib/engineLabel')
  ok(base.S.rotuloDaPorta15s0212() === ordem, '(0c) a ordem da porta: Gemini, depois Kling 4, depois H3 Turbo')

  for (const modo of ['off', 'internal', 'public']) {
    let X
    try { X = carrega(modo) } catch (e) { p.push(`carregar ${modo}: ${e.message}`); continue }
    const { S, T } = X
    const esperado = modo === 'public' ? ordem : hoje
    // (O) a oferta
    const w0 = mundo()
    const conta = await T.studioAccount(w0.ctx, [])
    ok(conta.ok && conta.data.note === `Credits are per film: the engine and the length decide the price. A 15-second ${esperado} film is the cheapest way to try.`, `(O ${modo}) a oferta: ${conta.data?.note}`)
    if (modo !== 'public') ok(conta.data?.note === `Credits are per film: the engine and the length decide the price. A 15-second ${S.studioEngineLabel('seedance')} film is the cheapest way to try.`, `(O ${modo}) a oferta é a de antes, byte a byte`)
    // (R) o render iniciado
    const w1 = mundo()
    const r = await T.studioCreateVideo(w1.ctx, pedido(), 10, w1.io)
    ok(r.ok && r.data.engine_label === esperado && r.summary.startsWith(`Render started (${esperado}, 15s, 10 credits).`), `(R ${modo}) render iniciado: ${r.data?.engine_label} · ${r.summary}`)
    ok(r.ok && r.data.engine === 'seedance' && r.data.credits_charged === 10, `(R ${modo}) o parâmetro segue 'seedance' e os créditos os da rota`)
    for (const [nome, o] of [['16:9', { aspect: '16:9' }], ['35 s', { duration: 35 }], ['60 s', { duration: 60 }], ['anúncio', { format: 'product_ad' }], ['H3 pedido', { engine: 'h3' }]]) {
      const w = mundo()
      const x = await T.studioCreateVideo(w.ctx, pedido(o), 10, w.io)
      const antes = S.studioEngineLabel(o.engine ?? 'seedance')
      ok(x.ok && x.data.engine_label === antes && x.summary.startsWith(`Render started (${antes}, `), `(N ${modo}) ${nome}: rótulo de antes (${x.data?.engine_label})`)
    }
    // (P) o filme pronto
    for (const [engineUsed, criado, rotulo] of [['omni', '2026-12-03T03:00:00Z', 'Gemini Omni Flash 1.2'], ['gemini_omni_flash', '2026-12-03T03:00:00Z', 'Gemini Omni Flash 1.2'], ['kling4', '2026-12-03T03:00:00Z', 'Kling 4.0'],
      ['seedance15_fallback', '2026-12-03T03:00:00Z', 'MiniMax H3 Turbo'], ['seedance15_cap', '2026-12-03T03:00:00Z', 'MiniMax H3 Turbo'], ['seedance15_fallback', '2026-11-01T03:00:00Z', 'Seedance 1.5'],
      ['h3_max_turbo', '2026-12-03T03:00:00Z', 'MiniMax H3 Turbo'], [null, '2026-12-03T03:00:00Z', hoje], [null, '2026-11-01T03:00:00Z', 'Seedance 1.5'], ['lixo', '2026-12-03T03:00:00Z', hoje]]) {
      const w = mundo()
      const gen = 'gen-' + Math.random().toString(16).slice(2)
      w.tables.mcp_studio_jobs.push({ id: 'j1', user_id: USER, generation_id: gen, engine: 'seedance', duration: 15, credits: 10, status: 'processing', created_at: criado, format: 'film', dispatch: { http_status: 200 } })
      w.tables.events.push({ id: 'c1', user_id: USER, name: 'compose_submission_claim', session_id: gen, metadata: { render_id: 'r-1' }, created_at: criado })
      w.tables.videos.push({ id: 'v1', user_id: USER, render_id: 'r-1', title: 'x', status: 'completed', video_url: 'https://x/v1.mp4', created_at: criado, quality_mode: 'cinematic_ai', engine_used: engineUsed })
      const s = await T.studioVideoStatus(w.ctx, gen, w.io)
      ok(s.ok && s.data.status === 'completed' && s.data.engine_label === rotulo, `(P ${modo}) pronto com engine_used=${engineUsed} (${criado.slice(0, 10)}): ${s.data?.engine_label} (esperado ${rotulo})`)
      const l = await T.studioListVideos(w.ctx, 5)
      const lv = l.data?.videos?.[0]
      ok(l.ok && lv && lv.engine === 'cinematic_ai' && (E.engineLabelFor(null, engineUsed) ? lv.engine_label === rotulo : !('engine_label' in lv)), `(P ${modo}) lista com engine_used=${engineUsed}: ${lv?.engine_label}`)
    }
    // (P) a coluna nova que falha não piora o status: volta às colunas de antes
    {
      const w = mundo({ semColunaMotor: true })
      const gen = 'gen-sem-coluna'
      w.tables.mcp_studio_jobs.push({ id: 'j1', user_id: USER, generation_id: gen, engine: 'seedance', duration: 15, credits: 10, status: 'processing', created_at: '2026-12-03T03:00:00Z', format: 'film', dispatch: { http_status: 200 } })
      w.tables.events.push({ id: 'c1', user_id: USER, name: 'compose_submission_claim', session_id: gen, metadata: { render_id: 'r-1' }, created_at: '2026-12-03T03:00:00Z' })
      w.tables.videos.push({ id: 'v1', user_id: USER, render_id: 'r-1', title: 'x', status: 'completed', video_url: 'https://x/v1.mp4', created_at: '2026-12-03T03:00:00Z', quality_mode: 'cinematic_ai', engine_used: 'omni' })
      const s = await T.studioVideoStatus(w.ctx, gen, w.io)
      const l = await T.studioListVideos(w.ctx, 5)
      ok(s.ok && s.data.status === 'completed' && s.data.engine_label === hoje && l.ok && l.data.count === 1, `(P ${modo}) sem a coluna engine_used: o status e a lista seguem como antes (${s.data?.engine_label})`)
    }
    // (N) o resto
    ok(S.studioEngineLabelDoPedido({ engine: 'seedance', seconds: 15, aspect: '9:16', format: 'film' }) === esperado && S.studioEngineLabelDoPedido({ engine: 'seedance', seconds: 90, aspect: '9:16' }) === hoje &&
      S.studioEngineLabelDoPedido({ engine: 'hollywood', seconds: 15, aspect: '9:16' }) === base.H.ENGINE_LABELS.hollywood && S.studioEngineLabelDoPedido({ engine: 'seedance', seconds: 15, aspect: '1:1' }) === hoje, `(N ${modo}) a régua pura`)
    ok(S.engineCatalog([]).find((e) => e.engine === 'seedance')?.label === hoje, `(N ${modo}) o catálogo de motores segue com o rótulo do motor (não do pedido)`)
  }
  ok(base.H.ROTULOS_DO_CONTRATO_CONGELADO.seedance === 'Seedance 1.5', '(N) o contrato congelado do app do ChatGPT não muda')
  return p
}

const real = await bateria()
if (real.length) { console.error('FALHA\n' + real.join('\n')); process.exit(1) }
const troca = (f, de, para) => { const t = lf(f); if (t.split(de).length !== 2) throw new Error('mutante sem âncora única: ' + de.slice(0, 80)); return { [f]: t.replace(de, () => para) } }
const mutantes = [
  ['a porta vale em internal', troca(MCP, "  return modo === 'public' && i.engine === 'seedance'", "  return modo !== 'off' && i.engine === 'seedance'")],
  ['a porta vale em 16:9', troca(MCP, " && i.aspect === '9:16' && (i.format ?? 'film') === 'film'", " && (i.format ?? 'film') === 'film'")],
  ['a porta vale em todo tempo', troca(MCP, "i.engine === 'seedance' && i.seconds === 15 &&", "i.engine === 'seedance' &&")],
  ['a ordem esquece o H3', troca(MCP, ", then ${engineLabelFor(null, 'h3_max_turbo')})`", ")`")],
  ['a oferta volta ao rótulo fixo', troca(TOOLS, "A 15-second ${studioEngineLabelDoPedido({ engine: 'seedance', seconds: 15, aspect: '9:16', format: 'film' })} film", "A 15-second ${studioEngineLabel('seedance')} film")],
  ['o render iniciado volta ao rótulo fixo', troca(TOOLS, "      engine_label: studioEngineLabelDoPedido({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format }),", '      engine_label: studioEngineLabel(input.engine),')],
  ['o pronto ignora o motor real', troca(TOOLS, 'engine_label: studioEngineLabelDoFilme(job.engine as never, job.created_at, video.engine_used)', 'engine_label: studioEngineLabel(job.engine as never, job.created_at)')],
  ['a reserva vira Seedance 1.5 sempre', troca(MCP, "  if (code === 'seedance15_fallback' || code === 'seedance15_cap') return rotuloDoMotorNaData('seedance', criadoEm)\n", '')],
  ['sem a volta às colunas de antes', troca(TOOLS, '  return comMotor.error ? ler(VIDEO_COLUMNS) : comMotor', '  return comMotor')],
  ['a lista sem o motor real', troca(TOOLS, '...(engineLabelFor(null, v.engine_used) ? {', '...(false ? {')],
  ['o contrato congelado muda', troca(HAND, '{ ...ENGINE_LABELS, seedance: SEEDANCE_ROTULO_ANTIGO }', '{ ...ENGINE_LABELS }')],
]
let mortos = 0
for (const [n, over] of mutantes) {
  if ((await bateria(over)).length) mortos++
  else console.error('MUTANTE VIVO: ' + n)
}
if (mortos !== mutantes.length) process.exit(1)
console.log(`PASS rótulo da porta do filme de 15 s no conector Kineo Studio (off, internal, public): oferta, render iniciado e filme pronto com o motor real (${mortos}/${mutantes.length} mutantes mortos)`)
