-- Desfaz a abertura e deixa a compra como estava, inclusive a função do pagamento sem conta, que volta letra por letra à da compra. Não roda com nenhuma sessão pendente, tenha carrinho ou não: se a conta for
-- excluída logo depois, o comprovante é a única lembrança de um pagamento que ainda pode chegar. Antes: conferir cada uma na Stripe.
do $undo$
begin
  if to_regclass('public.season_receipts') is null then
    return;
  end if;
  lock table public.season_carts, public.season_receipts in access exclusive mode;
  if exists (select 1 from public.season_receipts where outcome = 'pending') then
    raise exception 'season_receipts has a session nobody checked: settle it with Stripe first';
  end if;
  drop trigger if exists season_receipt_follows_cart on public.season_carts;
  drop function if exists public.season_receipt_follows_cart_2612();
  drop function if exists public.season_due_receipts_2612(timestamptz, integer);
  drop function if exists public.season_receipt_expired_2612(text);
  drop function if exists public.season_refund_reminded_2612(text);
  -- expirada não é pagamento: some. O que foi pago fica
  delete from public.season_receipts where outcome = 'expired';
  alter table public.season_receipts drop constraint if exists season_receipts_outcome_check;
  alter table public.season_receipts add constraint season_receipts_outcome_check check (outcome in ('delivered', 'refund_due', 'refunded'));
  drop index if exists public.season_receipts_pending;
  execute $back$
create or replace function public.season_orphan_payment_2612(p_session text, p_cart uuid, p_user uuid, p_amount integer, p_currency text)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if nullif(p_session, '') is null or p_user is null or exists (select 1 from auth.users where id = p_user) then
    return 'not_orphan';
  end if;
  insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (p_session, p_cart, p_amount, lower(p_currency), 'refund_due') on conflict (stripe_session_id) do nothing;
  return (select outcome from season_receipts where stripe_session_id = p_session);
end
$function$
$back$;
  alter table public.season_receipts drop column if exists checked_at;
end
$undo$;
