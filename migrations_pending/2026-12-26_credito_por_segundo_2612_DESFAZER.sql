-- Desfaz KINEO-CREDITO-POR-SEGUNDO-2612. Antes: (1) desligue a chave CREDITO_POR_SEGUNDO_2701_LIGADO e publique, para ninguém mais entrar na regra nova; (2) publique a versão
-- do site que não lê as colunas: a que lê para de cobrar e de conceder sem elas.
-- Com alguém em 'segundo' este arquivo recusa: a conta tem a cota de uma regra e passaria a gastar pela outra. Primeiro resolva essas contas uma a uma, com o saldo e as cobranças delas.
-- Um comando só: a trava, a conferência e a remoção acontecem juntas, ou nada acontece. Pode rodar de novo.
do $desfaz$
declare
  v_adjust text;
begin
  perform set_config('lock_timeout', '5s', true);
  -- A mesma ordem do débito e do estorno. Com profiles travada, nenhuma compra entra entre a conferência e a remoção: a que já começou termina antes, e é vista aqui.
  lock table public.credit_debits in access exclusive mode;
  lock table public.profiles in access exclusive mode;
  lock table public.apple_subscriptions in access exclusive mode;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'credit_rule') then
    if exists (select 1 from public.profiles where credit_rule = 'segundo') then
      raise exception 'credit_rule: there are accounts on the per-second rule, nothing was changed';
    end if;
  end if;
  -- O estorno parcial volta a ser o de 2026-12-26_temporada_2612. Se o do banco já for outro, nada muda: alguém mexeu nele depois.
  v_adjust := (select md5(replace(prosrc, E'\r', '')) from pg_proc where oid = to_regprocedure('public.adjust_cinematic_price_2512(text, uuid, integer, jsonb)'));
  if v_adjust = 'd99815df51b0893289da73e897bde435' then
    execute $volta$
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
  -- TEMPORADA-2612: o episódio foi comprado inteiro e não saiu do saldo da pessoa: não há diferença a devolver.
  if exists (select 1 from season_charges where render_id = p_render) then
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
$volta$;
  elsif v_adjust is distinct from 'f9a8160e121eb2f8a89d1984f2d22b9e' then
    raise exception 'adjust_cinematic_price_2512 changed since this file was written, nothing was changed: %', v_adjust;
  end if;
  drop trigger if exists credit_rule_charge_2612 on public.credit_debits;
  drop trigger if exists credit_rule_refund_2612 on public.credit_debits;
  drop function if exists public.credit_rule_charge_2612();
  drop function if exists public.credit_rule_refund_2612();
  drop function if exists public.credit_rule_back_2612(text, uuid, text, integer, integer);
  drop function if exists public.grant_purchase_2612(uuid, jsonb, text, text, text, text, text, integer, integer);
  drop function if exists public.apple_apply_transaction_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text);
  drop function if exists public.set_credit_rule_2612(uuid, text, jsonb);
  alter table public.credit_debits drop constraint if exists credit_debits_credit_rule_2612;
  alter table public.credit_debits drop column if exists credit_rule;
  alter table public.apple_subscriptions drop constraint if exists apple_subscriptions_credit_rule_2612;
  alter table public.apple_subscriptions drop column if exists credit_rule;
  alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
  alter table public.profiles drop column if exists credit_rule;
  perform pg_notify('pgrst', 'reload schema');
end
$desfaz$;
