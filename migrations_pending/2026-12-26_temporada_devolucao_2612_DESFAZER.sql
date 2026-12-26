-- Volta às funções de 2026-12-26_temporada_2612, iguais ao arquivo. Com pedido parado por dinheiro, recusa: resolva cada um antes. As colunas ficam, sem uso.
do $r$ begin if exists (select 1 from public.season_orders where money_hold) then raise exception 'orders on money hold: settle them first'; end if; end $r$;
create or replace function public.season_charge_run_2612(p_run uuid, p_user uuid, p_render text, p_cost integer, p_generation text)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
begin
  if p_render is null or p_render not like 'cinematic-%' or coalesce(p_generation, '') = '' then
    raise exception 'season_charge_reference';
  end if;
  select o.* into v_order from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for share of o;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  select * into v_run from season_runs where id = p_run for update;
  if p_user is null or v_run.user_id <> p_user then
    raise exception 'season_run_owner: %', p_run;
  end if;
  -- vale também para repetir a cobrança: a mesma referência com outra geração não é repetição
  if not season_generation_belongs_2612(v_run.generation_id, p_generation) then
    raise exception 'season_generation_not_of_run: %', p_run;
  end if;
  if v_run.reserve = 'charged' and v_run.charge_ref = p_render then
    if not exists (select 1 from season_charges where render_id = p_render and run_id = p_run and generation_id = p_generation) then
      raise exception 'season_generation_not_of_run: %', p_run;
    end if;
    return (select coalesce(video_credits, 0) from profiles where id = p_user);
  end if;
  if v_order.status = 'cancelled' or v_run.reserve <> 'reserved' or v_run.status not in ('pending', 'dispatched', 'parked', 'stuck') then
    raise exception 'season_run_not_chargeable: order %, run %, reserve %', v_order.status, v_run.status, v_run.reserve;
  end if;
  if p_cost is distinct from v_run.credits then
    raise exception 'season_charge_price: asked %, reserved %', p_cost, v_run.credits;
  end if;
  -- referência já usada (cobrada e estornada antes, ou de outro filme) quebra na chave de credit_debits, e nada muda
  insert into credit_debits (render_id, user_id, kind, amount) values (p_render, p_user, 'video', v_run.credits);
  insert into season_charges (render_id, run_id, order_id, user_id, generation_id) values (p_render, p_run, v_run.order_id, p_user, p_generation);
  update season_runs set reserve = 'charged', charge_ref = p_render where id = p_run;
  return (select coalesce(video_credits, 0) from profiles where id = p_user);
end
$function$;
create or replace function public.season_request_remake_2612(p_user uuid, p_order uuid, p_episode integer)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
begin
  select * into v_order from season_orders where id = p_order and user_id = p_user for update;
  if not found then
    raise exception 'season_order_missing: %', p_order;
  end if;
  if v_order.status not in ('active', 'completed') then
    raise exception 'season_order_not_active: %', v_order.status;
  end if;
  select * into v_run from season_runs where order_id = p_order and episode = p_episode and status = 'delivered' for update;
  if not found or v_run.generation_id is null then
    raise exception 'season_episode_not_remakeable: %', p_episode;
  end if;
  if v_run.take > 1 or v_run.remake_requested_at is not null or v_order.remakes_used >= v_order.remakes_max
     or (select count(*) from season_runs where order_id = p_order and episode = p_episode and take = 2 and status = 'failed') >= 3
     or (select count(*) from season_runs where order_id = p_order and status = 'failed' and reserve = 'charged') > v_order.losses_max then
    raise exception 'season_remakes_exhausted: %', p_order;
  end if;
  update season_runs set remake_requested_at = now() where id = v_run.id;
  update season_orders set remakes_used = remakes_used + 1, status = 'active', completed_at = null, next_run_at = now(), updated_at = now() where id = p_order;
  return v_order.remakes_max - v_order.remakes_used - 1;
end
$function$;
revoke all on function public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_request_remake_2612(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_request_remake_2612(uuid, uuid, integer) to service_role;
drop function if exists public.season_money_back_2612(uuid, text, integer, boolean);
drop function if exists public.season_money_settle_2612(uuid, integer, boolean);
