// KINEO-ROTULO-PORTA-15S-0212 [CEO 02/12: selo honesto com a porta do filme padrão de 15 s em 'public'] — guardião OFFLINE do rótulo do motor no conector
// Kineo Studio (lib/mcp/studioMcp.ts e studioTools.ts). EXECUTA as ferramentas reais com dublês (banco em memória, rota do site falsa, sessão falsa) nos 3
// estados da chave FILME_15S_SEM_H3_0212 (off, internal, public), trocada só na fonte carregada:
//   (O) a oferta do kineo_account: com 'public' diz a ordem real (Gemini → Kling 4 → H3 Turbo); com 'off'/'internal', o texto de antes, byte a byte;
//   (R) o "render iniciado" (engine_label e summary) do kineo_create_video: idem, só no 15 s, 9:16, 'seedance', formato film;
//   (P) o filme PRONTO (kineo_video_status e kineo_list_videos): o motor que fez o filme (videos.engine_used), igual nos 3 estados; sem engine_used, a regra
//       de antes (data de corte); leitura com engine_used que falha volta às colunas de antes;
//   (S) [revisão 03/12] o status do MESMO pedido (em andamento, falha, despacho sem resposta) diz o motor que o render iniciado anunciou; pronto sem
//       engine_used legível num pedido da porta: sem engine_label (nunca afirma H3);
//   (C) [revisão 03/12] a oferta (kineo_account.engines e tools/list) leva a nota da porta no seedance só com 'public'; com 'off'/'internal', byte a byte;
//   (N) nada muda em 16:9, 35/60/90 s, outros motores e formatos, no valor do parâmetro, nos créditos e no contrato congelado do app do ChatGPT.
// Nomes de motor vêm de lib/engineLabel (nada digitado). Mutantes no fim.
import { createRequire } from 'node:module'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PORTA = 'lib/cinematic/filme15sSemH30212.ts', NOTA = 'lib/mcp/notaDaPorta15s0212.ts' /* reancorado KINEO-PLUGIN-MOTOR-HONESTO-0312: a regra, a ordem e a nota da porta moram no módulo-folha; studioMcp reexporta */, MCP = 'lib/mcp/studioMcp.ts', TOOLS = 'lib/mcp/studioTools.ts', HAND = 'lib/gptHandoff.ts'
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
    ok(conta.ok && conta.data.note === `Credits are per film: the engine and the length decide the price. A 15-second ${esperado} film costs ${S.estimateCredits('seedance', 15)} credits.`, `(O ${modo}) a oferta: ${conta.data?.note}`) // reancorado KINEO-CONECTOR-TRAVA-2512: a nota diz o custo
    if (modo !== 'public') ok(conta.data?.note === `Credits are per film: the engine and the length decide the price. A 15-second ${S.studioEngineLabel('seedance')} film costs ${S.estimateCredits('seedance', 15)} credits.`, `(O ${modo}) a oferta leva o rótulo de antes`)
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
    // (S) [revisão 03/12, achado 2] o status do MESMO pedido não desdiz o "render iniciado": em andamento e em falha, o rótulo anunciado; pronto, o motor
    //     real; pronto sem engine_used legível num pedido da porta, SEM rótulo (nunca afirma H3). Pedido fora da porta (16:9) segue a regra de antes.
    for (const [nome, o, anunciado] of [['15 s 9:16', {}, esperado], ['15 s 16:9', { aspect: '16:9' }, hoje]]) {
      const w = mundo()
      const r0 = await T.studioCreateVideo(w.ctx, pedido(o), 10, w.io)
      const gen = r0.data?.job_id
      const job = w.tables.mcp_studio_jobs[0]
      ok(r0.ok && r0.data.engine_label === anunciado && job && job.dispatch.porta_15s_0212 === (modo === 'public' && nome === '15 s 9:16') && job.dispatch.aspect === (o.aspect ?? '9:16'), `(S ${modo}) ${nome}: o job grava a porta do pedido (${JSON.stringify(job?.dispatch)})`)
      const emAndamento = await T.studioVideoStatus(w.ctx, gen, w.io)
      ok(emAndamento.ok && emAndamento.data.status === 'processing' && emAndamento.data.engine_label === anunciado && emAndamento.data.engine_label === r0.data.engine_label, `(S ${modo}) ${nome}: em andamento diz o mesmo motor do render iniciado (${emAndamento.data?.engine_label})`)
      w.tables.events.push({ id: 'c1', user_id: USER, name: 'compose_submission_claim', session_id: gen, metadata: { render_id: 'r-1' }, created_at: '2026-12-03T03:00:00Z' })
      w.tables.videos.push({ id: 'v1', user_id: USER, render_id: 'r-1', title: 'x', status: 'failed', video_url: null, created_at: '2026-12-03T03:00:00Z', quality_mode: 'cinematic_ai', engine_used: null })
      const falhou = await T.studioVideoStatus(w.ctx, gen, w.io)
      ok(falhou.ok && falhou.data.status === 'failed' && falhou.data.engine_label === anunciado, `(S ${modo}) ${nome}: em falha diz o mesmo motor do render iniciado (${falhou.data?.engine_label})`)
      for (const [engineUsed, rotulo] of [[null, null], ['lixo_desconhecido', null], ['omni', 'Gemini Omni Flash 1.2'], ['kling4', 'Kling 4.0'], ['seedance15_fallback', 'MiniMax H3 Turbo']]) {
        Object.assign(w.tables.videos[0], { status: 'completed', video_url: 'https://x/v1.mp4', engine_used: engineUsed })
        const pronto = await T.studioVideoStatus(w.ctx, gen, w.io)
        const naPorta = modo === 'public' && nome === '15 s 9:16'
        const quer = rotulo ?? (naPorta ? undefined : hoje)
        ok(pronto.ok && pronto.data.status === 'completed' && pronto.data.engine_label === quer && (quer === undefined ? !('engine_label' in pronto.data) : true), `(S ${modo}) ${nome}: pronto com engine_used=${engineUsed}: ${pronto.data?.engine_label} (esperado ${quer})`)
      }
    }
    // (S) o despacho sem resposta (5xx): o job grava o pedido e o status em andamento diz o mesmo motor que o pedido da porta anunciaria
    {
      const w = mundo()
      w.io.fetch = async () => ({ status: 504, ok: false, json: async () => ({}) })
      const r0 = await T.studioCreateVideo(w.ctx, pedido(), 10, w.io)
      const job = w.tables.mcp_studio_jobs[0]
      const st = job ? await T.studioVideoStatus(w.ctx, job.generation_id, w.io) : null
      ok(!r0.ok && job && job.dispatch.replay && job.dispatch.porta_15s_0212 === (modo === 'public') && st?.ok && st.data.engine_label === esperado, `(S ${modo}) despacho sem resposta: o job grava a porta e o status diz ${st?.data?.engine_label}`)
    }
    // (C) [revisão 03/12, achado 2] a oferta (kineo_account.engines e tools/list): com 'public', o 'seedance' leva a nota da porta; com 'off'/'internal', o texto de antes
    {
      const notaPorta = `the 15s vertical (9:16) film tries ${ordem}; other lengths and aspects: ${hoje}`
      const cat = S.engineCatalog([])
      const sd = cat.find((e) => e.engine === 'seedance')
      ok(modo === 'public' ? sd?.note === notaPorta && cat.filter((e) => 'note' in e).length === 1 : cat.every((e) => !('note' in e)), `(C ${modo}) o catálogo: nota da porta só no 'seedance' e só em public (${sd?.note})`)
      const tools = S.buildStudioTools({ pausedEngines: [] })
      const cria = tools.find((t) => t.name === 'kineo_create_video')
      const linhaAntes = cat.map((c) => `${c.engine} = ${c.label} (${c.durations.map((d) => `${d.seconds}s: ${d.credits} cr`).join(', ')})`)
      const linhaHoje = cat.map((c, k) => linhaAntes[k] + (c.engine === 'seedance' && modo === 'public' ? ` — ${notaPorta}` : ''))
      const motorAntes = `Video engine: ${cat.map((c) => `${c.engine} = ${c.label}`).join(', ')}. Use seedance unless the person names another.`
      const motorHoje = `Video engine: ${cat.map((c) => `${c.engine} = ${c.label}${c.engine === 'seedance' && modo === 'public' ? ` (${notaPorta})` : ''}`).join(', ')}. Use seedance unless the person names another.`
      ok(cria && cria.description.includes(`Credits per engine and length: ${linhaHoje.join('; ')}. `) && cria.inputSchema.properties.engine.description === motorHoje, `(C ${modo}) tools/list: descrição e parâmetro engine (${cria?.inputSchema?.properties?.engine?.description})`)
      if (modo !== 'public') ok(cria.description.includes(`Credits per engine and length: ${linhaAntes.join('; ')}. `) && cria.inputSchema.properties.engine.description === motorAntes && !JSON.stringify(tools).includes('Gemini'), `(C ${modo}) tools/list é o de antes, byte a byte, sem Gemini`)
      if (modo === 'public') ok(cria.description.includes('35s: ') && !linhaHoje.some((l) => l.startsWith('hollywood') && l.includes('Gemini')), `(C ${modo}) 35 s e os outros motores seguem como estão`)
      const w = mundo()
      const conta = await T.studioAccount(w.ctx, [])
      ok(conta.ok && JSON.stringify(conta.data.engines) === JSON.stringify(cat), `(C ${modo}) kineo_account devolve o mesmo catálogo`)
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
  ['a porta vale em internal', troca(NOTA, "  return modo === 'public' && i.engine === 'seedance'", "  return modo !== 'off' && i.engine === 'seedance'")],
  ['a porta vale em 16:9', troca(NOTA, " && i.aspect === '9:16' && (i.format ?? 'film') === 'film'", " && (i.format ?? 'film') === 'film'")],
  ['a porta vale em todo tempo', troca(NOTA, "i.engine === 'seedance' && i.seconds === 15 &&", "i.engine === 'seedance' &&")],
  ['a ordem esquece o H3', troca(NOTA, ", then ${engineLabelFor(null, 'h3_max_turbo')})`", ")`")],
  ['a oferta volta ao rótulo fixo', troca(TOOLS, "A 15-second ${studioEngineLabelDoPedido({ engine: 'seedance', seconds: 15, aspect: '9:16', format: 'film' })} film", "A 15-second ${studioEngineLabel('seedance')} film")],
  ['o render iniciado volta ao rótulo fixo', troca(TOOLS, "      engine_label: studioEngineLabelDoPedido({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format }),", '      engine_label: studioEngineLabel(input.engine),')],
  ['o pronto ignora o motor real', troca(TOOLS, '  return studioEngineLabelDoFilme(job.engine as never, job.created_at, engineUsed)', '  return studioEngineLabel(job.engine as never, job.created_at)')],
  // revisão 03/12, achado 2
  ['o status em andamento volta ao rótulo fixo', troca(TOOLS, 'engine_label: portaDoJob ? rotuloDaPorta15s0212() : studioEngineLabel(', 'engine_label: false ? rotuloDaPorta15s0212() : studioEngineLabel(')],
  ['o job não grava a porta do pedido', troca(TOOLS, 'porta_15s_0212: portaPublica15s0212({', 'porta_15s_0212: false && portaPublica15s0212({')],
  ['o job do render iniciado não grava o pedido', troca(TOOLS, '{ ...portaDoPedidoNoJob0212(input) /* KINEO-ROTULO-PORTA-15S-0212 */, http_status: res.status, ', '{ http_status: res.status, ')],
  ['o job do despacho sem resposta não grava o pedido', troca(TOOLS, 'replay: body, ...portaDoPedidoNoJob0212(input) })', 'replay: body })')],
  ['o pronto sem motor legível afirma H3', troca(TOOLS, '  if (portaDoJob && !legivel) return null\n', '')],
  ['o pronto sem motor legível diz a porta (afirma Gemini sem prova)', troca(TOOLS, '  if (portaDoJob && !legivel) return null\n', '  if (portaDoJob && !legivel) return rotuloDaPorta15s0212()\n')],
  ['a nota da porta vale em internal', troca(NOTA, "  if (!portaPublica15s0212({ engine, seconds: 15, aspect: '9:16', format: 'film' }, modo)) return null", "  if (engine !== 'seedance') return null")],
  ['o tools/list esquece a nota no preço', troca(MCP, "${c.note ? ` — ${c.note}` : ''}`) // KINEO-ROTULO-PORTA-15S-0212", '`) // KINEO-ROTULO-PORTA-15S-0212')],
  ['o parâmetro engine esquece a nota', troca(MCP, "${c.engine} = ${c.label}${c.note ? ` (${c.note})` : ''}`).join(', ')}.", "${c.engine} = ${c.label}`).join(', ')}.")],
  ['o catálogo esquece a nota', troca(MCP, "      ...(note ? { note } : {}),", '')],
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
