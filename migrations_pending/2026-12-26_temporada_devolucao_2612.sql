-- TEMPORADA-2612 (devolução) — depende de 2026-12-26_temporada_2612. Troca uma função só, sem tocar em tabela nem em dado. NÃO APLICADA: quem aplica é a CEO.
-- O pedido parado porque o dinheiro voltou não aceita débito novo. A conferência e a pausa são a mesma trava: a cobrança segura o pedido (for share), e a pausa espera por ela. Ou o
-- débito nasceu antes da pausa, e aquele episódio termina; ou a pausa valeu primeiro, e nada é cobrado. Pedido parado por falha continua como era: o que estava em curso termina.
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
  -- O dinheiro voltou (lib/temporada2612/devolucao.ts): nenhum débito novo, nem do filme que estava guardado à espera de saldo. O que já foi cobrado saiu ali em cima, e termina.
  if (v_order.status = 'paused' and v_order.pause_reason in ('refunded', 'disputed')) or v_order.status = 'cancelled' or v_run.reserve <> 'reserved' or v_run.status not in ('pending', 'dispatched', 'parked', 'stuck') then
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
revoke all on function public.season_charge_run_2612(uuid, uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.season_charge_run_2612(uuid, uuid, text, integer, text) to service_role;
