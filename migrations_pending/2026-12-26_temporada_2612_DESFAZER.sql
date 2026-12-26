-- Desfaz a TEMPORADA-2612. Não roda com pedido de verdade: apagar pedido pago é apagar o que a pessoa comprou.
do $$
begin
  if to_regclass('public.season_orders') is not null and exists (select 1 from public.season_orders) then
    raise exception 'season_orders has rows: archive them first';
  end if;
end
$$;
drop function if exists public.season_create_order_2612(jsonb);
drop function if exists public.season_unfund_run_2612(uuid);
drop function if exists public.season_fund_run_2612(uuid);
drop table if exists public.season_runs;
drop table if exists public.season_orders;
drop table if exists public.season_stories;
