-- KINEO-COMPRA-APPLE-2712 — a compra pela Apple pronta para ligar: a compra de teste do revisor, com teto por conta, e a recarga do ano conferida com a conta travada.
-- As regras (CEO, 27/12/2026):
--   1. No ambiente de teste da Apple (Sandbox: o revisor e todo o TestFlight) ninguém paga. Só recebe crédito a conta que está em apple_sandbox_accounts, até a validade dela e até o teto.
--   2. O teto soma tudo o que entrou na conta por compra de teste e é conferido na mesma transação que concede: passou, a concessão inteira se desfaz.
--   3. O revisor pode chegar com uma conta nova, dele. Para isso há a janela (apple_review_window): fechada até a equipe abrir, no máximo 3 vagas, só para conta criada depois de aberta e pedido vindo
--      da rede da Apple (quem confere a rede é o servidor), e fecha sozinha na data. Quem ocupa uma vaga entra na lista com o mesmo teto.
--   4. A compra de verdade (Production) segue o caminho de antes, igual.
-- Só cria coisas novas e troca uma função. Nenhuma linha de cliente muda. Pode rodar de novo sem efeito extra. Rodar inteiro numa transação (apply_migration já faz isso).
-- Aplicar ANTES de publicar o site que a usa. Quem está na lista é dado do banco: não escreva conta nenhuma neste arquivo.
set local lock_timeout = '5s';

-- 1) A compra pela Apple (compra_apple_2312) e a regra do crédito (credito_por_segundo_2612) têm de estar de pé, com os gatilhos ligados: a renovação do site passa a usar um deles. E a função que
-- este arquivo troca tem de ser a que se conhece, em vez de apagar a mudança de alguém. Faltou qualquer parte, nada disto fica.
do $confere$
declare
  v_concede text := (select md5(replace(prosrc, E'\r', '')) from pg_proc
    where oid = to_regprocedure('public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text)'));
begin
  if to_regclass('public.apple_grants') is null or to_regclass('public.apple_subscriptions') is null or to_regprocedure('public.apple_lock_user(uuid)') is null
     or to_regprocedure('public.apple_refill_month(text, text, integer, integer)') is null
     or to_regprocedure('public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz)') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'apple_site_quota')
     or (select count(*) from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname in ('zz_apple_site_renewal', 'zz_apple_track_spent', 'zz_apple_keep_plan') and tgenabled in ('O', 'A')) <> 3 then
    raise exception 'apple sandbox: the Apple purchase migration is not in place, nothing was changed';
  end if;
  if coalesce(v_concede, '') not in ('c6c9f08c5f399033421499931d7a2916', '5632eefbaee5107f1bbc37024ef3c00c') then
    raise exception 'grant_apple_purchase_2612 changed since this migration was written: %', v_concede;
  end if;
end
$confere$;

-- 2) A lista e a janela. Só o servidor lê; quem escreve é a equipe, e a vaga da janela.
create table if not exists public.apple_sandbox_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credit_cap integer not null default 530 check (credit_cap between 0 and 530), -- uma compra de cada plano: 60 + 150 + 320
  counted_from timestamptz not null default now(), -- o teto conta o que entrou desde aqui; recomeça quando a equipe abre a janela para um novo envio
  expires_at timestamptz not null,
  by_window boolean not null default false, -- ocupou uma vaga da janela do revisor
  created_at timestamptz not null default now()
);
comment on table public.apple_sandbox_accounts is 'Accounts where an Apple sandbox purchase grants the plan and its credits, up to credit_cap and until expires_at. Everybody else gets nothing from a sandbox purchase.';
create table if not exists public.apple_review_window (
  id boolean primary key default true check (id), -- uma linha só
  opened_at timestamptz not null,
  closes_at timestamptz not null,
  seats integer not null check (seats between 0 and 3),
  constraint apple_review_window_curta check (closes_at > opened_at and closes_at <= opened_at + interval '30 days')
);
comment on table public.apple_review_window is 'While open, a new account coming from the network of Apple may take one of the seats and buy in the sandbox. Empty or past closes_at = closed.';
alter table public.apple_sandbox_accounts enable row level security;
alter table public.apple_review_window enable row level security;
revoke all on table public.apple_sandbox_accounts, public.apple_review_window from public, anon, authenticated;
grant select, insert, update, delete on table public.apple_sandbox_accounts, public.apple_review_window to service_role;

-- 3) Quanto a conta já recebeu em compra de teste: a soma do que cada concessão pôs a mais no saldo. Renovação que nada somou não conta, e reembolso não devolve teto.
create or replace function public.apple_sandbox_used_2712(p_user uuid, p_since timestamptz) returns integer
language sql stable security definer set search_path to '' as $$
  select least(coalesce(sum(greatest(balance_after - balance_before, 0)), 0), 2147483647)::integer from public.apple_grants
   where user_id = p_user and environment = 'Sandbox' and created_at >= p_since
$$;

-- 4) Esta conta pode comprar no ambiente de teste? p_apple_network = o pedido veio da rede da Apple. p_take = a compra chegou com a pessoa: ela ocupa a vaga. A janela fica travada enquanto se conta e
-- se ocupa, então duas compras juntas não passam do número de vagas, e a mesma pessoa duas vezes ocupa uma só.
create or replace function public.apple_sandbox_account_2712(p_user uuid, p_apple_network boolean default false, p_take boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  janela public.apple_review_window%rowtype;
  conta public.apple_sandbox_accounts%rowtype;
  nasceu timestamptz;
  aberta text;
  motivo text;
begin
  if p_take then
    select * into janela from public.apple_review_window where opened_at <= now() and closes_at > now() for update;
  else
    select * into janela from public.apple_review_window where opened_at <= now() and closes_at > now();
  end if;
  aberta := to_char(janela.opened_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'); -- nula = fechada
  select * into conta from public.apple_sandbox_accounts where user_id = p_user;
  if found then
    return jsonb_build_object('allowed', conta.expires_at > now(), 'reason', case when conta.expires_at > now() then 'listed' else 'expired' end, 'listed', true,
      'left', greatest(0, conta.credit_cap - public.apple_sandbox_used_2712(p_user, conta.counted_from)), 'window', aberta);
  end if;
  select created_at into nasceu from auth.users where id = p_user;
  motivo := case
    when aberta is null then 'not_listed'
    when nasceu is null or nasceu < janela.opened_at then 'older_account'
    when p_apple_network is not true then 'other_network'
    when (select count(*) from public.apple_sandbox_accounts where by_window and created_at >= janela.opened_at) >= janela.seats then 'no_seats'
  end;
  if motivo is null and p_take then
    insert into public.apple_sandbox_accounts (user_id, expires_at, by_window) values (p_user, janela.closes_at, true) returning * into conta;
  end if;
  return jsonb_build_object('allowed', motivo is null, 'reason', coalesce(motivo, 'seat'), 'listed', false, 'left', case when motivo is null then coalesce(conta.credit_cap, 530) else 0 end, 'window', aberta);
end $$;

-- 5) A compra pela Apple: a função de 2026-12-26 com a compra de teste dentro. Em Sandbox, a linha da lista fica travada até o fim, e passar do teto desfaz a concessão inteira: plano, crédito e
-- assinatura. As travas de antes continuam na mesma ordem, e a da lista vem depois delas.
create or replace function public.grant_apple_purchase_2612(p_user uuid, p_environment text, p_transaction_id text, p_original_id text, p_product_id text, p_plan text, p_yearly boolean, p_reason text, p_credits integer, p_started timestamptz, p_expires timestamptz, p_signed timestamptz, p_unit text, p_sold_by text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_feita jsonb;
  v_teste public.apple_sandbox_accounts%rowtype;
begin
  if p_unit is null or p_unit not in ('filme', 'segundo') or p_sold_by not in ('filme', 'segundo') then
    raise exception 'grant_apple_purchase_2612: invalid input';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  perform public.apple_lock_user(p_user);
  if p_environment is distinct from 'Production' then
    select * into v_teste from public.apple_sandbox_accounts where user_id = p_user and expires_at > now() for update;
    if not found then
      return jsonb_build_object('state', 'recorded', 'reason', 'sandbox');
    end if;
  end if;
  select coalesce(credit_rule, 'filme') into v_regra from public.profiles where id = p_user;
  if found and v_regra <> p_unit then
    return jsonb_build_object('state', 'changed');
  end if;
  begin
    v_feita := public.apple_apply_transaction(p_user, p_environment, p_transaction_id, p_original_id, p_product_id, p_plan, p_yearly, p_reason, p_credits, p_started, p_expires, p_signed);
    if v_teste.user_id is not null and v_feita->>'state' = 'granted' and public.apple_sandbox_used_2712(p_user, v_teste.counted_from) > v_teste.credit_cap then
      raise exception 'sandbox credit cap' using errcode = 'KNCAP';
    end if;
  exception when sqlstate 'KNCAP' then
    return jsonb_build_object('state', 'recorded', 'reason', 'sandbox_cap');
  end;
  if v_feita->>'state' = 'granted' and p_sold_by is not null then
    update public.apple_subscriptions set credit_rule = case when p_sold_by = 'filme' and p_unit = 'segundo' then 'filme' end
     where environment = p_environment and original_transaction_id = p_original_id;
  end if;
  return v_feita;
end
$function$;

-- 6) A recarga do mês de quem pagou o ano, com a mesma conferência da compra: p_unit é a regra da conta em que p_credits foi contado. Se ela mudou desde a leitura, nada entra ('changed').
create or replace function public.apple_refill_month_2712(p_environment text, p_original_id text, p_month integer, p_credits integer, p_unit text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare dono uuid; regra text;
begin
  if p_unit is null or p_unit not in ('filme', 'segundo') then raise exception 'apple_refill_month_2712: invalid input'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  select user_id into dono from public.apple_subscriptions where environment = p_environment and original_transaction_id = p_original_id;
  perform public.apple_lock_user(dono);
  select coalesce(credit_rule, 'filme') into regra from public.profiles where id = dono;
  if found and regra <> p_unit then return jsonb_build_object('state', 'changed'); end if;
  return public.apple_refill_month(p_environment, p_original_id, p_month, p_credits);
end $$;

-- 7) O dia do envio à Apple, num comando só: abre a janela por p_days dias e, para as contas que a equipe pôs na lista, recomeça a conta do teto e garante a validade até ela fechar. Cada envio chama de
-- novo, e cada chamada libera até um teto por conta da lista e por vaga. Só a equipe chama, no banco. Para fechar antes: delete from public.apple_review_window.
create or replace function public.apple_review_open_2712(p_days integer default 10, p_seats integer default 3) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare janela public.apple_review_window%rowtype; n integer;
begin
  if p_days is null or p_days not between 1 and 30 or p_seats is null or p_seats not between 0 and 3 then raise exception 'apple_review_open_2712: 1 to 30 days, 0 to 3 seats'; end if;
  insert into public.apple_review_window as w (id, opened_at, closes_at, seats) values (true, now(), now() + make_interval(days => p_days), p_seats)
  on conflict (id) do update set opened_at = excluded.opened_at, closes_at = excluded.closes_at, seats = excluded.seats
  returning * into janela;
  update public.apple_sandbox_accounts set counted_from = now(), expires_at = greatest(expires_at, janela.closes_at) where not by_window;
  get diagnostics n = row_count;
  return jsonb_build_object('opened_at', janela.opened_at, 'closes_at', janela.closes_at, 'seats', janela.seats, 'listed_accounts', n);
end $$;

revoke all on function public.apple_sandbox_used_2712(uuid, timestamptz), public.apple_review_open_2712(integer, integer), public.apple_sandbox_account_2712(uuid, boolean, boolean),
  public.apple_refill_month_2712(text, text, integer, integer, text),
  public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) from public, anon, authenticated, service_role;
grant execute on function public.apple_sandbox_account_2712(uuid, boolean, boolean), public.apple_refill_month_2712(text, text, integer, integer, text),
  public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) to service_role;

notify pgrst, 'reload schema';
