-- Desfaz a TEMPORADA-2612, tudo ou nada. Não roda com pedido, nem com piloto no estoque: apagar pedido é apagar o que a pessoa comprou, e o piloto custou um filme.
-- O estorno só volta à versão de antes quando nenhum filme de temporada pode mais ser estornado (não há pedido).
do $undo$
begin
  if to_regclass('public.season_orders') is not null then
    -- ninguém escreve entre a conferência e o apagar
    lock table public.season_stories, public.season_orders, public.season_runs in access exclusive mode;
    if exists (select 1 from public.season_orders) then
      raise exception 'season_orders has rows: archive them first';
    end if;
    if exists (select 1 from public.season_stories where pilot_video_id is not null) then
      raise exception 'season_stories has pilots: archive them first';
    end if;
  end if;
  execute $back$
create or replace function public.refund_render_credits(p_render text)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_user uuid;
  v_amount int;
  v_kind text;
  v_back int := 0;
begin
  -- Claim the debit row: the conditional update (refunded_at IS NULL) makes
  -- this idempotent and race-safe -- only ONE caller can ever claim a given
  -- render, no matter how many polls/crons race (same pattern as referral
  -- qualify). Returns the amount refunded (0 = nothing to refund).
  update credit_debits
     set refunded_at = now()
   where render_id = p_render
     and refunded_at is null
  returning user_id, amount, kind into v_user, v_amount, v_kind;

  if v_user is null or coalesce(v_amount, 0) <= 0 then
    return 0; -- no debit for this render, or already refunded
  end if;

  -- Film shortened after the debit: its price difference already went back (adjust_cinematic_price_2512). Only the rest is refunded, in this same
  -- transaction, so a crash between the two steps can no longer return the difference twice. A record that does not add up is ignored.
  if v_kind = 'video' and p_render like 'cinematic-%' then
    -- Among all the records of this film, only the ones that add up to this very debit count. If they disagree, the smallest one: never take more from the person.
    select coalesce(min(d), 0) into v_back from (
      select public.film_price_difference_2512(metadata, v_amount) as d from events
       where user_id = v_user and name = 'cinematic_duration_price_adjusted' and metadata->>'billing_reference' = p_render
    ) as provadas where d > 0;
  end if;

  if v_kind = 'avatar' then
    update profiles
       set avatar_credits = coalesce(avatar_credits, 0) + v_amount
     where id = v_user;
  else
    update profiles
       set video_credits = coalesce(video_credits, 0) + v_amount - v_back
     where id = v_user;
  end if;

  return v_amount - v_back;
end $function$
  $back$;
  drop function if exists public.season_create_order_2612(jsonb), public.season_request_remake_2612(uuid, uuid, integer), public.season_deliver_run_2612(uuid, uuid), public.season_close_run_2612(uuid, text, boolean),
    public.season_charge_run_2612(uuid, uuid, text, integer), public.season_open_run_2612(uuid, integer);
  drop table if exists public.season_runs, public.season_orders, public.season_stories;
end
$undo$;
