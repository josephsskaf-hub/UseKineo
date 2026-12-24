-- KINEO-COMPRA-APPLE-2312 — desfaz supabase/migrations/20261223030000_compra_apple_2312.sql. NÃO APLICAR junto com ela.
-- Antes: KINEO_APPLE_PURCHASE desligada no site. Tira os gatilhos e as funções; plano e crédito das contas ficam como estão.
-- As cinco tabelas guardam o registro das cobranças: só saem se estiverem vazias. Com linha dentro, ficam trancadas e sem uso.
set local lock_timeout = '5s';
drop trigger if exists zz_apple_keep_plan on public.profiles;
drop trigger if exists zz_apple_track_spent on public.profiles;
drop trigger if exists zz_apple_site_renewal on public.profiles;
alter table public.profiles drop column if exists apple_site_quota; -- sempre vazia
drop function if exists public.apple_keep_plan();
drop function if exists public.apple_track_balance();
drop function if exists public.apple_site_renewal();
drop function if exists public.apple_track(uuid, integer);
drop function if exists public.apple_refill_month(text, text, integer, integer);
drop function if exists public.apple_restore_transaction(text, text, text, timestamptz);
drop function if exists public.apple_revert_transaction(text, text, text, timestamptz);
drop function if exists public.apple_expire_due(text, text);
drop function if exists public.apple_set_state(text, text, text, boolean, text, timestamptz, timestamptz, timestamptz);
drop function if exists public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz);
drop function if exists public.apple_decide(text, text, text, timestamptz);
drop function if exists public.apple_close_quota(text, text, text);
drop function if exists public.apple_drop_plan(uuid, text, text, text);
drop function if exists public.apple_lock_user(uuid);
drop function if exists public.apple_settle(uuid);
drop function if exists public.apple_spend(uuid, integer);
drop function if exists public.apple_other_links(public.profiles);
drop function if exists public.apple_sub_alive(text, timestamptz, timestamptz);
drop function if exists public.apple_plan_rank(text);
do $$
declare t text; cheia boolean;
begin
  foreach t in array array['apple_events', 'apple_grants', 'apple_subscriptions', 'apple_decisions', 'apple_track_misses'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('select exists (select 1 from public.%I)', t) into cheia;
    if cheia then raise notice '% mantida: tem registro de cobrança', t; else execute format('drop table public.%I', t); end if;
  end loop;
end $$;
