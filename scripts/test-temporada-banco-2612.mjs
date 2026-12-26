// TEMPORADA-2612 (T2) — o banco da temporada num Postgres de verdade: crédito e registro juntos, duas conexões ao mesmo tempo, história vendida uma vez, e quem lê o quê.
// Roda com PG_DUAS_CONEXOES (banco vazio, de teste) e o pacote pg; sem eles avisa e sai.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const endereco = process.env.PG_DUAS_CONEXOES
if (!endereco) { console.log('PULADO: sem PG_DUAS_CONEXOES; roda no GitHub com um Postgres de teste'); process.exit(0) }
assert.match(new URL(endereco).hostname, /^(?:localhost|127\.0\.0\.1)$/, 'só banco de teste local')
const pg = (await import(process.env.PG_PACOTE ? pathToFileURL(process.env.PG_PACOTE).href : 'pg')).default
const abre = async () => { const c = new pg.Client({ connectionString: endereco }); await c.connect(); return c }
const SQL = fs.readFileSync('migrations_pending/2026-12-26_temporada_2612.sql', 'utf8').replace(/\r\n/g, '\n'), DESFAZER = fs.readFileSync('migrations_pending/2026-12-26_temporada_2612_DESFAZER.sql', 'utf8')
const x = await abre(), y = await abre(), olho = await abre(), q = async (s, v) => (await olho.query(s, v)).rows
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', CASA = '00000000-0000-4000-8000-0000000000ca', PILOTO = '00000000-0000-4000-8000-00000000f001', MEU = '00000000-0000-4000-8000-00000000f002'
const papel = r => `do $r$ begin create role ${r}; exception when duplicate_object then null; end $r$;`
const zera = async sql => { await olho.query(`drop schema if exists public cascade; create schema public; drop schema if exists auth cascade; create schema auth; ${['anon', 'authenticated', 'service_role'].map(papel).join('')}
  grant usage on schema public, auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('app.uid', true), '')::uuid $f$;
  create table profiles (id uuid primary key, video_credits integer); create table videos (id uuid primary key, user_id uuid not null, status text);
  create function add_video_credits(p_user uuid, p_amount integer) returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$ update public.profiles set video_credits = coalesce(video_credits, 0) + p_amount where id = p_user $f$;
  insert into auth.users values ('${A}'), ('${B}'), ('${CASA}'); insert into profiles values ('${A}', 5), ('${B}', 0), ('${CASA}', 0); insert into videos values ('${PILOTO}', '${CASA}', 'completed'), ('${MEU}', '${A}', 'completed');`); await olho.query(sql); await olho.query(sql) /* aplicar duas vezes não quebra */ }
const biblia = n => ({ nome: 'Four Minutes', elenco: [{ nome: 'June' }], episodios: Array.from({ length: n }, (_, i) => ({ titulo: 'E' + (i + 1) })) })
const cria = (c, p) => c.query('select season_create_order_2612($1) id', [JSON.stringify({ user_id: A, language: 'en', choices: {}, bible: biblia(8), episodes_total: 8, credits_per_episode: 18, ...p })]).then(r => r.rows[0].id)
const run = async (pedido, episode, attempt = 1, status = 'pending', user = A) => (await q('insert into season_runs (order_id, user_id, episode, attempt, status, generation_id) values ($1, $2, $3, $4, $5, $6) returning id', [pedido, user, episode, attempt, status, `season-${pedido}-${episode}-${attempt}`]))[0].id
const financia = (c, r) => c.query('select season_fund_run_2612($1) n', [r]).then(z => z.rows[0].n), tira = (c, r) => c.query('select season_unfund_run_2612($1) n', [r]).then(z => z.rows[0].n)
const saldo = async (u = A) => (await q('select video_credits c from profiles where id = $1', [u]))[0].c, erro = async (p, re, nome) => { await assert.rejects(p, e => re.test(e.message), nome) }
const pid = async c => (await c.query('select pg_backend_pid() p')).rows[0].p
const presa = async p => { for (let i = 0; i < 300; i++) { if ((await q('select wait_event_type w from pg_stat_activity where pid = $1', [p]))[0]?.w === 'Lock') return true; await new Promise(r => setTimeout(r, 10)) } return false }
const historia = (id = 'four-minutes', mais = {}) => { const h = { active: true, pilot_video_id: PILOTO, pilot_owner_id: CASA, pilot_url: 'https://x.test/p.mp4', ...mais }; return olho.query('insert into season_stories (id, active, language, title, line, bible, choices, pilot_video_id, pilot_owner_id, pilot_url) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [id, h.active, 'en', 'Four Minutes', 'The voice is her own.', JSON.stringify(biblia(8)), '{"visual":"photoreal"}', h.pilot_video_id, h.pilot_owner_id, h.pilot_url]) }
let n = 0
async function tudo(sql) {
  // o crédito
  await zera(sql); const p = await cria(olho), r1 = await run(p, 1)
  assert.deepEqual([await financia(x, r1), await financia(x, r1), await saldo()], [18, 0, 23], 'financiar duas vezes credita uma'); n++
  await erro(tira(x, r1), /season_run_not_failed/, 'não tira de gravação viva'); await olho.query("update season_runs set status = 'failed' where id = $1", [r1])
  assert.deepEqual([await tira(x, r1), await tira(x, r1), await saldo()], [18, 0, 5], 'tirar duas vezes tira uma'); n++
  await erro(financia(x, await run(p, 2, 1, 'failed')), /season_run_not_fundable/, 'gravação morta não recebe'); n++
  // gastou antes: tira o que houver, nunca abaixo de zero, e o resto fica anotado
  const r2 = await run(p, 1, 2); await financia(x, r2); await olho.query('update profiles set video_credits = 7 where id = $1', [A]); await olho.query("update season_runs set status = 'failed' where id = $1", [r2])
  assert.deepEqual([await tira(x, r2), await saldo(), (await q('select credits_funded - credits_returned d from season_runs where id = $1', [r2]))[0].d], [7, 0, 11]); await olho.query('update profiles set video_credits = 50 where id = $1', [A]); assert.deepEqual([await tira(x, r2), await saldo()], [11, 39]); n++
  // o teto: oito episódios e dois refeitos, nem um a mais
  await zera(sql); const t = await cria(olho); assert.deepEqual((await q('select credits_cap c, remakes_max m from season_orders'))[0], { c: 180, m: 2 })
  for (let e = 1; e <= 8; e++) { const r = await run(t, e); await financia(x, r); await olho.query("update season_runs set status = 'replaced' where id = $1", [r]) }
  for (const e of [1, 2]) await financia(x, await run(t, e, 2)); await erro(financia(x, await run(t, 3, 2)), /season_credit_cap/, 'passou do teto'); assert.equal(await saldo(), 185); n++
  // dono trocado, pedido parado, gravação que não existe
  await zera(sql); const d = await cria(olho); await erro(financia(x, await run(d, 1, 1, 'pending', B)), /season_run_owner/, 'gravação de outra conta'); await olho.query("update season_orders set status = 'paused'"); await erro(financia(x, await run(d, 2)), /season_run_not_fundable/, 'pedido parado'); await erro(financia(x, B), /season_run_missing/, 'não existe'); assert.equal(await saldo(), 5); n++
  // duas conexões na mesma gravação: a segunda espera, e credita uma vez só. E no teto: dois episódios ao mesmo tempo não o furam
  await zera(sql); const j = await cria(olho), rj = await run(j, 1); await x.query('begin'); assert.equal(await financia(x, rj), 18); const espera = financia(y, rj); espera.catch(() => {}); assert.equal(await presa(await pid(olho).then(async () => (await q("select pid from pg_stat_activity where query like 'select season_fund_run_2612%' and state = 'active' and pid <> pg_backend_pid()"))[0]?.pid)), true, 'a segunda devia esperar'); await x.query('commit'); assert.deepEqual([await espera, await saldo()], [0, 23]); n++
  await zera(sql); const k = await cria(olho); await olho.query('update season_orders set credits_cap = 18'); const [k1, k2] = [await run(k, 1), await run(k, 2)], v = []; await x.query('begin'); v.push(await financia(x, k1)); const seg = financia(y, k2).then(z => z, e => e.message); await new Promise(r => setTimeout(r, 200)); await x.query('commit'); assert.match(String(await seg), /season_credit_cap/, 'os dois juntos furaram o teto'); assert.deepEqual([v[0], await saldo()], [18, 23]); n++
  await zera(sql); const s = await cria(olho); for (let i = 0; i < 60; i++) { const r = await run(s, 1 + (i % 8), 1 + Math.floor(i / 8)); await Promise.allSettled([financia(x, r), financia(y, r)]); await olho.query("update season_runs set status = 'failed' where id = $1", [r]); await Promise.allSettled([tira(x, r), tira(y, r)]); assert.equal(await saldo(), 5, 'rodada ' + i) } n++
  // uma gravação viva ou entregue por episódio
  await zera(sql); const u = await cria(olho); await run(u, 1); await erro(run(u, 1, 2), /season_runs_one_live/, 'dois filmes do mesmo episódio'); await olho.query("update season_runs set status = 'failed'"); await run(u, 1, 2, 'delivered'); await erro(run(u, 1, 3), /season_runs_one_live/, 'episódio entregue não é refeito sem trocar'); n++
  // a história pronta
  await zera(sql); await historia(); const h = await cria(olho, { story_id: 'four-minutes', bible: biblia(4), language: 'xx', episodes_total: 4, face_video_id: MEU }), o = (await q('select * from season_orders'))[0], e1 = (await q('select * from season_runs'))[0]
  assert.deepEqual([o.episodes_total, o.episodes_delivered, o.language, o.face_video_id, o.face_owner_id, o.credits_cap, o.title], [8, 1, 'en', PILOTO, CASA, 162, 'Four Minutes'], 'tudo sai do estoque, nada de quem comprou'); assert.deepEqual([e1.episode, e1.status, e1.video_id, e1.credits_funded, e1.title], [1, 'delivered', PILOTO, 0, 'E1']); n++
  await erro(cria(olho, { story_id: 'four-minutes', user_id: B }), /season_story_sold/, 'vendida duas vezes'); await olho.query("update season_orders set status = 'cancelled' where id = $1", [h]); await cria(olho, { story_id: 'four-minutes', user_id: B }); n++
  await zera(sql); await historia(); const dois = await Promise.allSettled([cria(x, { story_id: 'four-minutes' }), cria(y, { story_id: 'four-minutes', user_id: B })]); assert.deepEqual([dois.filter(z => z.status === 'fulfilled').length, (await q('select count(*)::int n from season_orders'))[0].n], [1, 1], 'dois compradores ao mesmo tempo'); n++
  await historia('sem-piloto', { active: false, pilot_video_id: null, pilot_owner_id: null, pilot_url: null }); await erro(cria(olho, { story_id: 'sem-piloto' }), /season_story_unavailable/, 'história fora da lista'); await erro(olho.query("update season_stories set active = true where id = 'sem-piloto'"), /season_stories_ready/, 'sem piloto não vai à tela'); n++
  // a Stripe avisa duas vezes, ao mesmo tempo
  // a primeira ainda não fechou: a segunda espera e devolve o mesmo pedido, sem erro (o aviso com erro voltaria a ser enviado)
  await zera(sql); await x.query('begin'); const s1 = await cria(x, { stripe_session_id: 'cs_1' }), esperaS = cria(y, { stripe_session_id: 'cs_1' }); esperaS.catch(() => {}); await new Promise(r => setTimeout(r, 200)); await x.query('commit'); assert.equal(await esperaS, s1); assert.equal(await cria(y, { stripe_session_id: 'cs_1' }), s1); assert.equal((await q('select count(*)::int n from season_orders'))[0].n, 1); n++
  // o rosto: o filme dela serve, o de outra conta não
  await zera(sql); await cria(olho, { face_video_id: MEU }); await erro(cria(olho, { user_id: B, face_video_id: MEU }), /season_face_not_yours/, 'rosto de outra conta'); await erro(cria(olho, { bible: biblia(5) }), /season_orders_bible_size/, 'história com número errado de episódios'); n++
  // quem lê e quem escreve
  await zera(sql); await historia(); const l = await cria(olho, { story_id: 'four-minutes' }), como = async (papelDb, uid, s) => { await x.query('begin'); try { await x.query(`set local role ${papelDb}`); await x.query(`set local app.uid = '${uid}'`); return (await x.query(s)).rows } finally { await x.query('rollback') } }
  assert.deepEqual([(await como('authenticated', A, 'select id from season_orders')).length, (await como('authenticated', B, 'select id from season_orders')).length, (await como('authenticated', A, 'select id from season_runs')).length, (await como('authenticated', B, 'select id from season_runs')).length], [1, 0, 1, 0]); n++
  for (const [quem, s] of [['anon', 'select id from season_orders'], ['authenticated', 'select id from season_stories'], ['anon', 'select id from season_stories'], ['authenticated', `update season_orders set status = 'completed' where id = '${l}'`], ['authenticated', `select season_fund_run_2612('${l}')`], ['authenticated', `select season_unfund_run_2612('${l}')`], ['authenticated', "select season_create_order_2612('{}')"], ['anon', "select season_create_order_2612('{}')"]]) await erro(como(quem, A, s), /permission denied/, `${quem}: ${s}`); n++
  // desfazer: com pedido, recusa; vazio, limpa
  await erro(olho.query(DESFAZER), /archive them first/, 'desfazer apagaria pedido'); await olho.query('delete from season_orders'); await olho.query(DESFAZER); assert.equal((await q("select count(*)::int n from pg_class where relname like 'season%'"))[0].n, 0); n++
}
await tudo(SQL)
const certas = n, troca = (de, para) => { assert.ok(SQL.includes(de), 'contraprova sem alvo: ' + de); return SQL.split(de).join(para) }
const DEFEITOS = [['sem travar o pedido', troca(' for update of o;', ';')], ['financia de novo', troca('  if v_run.credits_funded > 0 then\n    return 0;\n  end if;\n', '')], ['sem teto', troca('if v_live + v_order.credits_per_episode > v_order.credits_cap then', 'if false then')], ['tira de gravação viva', troca("if v_run.status <> 'failed' then", 'if false then')],
  ['saldo negativo', troca('v_take := least(v_owed, v_have);', 'v_take := v_owed;')], ['vende duas vezes', troca(' and status <> \'cancelled\';\ncreate index', " and status = 'x';\ncreate index").split("if exists (select 1 from season_orders where story_id = v_story.id and status <> 'cancelled') then").join('if false then')], ['rosto de outra conta', troca('where id = v_face and user_id = v_user', 'where id = v_face')],
  ['função aberta', troca(' from public, anon, authenticated;\ngrant execute', ' from anon;\ngrant execute')], ['pedido de todos', troca('using (user_id = auth.uid())', 'using (true)')], ['sem a trava da Stripe', troca("    perform pg_advisory_xact_lock(hashtextextended('season:' || v_session, 0));\n", '')], ['dono não conferido', troca('if v_run.user_id <> v_order.user_id then', 'if false then')]]
for (const [nome, sql] of DEFEITOS) { let caiu = false; try { await tudo(sql) } catch { caiu = true; for (const c of [x, y]) await c.query('rollback').catch(() => {}) } assert.equal(caiu, true, 'contraprova sobreviveu: ' + nome) }
for (const c of [x, y, olho]) await c.end()
console.log(`ok: banco da temporada, ${certas} conferências, ${DEFEITOS.length}/${DEFEITOS.length} contraprovas`)
