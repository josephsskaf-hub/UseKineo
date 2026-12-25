-- Desfaz AJUSTE-PRECO-JUNTO-2512. Antes, volte o site para a versão que não chama esta função.
drop function if exists public.adjust_cinematic_price_2512(text, uuid, integer, jsonb);

-- A definição que estava em produção em 25/12, igual.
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

  if v_kind = 'avatar' then
    update profiles
       set avatar_credits = coalesce(avatar_credits, 0) + v_amount
     where id = v_user;
  else
    update profiles
       set video_credits = coalesce(video_credits, 0) + v_amount
     where id = v_user;
  end if;

  return v_amount;
end $function$;

-- Por último, a auxiliar: o estorno de cima já não a usa.
drop function if exists public.film_price_difference_2512(jsonb, integer);
