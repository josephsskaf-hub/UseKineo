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
  remaining integer not null default 0 check (remaining >= 0), -- quanto do saldo da conta ainda é crédito desta concessão
  reverted_at timestamptz,
  reverted_credits integer,
  returnable integer not null default 0 check (returnable >= 0) -- quanto volta se a Apple desfizer o reembolso
);
create index if not exists apple_grants_tx_idx on public.apple_grants (environment, transaction_id);
create index if not exists apple_grants_original_idx on public.apple_grants (environment, original_transaction_id, n);
create index if not exists apple_grants_remaining_idx on public.apple_grants (user_id) where remaining > 0;

create table if not exists public.apple_decisions (
  environment text not null check (environment in ('Sandbox', 'Production')),
  transaction_id text not null,
  state text not null check (state in ('reverted', 'restored')),
  signed_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (environment, transaction_id)
);

-- Gasto que o gatilho não conseguiu descontar da cota da Apple (o saldo foi gravado). Sem vínculo com outra tabela, para não falhar junto.
create table if not exists public.apple_track_misses (
  n bigint generated always as identity primary key,
  user_id uuid not null,
  spent integer not null,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists apple_track_misses_user_idx on public.apple_track_misses (user_id);

alter table public.apple_events enable row level security;
alter table public.apple_subscriptions enable row level security;
alter table public.apple_grants enable row level security;
alter table public.apple_decisions enable row level security;
alter table public.apple_track_misses enable row level security;
revoke all on table public.apple_events, public.apple_subscriptions, public.apple_grants, public.apple_decisions, public.apple_track_misses from public, anon, authenticated;
grant select, insert, update, delete on table public.apple_events, public.apple_subscriptions, public.apple_grants, public.apple_decisions, public.apple_track_misses to service_role;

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

-- Gasto da conta: sai da concessão mais antiga da Apple para a mais nova. Quem chama já segura a linha da conta.
create or replace function public.apple_spend(p_user uuid, p_spent integer) returns void
language sql security definer set search_path to '' as $$
  update public.apple_grants g set remaining = g.remaining - x.sai
    from (select a.key, least(a.remaining, greatest(0, p_spent - coalesce(sum(a.remaining) over (order by a.n rows between unbounded preceding and 1 preceding), 0)))::integer as sai
            from public.apple_grants a where a.user_id = p_user and a.remaining > 0) x
   where g.key = x.key and x.sai > 0
$$;

-- Desconta o que o gatilho deixou anotado. Aqui o erro sobe: sem a conta certa, nenhum reembolso é calculado e a Apple reenvia.
create or replace function public.apple_settle(p_user uuid) returns void
language plpgsql security definer set search_path to '' as $$
declare falta integer;
begin
  with d as (delete from public.apple_track_misses where user_id = p_user returning spent)
  select least(coalesce(sum(spent), 0), 2147483647)::integer into falta from d;
  if falta > 0 then perform public.apple_spend(p_user, falta); end if;
end $$;

-- Ordem das travas em todas as funções: assinatura da Apple, conta, LINHA DA CONTA (profiles), linhas da Apple (apple_subscriptions, apple_grants).
-- É a mesma ordem do débito: ele grava profiles e só depois o gatilho toca apple_grants. Nenhuma função mexe em apple_grants antes desta chamada.
create or replace function public.apple_lock_user(p_user uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if p_user is null then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_grant:' || p_user::text, 0));
  perform 1 from public.profiles where id = p_user for update;
  perform public.apple_settle(p_user);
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

-- Cota nova no lugar da antiga: o que sobrou das outras transações desta assinatura deixa de ser delas.
create or replace function public.apple_close_quota(p_environment text, p_original_id text, p_transaction_id text) returns void
language sql security definer set search_path to '' as $$
  update public.apple_grants set remaining = 0, returnable = 0
   where environment = p_environment and original_transaction_id = p_original_id and transaction_id <> p_transaction_id and (remaining > 0 or returnable > 0)
$$;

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
  antes integer; depois integer; modo text; plano text; resto integer; feita record;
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
    select coalesce(sum(g.remaining), 0) into resto from public.apple_grants g where g.environment = p_environment and g.original_transaction_id = p_original_id;
    modo := 'raise'; depois := p_credits + greatest(0, antes - resto); -- troca de plano: sai o que sobrou da cota antiga, entra a nova
  else
    modo := 'add'; depois := antes + p_credits;                       -- voltou a assinar depois de vencer
  end if;
  plano := case when outro and public.apple_plan_rank(outro_plano) > public.apple_plan_rank(p_plan) then outro_plano else p_plan end;

  if modo in ('set', 'raise') then perform public.apple_close_quota(p_environment, p_original_id, p_transaction_id); end if;
  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, balance_before, balance_after, remaining)
  values (chave, p_environment, p_transaction_id, p_original_id, p_user, p_plan, modo, p_credits, antes, depois, case when modo = 'raise' then p_credits else depois - antes end);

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

-- Última decisão da Apple sobre a transação (reembolsada ou reembolso desfeito), pela data em que ela assinou, seja qual for a ordem de chegada.
-- A Apple mantém o signedDate quando reenvia um aviso e manda usar o mais recente (developer.apple.com/documentation/appstoreservernotifications/signeddate).
-- 'stale' = mais velha que a guardada: não mexe em nada. 'same' = repetida: só anda a data. 'new' = aplicar. Na mesma data vale o desfeito,
-- porque só se desfaz um reembolso que já existe. Quem chama já segura a trava da assinatura.
create or replace function public.apple_decide(p_environment text, p_transaction_id text, p_state text, p_signed timestamptz) returns text
language plpgsql security definer set search_path to '' as $$
declare d public.apple_decisions%rowtype;
begin
  select * into d from public.apple_decisions where environment = p_environment and transaction_id = p_transaction_id for update;
  if found and (p_signed < d.signed_at or (p_signed = d.signed_at and d.state = 'restored' and p_state = 'reverted')) then return 'stale'; end if;
  insert into public.apple_decisions (environment, transaction_id, state, signed_at) values (p_environment, p_transaction_id, p_state, p_signed)
  on conflict (environment, transaction_id) do update set state = excluded.state, signed_at = excluded.signed_at, updated_at = now();
  return case when d.state = p_state then 'same' else 'new' end;
end $$;

-- Reembolso: retira só o que ainda sobra do crédito desta transação (apple_grants.remaining), uma vez. Crédito de outra origem não entra na conta.
create or replace function public.apple_revert_transaction(p_environment text, p_transaction_id text, p_original_id text, p_signed timestamptz) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare assinatura public.apple_subscriptions%rowtype; g record; saldo integer; tirar integer; total integer := 0; caiu boolean := false; dono uuid; primeira boolean := false; decisao text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  decisao := public.apple_decide(p_environment, p_transaction_id, 'reverted', p_signed);
  if decisao <> 'new' then return jsonb_build_object('state', case decisao when 'stale' then 'stale' else 'recorded' end, 'credits', 0, 'dropped', false); end if;
  select user_id into dono from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and user_id is not null limit 1;
  if dono is null then
    select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  end if;
  perform public.apple_lock_user(dono);
  -- O reembolso chegou antes da compra: bloqueia a concessão futura desta transação.
  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, mode, credits, reverted_at, reverted_credits)
  values (p_environment || '/' || p_transaction_id || '/0', p_environment, p_transaction_id, p_original_id, 'blocked', 0, now(), 0)
  on conflict (key) do nothing;
  perform pg_catalog.set_config('kineo.apple_write', '1', true);
  for g in select * from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and reverted_at is null order by n for update loop
    primeira := true;
    select greatest(coalesce(video_credits, 0), 0) into saldo from public.profiles where id = g.user_id;
    tirar := least(coalesce(saldo, 0), g.remaining);
    if tirar > 0 then update public.profiles set video_credits = saldo - tirar where id = g.user_id; end if;
    update public.apple_grants set reverted_at = now(), reverted_credits = tirar, returnable = tirar, remaining = 0 where key = g.key;
    total := total + tirar;
  end loop;
  perform pg_catalog.set_config('kineo.apple_write', '', true);
  select * into assinatura from public.apple_subscriptions
   where environment = p_environment and original_transaction_id = p_original_id and last_transaction_id = p_transaction_id for update;
  if found then
    update public.apple_subscriptions set status = 'revoked', last_signed_at = greatest(last_signed_at, p_signed), updated_at = now()
     where environment = p_environment and original_transaction_id = p_original_id;
    caiu := public.apple_drop_plan(assinatura.user_id, assinatura.plan, assinatura.other_plan, assinatura.stale_links);
  end if;
  return jsonb_build_object('state', case when primeira then 'reverted' else 'recorded' end, 'user_id', dono, 'credits', total, 'dropped', caiu);
end $$;

-- Reembolso desfeito: devolve o que tirou (menos o que uma renovação já cobriu), uma vez, e o plano se o período ainda vale. Se chegar antes do reembolso, só fica anotado.
create or replace function public.apple_restore_transaction(p_environment text, p_transaction_id text, p_original_id text, p_signed timestamptz) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare g record; total integer := 0; assinatura public.apple_subscriptions%rowtype; perfil public.profiles%rowtype; vinculos text; outro boolean; dono uuid; decisao text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  decisao := public.apple_decide(p_environment, p_transaction_id, 'restored', p_signed);
  if decisao <> 'new' then return jsonb_build_object('state', case decisao when 'stale' then 'stale' else 'recorded' end, 'credits', 0); end if;
  select user_id into dono from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and user_id is not null limit 1;
  perform public.apple_lock_user(dono);
  delete from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and mode = 'blocked';
  for g in select * from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id and reverted_at is not null for update loop
    if g.user_id is not null then
      update public.profiles set video_credits = coalesce(video_credits, 0) + g.returnable where id = g.user_id;
    end if;
    update public.apple_grants set reverted_at = null, reverted_credits = null, returnable = 0, remaining = g.returnable where key = g.key;
    total := total + g.returnable;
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
  if not outro then perform public.apple_close_quota(p_environment, p_original_id, s.last_transaction_id); end if;
  insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, balance_before, balance_after, remaining)
  values (chave, p_environment, s.last_transaction_id, p_original_id, s.user_id, s.plan, case when outro then 'add' else 'set' end, p_credits, antes, depois, depois - antes);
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
  -- Esta leitura roda em toda conta: se falhar, a gravação segue como veio. Com Apple viva, erro daqui em diante sobe e o outro trilho reenvia.
  begin
    select s.plan into plano from public.apple_subscriptions s
     where s.user_id = new.id and public.apple_sub_alive(s.status, s.expires_at, s.grace_until)
     order by public.apple_plan_rank(s.plan) desc limit 1;
  exception when others then
    raise warning 'apple_keep_plan %: % (%)', new.id, sqlerrm, sqlstate;
    return new;
  end;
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

-- Quanto do saldo ainda veio da Apple. Só acompanha: não muda saldo nem débito, sai logo em conta sem crédito da Apple e nunca derruba a gravação.
-- O saldo caiu, por qualquer caminho: o gasto sai primeiro da Apple. Regravar plano, ou saldo igual ou maior, não mexe em nada aqui.
-- Se a conta falhar, o gasto vai para apple_track_misses e é descontado antes de qualquer decisão da Apple sobre a conta (apple_settle).
create or replace function public.apple_track(p_user uuid, p_spent integer) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if p_spent <= 0 or not exists (select 1 from public.apple_grants where user_id = p_user and remaining > 0) then return; end if;
  perform public.apple_spend(p_user, p_spent);
exception when others then
  raise warning 'apple_track %: % (%)', p_user, sqlerrm, sqlstate;
  begin
    insert into public.apple_track_misses (user_id, spent, error) values (p_user, p_spent, sqlstate || ' ' || sqlerrm);
  exception when others then
    raise warning 'apple_track % not recorded, spent %: % (%)', p_user, p_spent, sqlerrm, sqlstate;
  end;
end $$;

create or replace function public.apple_track_balance() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if pg_catalog.current_setting('kineo.apple_write', true) = '1' then return null; end if;
  perform public.apple_track(new.id, coalesce(old.video_credits, 0) - coalesce(new.video_credits, 0));
  return null;
end $$;
drop trigger if exists zz_apple_track_spent on public.profiles;
create trigger zz_apple_track_spent after update of video_credits on public.profiles for each row
  when (coalesce(new.video_credits, 0) < coalesce(old.video_credits, 0)) execute function public.apple_track_balance();

-- Renovação do site (Stripe, Dodo, PayPal, anual): quem renova escreve em apple_site_quota, NA MESMA gravação do saldo, a cota que entrou.
-- Só isso diz "renovação"; aviso de estado que regrava o plano não traz a cota. A coluna é um recado: o gatilho lê e apaga, e nunca fica valor.
-- A cota ocupa o lugar de créditos que já estavam na conta, primeiro os da Apple. O saldo subiu X: X da cota é crédito novo, e cota - X trocou de
-- origem. Se o saldo caiu, o que caiu sai pelo gatilho de cima. Vale igual para saldo menor, igual ou maior, e o avulso que sobrou segue avulso.
-- A linha da conta já está travada pela própria gravação (a mesma ordem do débito: profiles, depois apple_grants).
-- Quem renova leu o saldo ANTES de gravar, e nesse meio a Apple pode ter tirado ou devolvido crédito. Por isso o saldo renovado é refeito aqui, sobre
-- a linha travada. Cota positiva: a regra de lib/credits/renewalBalance.ts (o que passa de uma cota fica). Cota negativa: a regra da Dodo (o saldo
-- vira o que ela gravou).
alter table public.profiles add column if not exists apple_site_quota integer constraint profiles_apple_site_quota_vazia check (apple_site_quota is null);
create or replace function public.apple_site_renewal() returns trigger
language plpgsql security definer set search_path to '' as $$
declare cota integer := abs(coalesce(new.apple_site_quota, 0)); zera boolean := coalesce(new.apple_site_quota, 0) < 0; subiu integer := greatest(0, coalesce(new.video_credits, 0) - coalesce(old.video_credits, 0));
begin
  new.apple_site_quota := null;
  if cota = 0 or pg_catalog.current_setting('role', true) in ('authenticated', 'anon') then return new; end if;
  begin
    if not exists (select 1 from public.apple_grants where user_id = new.id) then return new; end if;
    if not zera then new.video_credits := greatest(coalesce(old.video_credits, 0), cota); end if;
    subiu := greatest(0, coalesce(new.video_credits, 0) - coalesce(old.video_credits, 0));
    -- Crédito retirado por reembolso: a parte que a cota nova já cobriu não volta de novo se a Apple desfizer o reembolso.
    update public.apple_grants g set returnable = g.returnable - x.sai
      from (select a.key, least(a.returnable, greatest(0, subiu - coalesce(sum(a.returnable) over (order by a.n rows between unbounded preceding and 1 preceding), 0)))::integer as sai
              from public.apple_grants a where a.user_id = new.id and a.returnable > 0) x
     where g.key = x.key and x.sai > 0;
  exception when others then
    raise warning 'apple_site_renewal %: % (%)', new.id, sqlerrm, sqlstate;
  end;
  perform public.apple_track(new.id, cota - subiu);
  return new;
end $$;
drop trigger if exists zz_apple_site_renewal on public.profiles;
create trigger zz_apple_site_renewal before update of apple_site_quota on public.profiles for each row
  execute function public.apple_site_renewal();

revoke all on function public.apple_plan_rank(text), public.apple_sub_alive(text, timestamptz, timestamptz), public.apple_other_links(public.profiles),
  public.apple_lock_user(uuid), public.apple_drop_plan(uuid, text, text, text),
  public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz),
  public.apple_set_state(text, text, text, boolean, text, timestamptz, timestamptz, timestamptz), public.apple_expire_due(text, text),
  public.apple_revert_transaction(text, text, text, timestamptz), public.apple_restore_transaction(text, text, text, timestamptz),
  public.apple_refill_month(text, text, integer, integer), public.apple_keep_plan(), public.apple_track_balance(), public.apple_track(uuid, integer), public.apple_site_renewal(),
  public.apple_decide(text, text, text, timestamptz), public.apple_close_quota(text, text, text), public.apple_spend(uuid, integer), public.apple_settle(uuid) from public, anon, authenticated;
grant execute on function
  public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz),
  public.apple_set_state(text, text, text, boolean, text, timestamptz, timestamptz, timestamptz), public.apple_expire_due(text, text),
  public.apple_revert_transaction(text, text, text, timestamptz), public.apple_restore_transaction(text, text, text, timestamptz),
  public.apple_refill_month(text, text, integer, integer) to service_role;
