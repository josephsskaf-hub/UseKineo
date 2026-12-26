// TEMPORADA-2612 — a tabela dos rascunhos num Postgres de verdade: uma escrita por pessoa, só o servidor lê, e o desfazer não apaga história de ninguém.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const endereco = process.env.PG_DUAS_CONEXOES
if (!endereco) { console.log('PULADO: sem PG_DUAS_CONEXOES; roda no GitHub com um Postgres de teste'); process.exit(0) }
assert.match(new URL(endereco).hostname, /^(?:localhost|127\.0\.0\.1)$/, 'só banco de teste local')
const pg = (await import(process.env.PG_PACOTE ? pathToFileURL(process.env.PG_PACOTE).href : 'pg')).default
const c = new pg.Client({ connectionString: endereco }); await c.connect()
const SQL = fs.readFileSync('migrations_pending/2026-12-26_temporada_rascunhos_2612.sql', 'utf8'), DESFAZER = fs.readFileSync('migrations_pending/2026-12-26_temporada_rascunhos_2612_DESFAZER.sql', 'utf8'), A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b'
const papel = r => `do $r$ begin create role ${r}; exception when duplicate_object then null; end $r$;`, erro = (p, re, n) => assert.rejects(p, e => re.test(e.message), n)
const novo = (u, m = {}) => c.query('insert into season_drafts (user_id, status, idea, choices, season) values ($1, $2, $3, $4, $5) returning id', [u, m.status ?? 'writing', m.idea ?? 'a keeper', m.choices ?? '{}', m.season ?? null])
const como = async (p, s) => { await c.query('begin'); try { await c.query('set local role ' + p); return (await c.query(s)).rows } finally { await c.query('rollback') } }
let n = 0
async function tudo(sql) {
  await c.query(`drop schema if exists public cascade; create schema public; drop schema if exists auth cascade; create schema auth; ${['anon', 'authenticated', 'service_role'].map(papel).join('')} alter role service_role bypassrls; grant usage on schema public to anon, authenticated, service_role; create table auth.users (id uuid primary key); insert into auth.users values ('${A}'), ('${B}')`); await c.query(sql); await c.query(sql)
  await novo(A); await erro(novo(A), /season_drafts_one_writing/, 'duas escritas da mesma pessoa'); await novo(B); await c.query("update season_drafts set status = 'failed' where user_id = $1", [A]); await novo(A); n++
  await erro(novo(B, { status: 'ready' }), /season_drafts_ready/, 'pronta sem história'); await novo(B, { status: 'ready', season: '{"nome":"x"}' }); await erro(novo(B, { status: 'ready', season: '[]' }), /season_drafts_ready/); await erro(novo(B, { status: 'failed', idea: '' }), /idea/); await erro(novo(B, { status: 'x' }), /status/); n++
  for (const p of ['anon', 'authenticated']) for (const s of ['select id from season_drafts', 'delete from season_drafts', "update season_drafts set status = 'ready'"]) await erro(como(p, s), /permission denied/, p + ' ' + s); assert.equal((await como('service_role', 'select id from season_drafts')).length, 4); await erro(como('service_role', 'truncate season_drafts'), /permission denied/); n++
  await erro(c.query(DESFAZER), /archive them first/); await c.query("update season_drafts set status = 'failed'"); await erro(c.query(DESFAZER), /archive them first/, 'só failed, mas com história guardada'); await c.query('delete from auth.users'); assert.equal((await c.query('select count(*)::int n from season_drafts')).rows[0].n, 0, 'a conta excluída leva os rascunhos'); await c.query(DESFAZER); await c.query(DESFAZER); assert.equal((await c.query("select count(*)::int n from pg_class where relname = 'season_drafts'")).rows[0].n, 0); n++
}
await tudo(SQL); const certas = n, troca = (a, b) => { assert.ok(SQL.includes(a), a); return SQL.split(a).join(b) }
const D = [['duas escritas', troca('create unique index if not exists season_drafts_one_writing', 'create index if not exists season_drafts_one_writing')], ['aberta', troca('from anon, authenticated, public, service_role;', 'from public, service_role; grant select on table public.season_drafts to authenticated;').replace('enable row level security', 'disable row level security')], ['pronta vazia', troca("status <> 'ready' or", 'true or')], ['sobra da conta excluída', troca(' on delete cascade', '')]]
for (const [nome, sql] of D) { let caiu = false; try { await tudo(sql) } catch { caiu = true; await c.query('rollback').catch(() => {}) } assert.equal(caiu, true, 'contraprova sobreviveu: ' + nome) }
await c.end(); console.log(`ok: rascunhos da temporada, ${certas} conferências, ${D.length}/${D.length} contraprovas`)
