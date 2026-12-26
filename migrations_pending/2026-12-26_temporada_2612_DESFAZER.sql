-- Desfaz a TEMPORADA-2612, tudo ou nada. Não roda com pedido, com piloto no estoque, nem com cobrança de temporada que ainda possa ser estornada: sem o registro de
-- onde ela saiu, o estorno cairia no saldo da pessoa.
do $undo$
declare
  v_refund text := (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.refund_render_credits(text)'));
  v_adjust text := (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.adjust_cinematic_price_2512(text, uuid, integer, jsonb)'));
begin
  -- se outra migração já mudou uma das duas funções, voltar à de antes apagaria a mudança dela: para, e alguém junta as duas à mão
  if v_refund is distinct from '21c2728d26330955a156cde1e1dcd068' or v_adjust is distinct from 'f9a8160e121eb2f8a89d1984f2d22b9e' then
    raise exception 'refund or price function changed after this migration: % %', v_refund, v_adjust;
  end if;
  if to_regclass('public.season_orders') is not null then
    -- ninguém escreve entre a conferência e o apagar
    lock table public.season_stories, public.season_orders, public.season_runs, public.season_charges in access exclusive mode;
    if exists (select 1 from public.season_orders) then
      raise exception 'season_orders has rows: archive them first';
    end if;
    if exists (select 1 from public.season_stories where pilot_video_id is not null) then
      raise exception 'season_stories has pilots: archive them first';
    end if;
    if exists (select 1 from public.season_charges c join public.credit_debits d on d.render_id = c.render_id where d.refunded_at is null) then
      raise exception 'season_charges can still be refunded: keep the tables';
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
  execute $back$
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
$function$
  $back$;
  drop function if exists public.season_create_order_2612(jsonb), public.season_request_remake_2612(uuid, uuid, integer), public.season_deliver_run_2612(uuid, uuid), public.season_close_run_2612(uuid, text, boolean),
    public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_open_run_2612(uuid, integer), public.season_generation_belongs_2612(text, text);
  drop table if exists public.season_charges, public.season_runs, public.season_orders, public.season_stories;
  drop function if exists public.season_keep_charged_2612();
end
$undo$;
