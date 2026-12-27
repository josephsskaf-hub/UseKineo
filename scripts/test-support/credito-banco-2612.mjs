// KINEO-CREDITO-POR-SEGUNDO-2612 — o banco do crédito para os testes: a conta (retrato e tranca de 22/12) com as tabelas e as funções de débito e estorno como estão no
// ar (lidas em 26/12; só estrutura, nenhuma linha). A migração desta mudança roda por cima. Serve ao Postgres em memória e ao de verdade.
import fs from 'node:fs'
const ler = (a) => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n')
/** Na fila ou já aplicada (depois de aplicada, a migração muda de pasta e de nome). */
const acha = (fim, qual = 'credito_por_segundo_2612') => ['supabase/migrations', 'migrations_pending'].flatMap((d) => fs.readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith(`${qual}${fim}.sql`))
export const MIGRACAO = acha(''), DESFAZER = acha('_DESFAZER'), CONFERIR = acha('_CONFERIR')
const TRANCA = 'supabase/migrations/20261222202755_conta_trancada_2212.sql', AJUSTE = 'migrations_pending/2026-12-25_ajuste_preco_junto_2512.sql', APPLE = 'supabase/migrations/20261223030000_compra_apple_2312.sql'
export const EU = '00000000-0000-4000-8000-00000000000a', OUTRA = '00000000-0000-4000-8000-00000000000b'

const TABELAS = `
create table if not exists public.credit_debits (render_id text primary key, user_id uuid not null references auth.users(id) on delete cascade, kind text not null check (kind = any (array['video', 'avatar'])), amount integer not null, created_at timestamptz not null default now(), refunded_at timestamptz);
create table if not exists public.events (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null, name text not null, metadata jsonb default '{}'::jsonb, path text, session_id text, created_at timestamptz default now());
create table public.render_jobs (render_id text primary key, user_id uuid, cost integer);
create table public.stripe_events (id text primary key, received_at timestamptz default now());
create table public.season_charges (render_id text primary key);
create table public.season_runs (charge_ref text, status text, reserve text);
alter table public.credit_debits enable row level security; alter table public.events enable row level security; alter table public.stripe_events enable row level security;
grant select, insert, update, delete on public.credit_debits, public.events, public.render_jobs, public.stripe_events, public.season_charges, public.season_runs to service_role;
create function public.add_video_credits(p_user uuid, p_amount integer) returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$ update public.profiles set video_credits = coalesce(video_credits, 0) + p_amount where id = p_user; $f$;
create function public.debit_video_credits_service(p_render text, p_cost integer, p_user uuid) returns integer language plpgsql security definer set search_path to 'public' as $f$
declare v_balance int; v_cost int;
begin
  if p_user is null then raise exception 'user required'; end if;
  if p_cost is null or p_cost < 0 then raise exception 'invalid cost'; end if;
  select rj.cost into v_cost from render_jobs rj where rj.render_id::text = p_render and rj.user_id = p_user;
  v_cost := coalesce(v_cost, p_cost);
  begin
    insert into credit_debits (render_id, user_id, kind, amount) values (p_render, p_user, 'video', v_cost);
  exception when unique_violation then
    select video_credits into v_balance from profiles where id = p_user;
    return coalesce(v_balance, 0);
  end;
  update profiles set video_credits = greatest(coalesce(video_credits, 0) - v_cost, 0) where id = p_user returning video_credits into v_balance;
  return coalesce(v_balance, 0);
end $f$;
revoke all on function public.add_video_credits(uuid, integer), public.debit_video_credits_service(text, integer, uuid) from public, anon, authenticated;
grant execute on function public.add_video_credits(uuid, integer), public.debit_video_credits_service(text, integer, uuid) to service_role;`
/** O estorno e o ajuste de preço que estão no ar são os da migração da temporada, por cima dos de 25/12. Aqui entram só as duas funções dela, tiradas do arquivo. */
const DA_TEMPORADA = () => {
  const t = ler(acha('', '_temporada_2612'))
  return ['refund_render_credits', 'adjust_cinematic_price_2512'].map((nome) => { const i = t.indexOf(`create or replace function public.${nome}(`); if (i < 0) throw new Error('a migração da temporada não tem ' + nome); return t.slice(i, t.indexOf(';', t.lastIndexOf('$function$', t.indexOf('\nrevoke all', i))) + 1) }).join('\n')
}
/** Só as cobranças (tabelas, débito, estorno e ajuste de preço), para um banco que já tem a conta, a tranca e a Apple. */
export const cobrancas = () => [TABELAS, ler(AJUSTE), DA_TEMPORADA()].join('\n')
/** O banco inteiro, pronto para a migração. `papeis` = criar os papéis do Supabase (num Postgres de verdade eles sobrevivem ao teste anterior). */
export function bancoDoCredito({ tranca = true, papeis = true } = {}) {
  const base = ler('scripts/test-support/conta-trancada-base-2212.sql').replace(/^create role (\w+) (.*);$/gm, (linha, nome, resto) => (papeis ? linha : `do $r$ begin create role ${nome} ${resto}; exception when duplicate_object then null; end $r$;`))
  return [base, ...(tranca ? ['begin;' + ler(TRANCA) + '\n;commit;'] : []), TABELAS, ler(AJUSTE), DA_TEMPORADA(), 'begin;' + ler(APPLE) + '\n;commit;',
    `insert into auth.users (id, email) values ('${EU}', 'a@exemplo.test'), ('${OUTRA}', 'b@exemplo.test')`]
}
/** Um arquivo de banco como o apply_migration o roda: inteiro, numa transação. */
export const numaTransacao = (sql) => 'begin;' + sql + '\n;commit;'
/** Os tamanhos de filme e o preço de cada um nas duas regras, tirados do código que cobra: [segundos, na de hoje, na nova]. */
export const precos = (custo, segundos = [15, 30, 35, 45, 60, 90]) => segundos.map((s) => [s, custo('cinematic_ai', true, s, 'filme'), custo('cinematic_ai', true, s, 'segundo')])
