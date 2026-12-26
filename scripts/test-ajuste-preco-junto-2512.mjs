// AJUSTE-PRECO-JUNTO-2512 — a diferença do filme encurtado e o registro dela nascem na mesma transação. Postgres de verdade em memória, o refund.ts real por cima.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { BASE } from './test-support/credito-base-2512.mjs'
const onde = process.env.KINEO_PGLITE_PATH
const { PGlite } = await import(onde ? pathToFileURL(onde + '/dist/index.js').href : '@electric-sql/pglite')
const SQL = 'migrations_pending/2026-12-25_ajuste_preco_junto_2512.sql', ler = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', REF = 'cinematic-abc'

async function mundo(pg, { cobrado = 70, conta = A, ref = REF, kind = 'video' } = {}) {
  await pg.exec('begin')
  await pg.query('insert into profiles values ($1, 100), ($2, 100)', [A, B])
  await pg.query('insert into credit_debits (render_id, user_id, kind, amount) values ($1, $2, $3, $4)', [ref, conta, kind, cobrado]); await pg.query('update profiles set video_credits = video_credits - $2 where id = $1', [conta, cobrado])
  const saldo = async (id = A) => (await pg.query('select video_credits c from profiles where id = $1', [id])).rows[0].c
  const registros = async () => (await pg.query("select * from events where name = 'cinematic_duration_price_adjusted'")).rows
  const ajusta = async (entregue = 42, { user = A, render = ref, meta = { engine: 'x' } } = {}) => comRede(async () => (await pg.query('select public.adjust_cinematic_price_2512($1, $2, $3, $4) n', [render, user, entregue, meta])).rows[0].n)
  // O cliente do banco que o refund.ts usa, por cima do mesmo Postgres.
  const erro = (e) => ({ data: null, error: { message: String(e?.message ?? e) } })
  /** Um comando que falha volta só até o ponto marcado, como no servidor, em que cada chamada é uma transação. */
  const comRede = async (f) => { await pg.exec('savepoint s'); try { const v = await f(); await pg.exec('release savepoint s'); return v } catch (e) { await pg.exec('rollback to savepoint s'); throw e } }
  const db = {
    rpc: async (nome, a) => { try { const k = Object.keys(a); const r = await comRede(() => pg.query(`select public.${nome}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) n`, k.map((x) => a[x]))); return { data: r.rows[0].n === '' ? null : r.rows[0].n, error: null } } catch (e) { return erro(e) } },
    from: (tabela) => { const f = [], q = { select: () => q, eq: (c, v) => { f.push([c, v]); return q }, limit: async () => roda(), maybeSingle: async () => { const r = await roda(); return r.error ? r : { data: r.data[0] ?? null, error: null } } }
      const roda = async () => { try { const onde = f.map(([c], i) => (c.includes('->>') ? c.replace(/->>(.+)$/, "->>'$1'") : c) + ` = $${i + 1}`).join(' and '); return { data: (await pg.query(`select * from ${tabela} where ${onde}`, f.map(([, v]) => v))).rows, error: null } } catch (e) { return erro(e) } }
      return q },
  }
  const { refundRenderCredits } = createOfflineLoader({ env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y' }, mocks: { '@supabase/supabase-js': { createClient: () => db }, '@/lib/composeClaim': {}, '@/lib/cinematic/claim': {}, '@/lib/avatar/reservation': {}, '@/lib/reverseTrial': { recordReverseTrialRefundForRender: async () => {} } } })('lib/credits/refund.ts')
  /** Só o comando do banco, sem o que vem depois no servidor: o processo caiu logo em seguida. */
  const estornaECai = async () => (await pg.query('select public.refund_render_credits($1) n', [ref])).rows[0].n
  return { pg, saldo, registros, ajusta, estornaECai, estorna: () => refundRenderCredits(ref) }
}
async function prova(muta) {
  const pg = new PGlite(); await pg.exec(BASE); await pg.exec(muta?.sql ? muta.sql(ler(SQL)) : ler(SQL))
  let n = 0; const caso = async (nome, o, f) => { const m = await mundo(pg, o); try { await f(m) } catch (e) { e.message = `${nome}: ${e.message}`; throw e } finally { await pg.exec('rollback') } n++ }
  try {
  for (const [cobrado, entregue] of [[70, 42], [54, 42], [36, 10], [35, 21], [18, 10], /* KINEO-CREDITO-POR-SEGUNDO-2612: 1 crédito por segundo */ [30, 15], [60, 35], [120, 70], [90, 60]]) await caso(`${cobrado} vira ${entregue} e o filme falha: fecha em zero`, { cobrado }, async (m) => {
    assert.equal(await m.ajusta(entregue), cobrado - entregue); assert.equal(await m.saldo(), 100 - entregue); assert.equal(await m.estorna(), entregue); assert.equal(await m.saldo(), 100); assert.equal(await m.estorna(), 0); assert.equal(await m.saldo(), 100)
  })
  await caso('o servidor cai logo depois do estorno e repete: fecha em zero', {}, async (m) => {
    assert.equal(await m.ajusta(), 28); assert.equal(await m.estornaECai(), 42); assert.equal(await m.saldo(), 100)
    assert.equal(await m.estornaECai(), 0); assert.equal(await m.estorna(), 0); assert.equal(await m.saldo(), 100)
  })
  await caso('sem ajuste, o estorno é o débito inteiro', {}, async (m) => { assert.equal(await m.estornaECai(), 70); assert.equal(await m.saldo(), 100) })
  for (const [nome, meta, dono = A] of [['não fecha a conta', { charged: 70, delivered_price: 42, refunded: 30 }], ['é de outro débito', { charged: 54, delivered_price: 42, refunded: 12 }], ['diz outro valor cobrado', { charged: 54, delivered_price: 42, refunded: 28 }], ['veio como texto', { charged: '70', delivered_price: '42', refunded: '28' }],
    ['tem valor quebrado', { charged: 70, delivered_price: 41.5, refunded: 28.5 }], ['devolveria tudo', { charged: 70, delivered_price: 0, refunded: 70 }], ['tem valor negativo', { charged: 70, delivered_price: 98, refunded: -28 }], ['está vazio', {}], ['é de outra pessoa', { charged: 70, delivered_price: 42, refunded: 28 }, B]]) await caso('registro que ' + nome + ' não tira crédito', {}, async (m) => {
    await m.pg.query("insert into events (user_id, name, metadata) values ($1, 'cinematic_duration_price_adjusted', $2)", [dono, { billing_reference: REF, ...meta }]); assert.equal(await m.estornaECai(), 70); assert.equal(await m.saldo(), 100)
  })
  await caso('estorno que não é de filme não olha o registro', { ref: 'animate-1' }, async (m) => { await m.pg.query("insert into events (user_id, name, metadata) values ($1, 'cinematic_duration_price_adjusted', $2)", [A, { billing_reference: 'animate-1', charged: 70, delivered_price: 42, refunded: 28 }]); assert.equal(await m.estornaECai(), 70) })
  await caso('avatar volta para o crédito de avatar, inteiro', { kind: 'avatar' }, async (m) => { assert.equal(await m.estornaECai(), 70); assert.equal(await m.saldo(), 30); assert.equal((await m.pg.query('select avatar_credits a from profiles where id = $1', [A])).rows[0].a, 70) })
  await caso('só o servidor estorna, como antes', {}, async (m) => { const r = (await m.pg.query("select has_function_privilege('anon', 'public.refund_render_credits(text)', 'execute') a, has_function_privilege('authenticated', 'public.refund_render_credits(text)', 'execute') b, has_function_privilege('service_role', 'public.refund_render_credits(text)', 'execute') c")).rows[0]; assert.deepEqual(r, { a: false, b: false, c: true }) })
  await caso('o filme sai: a pessoa pagou só o entregue', {}, async (m) => { await m.ajusta(); const [r] = await m.registros(); assert.equal(await m.saldo(), 58); assert.deepEqual([r.metadata.billing_reference, r.metadata.charged, r.metadata.delivered_price, r.metadata.refunded, r.metadata.engine, r.user_id], [REF, 70, 42, 28, 'x', A]) })
  await caso('o registro falha (o caso do parecer): nenhum crédito sai, e o estorno fecha em zero', {}, async (m) => {
    await m.pg.exec("create function quebra() returns trigger language plpgsql as $q$ begin raise exception 'registro fora do ar'; end $q$; create trigger q before insert on events for each row execute function quebra();")
    await assert.rejects(m.ajusta(), /fora do ar/); assert.equal(await m.saldo(), 30); assert.equal((await m.registros()).length, 0); assert.equal(await m.estorna(), 70); assert.equal(await m.saldo(), 100)
  })
  await caso('o crédito falha: nenhum registro fica', {}, async (m) => {
    await m.pg.exec("create function quebra() returns trigger language plpgsql as $q$ begin raise exception 'saldo fora do ar'; end $q$; create trigger q before update on profiles for each row execute function quebra();")
    await assert.rejects(m.ajusta(), /fora do ar/); assert.equal((await m.registros()).length, 0); assert.equal(await m.saldo(), 30)
  })
  await caso('pedido repetido ajusta uma vez', {}, async (m) => { const r = [await m.ajusta(), await m.ajusta(), await m.ajusta()]; assert.deepEqual(r, [28, 0, 0]); assert.equal(await m.saldo(), 58); assert.equal((await m.registros()).length, 1) })
  await caso('outro preço depois do primeiro: não soma, e avisa', {}, async (m) => { await m.ajusta(42); await assert.rejects(m.ajusta(10), /film_price_conflict: cinematic-abc already had 28 back, now asked for 60/); assert.equal(await m.saldo(), 58); assert.equal((await m.registros()).length, 1); assert.equal(await m.ajusta(42), 0); assert.equal(await m.estorna(), 42); assert.equal(await m.saldo(), 100) })
  await caso('já estornado: nada a ajustar', {}, async (m) => { await m.estorna(); assert.equal(await m.ajusta(), 0); assert.equal(await m.saldo(), 100); assert.equal((await m.registros()).length, 0) })
  await caso('registro antigo, sem id calculado, vale igual', {}, async (m) => { await m.pg.query("insert into events (user_id, name, metadata) values ($1, 'cinematic_duration_price_adjusted', $2)", [A, { billing_reference: REF, charged: 70, delivered_price: 42, refunded: 28 }]); assert.equal(await m.ajusta(), 0); assert.equal(await m.saldo(), 30) })
  await caso('sem registro novo não há crédito, mesmo com o id já ocupado', {}, async (m) => { await m.pg.query("insert into events (id, user_id, name) values (md5('cinematic_duration_price_adjusted:' || $1)::uuid, $2, 'outro')", [REF, A]); await assert.rejects(m.ajusta(), /film_price_conflict/); assert.equal(await m.saldo(), 30); assert.equal((await m.registros()).length, 0) })
  // o filme saiu e o registro que existe não fecha a conta: dizer "0" esconderia os 28 que faltam. A função recusa, a rota registra o que se deve, e nada é creditado às cegas
  const grava = (m, meta, quando = 0, dono = A) => m.pg.query("insert into events (user_id, name, metadata, created_at) values ($1, 'cinematic_duration_price_adjusted', $2, now() + make_interval(secs => $3))", [dono, { billing_reference: REF, ...meta }, quando])
  for (const meta of [{ charged: 70, delivered_price: 42, refunded: 30 }, { charged: 54, delivered_price: 42, refunded: 12 }, { charged: '70', delivered_price: '42', refunded: '28' }, {}]) await caso('registro que não fecha, no sucesso: conflito dito em voz alta ' + JSON.stringify(meta), {}, async (m) => {
    await grava(m, meta); await assert.rejects(m.ajusta(), /film_price_conflict: 1 record/); assert.equal(await m.saldo(), 30); assert.equal((await m.registros()).length, 1); assert.equal(await m.estorna(), 70); assert.equal(await m.saldo(), 100)
  })
  // vários registros do mesmo filme: só conta o que fecha com o débito original, venha antes ou depois; e o estorno do servidor não desconta outra vez
  const BOM = { charged: 70, delivered_price: 42, refunded: 28 }, SOBRE_O_LIQUIDO = { charged: 42, delivered_price: 14, refunded: 28 }
  for (const [nome, dois] of [['o bom primeiro', [BOM, SOBRE_O_LIQUIDO]], ['o bom depois', [SOBRE_O_LIQUIDO, BOM]], ['repetido', [BOM, BOM]]]) for (const via of ['estorna', 'estornaECai']) await caso(`dois registros, ${nome}, ${via}: desconta 28 uma vez`, {}, async (m) => {
    await grava(m, dois[0], 0); await grava(m, dois[1], 5); await m.pg.query('update profiles set video_credits = video_credits + 28 where id = $1', [A])
    assert.equal(await m.ajusta(), 0); assert.equal(await m[via](), 42); assert.equal(await m.saldo(), 100); assert.equal(await m[via](), 0); assert.equal(await m.saldo(), 100)
  })
  await caso('dois registros que fecham e discordam: vale o menor, a favor da pessoa', {}, async (m) => { await grava(m, BOM); await grava(m, { charged: 70, delivered_price: 49, refunded: 21 }, 5); assert.equal(await m.estorna(), 49) })
  await caso('o registro de outra pessoa não vira conflito', {}, async (m) => { await grava(m, BOM, 0, B); assert.equal(await m.ajusta(), 28); assert.equal(await m.saldo(), 58) })
  await caso('quem chama não muda os três números', {}, async (m) => { await m.ajusta(42, { meta: { charged: 1, refunded: 999, delivered_price: 0, billing_reference: 'cinematic-outro' } }); const [r] = await m.registros(); assert.deepEqual([r.metadata.charged, r.metadata.refunded, r.metadata.delivered_price, r.metadata.billing_reference], [70, 28, 42, REF]) })
  await caso('outra conta, outro filme, preço igual, maior, zero ou vazio: nada', {}, async (m) => {
    for (const [e, o] of [[42, { user: B }], [42, { render: 'cinematic-zzz' }], [70, {}], [90, {}], [0, {}], [-5, {}], [null, {}], [42, { user: null }], [42, { render: null }]]) assert.equal(await m.ajusta(e, o), 0)
    assert.equal(await m.saldo(), 30); assert.equal(await m.saldo(B), 100); assert.equal((await m.registros()).length, 0)
  })
  await caso('só filme cinematic, só crédito de vídeo', { ref: 'animate-1' }, async (m) => { assert.equal(await m.ajusta(), 0); assert.equal(await m.saldo(), 30) })
  await caso('crédito de avatar não entra', { kind: 'avatar' }, async (m) => assert.equal(await m.ajusta(), 0))
  await caso('só o servidor chama', {}, async (m) => { const r = (await m.pg.query("select has_function_privilege('anon', f, 'execute') a, has_function_privilege('authenticated', f, 'execute') b, has_function_privilege('service_role', f, 'execute') c from (select 'public.adjust_cinematic_price_2512(text, uuid, integer, jsonb)'::regprocedure::oid f) x")).rows[0]; assert.deepEqual(r, { a: false, b: false, c: true }) })
  } finally { await pg.close() }
  return n
}
const n = await prova()
const troca = (a, b) => ({ sql: (t) => { if (t.split(a).length !== 2) throw new Error('mutante sem alvo: ' + a); return t.replace(a, () => b) } })
const mutantes = {
  'crédito sem registro': troca("  if not found then\n    raise exception 'film_price_conflict: the record id of % is already taken', p_render;\n  end if;\n  perform", '  perform'), 'aceita já estornado': troca(' and refunded_at is null\n   for update;', '\n   for update;'), 'não olha a conta': troca(' and user_id = p_user and kind', ' and kind'),
  'não olha o tipo': troca(" and kind = 'video'", ''), 'qualquer produto': troca(" or p_render not like 'cinematic-%'", ''), 'esquece o registro antigo': troca('  if v_provada > 0 then\n    if v_provada <> v_back then', '  if false then\n    if v_provada <> v_back then'), 'outro preço calado': troca('    if v_provada <> v_back then', '    if false then'), 'conflito calado': troca("    raise exception 'film_price_conflict: % record(s) for % do not add up to the debit', v_registros, p_render;", '    return 0;'), 'conflito de outra pessoa': troca("   where user_id = p_user and name = 'cinematic_duration_price_adjusted'", "   where name = 'cinematic_duration_price_adjusted'"), 'o maior em vez do menor': troca('coalesce(min(d), 0)', 'coalesce(max(d), 0)'), 'conta o que não fecha': troca('as provadas where d > 0', 'as provadas'), 'credita o cobrado': troca('perform public.add_video_credits(p_user, v_back)', 'perform public.add_video_credits(p_user, v_charged)'),
  'quem chama manda': troca("coalesce(p_meta, '{}'::jsonb) || jsonb_build_object('billing_reference', p_render, 'charged', v_charged, 'delivered_price', p_delivered, 'refunded', v_back)", "jsonb_build_object('billing_reference', p_render, 'charged', v_charged, 'delivered_price', p_delivered, 'refunded', v_back) || coalesce(p_meta, '{}'::jsonb)"),
  'preço zero': troca(' or p_delivered <= 0', ''), 'estorno devolve tudo': troca('+ v_amount - v_back\n', '+ v_amount\n'), 'estorno diz o valor cheio': troca('return v_amount - v_back;', 'return v_amount;'), 'registro de outra pessoa': troca("where user_id = v_user and name = 'cinematic_duration_price_adjusted'", "where name = 'cinematic_duration_price_adjusted'"),
  'conta que não fecha': troca(' and v_entregue + v_voltou = v_cobrado then', ' then'), 'outro valor cobrado': troca('v_cobrado = p_charged and ', ''), 'texto no lugar de número': troca("  if p_charged is null or jsonb_typeof(p_meta->'charged') is distinct from 'number' or jsonb_typeof(p_meta->'delivered_price') is distinct from 'number'\n     or jsonb_typeof(p_meta->'refunded') is distinct from 'number' then", '  if p_charged is null then'),
  'não é de filme': troca("if v_kind = 'video' and p_render like 'cinematic-%' then", "if v_kind = 'video' then"), 'devolveria tudo': troca('v_entregue > 0 and ', ''), 'valor quebrado': troca(' and v_voltou = trunc(v_voltou)', ''),
  'diferença negativa': troca('  if v_back <= 0 then', '  if false then'), 'aberta ao navegador': troca('integer, jsonb) from public, anon, authenticated', 'integer, jsonb) from anon'),
}
const vivos = []
for (const [nome, m] of Object.entries(mutantes)) { try { await prova(m); vivos.push(nome) } catch (e) { if (/sem alvo/.test(e.message)) throw e } }
assert.deepEqual(vivos, [])
const rota = ler('app/api/generate-video-cinematic/route.ts'), sql = ler(SQL)
assert.match(sql, /and refunded_at is null\n   for update;/); assert.equal(rota.split("rpc('adjust_cinematic_price_2512'").length, 2); assert(!rota.includes("p_amount: diferenca")); assert(!rota.includes("writeServerEvent({ name: 'cinematic_duration_price_adjusted'"))
assert.match(rota, /p_render: billingReference, p_user: user\.id, p_delivered: precoEntregue,/); assert.match(rota, /if \(ajusteErr\) throw new Error\(ajusteErr\.message\)/)
console.log(`AJUSTE-PRECO-JUNTO-2512: ${n} casos certos · ${Object.keys(mutantes).length}/${Object.keys(mutantes).length} defeitos pegos`)
