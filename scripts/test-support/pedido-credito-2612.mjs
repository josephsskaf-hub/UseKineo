// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra anda presa ao pedido. As rotas inteiras (filme, acompanhamento, montagem, retomada da fila), sem rede e sem banco de fora,
// e as funções de crédito do banco num Postgres de verdade em memória. Roda por scripts/test-credito-por-segundo-2612.mjs (parte "pedido").
import assert from 'node:assert/strict'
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

/** As tabelas de uma conta assinante; `marca` = o que está em credit_rule. As mesmas tabelas servem a vários pedidos seguidos, como o banco. */
const tabelasDe = (marca, saldo = 150) => ({ events: [], videos: [], credit_debits: [], profiles: [{ id: UID, email: EMAIL, plan: 'creator', has_paid: true, is_pro: true, video_credits: saldo, trial_status: null, trial_ends_at: null, trial_credits_used: 0, trial_credits_granted: 0, created_at: new Date(Date.now() - 40 * DIA).toISOString(), ...(marca === undefined ? {} : { credit_rule: marca }) }] })
const pede = (source, tabelas, corpo = {}, o = {}) => pedirFilme({ email: EMAIL, script: roteiro(corpo.duration > 15 ? F82 : F15), idea: 'a shy baker finds a key in the basket', iaAntes: ia, source, tabelas, ...o,
  corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, ...(corpo.duration > 15 ? { script_mode: 'verbatim' } : {}), ...corpo } })
const claimDe = (r) => r.tabelas.events.find((e) => e.name === 'cinematic_submission_claim').metadata

/** As funções de crédito de verdade (o estorno e o ajuste de 25/12), num Postgres em memória. Cada chamada espelha o resultado nas tabelas que as rotas leem. */
export async function bancoDoCredito() {
  const onde = process.env.KINEO_PGLITE_PATH, { PGlite } = await import(onde ? pathToFileURL(onde + '/dist/index.js').href : '@electric-sql/pglite')
  const pg = new PGlite(); await pg.exec(BASE); await pg.exec(fs.readFileSync('migrations_pending/2026-12-25_ajuste_preco_junto_2512.sql', 'utf8'))
  return ({ tabelas, conta, credito }) => {
    const espelha = async () => {
      const antes = conta.video_credits; conta.video_credits = (await pg.query('select video_credits c from profiles where id = $1', [conta.id])).rows[0].c; if (conta.video_credits !== antes) credito.push(conta.video_credits - antes)
      tabelas.credit_debits.length = 0; tabelas.credit_debits.push(...(await pg.query('select * from credit_debits')).rows.map((d) => ({ ...d, cost: d.amount, created_at: d.created_at.toISOString(), refunded_at: d.refunded_at?.toISOString() ?? null })))
      for (const e of (await pg.query("select * from events where name = 'cinematic_duration_price_adjusted'")).rows) if (!tabelas.events.some((x) => x.id === e.id)) tabelas.events.push({ ...e, created_at: e.created_at.toISOString() })
    }
    const chama = async (sql, args) => { try { const r = await pg.query(sql, args); await espelha(); return { data: r.rows[0]?.n === '' ? null : r.rows[0]?.n ?? null, error: null } } catch (e) { return { data: null, error: { message: String(e?.message ?? e) } } } }
    const pronto = pg.query('insert into profiles values ($1, $2, 0) on conflict (id) do update set video_credits = $2', [conta.id, conta.video_credits])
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
async function atéMontar(source, tabelas, noMeio = () => {}) {
  const ids = [], r = await pede(source, tabelas, {}, { redeAntes: pronto(ids, 15) }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  ids.push(...r.json.fal_request_ids); const X = r.mundo; noMeio(r)
  const st = await X.load('@/app/api/cinematic-clip-status/route.ts').GET(new X.NextRequest(`https://www.usekineo.com/api/cinematic-clip-status?generationId=${r.json.generationId}&ids=${encodeURIComponent(JSON.stringify(ids))}`)), clipes = (await st.json()).clips
  const cp = await X.load('@/app/api/compose/route.ts').POST(new X.NextRequest('https://www.usekineo.com/api/compose', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ generationId: r.json.generationId, clip_urls: clipes.map((c) => c.url), voiceover_script: r.json.voiceover_script, duration: 15, quality: 'cinematic_ai', aspect: '9:16', language: 'en', title: 'x', scene_captions: [''] }) }))
  return { r, montagem: cp.status, texto: (await cp.text()).slice(0, 300), custoDaMontagem: tabelas.events.find((e) => e.name === 'compose_submission_claim')?.metadata?.cost }
}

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
  // a regra não pôde ser lida: ninguém é cobrado e nada vai ao motor
  semLer: async ({ source }) => {
    const cego = (f, t) => { const x = source ? source(f, t) : t; return f === 'lib/credits/regraDaConta2701.ts' ? x.replace('return lerRegraDoCredito(data?.credit_rule)', 'return null') : x }
    const r = await pede(cego, tabelasDe('segundo')); assert.equal(r.status, 503); assert.deepEqual([r.json.reason, r.json.charged], ['credit_rule_unavailable', false]); assert.deepEqual(r.credito, []); assert.equal(r.pedidos.filter((x) => ehMotor(x.url)).length, 0)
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
    for (const [carimbo, reserva] of [[{}, 21], [{ credit_rule: 'segundo' }, 35]]) {
      const S = load({ env: ENV_FALSO, evaluationTimeoutMs: 60_000, globals: { setTimeout, clearTimeout, Response, AbortSignal, queueMicrotask }, mocks: { '@/lib/apiAfterResponse': {}, openai: { __esModule: true, default: class {} } } })('lib/filmComplete/server.ts')
      const video = '33333333-3333-4333-8333-333333333333', id = S.filmCompleteId(UID, video), t = { ...tabelasDe(carimbo.credit_rule) }
      t.events.push({ id, user_id: UID, name: 'film15_full_intent', metadata: { version: 'upsell_filme15_2610_v1', source_video_id: video, source_script: 'x', source_topic: 'x', prompt: 'a baker', language: 'en', generation_id: `filmcomplete-${id}`, state: 'awaiting_payment', paid_session_id: null } })
      const db = bancoFalso(t, {}, { id: UID }), pedidos = []
      await S.settleFilmComplete(db, { id: 'cs_1', mode: 'subscription', payment_status: 'paid', amount_total: 900, metadata: { supabase_user_id: UID, tier: 'starter', billing: 'monthly', intent_campaign: 'film15_full_version', film_complete_id: id, film_complete_source_video_id: video, film_complete_version: 'upsell_filme15_2610_v1', ...carimbo } }, 'https://x.test', Date.now(),
        { now: () => Date.now(), mint: async () => ({ ok: false }), fetch: async () => { throw new Error('sem rede') }, reserve: async (_db, p) => { pedidos.push(p.cost); return 'reserved' }, release: async () => 0 })
      assert.ok(pedidos.length >= 1); assert.ok(pedidos.every((c) => c === reserva), JSON.stringify(pedidos)); assert.equal(t.events[0].metadata.credit_rule, carimbo.credit_rule); assert.equal(t.events[0].metadata.credits_reserve, 'reserved')
    }
  },
}
