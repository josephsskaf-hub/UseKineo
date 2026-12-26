-- TEMPORADA-2612 (T3) — a compra: o que a pessoa vai pagar fica guardado aqui ANTES de ela ir à Stripe, inteiro e conferido. A sessão da Stripe leva só o número deste
-- carrinho; o aviso do pagamento cria o pedido com o que está aqui, e não com o que o navegador mandar depois. Depende de 2026-12-26_temporada_2612 (pedidos e histórias).
--
-- Regras:
--   · mesma pessoa + mesmo conteúdo = mesmo carrinho: dois cliques, duas abas ou a volta da Stripe não viram duas temporadas;
--   · história pronta se vende uma vez: enquanto a página de pagamento de alguém está aberta, ninguém mais paga a mesma. Quem solta é o aviso de sessão expirada da
--     Stripe; se ele se perder, a vez cai sozinha em 24 horas. Sessão paga nunca solta;
--   · pago = pedido criado na mesma transação. O mesmo aviso de novo devolve o mesmo pedido.
create table if not exists public.season_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- a história pronta; nulo = a pessoa escreveu a dela
  story_id text references public.season_stories (id),
  bible jsonb,
  choices jsonb,
  language text,
  face_video_id uuid,
  episodes smallint not null check (episodes in (4, 8, 12)),
  credits_per_episode smallint not null check (credits_per_episode between 1 and 100),
  -- o que a Stripe vai cobrar, na moeda da cobrança
  price_minor integer not null check (price_minor > 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  -- o que está sendo comprado: história, ou temporada + escolhas + piloto. Preço e moeda não entram: mudar de país não abre outra compra
  content_hash text not null,
  -- cada página de pagamento aberta para este carrinho é uma tentativa: a chave da Stripe sai daqui, e a mesma tentativa nunca abre duas páginas
  attempt smallint not null default 1 check (attempt between 1 and 999),
  opened_at timestamptz not null default now(),
  stripe_session_id text,
  -- até quando a história pronta fica guardada para esta pessoa
  hold_until timestamptz,
  order_id uuid references public.season_orders (id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint season_carts_content check (case
    when story_id is not null then bible is null and choices is null and face_video_id is null
    else bible is not null and choices is not null and language is not null and jsonb_typeof(bible) = 'object' and jsonb_typeof(choices) = 'object' and coalesce(jsonb_typeof(bible->'episodios'), '') = 'array' end)
);
create unique index if not exists season_carts_content_unique on public.season_carts (user_id, content_hash);
create unique index if not exists season_carts_session_unique on public.season_carts (stripe_session_id) where stripe_session_id is not null;
create index if not exists season_carts_hold on public.season_carts (story_id) where story_id is not null and order_id is null;

alter table public.season_carts enable row level security;
revoke all on table public.season_carts from anon, authenticated, public, service_role;
grant select on table public.season_carts to service_role;

-- 1. ABRE (OU REABRE) O CARRINHO -----------------------------------------------------------------------------------------------------------------------
-- Volta o carrinho inteiro. Quem chama olha o que ele já tem: pedido pago, página de pagamento aberta, ou nenhuma.
create or replace function public.season_open_cart_2612(p jsonb)
returns public.season_carts
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user uuid := (p->>'user_id')::uuid;
  v_story_id text := nullif(p->>'story_id', '');
  v_face uuid := nullif(p->>'face_video_id', '')::uuid;
  v_story season_stories%rowtype;
  v_hash text;
  v_total smallint := (p->>'episodes')::smallint;
  v_cart season_carts%rowtype;
begin
  if v_user is null then
    raise exception 'season_cart_user';
  end if;
  v_hash := md5(jsonb_build_object('story', v_story_id, 'bible', p->'bible', 'choices', p->'choices', 'language', p->>'language', 'face', v_face)::text);
  if v_story_id is not null then
    -- a trava é a da história: a criação do pedido espera pela mesma linha
    select * into v_story from season_stories where id = v_story_id and active for update;
    if not found then
      raise exception 'season_story_unavailable: %', v_story_id;
    end if;
    if jsonb_array_length(v_story.bible->'episodios') <> v_total then
      raise exception 'season_cart_episodes: %', v_total;
    end if;
    perform 1 from videos where id = v_story.pilot_video_id and user_id = v_story.pilot_owner_id and status = 'completed';
    if not found then
      raise exception 'season_pilot_not_ready: %', v_story_id;
    end if;
    -- vendida (a compra desta pessoa por este mesmo carrinho não conta: ela vê o pedido dela), ou com a página de pagamento de outra pessoa aberta
    if exists (select 1 from season_orders o where o.story_id = v_story_id and o.status <> 'cancelled' and not exists (select 1 from season_carts c where c.order_id = o.id and c.user_id = v_user)) then
      raise exception 'season_story_sold: %', v_story_id;
    end if;
    if exists (select 1 from season_carts where story_id = v_story_id and order_id is null and hold_until > now() and user_id <> v_user) then
      raise exception 'season_story_held: %', v_story_id;
    end if;
  else
    if coalesce(jsonb_typeof(p->'bible'->'episodios'), '') <> 'array' or jsonb_array_length(p->'bible'->'episodios') <> v_total then
      raise exception 'season_cart_episodes: %', v_total;
    end if;
    if v_face is not null then
      perform 1 from videos where id = v_face and user_id = v_user and status = 'completed';
      if not found then
        raise exception 'season_face_not_yours: %', v_face;
      end if;
    end if;
  end if;
  insert into season_carts (user_id, story_id, bible, choices, language, face_video_id, episodes, credits_per_episode, price_minor, currency, content_hash, hold_until)
  values (v_user, v_story_id, case when v_story_id is null then p->'bible' end, case when v_story_id is null then p->'choices' end, case when v_story_id is null then p->>'language' end, case when v_story_id is null then v_face end,
    v_total, (p->>'credits_per_episode')::smallint, (p->>'price_minor')::integer, p->>'currency', v_hash, case when v_story_id is not null then now() + interval '24 hours' end)
  on conflict (user_id, content_hash) do nothing
  returning * into v_cart;
  if found then
    return v_cart;
  end if;
  select * into v_cart from season_carts where user_id = v_user and content_hash = v_hash for update;
  -- pago e valendo: quem chamou mostra o pedido. Pago e depois cancelado: esta é uma compra nova
  if v_cart.order_id is not null and exists (select 1 from season_orders where id = v_cart.order_id and status <> 'cancelled') then
    return v_cart;
  end if;
  if v_cart.order_id is not null then
    update season_carts set order_id = null, paid_at = null, stripe_session_id = null, attempt = attempt + 1, opened_at = now() where id = v_cart.id;
  end if;
  update season_carts set hold_until = case when v_story_id is not null then now() + interval '24 hours' end, updated_at = now() where id = v_cart.id returning * into v_cart;
  return v_cart;
end
$function$;

-- 2. A PÁGINA DE PAGAMENTO ------------------------------------------------------------------------------------------------------------------------------
-- Outra tentativa: a página anterior expirou, ou nunca chegou a existir. Só anda se o carrinho ainda está como quem chamou leu: duas abas não abrem duas.
create or replace function public.season_retry_cart_2612(p_cart uuid, p_user uuid, p_attempt integer, p_price integer, p_currency text, p_credits integer)
returns public.season_carts
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_cart season_carts%rowtype;
begin
  select * into v_cart from season_carts where id = p_cart and user_id = p_user for update;
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  if v_cart.order_id is null and v_cart.attempt = p_attempt then
    update season_carts set attempt = attempt + 1, opened_at = now(), stripe_session_id = null, price_minor = p_price, currency = p_currency, credits_per_episode = p_credits, updated_at = now()
     where id = p_cart returning * into v_cart;
  end if;
  return v_cart;
end
$function$;

-- A página existe: fica anotada no carrinho. false = o carrinho já anda com outra tentativa, e esta página não vale.
create or replace function public.season_cart_session_2612(p_cart uuid, p_user uuid, p_attempt integer, p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_carts set stripe_session_id = p_session, updated_at = now()
   where id = p_cart and user_id = p_user and attempt = p_attempt and order_id is null and (stripe_session_id is null or stripe_session_id = p_session);
  return found;
end
$function$;

-- 3. PAGOU: O PEDIDO NASCE -----------------------------------------------------------------------------------------------------------------------------
-- Chamado pelo aviso da Stripe, com a assinatura conferida. Carrinho, pedido e a marca de quem já pagou entram juntos, ou não entra nada e a Stripe avisa de novo.
create or replace function public.season_pay_cart_2612(p_cart uuid, p_user uuid, p_session text, p_amount integer, p_currency text)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_cart season_carts%rowtype;
  v_order uuid;
begin
  if nullif(p_session, '') is null then
    raise exception 'season_cart_session';
  end if;
  select * into v_cart from season_carts where id = p_cart and user_id = p_user for update;
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  -- a mesma sessão de novo devolve o mesmo pedido, ainda que ele tenha sido cancelado: o aviso repetido de uma compra antiga não mexe na compra nova
  select id into v_order from season_orders where stripe_session_id = p_session and user_id = p_user;
  if found then
    return v_order;
  end if;
  if v_cart.order_id is not null then
    -- outra sessão paga para o mesmo carrinho: não vira temporada em dobro, e alguém devolve o dinheiro
    raise exception 'season_cart_already_paid: %', p_cart;
  end if;
  v_order := season_create_order_2612(jsonb_build_object('user_id', p_user, 'stripe_session_id', p_session, 'credits_per_episode', v_cart.credits_per_episode, 'price_minor', p_amount, 'currency', p_currency)
    || case when v_cart.story_id is not null then jsonb_build_object('story_id', v_cart.story_id)
       else jsonb_build_object('bible', v_cart.bible, 'choices', v_cart.choices, 'language', v_cart.language, 'episodes_total', v_cart.episodes) || case when v_cart.face_video_id is not null then jsonb_build_object('face_video_id', v_cart.face_video_id) else '{}'::jsonb end end);
  update season_carts set order_id = v_order, paid_at = now(), stripe_session_id = p_session, hold_until = null, updated_at = now() where id = p_cart;
  update profiles set has_paid = true where id = p_user;
  return v_order;
end
$function$;

-- 4. A PÁGINA EXPIROU SEM PAGAMENTO --------------------------------------------------------------------------------------------------------------------
-- Solta a história para outra pessoa. Só a sessão que está no carrinho solta: a de uma tentativa antiga não mexe na nova.
create or replace function public.season_release_cart_2612(p_cart uuid, p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_carts set hold_until = null, updated_at = now() where id = p_cart and stripe_session_id = p_session and order_id is null;
  return found;
end
$function$;

revoke all on function public.season_open_cart_2612(jsonb), public.season_retry_cart_2612(uuid, uuid, integer, integer, text, integer), public.season_cart_session_2612(uuid, uuid, integer, text),
  public.season_pay_cart_2612(uuid, uuid, text, integer, text), public.season_release_cart_2612(uuid, text) from public, anon, authenticated;
grant execute on function public.season_open_cart_2612(jsonb), public.season_retry_cart_2612(uuid, uuid, integer, integer, text, integer), public.season_cart_session_2612(uuid, uuid, integer, text),
  public.season_pay_cart_2612(uuid, uuid, text, integer, text), public.season_release_cart_2612(uuid, text) to service_role;
