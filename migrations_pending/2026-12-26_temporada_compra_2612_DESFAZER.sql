-- Desfaz a compra da temporada. Não roda com compra paga, nem com página de pagamento que ainda pode ser paga: o carrinho é a única cópia do que a pessoa comprou.
do $undo$
begin
  if to_regclass('public.season_carts') is null then
    return;
  end if;
  lock table public.season_carts in access exclusive mode;
  if exists (select 1 from public.season_carts where paid_at is not null or order_id is not null) then
    raise exception 'season_carts has purchases: archive them first';
  end if;
  if exists (select 1 from public.season_carts where stripe_session_id is not null and opened_at > now() - interval '1 day') then
    raise exception 'season_carts has a payment page still open: wait a day';
  end if;
  drop function if exists public.season_open_cart_2612(jsonb);
  drop function if exists public.season_retry_cart_2612(uuid, uuid, integer, integer, text, integer);
  drop function if exists public.season_cart_session_2612(uuid, uuid, integer, text);
  drop function if exists public.season_pay_cart_2612(uuid, uuid, text, integer, text);
  drop function if exists public.season_release_cart_2612(uuid, text);
  drop table public.season_carts;
end
$undo$;
