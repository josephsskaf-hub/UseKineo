// AJUSTE-PRECO-JUNTO-2512 — o ajuste do filme encurtado e o estorno chegando JUNTOS, em duas conexões de um Postgres de verdade, nas duas ordens. O banco em memória dos outros testes tem uma
// conexão só, e não prova espera. Roda com PG_DUAS_CONEXOES (endereço de um banco vazio, de teste) e o pacote pg; sem eles, avisa e sai, porque o outro teste já cobre a conta.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BASE } from './test-support/credito-base-2512.mjs'
const endereco = process.env.PG_DUAS_CONEXOES
if (!endereco) { console.log('PULADO: sem PG_DUAS_CONEXOES; roda no GitHub com um Postgres de teste'); process.exit(0) }
assert.match(new URL(endereco).hostname, /^(?:localhost|127\.0\.0\.1)$/, 'só banco de teste local')
const pg = (await import(process.env.PG_PACOTE ? pathToFileURL(process.env.PG_PACOTE).href : 'pg')).default
const abre = async () => { const c = new pg.Client({ connectionString: endereco }); await c.connect(); return c }
const U = '00000000-0000-4000-8000-00000000000a', SQL = fs.readFileSync('migrations_pending/2026-12-25_ajuste_preco_junto_2512.sql', 'utf8'), DESFAZER = fs.readFileSync('migrations_pending/2026-12-25_ajuste_preco_junto_2512_DESFAZER.sql', 'utf8')
const x = await abre(), y = await abre(), olho = await abre()
const pid = async (c) => (await c.query('select pg_backend_pid() p')).rows[0].p
/** Espera a outra conexão ficar presa na trava da linha: é a prova de que as duas se encontraram. */
const presa = async (p) => { for (let i = 0; i < 200; i++) { const r = await olho.query("select wait_event_type w from pg_stat_activity where pid = $1", [p]); if (r.rows[0]?.w === 'Lock') return true; await new Promise((k) => setTimeout(k, 10)) } return false }
const REF = 'cinematic-abc'
const prepara = async (cobrado = 70) => { await olho.query('truncate events, credit_debits, profiles'); await olho.query('insert into profiles values ($1, $2)', [U, 100 - cobrado]); await olho.query("insert into credit_debits (render_id, user_id, kind, amount) values ($1, $2, 'video', $3)", [REF, U, cobrado]) }
const saldo = async () => (await olho.query('select video_credits c from profiles')).rows[0].c, registros = async () => Number((await olho.query("select count(*) n from events where name = 'cinematic_duration_price_adjusted'")).rows[0].n)
const ajusta = (c, entregue = 42) => c.query('select public.adjust_cinematic_price_2512($1, $2, $3) n', [REF, U, entregue]).then((r) => r.rows[0].n), estorna = (c) => c.query('select public.refund_render_credits($1) n', [REF]).then((r) => r.rows[0].n)
let n = 0
async function juntos(nome, primeiro, segundo, fim, espera) {
  await prepara(); const p = await pid(y); await x.query('begin'); const a = await primeiro(x), b = segundo(y); b.catch(() => {})
  assert.equal(await presa(p), true, nome + ': a segunda conexão devia esperar a primeira'); await x.query(fim); const vb = await b
  assert.deepEqual([a, vb, await saldo(), await registros()], espera, nome); n++
}
async function tudo() {
  await juntos('ajuste primeiro, estorno espera e devolve o resto', (c) => ajusta(c), estorna, 'commit', [28, 42, 100, 1])
  await juntos('estorno primeiro, ajuste espera e não há o que ajustar', estorna, (c) => ajusta(c), 'commit', [70, 0, 100, 0])
  await juntos('ajuste que volta atrás: o estorno devolve o débito inteiro', (c) => ajusta(c), estorna, 'rollback', [28, 70, 100, 0])
  await juntos('estorno que volta atrás: o ajuste vale', estorna, (c) => ajusta(c), 'rollback', [70, 28, 58, 1])
  await juntos('dois ajustes: um só credita', (c) => ajusta(c), (c) => ajusta(c), 'commit', [28, 0, 58, 1])
  await juntos('dois estornos: um só devolve', estorna, estorna, 'commit', [70, 0, 100, 0])
  // sem ordem combinada: 200 rodadas soltas, ajuste, estorno e repetições ao mesmo tempo. O saldo sempre fecha em 100
  for (let i = 0; i < 200; i++) { const cobrado = [70, 54, 35, 18][i % 4], entregue = [42, 42, 21, 10][i % 4]; await prepara(cobrado); const passos = i % 2 ? [() => ajusta(x, entregue), () => estorna(y)] : [() => estorna(x), () => ajusta(y, entregue)]
    const r = await Promise.all(passos.map((f) => f())); await estorna(x); await ajusta(y, entregue); assert.equal(await saldo(), 100, `rodada ${i}: ${r}`); n++ }
}
await olho.query('drop schema public cascade; create schema public;'); await olho.query(BASE.replace(/create role (\w+);/g, (_m, r) => `do $r$ begin create role ${r}; exception when duplicate_object then null; end $r$;`)); await olho.query(SQL); await tudo()
// a ordem da subida: a função nova entra com o código velho no ar, que credita e registra em dois passos; e o DESFAZER devolve o estorno de antes, sem deixar função sobrando
await prepara(); await olho.query('select public.add_video_credits($1, 28)', [U]); await olho.query("insert into events (user_id, name, metadata) values ($1, 'cinematic_duration_price_adjusted', $2)", [U, { billing_reference: REF, charged: 70, delivered_price: 42, refunded: 28 }]); assert.deepEqual([await estorna(x), await saldo()], [42, 100]); n++
await olho.query(DESFAZER); await prepara(); assert.deepEqual([await estorna(x), await saldo()], [70, 100]); assert.equal(Number((await olho.query("select count(*) n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like '%2512%'")).rows[0].n), 0); n++
// contraprovas: sem a trava da linha, ou com o estorno que não olha o registro, alguma rodada não fecha
const T = SQL.replace(/\r\n/g, '\n'), troca = (de, para) => { assert.equal(T.split(de).length, 2, 'contraprova sem alvo: ' + de); return T.replace(de, () => para) }
for (const [nome, sql] of [['sem a trava', troca(' and refunded_at is null\n   for update;', ' and refunded_at is null;')], ['estorno cego', troca('coalesce(min(d), 0)', '0')]]) {
  await olho.query(sql); let caiu = false; try { await tudo() } catch { caiu = true; await x.query('rollback').catch(() => {}) } assert.equal(caiu, true, 'contraprova sobreviveu: ' + nome) }
for (const c of [x, y, olho]) await c.end()
console.log(`ok: duas conexões, ${n} encontros, 2/2 contraprovas`)
