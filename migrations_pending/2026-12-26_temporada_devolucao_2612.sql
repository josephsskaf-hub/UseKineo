-- TEMPORADA-2612 (devolução) — depende de 2026-12-26_temporada_2612. NÃO APLICADA: quem aplica é a CEO, ANTES de publicar o código que a usa (lib/temporada2612/devolucao.ts).
-- O dinheiro voltou, ou foi contestado: o pedido para inteiro numa transação só, com o pedido travado. Dali em diante nada é cobrado do fornecedor e nenhum refeito é aceito, também na
-- temporada já pronta. O que está entregue fica; o episódio que já tinha sido cobrado termina e é entregue. Pedido parado por falha continua como era.
--   money_hold = parado por dinheiro · money_hold_version = qual parada: sobe a cada uma, e quem resolve diz qual delas leu · money_hold_open = ainda espera a decisão: cada parada aceita uma só
--   money_back_amount e money_back_disputed = o que já foi tratado: a mesma devolução não para de novo quem a CEO religou
alter table public.season_orders add column if not exists money_hold boolean not null default false;
alter table public.season_orders add column if not exists money_hold_version integer not null default 0;
alter table public.season_orders add column if not exists money_hold_open boolean not null default false;
alter table public.season_orders add column if not exists money_back_amount integer not null default 0;
alter table public.season_orders add column if not exists money_back_disputed boolean not null default false;
alter table public.season_orders add column if not exists money_back_at timestamptz;

-- stopped = parou agora · held = já estava parado por isto · released = isto já foi tratado, e a CEO religou o pedido depois.
create or replace function public.season_money_back_2612(p_order uuid, p_kind text, p_amount integer, p_disputed boolean)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run uuid;
  v_back integer;
begin
  if p_kind is null or p_kind not in ('refunded', 'disputed') or p_amount is null or p_amount < 0 then
    raise exception 'season_money_back_input';
  end if;
  select * into v_order from season_orders where id = p_order for update;
  if not found then
    raise exception 'season_order_missing: %', p_order;
  end if;
  if v_order.money_back_at is not null and p_amount <= v_order.money_back_amount and (p_disputed is not true or v_order.money_back_disputed) then
    return case when v_order.money_hold then 'held' else 'released' end;
  end if;
  -- o que nasceu e ainda não foi cobrado, também o filme guardado à espera de saldo
  for v_run in select id from season_runs where order_id = p_order and status in ('pending', 'dispatched', 'parked', 'stuck') and reserve = 'reserved' loop
    perform season_close_run_2612(v_run, 'order_' || p_kind, false);
  end loop;
  -- o refeito que não chegou a ser cobrado não vem mais: o original volta a ser o episódio, e a pessoa recebe a vez de volta. O limite dela não muda: quem fecha a porta é money_hold
  update season_runs d set remake_requested_at = null where d.order_id = p_order and d.status = 'delivered' and d.remake_requested_at is not null
    and not exists (select 1 from season_runs l where l.order_id = d.order_id and l.episode = d.episode and l.status in ('pending', 'dispatched', 'parked', 'stuck'));
  get diagnostics v_back = row_count;
  update season_orders o set money_hold = true, money_hold_version = o.money_hold_version + 1, money_hold_open = true, money_back_amount = greatest(o.money_back_amount, p_amount), money_back_disputed = o.money_back_disputed or coalesce(p_disputed, false), money_back_at = now(),
    pause_reason = p_kind, next_run_at = null, remakes_used = greatest(o.remakes_used - v_back, 0), updated_at = now(),
    status = case when o.status not in ('active', 'paused') then o.status when o.episodes_delivered >= o.episodes_total and not exists (select 1 from season_runs l where l.order_id = o.id and l.status in ('pending', 'dispatched', 'parked', 'stuck')) then 'completed' else 'paused' end,
    completed_at = case when o.status in ('active', 'paused') and o.episodes_delivered >= o.episodes_total then coalesce(o.completed_at, now()) else o.completed_at end
  where o.id = p_order;
  return 'stopped';
end
$function$;

-- A CEO resolveu a parada que leu (p_version). Se outra chegou depois, por exemplo um estorno, ou se esta já foi resolvida, a decisão é velha: devolve false e nada muda. p_resume = true: o dinheiro está aqui (contestação ganha, ou devolução de cortesia), e a temporada segue. false: acabou, fica parada e sai da lista de quem espera gente.
create or replace function public.season_money_settle_2612(p_order uuid, p_version integer, p_resume boolean)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if p_resume is null or p_version is null then
    raise exception 'season_money_back_input';
  end if;
  update season_orders set money_hold = not p_resume, money_hold_open = false, pause_reason = case when p_resume then null else 'refunded' end, updated_at = now(),
    status = case when p_resume and status = 'paused' then 'active' else status end, next_run_at = case when p_resume and status = 'paused' then now() else next_run_at end
  where id = p_order and money_hold and money_hold_open and money_hold_version = p_version;
  return found;
end
$function$;

-- As duas de sempre, com uma conferência a mais. A cobrança segura o pedido (for share), e a parada espera por ela: ou o débito nasceu antes, e aquele episódio termina, ou a parada
-- valeu primeiro, e nada é cobrado. Repetir uma cobrança já feita continua valendo.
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
  if v_order.money_hold or v_order.status = 'cancelled' or v_run.reserve <> 'reserved' or v_run.status not in ('pending', 'dispatched', 'parked', 'stuck') then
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
  if v_order.money_hold or v_order.status not in ('active', 'completed') then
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
revoke all on function public.season_money_back_2612(uuid, text, integer, boolean), public.season_money_settle_2612(uuid, integer, boolean), public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_request_remake_2612(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.season_money_back_2612(uuid, text, integer, boolean), public.season_money_settle_2612(uuid, integer, boolean), public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_request_remake_2612(uuid, uuid, integer) to service_role;
