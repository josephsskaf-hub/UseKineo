// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra anda presa ao pedido. As rotas inteiras (filme, acompanhamento, montagem, retomada da fila), sem rede e sem banco de fora,
// e as funções de crédito do banco num Postgres de verdade em memória. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "pedido").
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BASE } from './credito-base-2512.mjs'
import { ENV_FALSO, bancoFalso, mp4De, mundoDaRota, pedirFilme } from './rota-do-filme-2412.mjs'

const F15 = ['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const F82 = ['Every night, a shy baker leaves a warm loaf of bread outside his door, and every morning the basket is empty again.', 'One winter morning he finds an old iron key inside the basket, wrapped in a page torn from a very old recipe book.',
  'He tries the key on every door in the village until the lock behind his own oven turns with a slow and heavy click.', 'Behind it waits a hidden pantry full of rare spices and fresh bread.']
const roteiro = (falas) => falas.map((t, i) => `${i === 0 ? 'HOOK' : i === falas.length - 1 ? 'PAYOFF' : 'MICRO REWARD ' + i}: [Pexels: bakery ${i}] ${t}`).join('\n\n')
const ia = (t) => (/\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: F82.map((_, i) => `Wide shot ${i}. A shy baker in a white apron stands in his small bakery at night, warm light, moment ${i}.`) }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null)
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
const UID = '11111111-1111-4111-8111-111111111111', EMAIL = 'cliente@example.org', DIA = 86_400_000
const ehMotor = (url) => /queue\.fal\.run\/(google\/gemini|(?:fal-ai\/)?kling|minimax)/.test(url) && !/\/requests\//.test(url)

/** As tabelas de uma conta assinante; `marca` = o que está em credit_rule (vazia = a conta de hoje). As mesmas tabelas servem a vários pedidos seguidos, como o banco. */
const tabelasDe = (marca, saldo = 150) => ({ events: [], videos: [], credit_debits: [], profiles: [{ id: UID, email: EMAIL, plan: 'creator', has_paid: true, is_pro: true, video_credits: saldo, trial_status: null, trial_ends_at: null, trial_credits_used: 0, trial_credits_granted: 0, created_at: new Date(Date.now() - 40 * DIA).toISOString(), credit_rule: marca ?? null }] })
const pede = (source, tabelas, corpo = {}, o = {}) => pedirFilme({ email: EMAIL, script: roteiro(corpo.duration > 15 ? F82 : F15), idea: 'a shy baker finds a key in the basket', iaAntes: ia, source, tabelas, ...o,
  corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, ...(corpo.duration > 15 ? { script_mode: 'verbatim' } : {}), ...corpo } })
const claimDe = (r) => r.tabelas.events.find((e) => e.name === 'cinematic_submission_claim').metadata

/** O número que o site calcula para um pedido (o mesmo de lib/filmComplete/server.ts e lib/cinematic/claim.ts; se um deles mudar, o pedido não é achado e a cena falha). */
const uuidDe = (texto) => { const h = createHash('sha256').update(texto).digest('hex').slice(0, 32); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` }

/** As funções de crédito de verdade (o estorno e o ajuste de 25/12), num Postgres em memória. Cada chamada espelha o resultado nas tabelas que as rotas leem. `debitos` =
 *  as cobranças que já existiam. */
export async function bancoDoCredito({ debitos = [] } = {}) {
  const onde = process.env.KINEO_PGLITE_PATH, { PGlite } = await import(onde ? pathToFileURL(onde + '/dist/index.js').href : '@electric-sql/pglite')
  const pg = new PGlite(); await pg.exec(BASE); await pg.exec(fs.readFileSync('migrations_pending/2026-12-25_ajuste_preco_junto_2512.sql', 'utf8'))
  return ({ tabelas, conta, credito }) => {
    const espelha = async () => {
      const antes = conta.video_credits; conta.video_credits = (await pg.query('select video_credits c from profiles where id = $1', [conta.id])).rows[0].c; if (conta.video_credits !== antes) credito.push(conta.video_credits - antes)
      tabelas.credit_debits.length = 0; tabelas.credit_debits.push(...(await pg.query('select * from credit_debits')).rows.map((d) => ({ ...d, cost: d.amount, created_at: d.created_at.toISOString(), refunded_at: d.refunded_at?.toISOString() ?? null })))
      for (const e of (await pg.query("select * from events where name = 'cinematic_duration_price_adjusted'")).rows) if (!tabelas.events.some((x) => x.id === e.id)) tabelas.events.push({ ...e, created_at: e.created_at.toISOString() })
    }
    const chama = async (sql, args) => { try { const r = await pg.query(sql, args); await espelha(); return { data: r.rows[0]?.n === '' ? null : r.rows[0]?.n ?? null, error: null } } catch (e) { return { data: null, error: { message: String(e?.message ?? e) } } } }
    const pronto = pg.query('insert into profiles values ($1, $2, 0) on conflict (id) do update set video_credits = $2', [conta.id, conta.video_credits]).then(async () => { for (const d of structuredClone(debitos)) await pg.query('insert into credit_debits (render_id, user_id, kind, amount) values ($1, $2, $3, $4) on conflict do nothing', [d.render_id, d.user_id, d.kind, d.amount]) })
    return {
      // o débito em produção: uma vez por filme, e o mesmo pedido de novo só devolve o saldo
      debit_video_credits_service: async ({ p_render, p_cost, p_user }) => { await pronto; await pg.query("with novo as (insert into credit_debits (render_id, user_id, kind, amount) values ($1, $2, 'video', $3) on conflict (render_id) do nothing returning 1) update profiles set video_credits = video_credits - $3 where id = $2 and exists (select 1 from novo)", [p_render, p_user, p_cost]); return chama('select video_credits n from profiles where id = $1', [p_user]) },
      refund_render_credits: async ({ p_render }) => { await pronto; return chama('select public.refund_render_credits($1) n', [p_render]) },
      adjust_cinematic_price_2512: async (a) => { await pronto; return chama('select public.adjust_cinematic_price_2512($1, $2, $3, $4) n', [a.p_render, a.p_user, a.p_delivered, a.p_meta]) },
      add_video_credits: async (a) => { await pronto; return chama('select public.add_video_credits($1, $2)::text n', [a.p_user, a.p_amount]) },
    }
  }
}

/** O motor e a montadora de mentira: cada pedido fica pronto com um clipe do tamanho dito. */
const pronto = (ids, segundos, fontes = []) => async (url, init) => {
  const m = /queue\.fal\.run\/.*requests\/([0-9a-f-]+)(\/status)?$/.exec(url)
  if (m) return m[2] ? J({ request_id: m[1], status: 'COMPLETED' }) : J({ video: { url: `https://fal.media/clipe${ids.indexOf(m[1])}.mp4` } })
  const c = /fal\.media\/clipe(\d)/.exec(url); if (c) return new Response(mp4De(segundos, Number(c[1])), { status: 200 })
  if (/creatomate/.test(url)) { fontes.push(init.corpo); return J([{ id: 'render-1', status: 'planned' }]) }
  return null
}
/** Do filme aceito até a montagem, na mesma conta. Entre um e outro roda `noMeio` (a pessoa compra um plano, por exemplo). */
async function atéMontar(source, tabelas, noMeio = () => {}, corpo = {}, o = {}) {
  const ids = [], seg = corpo.duration ?? 15, r = await pede(source, tabelas, corpo, { redeAntes: pronto(ids, 15), ...o }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  ids.push(...r.json.fal_request_ids); const X = r.mundo; noMeio(r)
  const st = await X.load('@/app/api/cinematic-clip-status/route.ts').GET(new X.NextRequest(`https://www.usekineo.com/api/cinematic-clip-status?generationId=${r.json.generationId}&ids=${encodeURIComponent(JSON.stringify(ids))}`)), clipes = (await st.json()).clips
  const cp = await X.load('@/app/api/compose/route.ts').POST(new X.NextRequest('https://www.usekineo.com/api/compose', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ generationId: r.json.generationId, clip_urls: clipes.map((c) => c.url), voiceover_script: r.json.voiceover_script, duration: seg, quality: 'cinematic_ai', aspect: '9:16', language: 'en', title: 'x', scene_captions: [''] }) }))
  return { r, montagem: cp.status, texto: (await cp.text()).slice(0, 300), custoDaMontagem: tabelas.events.find((e) => e.name === 'compose_submission_claim')?.metadata?.cost }
}

/** Uma versão completa paga e reservada, ainda sem nenhum envio: o pedido, a cobrança da reserva e a conta com a regra de agora. */
function versaoCompleta({ compra, contaAgora, reserva }) {
  const video = '33333333-3333-4333-8333-333333333333', id = uuidDe(`kineo:film-complete:v1:${UID}:${video}`), geracao = `filmcomplete-${id}`, ref = 'cinematic-' + uuidDe(`kineo:cinematic-submission:v1:${UID}:${geracao}`), t = tabelasDe(contaAgora, 4), agora = new Date().toISOString()
  t.events.push({ id, user_id: UID, name: 'film15_full_intent', created_at: agora, metadata: { version: 'upsell_filme15_2610_v1', source_video_id: video, source_script: 'x', source_topic: 'x', prompt: 'a baker', language: 'en', generation_id: geracao, state: 'starting', paid_session_id: 'cs_1', paid_at: agora, credits_reserve: 'reserved', source_generation_id: 'origem-0001',
    source_quality: { version: 'film_quality_2910_v1', sourceGenerationId: 'origem-0001', characters: [], style: null, characterReferences: [], approvedStills: [], provenance: 'snapshot', missing: [] }, ...(compra ? { credit_rule: compra } : {}) } })
  t.credit_debits.push({ render_id: ref, user_id: UID, kind: 'video', amount: reserva, cost: reserva, created_at: agora, refunded_at: null }); return { t, id, geracao, ref }
}
const pedeCompleta = (source, t, id, geracao, o = {}) => pede(source, t, { duration: 35, film_complete_id: id, generationId: geracao, allow_shorter_duration: false }, o)

export const cenasDoPedido = {
  // conta sem marca ou 'filme' = o preço de hoje e nada novo na resposta assinada; 'segundo' = 1 crédito por segundo, com a marca assinada
  preco: async ({ source }) => {
    for (const [marca, segundos, preco] of [[undefined, 15, 10], ['filme', 30, 18], ['segundo', 15, 15], ['segundo', 30, 30]]) {
      const r = await pede(source, tabelasDe(marca), { duration: segundos }), nome = `${marca} ${segundos} s`
      assert.equal(r.status, 200, nome + JSON.stringify(r.json).slice(0, 300)); assert.deepEqual(r.credito, [-preco], nome); assert.equal(r.json.credits_charged, preco, nome)
      const c = claimDe(r); assert.equal(c.credit_cost, preco, nome); assert.equal(c.response.credit_rule, marca === 'segundo' ? 'segundo' : undefined, nome); assert.equal('credit_rule' in c.response, marca === 'segundo', nome)
    }
    // sem saldo para a regra dela, a recusa diz o preço dela e nada é cobrado
    const r = await pede(source, tabelasDe('segundo', 12)); assert.equal(r.status, 402); assert.deepEqual([r.json.needed, r.credito.length], [15, 0])
  },
  // a conta grátis nova, com o crédito com que nasce, faz o filme grátis de 15 s e fica em zero; um segundo filme já não cabe
  filmeGratis: async ({ source }) => {
    for (const [marca, credito] of [[undefined, 10], ['segundo', 15]]) {
      const t = tabelasDe(marca, credito); Object.assign(t.profiles[0], { plan: 'free', has_paid: false, is_pro: false, trial_status: 'active', trial_ends_at: new Date(Date.now() + 5 * DIA).toISOString(), trial_credits_granted: credito })
      const r = await pede(source, t); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.deepEqual(r.credito, [-credito]); assert.equal(t.profiles[0].video_credits, 0)
      const outro = await pede(source, t, {}, { jobId: '66666666-6666-4666-8666-666666666666' }); assert.equal(outro.status, 402); assert.deepEqual(outro.credito, [])
    }
  },
  // a regra não pôde ser lida (coluna que falta, erro, conta sem o campo): ninguém é cobrado e nada vai ao motor
  semLer: async ({ source }) => {
    const parou = (r, nome) => { assert.equal(r.status, 503, nome + JSON.stringify(r.json).slice(0, 200)); assert.deepEqual([r.json.reason, r.json.charged, r.json.retryable], ['credit_rule_unavailable', false, true], nome); assert.deepEqual(r.credito, []); assert.equal(r.pedidos.filter((x) => ehMotor(x.url)).length, 0); assert.ok(!r.tabelas.events.some((e) => e.name === 'cinematic_submission_claim'), 'nem o pedido nasce') }
    for (const code of ['42703', 'PGRST204', '57014']) parou(await pede((f, t) => { const x = source ? source(f, t) : t; return f === 'lib/credits/regraDaConta2701.ts' ? x.replace("const { data, error } = await banco.from('profiles').select('credit_rule').eq('id', userId).maybeSingle()", `const { data, error } = { data: null as any, error: { code: '${code}' } as any }`) : x }, tabelasDe('segundo')), code)
    const t = tabelasDe('segundo'); delete t.profiles[0].credit_rule; parou(await pede(source, t), 'sem o campo')
  },
  // o mesmo pedido de novo, com a conta já em outra regra: mesma resposta, mesmo preço, nenhum débito novo
  repete: async ({ source }) => {
    for (const [antes, depois, preco] of [[undefined, 'segundo', 10], ['segundo', 'filme', 15]]) {
      const t = tabelasDe(antes), r = await pede(source, t); assert.deepEqual(r.credito, [-preco])
      t.profiles[0].credit_rule = depois; t.profiles[0].video_credits += 60
      const de_novo = await pede(source, t); assert.equal(de_novo.status, 200, JSON.stringify(de_novo.json).slice(0, 300)); assert.deepEqual(de_novo.credito, []); assert.equal(t.credit_debits.length, 1); assert.equal(t.profiles[0].video_credits, 150 - preco + 60)
      assert.equal(de_novo.json.credit_rule, antes === 'segundo' ? 'segundo' : undefined); assert.equal(claimDe(de_novo).credit_cost, preco)
    }
  },
  // o servidor caiu com o filme enviado e ainda sem resposta gravada; a pessoa comprou um plano e a tela reconecta: o pedido continua o mesmo, pelo preço em que nasceu
  pendente: async ({ source }) => {
    for (const [antes, depois] of [[undefined, 'segundo'], ['segundo', 'filme']]) {
      const t = tabelasDe(antes); let foto = null
      await pede(source, t, {}, { redeAntes: async (url) => { if (!foto && ehMotor(url)) foto = structuredClone(t); return null } })
      assert.equal(foto.events.find((e) => e.name === 'cinematic_submission_claim').metadata.status, 'pending'); foto.profiles[0].credit_rule = depois; foto.profiles[0].video_credits += 60
      const r = await pede(source, foto); assert.deepEqual([r.status, r.json.pending], [409, true], JSON.stringify(r.json).slice(0, 300)); assert.deepEqual(r.credito, []); assert.equal(foto.credit_debits.length, 1)
    }
  },
  // o roteiro encurta o filme depois do preço (60 s → 35 s): fica pago o que saiu; se ele falha mais tarde, a conta fecha em zero nas duas regras
  encurta: async ({ source, credito }) => {
    for (const [marca, cheio, entregue] of [[undefined, 35, 21], ['segundo', 60, 35]]) {
      const t = tabelasDe(marca), r = await pede(source, t, { duration: 60, allow_shorter_duration: true }, { bancoDoCredito: await credito() })
      assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.equal(r.json.duration, 35); assert.deepEqual(r.credito, [-cheio, cheio - entregue]); assert.equal(r.saldo, 150 - entregue); assert.equal(claimDe(r).credit_cost, cheio)
      assert.deepEqual(r.evento('cinematic_duration_price_adjusted').map((m) => [m.charged, m.delivered_price, m.refunded]), [[cheio, entregue, cheio - entregue]])
      // o mesmo pedido de novo não ajusta outra vez
      const { refundRenderCredits } = r.mundo.load('@/lib/credits/refund'), ref = t.credit_debits[0].render_id
      assert.equal(await refundRenderCredits(ref), entregue, 'o estorno devolve só o que falta'); assert.equal(t.profiles[0].video_credits, 150); assert.equal(await refundRenderCredits(ref), 0); assert.equal(t.profiles[0].video_credits, 150)
    }
  },
  // a montagem confere pelo que foi assinado no nascimento: comprar um plano no meio não muda o filme que já começou, e a montagem não cobra nada
  montagem: async ({ source }) => {
    for (const [antes, depois, preco] of [[undefined, 'segundo', 10], ['segundo', 'filme', 15], ['segundo', 'segundo', 15]]) {
      const t = tabelasDe(antes), { r, montagem, texto, custoDaMontagem } = await atéMontar(source, t, () => { t.profiles[0].credit_rule = depois })
      assert.equal(montagem, 200, `${antes} → ${depois}: ${texto}`); assert.equal(custoDaMontagem, preco); assert.deepEqual(r.credito, [-preco]); assert.equal(t.credit_debits.length, 1)
    }
  },
  // o episódio de uma temporada comprada: a reserva foi feita pela tabela por filme (30 s = 18), seja qual for a regra da conta. O filme sai assinado por essa tabela, senão a
  // montagem conferiria 18 por 30 e recusaria o episódio já pago. O saldo da pessoa não é tocado
  temporada: async ({ source }) => {
    for (const marca of [undefined, 'segundo']) {
      const P = '10000000-0000-4000-8000-000000000001', G = 'serie-season-20000000-0000-4000-8000-000000000001', t = tabelasDe(marca), agora = new Date().toISOString(), nome = `temporada, conta ${marca ?? 'filme'}`
      t.season_orders = [{ id: P, user_id: UID, status: 'recording', face_video_id: null, face_owner_id: null, created_at: agora }]
      t.season_runs = [{ id: 'r1', order_id: P, user_id: UID, episode: 1, take: 1, attempt: 1, status: 'pending', generation_id: G, resume_generation_id: null, holding_generation: null, reserve: 'reserved', credits: 18, script: roteiro(F82), created_at: agora }]
      const cobrado = [], daTemporada = ({ tabelas }) => ({ season_charge_run_2612: (a) => { cobrado.push(a.p_cost); tabelas.credit_debits.push({ render_id: a.p_render, kind: 'video', amount: a.p_cost, cost: a.p_cost, user_id: a.p_user, created_at: agora, refunded_at: null }); return { data: 0, error: null } } })
      const { r, montagem, texto, custoDaMontagem } = await atéMontar(source, t, () => {}, { duration: 30, season_order: P, generationId: G, engine: 'seedance' }, { bancoDoCredito: daTemporada, segundosDaVoz: 28.5 })
      assert.equal(montagem, 200, `${nome}: ${texto}`); assert.deepEqual(cobrado, [18], nome); assert.deepEqual(r.credito, [], nome + ': o saldo da pessoa não anda'); assert.equal(t.profiles[0].video_credits, 150, nome)
      const c = claimDe(r); assert.equal(c.credit_cost, 18, nome); assert.equal('credit_rule' in c.response, false, nome + ': assinado pela tabela da reserva'); assert.equal(custoDaMontagem, 18, nome)
    }
  },
  // o filme guardado na fila leva a regra dele; a retomada cobra por ela, com a conta em qualquer regra, e só o robô escreve esse cabeçalho
  fila: async ({ source }) => {
    const semSaldo = async (url) => (ehMotor(url) ? J({ detail: 'User is locked. Reason: Exhausted balance. Top up your balance at fal.ai/dashboard/billing.' }, 403) : null)
    for (const [antes, depois, preco] of [['segundo', 'filme', 15], [undefined, 'segundo', 10]]) {
      const t = tabelasDe(antes), r = await pede(source, t, {}, { redeAntes: semSaldo }); assert.equal(r.json.parked, true, JSON.stringify(r.json).slice(0, 300)); assert.equal(t.profiles[0].video_credits, 150)
      const guardado = t.events.find((e) => e.name === 'render_parked'); assert.equal(guardado.metadata.credit_rule, antes === 'segundo' ? 'segundo' : undefined); assert.equal(guardado.metadata.credits, preco)
      for (const e of t.events) e.created_at = new Date(Date.now() - (e === guardado ? 2 : 3) * 3_600_000).toISOString(); t.profiles[0].credit_rule = depois
      const envios = [], M = mundoDaRota({ usuario: { id: UID, email: EMAIL }, tabelas: t, rpc: {}, source, ia: async () => null, rede: async (url, init) => { if (/\/api\/generate-video-cinematic$/.test(url)) { envios.push({ cabecalhos: init.headers, corpo: init.corpo }); return J({ ok: true, fal_request_ids: ['x'] }) } return J({}) } })
      const cron = await M.load('@/app/api/cron/resume-parked-renders/route.ts').GET(new M.NextRequest('https://www.usekineo.com/api/cron/resume-parked-renders?confirm=SEND', { headers: { authorization: `Bearer ${ENV_FALSO.CRON_SECRET}` } }))
      assert.equal(cron.status, 200); assert.equal(envios.length, 1, await cron.text()); assert.equal(envios[0].cabecalhos['x-kineo-service-credit-rule'], antes === 'segundo' ? 'segundo' : 'filme')
      const nova = tabelasDe(depois), volta = await pede(source, nova, { generationId: envios[0].corpo.generationId }, { cabecalhos: envios[0].cabecalhos }); assert.equal(volta.status, 200, JSON.stringify(volta.json).slice(0, 300)); assert.deepEqual(volta.credito, [-preco], 'a retomada cobra pela regra do pedido')
    }
  },
  // só o robô escreve a regra no cabeçalho: mandado pelo navegador, não vale
  cabecalho: async ({ source }) => { const r = await pede(source, tabelasDe('segundo'), {}, { cabecalhos: { 'x-kineo-service-credit-rule': 'filme' } }); assert.deepEqual(r.credito, [-15]) },
  // a versão completa: reservada no pagamento pela regra da compra, a mesma que a rota do filme cobra depois
  completa: async ({ load }) => {
    for (const [carimbo, reserva] of [[{}, 21], [{ credit_rule: 'segundo' }, 35]]) { // a regra da conta não entra: só a da compra
      const S = load({ env: ENV_FALSO, evaluationTimeoutMs: 60_000, globals: { setTimeout, clearTimeout, Response, AbortSignal, queueMicrotask }, mocks: { '@/lib/apiAfterResponse': {}, openai: { __esModule: true, default: class {} } } })('lib/filmComplete/server.ts')
      const video = '33333333-3333-4333-8333-333333333333', id = S.filmCompleteId(UID, video), t = { ...tabelasDe(carimbo.credit_rule) }
      t.events.push({ id, user_id: UID, name: 'film15_full_intent', metadata: { version: 'upsell_filme15_2610_v1', source_video_id: video, source_script: 'x', source_topic: 'x', prompt: 'a baker', language: 'en', generation_id: `filmcomplete-${id}`, state: 'awaiting_payment', paid_session_id: null } })
      const db = bancoFalso(t, {}, { id: UID }), pedidos = []
      await S.settleFilmComplete(db, { id: 'cs_1', mode: 'subscription', payment_status: 'paid', amount_total: 900, metadata: { supabase_user_id: UID, tier: 'starter', billing: 'monthly', intent_campaign: 'film15_full_version', film_complete_id: id, film_complete_source_video_id: video, film_complete_version: 'upsell_filme15_2610_v1', ...carimbo } }, 'https://x.test', Date.now(),
        { now: () => Date.now(), mint: async () => ({ ok: false }), fetch: async () => { throw new Error('sem rede') }, reserve: async (_db, p) => { pedidos.push(p.cost); return 'reserved' }, release: async () => 0 })
      assert.ok(pedidos.length >= 1); assert.ok(pedidos.every((c) => c === reserva), JSON.stringify(pedidos)); assert.equal(t.events[0].metadata.credit_rule, carimbo.credit_rule); assert.equal(t.events[0].metadata.credits_reserve, 'reserved')
    }
  },
  // a regra da conta mudou entre a reserva da versão completa e o primeiro envio, nos dois sentidos: o filme é assinado pelo valor reservado, nada mais é cobrado, e se
  // ele falha volta exatamente o que saiu, uma vez
  completaMudou: async ({ source, credito }) => {
    for (const [compra, contaAgora, reserva] of [[undefined, 'segundo', 21], ['segundo', null, 35], [undefined, null, 21], ['segundo', 'segundo', 35]]) {
      const nome = `compra ${compra ?? 'filme'}, conta ${contaAgora ?? 'filme'}`, { t, id, geracao, ref } = versaoCompleta({ compra, contaAgora, reserva }), r = await pedeCompleta(source, t, id, geracao, { bancoDoCredito: await credito({ debitos: t.credit_debits }) })
      assert.equal(r.status, 200, nome + JSON.stringify(r.json).slice(0, 400)); assert.equal(r.json.duration, 35); assert.deepEqual(r.credito, [], nome + ': a reserva já pagou'); assert.equal(claimDe(r).credit_cost, reserva, nome); assert.equal(r.json.credit_rule, compra, nome); assert.equal(r.saldo, 4); assert.equal(t.credit_debits.length, 1)
      const { refundRenderCredits } = r.mundo.load('@/lib/credits/refund'); assert.equal(await refundRenderCredits(ref), reserva, nome + ': volta o que saiu'); assert.equal(t.profiles[0].video_credits, 4 + reserva); assert.equal(await refundRenderCredits(ref), 0); assert.equal(t.profiles[0].video_credits, 4 + reserva)
    }
    // o pedido pago não pôde ser lido: para, sem escolher regra e sem tocar na reserva
    const { t, id, geracao } = versaoCompleta({ compra: 'segundo', contaAgora: null, reserva: 35 }), cego = (f, x) => { const y = source ? source(f, x) : x; return f === 'lib/filmComplete/server.ts' ? y.replace("if (error) throw new Error('film_complete_read_unavailable')", "throw new Error('film_complete_read_unavailable')") : y }
    const r = await pedeCompleta(cego, t, id, geracao); assert.equal(r.status, 503, JSON.stringify(r.json).slice(0, 300)); assert.equal(r.json.reason, 'credit_rule_unavailable'); assert.deepEqual(r.credito, []); assert.equal(t.credit_debits[0].refunded_at, null)
    // o número de um pedido só vale para o filme dele, da própria conta e já pago: fora disso, a regra é a da conta e a rota recusa sem cobrar
    for (const [estraga, outra] of [[(e) => { e.metadata.paid_session_id = null }], [(e) => { e.user_id = '99999999-9999-4999-8999-999999999999' }], [() => {}, '77777777-7777-4777-8777-777777777777']]) {
      const c = versaoCompleta({ compra: undefined, contaAgora: 'segundo', reserva: 21 }); c.t.credit_debits.length = 0; c.t.profiles[0].video_credits = 90; estraga(c.t.events.find((e) => e.name === 'film15_full_intent')); const x = await pedeCompleta(source, c.t, c.id, outra ?? c.geracao)
      assert.equal(x.status, 409, JSON.stringify(x.json).slice(0, 300)); assert.equal(x.json.reason, 'film_complete_quality_unavailable'); assert.deepEqual(x.credito, []); assert.equal(claimDe(x).credit_cost, 35, 'pela regra da conta')
    }
  },
}
