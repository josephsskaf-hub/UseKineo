// KINEO-CREDITO-POR-SEGUNDO-2612 — a troca de regra de uma compra num Postgres de verdade, com conexões ao mesmo tempo: dois avisos, compra e débito, compra e estorno,
// e o desfazer com uma compra no meio. Roda com PG_DUAS_CONEXOES (banco vazio, de teste) e o pacote pg; sem eles avisa e sai. O que cabe numa conexão só está em
// scripts/test-credito-por-segundo-2612.mjs (parte "banco").
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { CONFERIR, DESFAZER, EU, MIGRACAO, OUTRA, bancoDoCredito, numaTransacao, precos } from './test-support/credito-banco-2612.mjs'
import { convertido } from './test-support/regra-no-banco-2612.mjs'
const endereco = process.env.PG_DUAS_CONEXOES
if (!endereco) { console.log('PULADO: sem PG_DUAS_CONEXOES; roda no GitHub com um Postgres de teste'); process.exit(0) }
assert.match(new URL(endereco).hostname, /^(?:localhost|127\.0\.0\.1)$/, 'só banco de teste local')
const pg = (await import(process.env.PG_PACOTE ? pathToFileURL(process.env.PG_PACOTE).href : 'pg')).default
const abre = async () => { const c = new pg.Client({ connectionString: endereco }); await c.connect(); await c.query("set lock_timeout = '9s'"); return c }
const ler = (a) => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n'), x = await abre(), y = await abre(), olho = await abre(), q = async (s, v) => (await olho.query(s, v)).rows
const base = async () => { await olho.query('drop schema if exists public cascade; create schema public; drop schema if exists auth cascade'); for (const s of bancoDoCredito({ papeis: false })) await olho.query(s) }
const zera = async (sql) => { await base(); await olho.query(numaTransacao(sql)); await olho.query(numaTransacao(sql)) /* aplicar duas vezes não quebra */ }

const conta = async (id = EU) => (await q('select video_credits v, credit_rule r from public.profiles where id = $1', [id]))[0], poe = (v, r = null, id = EU) => q('update public.profiles set video_credits = $1, credit_rule = $2, credit_rule_since = null, stripe_subscription_id = null, plan = $3, is_pro = false where id = $4', [v, r, 'free', id])
const troca = (c, regra = 'segundo', id = EU) => c.query("select public.set_credit_rule_2612($1, $2, '{\"source\":\"stripe\"}') n", [id, regra]).then((r) => r.rows[0].n), debita = (c, ref, custo) => c.query('select public.debit_video_credits_service($1, $2, $3) n', [ref, custo, EU]).then((r) => r.rows[0].n), estorna = (c, ref) => c.query('select public.refund_render_credits($1) n', [ref]).then((r) => r.rows[0].n)
const registros = async (nome = 'credit_rule_changed') => (await q('select metadata m from public.events where name = $1 order by created_at', [nome])).map((z) => [z.m.before ?? z.m.refunded, z.m.after ?? z.m.added])
/** Espera a conexão parar numa trava: só então as duas estão mesmo ao mesmo tempo. */
const parou = async (c, nome) => { for (let i = 0; i < 150; i++) { if ((await q("select 1 from pg_stat_activity where pid = $1 and wait_event_type = 'Lock'", [c.processID])).length) return; await new Promise((r) => setTimeout(r, 20)) } throw new Error('não esperou a trava: ' + nome) }
/** Roda `depois` numa conexão enquanto a outra segura a linha com `antes`. */
const juntos = async (antes, depois, nome, cAntes = x, cDepois = y) => { await cAntes.query('begin'); const a = await antes(cAntes); const p = depois(cDepois).then((v) => ({ v }), (e) => ({ e })); await parou(cDepois, nome); await cAntes.query('commit'); const r = await p; if (r.e) throw r.e; return [a, r.v] }
/** O que o aviso de compra da Stripe faz no banco (app/api/stripe/webhook/route.ts): troca a regra, lê o saldo e soma a cota sobre o que leu. */
const aviso = async (c, cota = 60, noMeio = async () => {}) => {
  await troca(c)
  for (let volta = 1; volta <= 5; volta++) {
    const { v, s } = (await c.query('select video_credits v, stripe_subscription_id s from public.profiles where id = $1', [EU])).rows[0]; if (s === 'sub') return 'já tinha'
    await noMeio(volta); const r = await c.query("update public.profiles set video_credits = $1, stripe_subscription_id = 'sub', is_pro = true, plan = 'starter', has_paid = true where id = $2 and video_credits is not distinct from $3 and stripe_subscription_id is not distinct from $4 returning id", [(v ?? 0) + cota, EU, v, s]); if (r.rowCount) return 'somou'
  }
  throw new Error('a conta não parou de mudar')
}
const rejeita = (p, re, nome) => assert.rejects(p, (e) => re.test(e.message), nome)
const custo = createOfflineLoader()('lib/credits/engineCost.ts').creditCostForDuration, TAMANHOS = precos(custo)
assert.deepEqual(TAMANHOS, [[15, 10, 15], [30, 18, 30], [35, 21, 35], [45, 27, 45], [60, 35, 60], [90, 53, 90]])
let n = 0

async function tudo(sql, desfazer) {
  // qualquer saldo de 0 a 500 faz pelo menos tantos filmes quanto fazia, em cada tamanho; repetir não muda nada
  await zera(sql); await q(`insert into auth.users (id) select ('00000000-0000-4000-9000-' || lpad(g::text, 12, '0'))::uuid from generate_series(0, 500) g`); await q("update public.profiles set video_credits = right(id::text, 12)::integer where id::text like '%-9000-%'")
  for (let volta = 1; volta <= 2; volta++) { const r = await q("select right(id::text, 12)::integer s, public.set_credit_rule_2612(id, 'segundo') n from public.profiles where id::text like '%-9000-%' order by 1"); assert.equal(r.length, 501); for (const { s, n: f } of r) { assert.equal(f.changed, volta === 1); assert.equal(f.after, convertido(s), `saldo ${s}`) } }
  let filmes = 0; for (const { s, v } of await q("select right(id::text, 12)::integer s, video_credits v from public.profiles where id::text like '%-9000-%'")) for (const [seg, hoje, nova] of TAMANHOS) { filmes++; assert.ok(Math.floor(v / nova) >= Math.floor(s / hoje), `${s} créditos, ${seg} s`) } assert.equal(filmes, 501 * 6); assert.equal((await registros()).length, 501); n++

  // dois avisos da mesma compra: o segundo espera a linha, encontra a conta já trocada e não converte; a cota entra uma vez
  await zera(sql); await poe(100); const [um, dois] = await juntos(troca, troca, 'dois avisos'); assert.deepEqual([um.changed, um.after, dois.changed, dois.after], [true, 172, false, 172]); assert.deepEqual(await registros(), [[100, 172]]); n++
  await zera(sql); await poe(100); let leram = 0, solta; const osDois = new Promise((r) => { solta = r }), junta = async (volta) => { if (volta > 1) return; if (++leram === 2) solta(); await osDois } // os dois leem antes de qualquer um gravar
  assert.deepEqual((await Promise.all([aviso(x, 60, junta), aviso(y, 60, junta)])).sort(), ['já tinha', 'somou']); assert.deepEqual(await conta(), { v: 232, r: 'segundo' }); assert.deepEqual(await registros(), [[100, 172]]); assert.equal(await aviso(x), 'já tinha'); assert.equal((await conta()).v, 232); n++

  // compra e débito ao mesmo tempo, nas três ordens: nem o débito, nem a conversão, nem a cota se perdem
  await zera(sql); await poe(100); await juntos((c) => debita(c, 'cinematic-1', 35), aviso, 'débito antes'); assert.deepEqual(await conta(), { v: convertido(65) + 60, r: 'segundo' }); assert.deepEqual(await registros(), [[65, 112]], 'o registro diz o saldo que foi mesmo convertido')
  await zera(sql); await poe(100); await juntos(troca, (c) => debita(c, 'cinematic-1', 35), 'conversão antes'); assert.equal((await conta()).v, 172 - 35); await aviso(x); assert.equal((await conta()).v, 172 - 35 + 60)
  await zera(sql); await poe(100); assert.equal(await aviso(x, 60, async (volta) => { if (volta === 1) await debita(y, 'cinematic-1', 35) }), 'somou'); assert.deepEqual([await conta(), (await q('select amount a from public.credit_debits')).length], [{ v: 172 - 35 + 60, r: 'segundo' }, 1], 'débito entre a leitura e a soma'); n++

  // compra e estorno ao mesmo tempo, de um filme cobrado antes: nas duas ordens a pessoa fica com o que teria se o filme tivesse voltado antes
  await zera(sql); await poe(100); await debita(x, 'cinematic-1', 35); await juntos((c) => estorna(c, 'cinematic-1'), aviso, 'estorno antes'); assert.equal((await conta()).v, 172 + 60); assert.deepEqual(await registros('credit_rule_refund_converted'), [])
  await zera(sql); await poe(100); await debita(x, 'cinematic-1', 35); await juntos(troca, (c) => estorna(c, 'cinematic-1'), 'conversão antes do estorno'); assert.equal((await conta()).v, convertido(65) + 60); assert.deepEqual(await registros('credit_rule_refund_converted'), [[35, 25]])
  const [e1, e2] = await Promise.all([estorna(x, 'cinematic-1'), estorna(y, 'cinematic-1')]); assert.deepEqual([e1, e2, (await conta()).v], [0, 0, convertido(65) + 60], 'dois estornos do mesmo filme'); n++
  // o débito que a compra esperou é de antes dela, mesmo que a compra tenha começado primeiro
  await zera(sql); await poe(100); await x.query('begin'); await x.query('select 1'); await new Promise((r) => setTimeout(r, 30)); await y.query('begin'); await debita(y, 'cinematic-1', 35); const espera = troca(x); await parou(x, 'a compra espera o débito'); await y.query('commit'); await espera; await x.query('commit'); await estorna(y, 'cinematic-1'); assert.equal((await conta()).v, convertido(65) + 60); n++

  // quem chama: só o servidor
  const como = async (papel, s) => { await x.query('begin'); try { await x.query('set local role ' + papel); return (await x.query(s)).rows } finally { await x.query('rollback') } }
  for (const papel of ['anon', 'authenticated']) for (const s of [`select public.set_credit_rule_2612('${EU}', 'segundo')`, 'select public.credit_rule_refund_2612()']) await rejeita(como(papel, s), /permission denied/, papel + ': ' + s)
  await rejeita(como('service_role', 'select public.credit_rule_refund_2612()'), /permission denied|trigger functions can only be called as triggers/); assert.equal((await como('service_role', `select public.set_credit_rule_2612('${OUTRA}', 'segundo') n`))[0].n.changed, true); assert.equal((await conta(OUTRA)).r, null, 'a prova não ficou')
  const f = await q("select prosecdef d, proconfig c, pg_get_userbyid(proowner) = current_user o from pg_proc where proname in ('set_credit_rule_2612', 'credit_rule_refund_2612')"); assert.equal(f.length, 2); for (const z of f) assert.deepEqual([z.d, z.c, z.o], [true, ['search_path=public, pg_temp'], true]); n++

  // a migração com um débito no meio: ela espera a cobrança, e o débito termina. Travar a conta primeiro deixaria um esperando o outro
  await base(); await q('update public.profiles set video_credits = 100 where id = $1', [EU]); await x.query('begin'); await x.query("insert into public.credit_debits (render_id, user_id, kind, amount) values ('cinematic-1', $1, 'video', 35)", [EU]); const entra = y.query(numaTransacao(sql)).then(() => null, (e) => e); await parou(y, 'a migração espera')
  const gasto = await x.query('update public.profiles set video_credits = video_credits - 35 where id = $1', [EU]).then(() => null, (e) => e); await x.query(gasto ? 'rollback' : 'commit'); const erroDaMigracao = await entra; if (erroDaMigracao) await y.query('rollback').catch(() => {}); assert.deepEqual([gasto?.message, erroDaMigracao?.message], [undefined, undefined]); assert.deepEqual(await conta(), { v: 65, r: null }); n++

  // desfazer com uma compra no meio: ela termina antes, é vista, e nada é removido
  const confere = async () => (await q(ler(CONFERIR))).map((z) => z.estado)
  await zera(sql); await poe(35); await x.query('begin'); await troca(x); const tira = y.query(desfazer).then(() => null, (e) => e); await parou(y, 'o desfazer espera'); await x.query('commit'); const recusa = await tira; await y.query('rollback').catch(() => {}); assert.match(String(recusa?.message), /accounts on the per-second rule/); assert.deepEqual(await conta(), { v: 60, r: 'segundo' }); assert.deepEqual(await confere(), [...Array(8).fill('certo'), '1']); n++
  // o contrário: a compra que chega com o desfazer em andamento espera, não encontra a função e não soma nada
  await poe(35); await x.query('begin'); await x.query(desfazer); const chega = aviso(y).then(() => null, (e) => e); await parou(y, 'a compra espera o desfazer'); await x.query('commit'); assert.match(String((await chega)?.message), /set_credit_rule_2612|credit_rule/); assert.deepEqual(await q('select video_credits v, stripe_subscription_id s from public.profiles where id = $1', [EU]), [{ v: 35, s: null }]); assert.deepEqual(await confere(), [...Array(7).fill('falta'), 'certo', '0']); await y.query(desfazer); n++
}
const SQL = ler(MIGRACAO), VOLTA = ler(DESFAZER)
await tudo(SQL, VOLTA)
const certas = n
{ // uma transação esquecida aberta: o desfazer desiste em 5 s, sem tirar nada
  await zera(SQL); await x.query('begin'); await x.query('update public.profiles set name = name'); const i = Date.now(); await rejeita(y.query(VOLTA), /lock timeout/); assert.ok(Date.now() - i < 8000); await x.query('commit'); assert.equal((await conta()).r, null) }

const muda = (texto, de, para) => { assert.equal(texto.split(de).length, 2, 'contraprova sem alvo único: ' + de); return texto.replace(de, () => para) }
const DEFEITOS = [
  ['o segundo aviso converte de novo', muda(SQL, " and coalesce(credit_rule, 'filme') <> p_rule\n", '\n'), VOLTA],
  ['o registro diz um saldo que já não era', muda(SQL, "into v_de, v_antes from public.profiles where id = p_user for update;", 'into v_de, v_antes from public.profiles where id = p_user;'), VOLTA],
  ['a conversão usa o saldo lido, e não o da linha', muda(SQL, 'then ceil(video_credits::numeric * 60 / 35)::integer', 'then ceil(v_antes::numeric * 60 / 35)::integer').replace('where id = p_user for update;', 'where id = p_user;'), VOLTA],
  ['o estorno não espera a compra', muda(SQL, 'from public.profiles where id = new.user_id for update;', 'from public.profiles where id = new.user_id;'), VOLTA],
  ['o débito que a compra esperou conta como de depois', muda(SQL, 'credit_rule_since = clock_timestamp()', 'credit_rule_since = now()'), VOLTA],
  ['a migração trava a conta antes da cobrança', muda(SQL, 'lock table public.credit_debits in share row exclusive mode;\nlock table public.profiles in access exclusive mode;\n', ''), VOLTA],
  ['o desfazer confere antes de travar', SQL, muda(VOLTA, '  lock table public.profiles in access exclusive mode;\n', '')],
  ['qualquer pessoa troca a regra', muda(SQL, 'revoke all on function public.set_credit_rule_2612(uuid, text, jsonb) from public, anon, authenticated;', ''), VOLTA],
  ['a função procura tabela em qualquer lugar', SQL.replace("language plpgsql\nsecurity definer\nset search_path to 'public', 'pg_temp'\nas $function$\ndeclare\n  v_de text;", 'language plpgsql\nsecurity definer\nas $function$\ndeclare\n  v_de text;'), VOLTA],
]
const vivos = []
for (const [nome, sql, desfazer] of DEFEITOS) {
  assert.ok(sql !== SQL || desfazer !== VOLTA, 'contraprova igual: ' + nome); let acusou = null
  try { await tudo(sql, desfazer) } catch (e) { acusou = String(e?.message ?? e).replace(/\s+/g, ' ').slice(0, 160) }
  for (const c of [x, y]) await c.query('rollback').catch(() => {})
  console.log(acusou ? `acusada: ${nome} → ${acusou}` : `VIVA: ${nome}`); if (!acusou) vivos.push(nome)
}
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
for (const c of [x, y, olho]) await c.end()
console.log(`ok: a troca de regra no banco, ${certas} conferências, ${DEFEITOS.length}/${DEFEITOS.length} contraprovas`)
