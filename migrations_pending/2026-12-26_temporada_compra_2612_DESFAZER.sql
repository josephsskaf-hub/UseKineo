-- Desfaz a compra da temporada. O carrinho é a única cópia do que a pessoa comprou: não roda com compra paga, nem com página de pagamento cujo fim ninguém conferiu, por mais
-- velha que seja (ela pode ter sido paga e o aviso ter falhado). Antes: conferir cada sessão na Stripe, pagar ou soltar.
do $undo$
begin
  if to_regclass('public.season_carts') is null then
    return;
  end if;
  lock table public.season_carts, public.season_receipts in access exclusive mode;
  -- o comprovante de um pagamento é a única prova dele quando a conta já não existe
  if exists (select 1 from public.season_receipts) then
    raise exception 'season_receipts has payments: archive them first';
  end if;
  if exists (select 1 from public.season_carts where paid_at is not null or order_id is not null) then
    raise exception 'season_carts has purchases: archive them first';
  end if;
  if exists (select 1 from public.season_carts where stripe_session_id is not null and session_closed_at is null) then
    raise exception 'season_carts has a payment page nobody checked: settle it with Stripe first';
  end if;
  drop trigger if exists season_order_respects_cart on public.season_orders;
  drop trigger if exists season_story_stays on public.season_stories;
  drop trigger if exists season_keep_pilot on public.videos;
  drop index if exists public.season_orders_face;
  drop function if exists public.season_open_cart_2612(jsonb);
  drop function if exists public.season_retry_cart_2612(uuid, uuid, integer, text, integer, integer, text, integer);
  drop function if exists public.season_due_carts_2612(timestamptz, integer);
  drop function if exists public.season_keep_pilot_2612();
  drop function if exists public.season_cart_recorded_2612(uuid, text);
  drop function if exists public.season_orphan_payment_2612(text, uuid, uuid, integer, text);
  alter table public.season_stories drop column if exists version;
  drop function if exists public.season_cart_session_2612(uuid, uuid, integer, text);
  drop function if exists public.season_pay_cart_2612(uuid, uuid, text, integer, text);
  drop function if exists public.season_release_cart_2612(uuid, text);
  drop function if exists public.season_order_respects_cart_2612();
  drop function if exists public.season_story_stays_2612();
  drop function if exists public.season_take_story_2612(text, integer, uuid);
  drop function if exists public.season_story_busy_2612(text, uuid);
  drop table public.season_carts;
  drop table public.season_receipts;
end
$undo$;
