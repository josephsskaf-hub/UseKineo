-- Desfaz a abertura e deixa a compra como estava (season_orphan_payment_2612 fica com o texto novo, que serve também para a tabela antiga). Não roda com nenhuma sessão pendente, tenha carrinho ou não: se a conta for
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
  alter table public.season_receipts drop column if exists checked_at;
end
$undo$;
