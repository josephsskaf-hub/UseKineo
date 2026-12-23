-- KINEO-COMPRA-APPLE-2312 — assinatura comprada no app do iPhone. Só cria coisas novas; não muda linha de cliente.
-- Uma concessão por transação (apple_grants), uma conta por vez (pg_advisory_xact_lock) e o plano de quem paga pela
-- Apple protegido de rotina de outro trilho (gatilho no fim). Pode rodar de novo sem efeito extra.
set local lock_timeout = '5s';

create table if not exists public.apple_events (
  id text primary key,
  notification_type text not null,
  subtype text,
  environment text not null check (environment in ('Sandbox', 'Production')),
  original_transaction_id text,
  transaction_id text,
  signed_at timestamptz not null,
  received_at timestamptz not null default now(),
  outcome text not null
);

create table if not exists public.apple_subscriptions (
  environment text not null check (environment in ('Sandbox', 'Production')),
  original_transaction_id text not null,
  user_id uuid references auth.users(id) on delete set null, -- conta apagada: fica o registro da cobrança, sem a pessoa
  product_id text not null,
  plan text not null check (plan in ('starter', 'basic', 'pro')),
  yearly boolean not null,
  status text not null check (status in ('active', 'grace', 'retry', 'expired', 'revoked')),
  period_started_at timestamptz not null,
  expires_at timestamptz not null,
  grace_until timestamptz,
  auto_renews boolean not null default true,
  next_product_id text,
  other_plan text,  -- plano pago por outro trilho ao mesmo tempo: é para ele que a conta volta quando a Apple vence
  stale_links text, -- vínculos de outro trilho que já não valem (assinatura encerrada, id ainda anotado)
  last_transaction_id text not null,
  last_signed_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (environment, original_transaction_id)
);
create index if not exists apple_subscriptions_user_idx on public.apple_subscriptions (user_id);

create table if not exists public.apple_grants (
  n bigint generated always as identity, -- ordem das concessões
  key text primary key, -- ambiente/transação/mês (0 = compra ou renovação; 1 a 11 = recarga do anual)
  environment text not null,
  transaction_id text not null,
  original_transaction_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  plan text,
  mode text not null check (mode in ('add', 'set', 'raise', 'blocked')),
  credits integer not null check (credits >= 0),
  balance_before integer,
  balance_after integer,
  created_at timestamptz not null default now(),
  reverted_at timestamptz,
  reverted_credits integer
);
create index if not exists apple_grants_tx_idx on public.apple_grants (environment, transaction_id);
create index if not exists apple_grants_original_idx on public.apple_grants (environment, original_transaction_id, n);

alter table public.apple_events enable row level security;
alter table public.apple_subscriptions enable row level security;
alter table public.apple_grants enable row level security;
revoke all on table public.apple_events, public.apple_subscriptions, public.apple_grants from public, anon, authenticated;
grant select, insert, update, delete on table public.apple_events, public.apple_subscriptions, public.apple_grants to service_role;

create or replace function public.apple_plan_rank(p_plan text) returns integer
language sql immutable set search_path to '' as $$
  select case pg_catalog.regexp_replace(p_plan, '_trial$', '') when 'starter' then 1 when 'basic' then 2 when 'pro' then 3
    when 'business' then 4 when 'autopilot' then 4 when 'autopilot_lite' then 4 else 0 end
$$;

-- Viva: dentro do prazo. 'active' ganha 7 dias de folga, que é o tempo em que a Apple ainda reenvia o aviso de renovação.
create or replace function public.apple_sub_alive(p_status text, p_expires timestamptz, p_grace timestamptz) returns boolean
language sql stable set search_path to '' as $$
  select case p_status
    when 'active' then p_expires + interval '7 days' > now()
    when 'grace' then greatest(p_expires, coalesce(p_grace, p_expires)) > now()
    when 'retry' then p_expires > now()
    else false end
$$;

-- Vínculos de assinatura dos outros trilhos, num texto só ('' = nenhum).
create or replace function public.apple_other_links(p public.profiles) returns text
language sql stable set search_path to '' as $$
  select pg_catalog.concat_ws('|', 'stripe:' || p.stripe_subscription_id, 'paypal:' || p.paypal_subscription_id,
    'dodo:' || p.dodo_subscription_id, 'paddle:' || p.paddle_subscription_id)
$$;

-- Ordem das travas em todas as funções: assinatura da Apple, conta, linha da conta, linhas da Apple.
create or replace function public.apple_lock_user(p_user uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if p_user is null then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_grant:' || p_user::text, 0));
  perform 1 from public.profiles where id = p_user for update;
end $$;

-- Tira o plano só se ele veio desta assinatura e nenhuma outra da Apple está viva. Quem também paga em outro trilho volta ao plano de lá.
create or replace function public.apple_drop_plan(p_user uuid, p_plan text, p_other text, p_stale text) returns boolean
language plpgsql security definer set search_path to '' as $$
declare perfil public.profiles%rowtype; vinculos text;
begin
  if p_user is null then return false; end if;
  select * into perfil from public.profiles where id = p_user for update;
  if not found or perfil.plan is distinct from p_plan then return false; end if;
  if exists (select 1 from public.apple_subscriptions s
              where s.user_id = p_user and public.apple_sub_alive(s.status, s.expires_at, s.grace_until)) then return false; end if;
  vinculos := public.apple_other_links(perfil);
  perform pg_catalog.set_config('kineo.apple_write', '1', true);
  if vinculos <> '' and vinculos is distinct from p_stale then
    if p_other is null or p_other = p_plan then
      perform pg_catalog.set_config('kineo.apple_write', '', true);
      return false;
    end if;
    update public.profiles set plan = p_other, cinematic_tokens = case when p_other = 'pro' then cinematic_tokens else 0 end where id = p_user;
  else
    update public.profiles set is_pro = false, plan = 'free', cinematic_tokens = 0 where id = p_user;
  end if;
  perform pg_catalog.set_config('kineo.apple_write', '', true);
  return true;
end $$;

create or replace function public.apple_apply_transaction(
  p_user uuid, p_environment text, p_transaction_id text, p_original_id text, p_product_id text, p_plan text,
  p_yearly boolean, p_reason text, p_credits integer, p_started timestamptz, p_expires timestamptz, p_signed timestamptz
) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  perfil public.profiles%rowtype;
  assinatura public.apple_subscriptions%rowtype;
  tinha boolean;
  caida boolean;
  outro boolean;
  vinculos text;
  outro_plano text;
  chave text := p_environment || '/' || p_transaction_id || '/0';
  antes integer; depois integer; modo text; plano text; cota integer; feita record;
begin
  if p_user is null or p_credits is null or p_credits <= 0 or p_plan is null or p_plan not in ('starter', 'basic', 'pro')
     or p_reason is null or p_reason not in ('PURCHASE', 'RENEWAL') or p_started is null or p_expires is null or p_signed is null
     or p_expires <= p_started then
    raise exception 'apple_apply_transaction: invalid input';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  perform public.apple_lock_user(p_user);

  select * into perfil from public.profiles where id = p_user for update;
  if not found then return jsonb_build_object('state', 'orphan'); end if;

  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id for update;
  tinha := found;
  if tinha and assinatura.user_id is distinct from p_user then return jsonb_build_object('state', 'other_account'); end if;

  select g.mode, g.user_id into feita from public.apple_grants g where g.key = chave;
  if found then
    if feita.mode = 'blocked' then return jsonb_build_object('state', 'recorded', 'reason', 'refunded'); end if;
    return jsonb_build_object('state', 'already_granted', 'plan', perfil.plan, 'after', perfil.video_credits);
  end if;

  -- Período já encerrado, ou mais velho que o atual: anota e não concede.
  if p_expires <= now() or (tinha and p_started < assinatura.period_started_at) then
    if not tinha then
      insert into public.apple_subscriptions (environment, original_transaction_id, user_id, product_id, plan, yearly, status,
        period_started_at, expires_at, last_transaction_id, last_signed_at)
      values (p_environment, p_original_id, p_user, p_product_id, p_plan, p_yearly, 'expired', p_started, p_expires, p_transaction_id, p_signed);
    end if;
    return jsonb_build_object('state', 'recorded', 'reason', 'late');
  end if;

  -- Já tinha caído e nenhuma outra da Apple está viva: o plano de agora é do outro trilho, e a anotação antiga não vale mais.
  caida := tinha and (assinatura.status in ('expired', 'revoked') or (assinatura.status = 'retry' and assinatura.expires_at <= now()))
    and not exists (select 1 from public.apple_subscriptions s where s.user_id = p_user and public.apple_sub_alive(s.status, s.expires_at, s.grace_until));
  vinculos := public.apple_other_links(perfil);
  outro := vinculos <> '' and coalesce(perfil.is_pro, false) and coalesce(perfil.plan, 'free') <> 'free'
    and (not tinha or caida or vinculos is distinct from assinatura.stale_links);
  outro_plano := case when outro then coalesce(case when not caida then assinatura.other_plan end, perfil.plan) end;
  antes := coalesce(perfil.video_credits, 0);
  if outro or not tinha then
    modo := 'add'; depois := antes + p_credits;                       -- primeira compra, ou paga em dois lugares: soma
  elsif p_reason = 'RENEWAL' then
    modo := 'set'; depois := greatest(antes, p_credits);              -- renovação: a regra de lib/credits/renewalBalance.ts (o comprado avulso fica)
  elsif assinatura.status in ('active', 'grace') and assinatura.expires_at > now() then
    select g.credits into cota from public.apple_grants g
     where g.environment = p_environment and g.original_transaction_id = p_original_id and g.mode <> 'blocked' order by g.n desc limit 1;
    modo := 'raise'; depois := p_credits + greatest(0, antes - coalesce(cota, p_credits)); -- troca de plano: sai a cota antiga, entra a nova
  else
    modo := 'add'; depois := antes + p_credits;                       -- voltou a assinar depois de vencer
  end if;
  plano := case when outro and public.apple_plan_rank(outro_plano) > public.apple_plan_rank(p_plan) then outro_plano else p_plan end;

  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, balance_before, balance_after)
  values (chave, p_environment, p_transaction_id, p_original_id, p_user, p_plan, modo, p_credits, antes, depois);

  insert into public.apple_subscriptions as s (environment, original_transaction_id, user_id, product_id, plan, yearly, status,
    period_started_at, expires_at, last_transaction_id, last_signed_at, other_plan, stale_links)
  values (p_environment, p_original_id, p_user, p_product_id, p_plan, p_yearly, 'active', p_started, p_expires, p_transaction_id, p_signed,
    outro_plano, case when outro then null else vinculos end)
  on conflict (environment, original_transaction_id) do update set
    product_id = excluded.product_id, plan = excluded.plan, yearly = excluded.yearly, status = 'active',
    period_started_at = excluded.period_started_at, expires_at = excluded.expires_at, grace_until = null, next_product_id = null, auto_renews = true,
    other_plan = excluded.other_plan, stale_links = excluded.stale_links,
    last_transaction_id = excluded.last_transaction_id, last_signed_at = greatest(s.last_signed_at, excluded.last_signed_at), updated_at = now();

  perform pg_catalog.set_config('kineo.apple_write', '1', true);
  update public.profiles set is_pro = true, plan = plano, video_credits = depois, has_paid = true,
    cinematic_tokens = case when plano = 'pro' then 1 when outro then cinematic_tokens else 0 end
   where id = p_user;
  perform pg_catalog.set_config('kineo.apple_write', '', true);
  return jsonb_build_object('state', 'granted', 'plan', plano, 'before', antes, 'after', depois, 'mode', modo, 'two_stores', outro);
end $$;

-- Mudança de estado (desligou a renovação, cartão recusado, venceu...). Aviso mais velho que o último é ignorado.
create or replace function public.apple_set_state(
  p_environment text, p_original_id text, p_status text, p_auto_renews boolean, p_next_product text,
  p_expires timestamptz, p_grace timestamptz, p_signed timestamptz
) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare assinatura public.apple_subscriptions%rowtype; caiu boolean := false; dono uuid; novo text := p_status;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  if not found then return jsonb_build_object('state', 'unknown'); end if;
  perform public.apple_lock_user(dono);
  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id for update;
  if p_signed < assinatura.last_signed_at then return jsonb_build_object('state', 'stale'); end if;
  -- "Venceu" assinado antes do fim do período guardado fala de um período anterior.
  if novo = 'expired' and assinatura.expires_at > p_signed + interval '1 minute' then novo := null; end if;
  update public.apple_subscriptions set
    status = case when status = 'revoked' then status else coalesce(novo, status) end,
    auto_renews = coalesce(p_auto_renews, auto_renews),
    next_product_id = coalesce(p_next_product, next_product_id),
    expires_at = greatest(expires_at, coalesce(p_expires, expires_at)),
    grace_until = coalesce(p_grace, grace_until),
    last_signed_at = p_signed, updated_at = now()
   where environment = p_environment and original_transaction_id = p_original_id
   returning * into assinatura;
  if novo is not null and not public.apple_sub_alive(assinatura.status, assinatura.expires_at, assinatura.grace_until) then
    caiu := public.apple_drop_plan(assinatura.user_id, assinatura.plan, assinatura.other_plan, assinatura.stale_links);
  end if;
  return jsonb_build_object('state', 'recorded', 'dropped', caiu);
end $$;

-- Prazo passou e o aviso de vencimento não chegou: encerra. Usada pela rotina diária.
create or replace function public.apple_expire_due(p_environment text, p_original_id text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare assinatura public.apple_subscriptions%rowtype; dono uuid; caiu boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  if not found then return jsonb_build_object('state', 'unknown'); end if;
  perform public.apple_lock_user(dono);
  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id for update;
  if assinatura.status not in ('active', 'grace', 'retry') or public.apple_sub_alive(assinatura.status, assinatura.expires_at, assinatura.grace_until) then
    return jsonb_build_object('state', 'not_due');
  end if;
  update public.apple_subscriptions set status = 'expired', updated_at = now() where environment = p_environment and original_transaction_id = p_original_id;
  caiu := public.apple_drop_plan(assinatura.user_id, assinatura.plan, assinatura.other_plan, assinatura.stale_links);
  return jsonb_build_object('state', 'expired', 'dropped', caiu);
end $$;

-- Reembolso: retira o que a transação somou e ainda sobrou, nunca abaixo de zero, uma vez só. O que já estava na conta quando ela chegou
-- (pacote avulso, resto de outro mês) fica. Cota que outra transação da mesma assinatura já substituiu não é retirada de novo.
create or replace function public.apple_revert_transaction(p_environment text, p_transaction_id text, p_original_id text, p_signed timestamptz) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare assinatura public.apple_subscriptions%rowtype; g record; saldo integer; tirar integer; total integer := 0; proprio integer := 0; ultima text; caiu boolean := false; dono uuid; quem uuid; primeira boolean := false;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and user_id is not null limit 1;
  if dono is null then
    select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  end if;
  quem := dono;
  perform public.apple_lock_user(dono);
  -- O reembolso chegou antes da compra: bloqueia a concessão futura desta transação.
  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, mode, credits, reverted_at, reverted_credits)
  values (p_environment || '/' || p_transaction_id || '/0', p_environment, p_transaction_id, p_original_id, 'blocked', 0, now(), 0)
  on conflict (key) do nothing;
  for g in select * from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and reverted_at is null order by n for update loop
    primeira := true;
    -- Parte do saldo que é desta transação: a compra e, no anual, as recargas dela.
    proprio := case when g.mode = 'raise' then least(g.credits, g.balance_after)
      else greatest(g.balance_after - g.balance_before, 0) + least(g.balance_before, proprio) end;
    update public.apple_grants set reverted_at = now(), reverted_credits = 0 where key = g.key;
    if g.user_id is not null and not exists (select 1 from public.apple_grants d where d.environment = p_environment
        and d.original_transaction_id = g.original_transaction_id and d.transaction_id <> p_transaction_id and d.n > g.n and d.mode in ('set', 'raise')) then
      ultima := g.key; quem := g.user_id;
    end if;
  end loop;
  if ultima is not null then
    select coalesce(video_credits, 0) into saldo from public.profiles where id = quem;
    tirar := least(greatest(coalesce(saldo, 0), 0), proprio);
    update public.profiles set video_credits = coalesce(video_credits, 0) - tirar where id = quem;
    update public.apple_grants set reverted_credits = tirar where key = ultima;
    total := tirar;
  end if;
  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id and last_transaction_id = p_transaction_id for update;
  if found then
    update public.apple_subscriptions set status = 'revoked', last_signed_at = greatest(last_signed_at, p_signed), updated_at = now()
     where environment = p_environment and original_transaction_id = p_original_id;
    caiu := public.apple_drop_plan(assinatura.user_id, assinatura.plan, assinatura.other_plan, assinatura.stale_links);
  end if;
  return jsonb_build_object('state', case when primeira then 'reverted' else 'recorded' end, 'user_id', quem, 'credits', total, 'dropped', caiu);
end $$;

-- Reembolso desfeito: devolve exatamente o que tirou, uma vez, e o plano se o período ainda vale.
create or replace function public.apple_restore_transaction(p_environment text, p_transaction_id text, p_original_id text, p_signed timestamptz) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare g record; total integer := 0; assinatura public.apple_subscriptions%rowtype; perfil public.profiles%rowtype; vinculos text; outro boolean; dono uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and user_id is not null limit 1;
  perform public.apple_lock_user(dono);
  delete from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and mode = 'blocked';
  for g in select * from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and reverted_at is not null for update loop
    if g.user_id is not null then
      update public.profiles set video_credits = coalesce(video_credits, 0) + coalesce(g.reverted_credits, 0) where id = g.user_id;
    end if;
    update public.apple_grants set reverted_at = null, reverted_credits = null where key = g.key;
    total := total + coalesce(g.reverted_credits, 0);
  end loop;
  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id and last_transaction_id = p_transaction_id
     and status = 'revoked' for update;
  if found and assinatura.expires_at > now() then
    -- A conta pode ter assinado por outro trilho enquanto esta estava reembolsada: é para lá que ela volta quando a Apple vencer.
    select * into perfil from public.profiles where id = assinatura.user_id for update;
    vinculos := public.apple_other_links(perfil);
    outro := vinculos <> '' and coalesce(perfil.is_pro, false) and coalesce(perfil.plan, 'free') <> 'free';
    update public.apple_subscriptions set status = 'active', other_plan = case when outro then perfil.plan end, stale_links = case when outro then null else vinculos end, last_signed_at = greatest(last_signed_at, p_signed), updated_at = now()
     where environment = p_environment and original_transaction_id = p_original_id;
    perform pg_catalog.set_config('kineo.apple_write', '1', true);
    update public.profiles set is_pro = true, plan = assinatura.plan, cinematic_tokens = case when assinatura.plan = 'pro' then 1 else cinematic_tokens end
     where id = assinatura.user_id and public.apple_plan_rank(plan) < public.apple_plan_rank(assinatura.plan);
    perform pg_catalog.set_config('kineo.apple_write', '', true);
  end if;
  return jsonb_build_object('state', 'restored', 'credits', total);
end $$;

-- Recarga mensal de quem pagou o ano na Apple: meses 1 a 11, uma vez cada, com a mesma regra de saldo da renovação.
create or replace function public.apple_refill_month(p_environment text, p_original_id text, p_month integer, p_credits integer) returns jsonb
language plpgsql security definer set search_path to '' set timezone to 'UTC' as $$
declare s public.apple_subscriptions%rowtype; perfil public.profiles%rowtype; chave text; outro boolean; antes integer; depois integer; dono uuid;
begin
  if p_month is null or p_month not between 1 and 11 or p_credits is null or p_credits <= 0 then raise exception 'apple_refill_month: invalid input'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  perform public.apple_lock_user(dono);
  select * into s from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id for update;
  if not found or s.user_id is null or not s.yearly or s.status not in ('active', 'grace') or s.expires_at <= now()
     or s.period_started_at + make_interval(months => p_month) > now() then
    return jsonb_build_object('state', 'not_due');
  end if;
  chave := p_environment || '/' || s.last_transaction_id || '/' || p_month::text;
  if exists (select 1 from public.apple_grants where key = chave) then return jsonb_build_object('state', 'already_granted'); end if;
  select * into perfil from public.profiles where id = s.user_id for update;
  if not found then return jsonb_build_object('state', 'orphan'); end if;
  outro := public.apple_other_links(perfil) <> '' and public.apple_other_links(perfil) is distinct from s.stale_links;
  antes := coalesce(perfil.video_credits, 0);
  depois := case when outro then antes + p_credits else greatest(antes, p_credits) end;
  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, balance_before, balance_after)
  values (chave, p_environment, s.last_transaction_id, p_original_id, s.user_id, s.plan, case when outro then 'add' else 'set' end, p_credits, antes, depois);
  update public.profiles set video_credits = depois, cinematic_tokens = case when s.plan = 'pro' then 1 else cinematic_tokens end where id = s.user_id;
  return jsonb_build_object('state', 'granted', 'user_id', s.user_id, 'plan', s.plan, 'before', antes, 'after', depois);
end $$;

-- Nenhuma rotina de outro trilho derruba quem paga pela Apple: fica o maior plano, e o que o outro trilho disse fica anotado.
-- Age sempre que o servidor grava plano ou is_pro, mesmo que o valor fique igual (é assim que se vê o outro trilho voltar a cobrar), menos quando
-- quem grava são as funções acima. O navegador não anota nada. O nome começa com "zz" para rodar depois da guarda da conta.
create or replace function public.apple_keep_plan() returns trigger
language plpgsql security definer set search_path to '' as $$
declare plano text; navegador boolean;
begin
  if pg_catalog.current_setting('kineo.apple_write', true) = '1' then return new; end if;
  -- Aqui dentro current_user é o dono da função; quem pediu está em "role" (é o que o PostgREST troca a cada pedido).
  navegador := pg_catalog.current_setting('role', true) in ('authenticated', 'anon');
  select s.plan into plano from public.apple_subscriptions s
   where s.user_id = new.id and public.apple_sub_alive(s.status, s.expires_at, s.grace_until)
   order by public.apple_plan_rank(s.plan) desc limit 1;
  if plano is null then return new; end if;
  if navegador then
    if new.plan is not distinct from old.plan and new.is_pro is not distinct from old.is_pro then return new; end if;
    new.plan := old.plan; new.is_pro := old.is_pro; return new;
  elsif new.is_pro is not true or coalesce(new.plan, 'free') = 'free' then
    update public.apple_subscriptions set other_plan = null, stale_links = public.apple_other_links(new) where user_id = new.id;
  elsif public.apple_plan_rank(new.plan) > 0 then
    update public.apple_subscriptions set other_plan = new.plan, stale_links = null where user_id = new.id;
    if public.apple_plan_rank(new.plan) >= public.apple_plan_rank(plano) then return new; end if;
  else
    return new;
  end if;
  new.plan := plano; new.is_pro := true;
  if plano = 'pro' then new.cinematic_tokens := greatest(coalesce(new.cinematic_tokens, 0), coalesce(old.cinematic_tokens, 0)); end if;
  return new;
end $$;
drop trigger if exists zz_apple_keep_plan on public.profiles;
create trigger zz_apple_keep_plan before update of plan, is_pro on public.profiles for each row
  execute function public.apple_keep_plan();

revoke all on function public.apple_plan_rank(text), public.apple_sub_alive(text, timestamptz, timestamptz), public.apple_other_links(public.profiles),
  public.apple_lock_user(uuid), public.apple_drop_plan(uuid, text, text, text),
  public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz),
  public.apple_set_state(text, text, text, boolean, text, timestamptz, timestamptz, timestamptz), public.apple_expire_due(text, text),
  public.apple_revert_transaction(text, text, text, timestamptz), public.apple_restore_transaction(text, text, text, timestamptz),
  public.apple_refill_month(text, text, integer, integer), public.apple_keep_plan() from public, anon, authenticated;
grant execute on function
  public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz),
  public.apple_set_state(text, text, text, boolean, text, timestamptz, timestamptz, timestamptz), public.apple_expire_due(text, text),
  public.apple_revert_transaction(text, text, text, timestamptz), public.apple_restore_transaction(text, text, text, timestamptz),
  public.apple_refill_month(text, text, integer, integer) to service_role;
