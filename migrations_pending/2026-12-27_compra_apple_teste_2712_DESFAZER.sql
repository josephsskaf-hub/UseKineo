-- KINEO-COMPRA-APPLE-2712 — desfaz 2026-12-27_compra_apple_teste_2712.sql. NÃO APLICAR junto com ela.
-- Antes: no site no ar, COMPRA_PELA_APPLE_LIGADA tem de estar em false, ou o site tem de ser o de antes: a compra de teste e a recarga do ano chamam estas funções. A compra de verdade segue.
-- A lista e a janela saem (são configuração, não registro de cobrança). O que já foi concedido fica nas tabelas da Apple, e a função da compra volta a ser a de 2026-12-26, igual.
set local lock_timeout = '5s';

create or replace function public.grant_apple_purchase_2612(p_user uuid, p_environment text, p_transaction_id text, p_original_id text, p_product_id text, p_plan text, p_yearly boolean, p_reason text, p_credits integer, p_started timestamptz, p_expires timestamptz, p_signed timestamptz, p_unit text, p_sold_by text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_feita jsonb;
begin
  if p_unit is null or p_unit not in ('filme', 'segundo') or p_sold_by not in ('filme', 'segundo') then
    raise exception 'grant_apple_purchase_2612: invalid input';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  perform public.apple_lock_user(p_user);
  select coalesce(credit_rule, 'filme') into v_regra from public.profiles where id = p_user;
  if found and v_regra <> p_unit then
    return jsonb_build_object('state', 'changed');
  end if;
  v_feita := public.apple_apply_transaction(p_user, p_environment, p_transaction_id, p_original_id, p_product_id, p_plan, p_yearly, p_reason, p_credits, p_started, p_expires, p_signed);
  if v_feita->>'state' = 'granted' and p_sold_by is not null then
    update public.apple_subscriptions set credit_rule = case when p_sold_by = 'filme' and p_unit = 'segundo' then 'filme' end
     where environment = p_environment and original_transaction_id = p_original_id;
  end if;
  return v_feita;
end
$function$;

revoke all on function public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) to service_role;

drop function if exists public.apple_review_open_2712(integer, integer);
drop function if exists public.apple_sandbox_account_2712(uuid, boolean, boolean);
drop trigger if exists apple_sandbox_back_2712 on public.apple_subscriptions;
drop function if exists public.apple_sandbox_back_2712();
drop function if exists public.apple_refill_month_2712(text, text, integer, integer, text);
drop function if exists public.apple_sandbox_used_2712(uuid, timestamptz);
alter table public.apple_subscriptions drop column if exists undelivered_rule, drop column if exists undelivered_transaction_id, drop column if exists undelivered_started_at;
drop table if exists public.apple_review_window;
drop table if exists public.apple_sandbox_accounts;

notify pgrst, 'reload schema';
