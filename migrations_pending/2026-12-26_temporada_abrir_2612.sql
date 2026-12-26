-- TEMPORADA-2612 (abertura) — antes de vender a clientes. Depende de 2026-12-26_temporada_compra_2612.
-- A página de pagamento que ainda não acabou também deixa comprovante. Se a conta for excluída com o dinheiro a caminho, o carrinho vai junto com ela, e o aviso da Stripe pode se
-- perder: é por este comprovante que o servidor ainda sabe que há uma sessão a conferir. Continua sem dono: sessão, carrinho, valor, moeda e como acabou.
--   pending = a página existe, e ninguém sabe ainda como acabou · expired = acabou sem pagamento · delivered, refund_due e refunded como antes
-- pendente: a última vez que se perguntou à Stripe · a devolver: a última vez que o aviso ficou escrito
alter table public.season_receipts add column if not exists checked_at timestamptz;
alter table public.season_receipts drop constraint if exists season_receipts_outcome_check;
alter table public.season_receipts add constraint season_receipts_outcome_check check (outcome in ('pending', 'expired', 'delivered', 'refund_due', 'refunded'));
create index if not exists season_receipts_pending on public.season_receipts (checked_at nulls first, created_at) where outcome = 'pending';

-- O comprovante anda junto com o carrinho, na mesma transação, sem mudar nenhuma das funções da compra. Pago vale mais que tudo; fechada só fecha o que estava pendente.
create or replace function public.season_receipt_follows_cart_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if new.stripe_session_id is null then
    return null;
  end if;
  if new.order_id is not null then
    insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (new.stripe_session_id, new.id, new.price_minor, new.currency, 'delivered')
      on conflict (stripe_session_id) do update set outcome = 'delivered' where season_receipts.outcome in ('pending', 'expired');
  elsif new.session_closed_at is not null then
    update season_receipts set outcome = 'expired' where stripe_session_id = new.stripe_session_id and outcome = 'pending';
  else
    insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (new.stripe_session_id, new.id, new.price_minor, new.currency, 'pending') on conflict (stripe_session_id) do nothing;
  end if;
  return null;
end
$function$;
drop trigger if exists season_receipt_follows_cart on public.season_carts;
create trigger season_receipt_follows_cart after insert or update of stripe_session_id, session_closed_at, order_id on public.season_carts for each row execute function public.season_receipt_follows_cart_2612();

-- Páginas que já estavam abertas quando isto entrou
insert into public.season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome)
  select stripe_session_id, id, price_minor, currency, 'pending' from public.season_carts where stripe_session_id is not null and session_closed_at is null and order_id is null
  on conflict (stripe_session_id) do nothing;

-- A mesma função da compra, agora sabendo que o comprovante pode já existir como pendente.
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
  insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (p_session, p_cart, p_amount, lower(p_currency), 'refund_due')
    on conflict (stripe_session_id) do update set outcome = 'refund_due', amount_minor = excluded.amount_minor, currency = excluded.currency, checked_at = null where season_receipts.outcome in ('pending', 'expired');
  return (select outcome from season_receipts where stripe_session_id = p_session);
end
$function$;

-- As sessões pendentes que ficaram sem carrinho: a conta foi excluída com a página aberta, ou com o dinheiro a caminho. Quem foi perguntado agora vai para o fim da fila.
create or replace function public.season_due_receipts_2612(p_before timestamptz, p_limit integer)
returns setof public.season_receipts
language sql
security definer
set search_path to 'public', 'pg_temp'
as $function$
  update season_receipts set checked_at = clock_timestamp()
   where stripe_session_id in (select r.stripe_session_id from season_receipts r where r.outcome = 'pending' and r.created_at < p_before and not exists (select 1 from season_carts c where c.stripe_session_id = r.stripe_session_id)
                                order by r.checked_at nulls first, r.created_at limit least(greatest(coalesce(p_limit, 20), 1), 50) for update skip locked)
  returning *
$function$;

-- A Stripe disse que a página sem carrinho acabou sem pagamento.
create or replace function public.season_receipt_expired_2612(p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_receipts set outcome = 'expired' where stripe_session_id = p_session and outcome = 'pending' and not exists (select 1 from season_carts where stripe_session_id = p_session);
  return found;
end
$function$;

-- O aviso de que há dinheiro a devolver ficou escrito: a vez é da próxima, e esta volta a ser lembrada amanhã. Marcar como devolvido é de gente.
create or replace function public.season_refund_reminded_2612(p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_receipts set checked_at = clock_timestamp() where stripe_session_id = p_session and outcome = 'refund_due';
  return found;
end
$function$;

revoke all on function public.season_receipt_follows_cart_2612(), public.season_refund_reminded_2612(text), public.season_orphan_payment_2612(text, uuid, uuid, integer, text), public.season_due_receipts_2612(timestamptz, integer), public.season_receipt_expired_2612(text) from public, anon, authenticated;
revoke all on function public.season_receipt_follows_cart_2612() from service_role;
grant execute on function public.season_orphan_payment_2612(text, uuid, uuid, integer, text), public.season_due_receipts_2612(timestamptz, integer), public.season_receipt_expired_2612(text), public.season_refund_reminded_2612(text) to service_role;
