-- AJUSTE-PRECO-JUNTO-2512 — filme encurtado depois do débito: a diferença de preço e o registro dela nascem juntos, ou não nasce nenhum dos dois.
-- O estorno (lib/credits/diferencaDevolvida2412.ts) lê esse registro para devolver só o que falta. Antes, o crédito saía num comando e o registro
-- noutro: se o registro falhasse e o filme também, voltava o débito inteiro por cima da diferença já devolvida.
-- Idempotente por filme: o id do registro sai da referência da cobrança. Só o servidor chama.
-- Quanto um registro prova que já voltou, contra o débito ORIGINAL: cobrado = débito, entregue + devolvido = cobrado, tudo positivo e o devolvido inteiro. O que não fecha prova zero.
create or replace function public.film_price_difference_2512(p_meta jsonb, p_charged integer)
returns integer
language plpgsql
immutable
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_cobrado numeric;
  v_entregue numeric;
  v_voltou numeric;
begin
  if p_charged is null or jsonb_typeof(p_meta->'charged') is distinct from 'number' or jsonb_typeof(p_meta->'delivered_price') is distinct from 'number'
     or jsonb_typeof(p_meta->'refunded') is distinct from 'number' then
    return 0;
  end if;
  v_cobrado := (p_meta->>'charged')::numeric;
  v_entregue := (p_meta->>'delivered_price')::numeric;
  v_voltou := (p_meta->>'refunded')::numeric;
  if v_cobrado = p_charged and v_entregue > 0 and v_voltou > 0 and v_voltou = trunc(v_voltou) and v_entregue + v_voltou = v_cobrado then
    return v_voltou::integer;
  end if;
  return 0;
end
$function$;

revoke all on function public.film_price_difference_2512(jsonb, integer) from public, anon, authenticated;
grant execute on function public.film_price_difference_2512(jsonb, integer) to service_role;

create or replace function public.adjust_cinematic_price_2512(p_render text, p_user uuid, p_delivered integer, p_meta jsonb default '{}'::jsonb)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_charged integer;
  v_back integer;
  v_registros integer;
  v_provada integer;
begin
  if p_render is null or p_render not like 'cinematic-%' or p_user is null or p_delivered is null or p_delivered <= 0 then
    return 0;
  end if;
  -- A linha do débito fica travada até o fim: um estorno ao mesmo tempo espera, ou já passou e não há o que ajustar.
  select amount into v_charged from credit_debits
   where render_id = p_render and user_id = p_user and kind = 'video' and refunded_at is null
   for update;
  if not found then
    return 0;
  end if;
  v_back := v_charged - p_delivered;
  if v_back <= 0 then
    return 0;
  end if;
  -- O registro anterior a esta função não tem o id calculado, e vale igual: se algum prova a diferença deste débito, ela já voltou.
  select count(*), coalesce(max(public.film_price_difference_2512(metadata, v_charged)), 0) into v_registros, v_provada from events
   where user_id = p_user and name = 'cinematic_duration_price_adjusted' and metadata->>'billing_reference' = p_render;
  -- Repetir o mesmo pedido não faz nada. Pedido com OUTRO preço também não credita, mas avisa, para alguém conferir.
  if v_provada > 0 then
    if v_provada <> v_back then
      raise exception 'film_price_conflict: % already had % back, now asked for %', p_render, v_provada, v_back;
    end if;
    return 0;
  end if;
  -- Há registro e nenhum fecha a conta: nada é creditado, e quem chamou fica sabendo, para o acerto à mão. Devolver 0 aqui diria que está tudo certo.
  if v_registros > 0 then
    raise exception 'film_price_conflict: % record(s) for % do not add up to the debit', v_registros, p_render;
  end if;
  insert into events (id, user_id, name, path, metadata)
  values (md5('cinematic_duration_price_adjusted:' || p_render)::uuid, p_user, 'cinematic_duration_price_adjusted', '/api/generate-video-cinematic',
    coalesce(p_meta, '{}'::jsonb) || jsonb_build_object('billing_reference', p_render, 'charged', v_charged, 'delivered_price', p_delivered, 'refunded', v_back))
  on conflict (id) do nothing;
  if not found then
    raise exception 'film_price_conflict: the record id of % is already taken', p_render;
  end if;
  perform public.add_video_credits(p_user, v_back);
  return v_back;
end
$function$;

revoke all on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) to service_role;

-- O estorno desconta a diferença na mesma transação em que marca o débito. O código que está no ar continua certo com as duas versões: ele só
-- desconta por fora quando o valor devolvido é o débito inteiro. Quem executa não muda (só service_role).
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
end $function$;
