-- TEMPORADA-2612 (T3) — a compra: o que a pessoa vai pagar fica guardado aqui ANTES de ela ir à Stripe, inteiro e conferido. A sessão da Stripe leva só o número deste
-- carrinho; o aviso do pagamento cria o pedido com o que está aqui, e não com o que o navegador mandar depois. Depende de 2026-12-26_temporada_2612 (pedidos e histórias).
--
-- Regras:
--   · mesma pessoa + mesmo conteúdo = mesmo carrinho: dois cliques, duas abas ou a volta da Stripe não viram duas temporadas;
--   · história pronta é de uma pessoa por vez. Com a página de pagamento aberta, ela fica guardada até se SABER que a página fechou sem pagamento (aviso da Stripe, ou o
--     servidor pergunta a ela). O tempo sozinho nunca solta uma página que ainda pode ser paga, ou que foi paga e cujo aviso se perdeu;
--   · cada tentativa de pagar confere tudo de novo, com a história travada: à venda, piloto pronto, ninguém comprou, ninguém está pagando. O ensaio da casa também respeita;
--   · história com alguém pagando não muda no estoque, e a que mudou depois de a página fechar não é cobrada sem a pessoa ver de novo: o que se paga é o que se recebe;
--   · pago = pedido criado na mesma transação, e só com a página, o valor e a moeda que estavam no carrinho. O mesmo aviso de novo devolve o mesmo pedido.
-- Ordem das travas, em todas as funções: a história, depois o carrinho.

-- A versão da história é o que está à venda: texto, escolhas, língua e piloto. A tela recebe a versão junto com o cartão, e devolve quando a pessoa clica em comprar.
alter table public.season_stories add column if not exists version text generated always as (md5(bible::text || '|' || choices::text || '|' || language || '|' || coalesce(pilot_video_id::text, ''))) stored;

create table if not exists public.season_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- a história pronta; nulo = a pessoa escreveu a dela. A versão é a do estoque quando a pessoa mandou comprar
  story_id text references public.season_stories (id),
  story_version text,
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
  -- quando se soube que esta página não recebe mais pagamento. Nulo com sessão = ainda pode ser paga, ou foi paga e o aviso não chegou
  session_closed_at timestamptz,
  -- a última vez que o servidor perguntou à Stripe por esta página: quem espera há mais tempo é o próximo
  checked_at timestamptz,
  -- antes de a página existir, a história pronta fica guardada por alguns minutos
  hold_until timestamptz,
  order_id uuid references public.season_orders (id) on delete set null,
  paid_at timestamptz,
  -- quando se conferiu que a venda está no registro (payment_success). Pago e sem isto = a venda pode ter ficado fora das contas
  recorded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint season_carts_content check (case
    when story_id is not null then story_version is not null and bible is null and choices is null and face_video_id is null
    else bible is not null and choices is not null and language is not null and jsonb_typeof(bible) = 'object' and jsonb_typeof(choices) = 'object' and coalesce(jsonb_typeof(bible->'episodios'), '') = 'array' end)
);
create unique index if not exists season_carts_content_unique on public.season_carts (user_id, content_hash);
create unique index if not exists season_carts_session_unique on public.season_carts (stripe_session_id) where stripe_session_id is not null;
create index if not exists season_carts_story on public.season_carts (story_id) where story_id is not null and order_id is null;
create index if not exists season_carts_waiting on public.season_carts (checked_at nulls first, opened_at) where (stripe_session_id is not null and session_closed_at is null) or (paid_at is not null and recorded_at is null);

-- O comprovante mínimo de cada pagamento, sem dono: a conta pode ser excluída, e o carrinho e o pedido vão junto, mas o que aconteceu com o dinheiro não se perde.
--   delivered = o pedido nasceu · refund_due = pagou, e a conta já não existia: alguém devolve · refunded = devolvido, marcado por gente
create table if not exists public.season_receipts (
  stripe_session_id text primary key,
  cart_id uuid not null,
  amount_minor integer not null,
  currency text not null,
  outcome text not null check (outcome in ('delivered', 'refund_due', 'refunded')),
  created_at timestamptz not null default now()
);
create index if not exists season_receipts_due on public.season_receipts (created_at) where outcome = 'refund_due';
alter table public.season_receipts enable row level security;
revoke all on table public.season_receipts from anon, authenticated, public, service_role;
grant select on table public.season_receipts to service_role;

alter table public.season_carts enable row level security;
revoke all on table public.season_carts from anon, authenticated, public, service_role;
grant select on table public.season_carts to service_role;

-- 1. ALGUÉM ESTÁ PAGANDO ESTA HISTÓRIA? ----------------------------------------------------------------------------------------------------------------
-- p_cart = o carrinho de quem pergunta, que não conta. Uma página sem fim conhecido conta para sempre; a espera de antes da página, só até a hora dela.
create or replace function public.season_story_busy_2612(p_story text, p_cart uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  select exists (select 1 from season_carts c where c.story_id = p_story and c.order_id is null and c.id is distinct from p_cart
    and ((c.stripe_session_id is not null and c.session_closed_at is null) or c.hold_until > now()))
$function$;

-- Trava a história e confere que ela pode ser vendida a este carrinho, por este tamanho. Devolve a versão dela. Quem chama já deve ter pedido a trava da história antes da
-- do carrinho.
create or replace function public.season_take_story_2612(p_story text, p_episodes integer, p_cart uuid)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_story season_stories%rowtype;
begin
  select * into v_story from season_stories where id = p_story and active for update;
  if not found then
    raise exception 'season_story_unavailable: %', p_story;
  end if;
  if p_episodes is null or jsonb_array_length(v_story.bible->'episodios') <> p_episodes then
    raise exception 'season_cart_episodes: %', p_episodes;
  end if;
  perform 1 from videos where id = v_story.pilot_video_id and user_id = v_story.pilot_owner_id and status = 'completed' for share;
  if not found then
    raise exception 'season_pilot_not_ready: %', p_story;
  end if;
  if exists (select 1 from season_orders where story_id = p_story and status <> 'cancelled') then
    raise exception 'season_story_sold: %', p_story;
  end if;
  if season_story_busy_2612(p_story, p_cart) then
    raise exception 'season_story_held: %', p_story;
  end if;
  return v_story.version;
end
$function$;

-- Pedido de história pronta, venha de onde vier (compra ou ensaio da casa), respeita quem está pagando. A compra diz qual é o carrinho dela.
create or replace function public.season_order_respects_cart_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if new.story_id is not null and season_story_busy_2612(new.story_id, nullif(current_setting('kineo.season_cart', true), '')::uuid) then
    raise exception 'season_story_held: %', new.story_id;
  end if;
  return new;
end
$function$;
drop trigger if exists season_order_respects_cart on public.season_orders;
create trigger season_order_respects_cart before insert on public.season_orders for each row execute function public.season_order_respects_cart_2612();

-- O estoque não muda por baixo de quem está pagando: nem a história, nem o piloto, nem sair da lista. Ordem na tela e capa podem mudar.
create or replace function public.season_story_stays_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if (tg_op = 'DELETE' or (new.id, new.active, new.bible, new.choices, new.language, new.pilot_video_id, new.pilot_owner_id) is distinct from (old.id, old.active, old.bible, old.choices, old.language, old.pilot_video_id, old.pilot_owner_id))
    and season_story_busy_2612(old.id, null) then
    raise exception 'season_story_in_checkout: %', old.id;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$function$;
drop trigger if exists season_story_stays on public.season_stories;
create trigger season_story_stays before update or delete on public.season_stories for each row execute function public.season_story_stays_2612();

-- O filme de onde sai o rosto não se apaga enquanto alguém depende dele: temporada pedida (mesmo pronta, porque um episódio ainda pode ser refeito), história
-- à venda, ou compra em andamento. A conta excluída leva tudo.
create or replace function public.season_keep_pilot_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if (exists (select 1 from season_orders where face_video_id = old.id and status <> 'cancelled')
      or exists (select 1 from season_stories where pilot_video_id = old.id and active)
      or exists (select 1 from season_carts where face_video_id = old.id and order_id is null and ((stripe_session_id is not null and session_closed_at is null) or opened_at > now() - interval '15 minutes')))
    and exists (select 1 from auth.users where id = old.user_id) then
    raise exception 'season_pilot_in_use: %', old.id;
  end if;
  return old;
end
$function$;
create index if not exists season_orders_face on public.season_orders (face_video_id) where face_video_id is not null and status <> 'cancelled';
create index if not exists season_carts_face on public.season_carts (face_video_id) where face_video_id is not null and order_id is null;
drop trigger if exists season_keep_pilot on public.videos;
create trigger season_keep_pilot before delete on public.videos for each row execute function public.season_keep_pilot_2612();

-- 2. ABRE (OU REABRE) O CARRINHO -----------------------------------------------------------------------------------------------------------------------
-- Volta o carrinho inteiro. Quem chama olha o que ele já tem: pedido pago, página de pagamento aberta, ou nenhuma.
create or replace function public.season_open_cart_2612(p jsonb)
returns public.season_carts
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user uuid := (p->>'user_id')::uuid;
  v_story text := nullif(p->>'story_id', '');
  v_face uuid := nullif(p->>'face_video_id', '')::uuid;
  v_hash text;
  v_total smallint := (p->>'episodes')::smallint;
  v_version text;
  v_cart season_carts%rowtype;
begin
  if v_user is null then
    raise exception 'season_cart_user';
  end if;
  v_hash := md5(jsonb_build_object('story', v_story, 'bible', p->'bible', 'choices', p->'choices', 'language', p->>'language', 'face', v_face)::text);
  if v_story is not null then
    perform 1 from season_stories where id = v_story for update;
  end if;
  select * into v_cart from season_carts where user_id = v_user and content_hash = v_hash for update;
  -- pago e valendo: quem chamou mostra o pedido
  if v_cart.order_id is not null and exists (select 1 from season_orders where id = v_cart.order_id and status <> 'cancelled') then
    return v_cart;
  end if;
  if v_story is not null then
    v_version := season_take_story_2612(v_story, v_total, v_cart.id);
    -- a história que ela viu no cartão é a que está à venda? Mudar de história pelo mesmo preço também é mudar
    if v_version is distinct from p->>'version' then
      raise exception 'season_story_changed: %', v_story;
    end if;
  else
    if coalesce(jsonb_typeof(p->'bible'->'episodios'), '') <> 'array' or v_total is null or jsonb_array_length(p->'bible'->'episodios') <> v_total then
      raise exception 'season_cart_episodes: %', v_total;
    end if;
    if v_face is not null then
      perform 1 from videos where id = v_face and user_id = v_user and status = 'completed' for share;
      if not found then
        raise exception 'season_face_not_yours: %', v_face;
      end if;
    end if;
  end if;
  if v_cart.id is null then
    insert into season_carts (user_id, story_id, story_version, bible, choices, language, face_video_id, episodes, credits_per_episode, price_minor, currency, content_hash, hold_until)
    values (v_user, v_story, v_version, case when v_story is null then p->'bible' end, case when v_story is null then p->'choices' end, case when v_story is null then p->>'language' end, case when v_story is null then v_face end,
      v_total, (p->>'credits_per_episode')::smallint, (p->>'price_minor')::integer, p->>'currency', v_hash, case when v_story is not null then now() + interval '15 minutes' end)
    on conflict (user_id, content_hash) do nothing
    returning * into v_cart;
    if found then
      return v_cart;
    end if;
    -- outra aba abriu no mesmo instante: é o carrinho dela, como ela o deixou
    select * into v_cart from season_carts where user_id = v_user and content_hash = v_hash for update;
    return v_cart;
  end if;
  if v_cart.order_id is not null or v_cart.stripe_session_id is not null and v_cart.session_closed_at is not null
    or v_cart.stripe_session_id is null and (v_cart.episodes, v_cart.story_version, v_cart.price_minor, v_cart.currency, v_cart.credits_per_episode)
         is distinct from (v_total, v_version, (p->>'price_minor')::integer, p->>'currency', (p->>'credits_per_episode')::smallint) then
    -- não há página viva: compra cancelada, página que fechou, ou carrinho que ainda não tinha página e mudou. Esta é a compra de agora, com a história, o tamanho, o preço, a
    -- moeda e os créditos de agora. A tentativa anda, e nem a chave da Stripe nem a aba que ficou com o carrinho antigo reaproveitam o preço de antes
    update season_carts set episodes = v_total, story_version = v_version, price_minor = (p->>'price_minor')::integer, currency = p->>'currency', credits_per_episode = (p->>'credits_per_episode')::smallint,
      order_id = null, paid_at = null, recorded_at = null, stripe_session_id = null, session_closed_at = null, checked_at = null, attempt = attempt + 1, opened_at = now() where id = v_cart.id;
  end if;
  update season_carts set hold_until = case when v_story is not null then now() + interval '15 minutes' end, updated_at = now() where id = v_cart.id returning * into v_cart;
  return v_cart;
end
$function$;

-- 3. A PÁGINA DE PAGAMENTO ------------------------------------------------------------------------------------------------------------------------------
-- Outra tentativa: a página que quem chamou viu (p_seen) fechou, e isso já está anotado, ou não havia nenhuma. Só anda se o carrinho ainda está como ele leu, tentativa E página: a página que outra
-- aba acabou de abrir não se perde, nem o tamanho de que saiu o preço (p_episodes). História pronta é conferida e guardada de novo, porque entre uma página e outra ela pode ter
-- sido vendida; e se mudou, a pessoa vê de novo antes de pagar.
create or replace function public.season_retry_cart_2612(p_cart uuid, p_user uuid, p_attempt integer, p_seen text, p_episodes integer, p_price integer, p_currency text, p_credits integer)
returns public.season_carts
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_story text;
  v_version text;
  v_cart season_carts%rowtype;
begin
  select story_id into v_story from season_carts where id = p_cart and user_id = p_user;
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  if v_story is not null then
    perform 1 from season_stories where id = v_story for update;
  end if;
  select * into v_cart from season_carts where id = p_cart and user_id = p_user for update;
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  if v_cart.order_id is not null or v_cart.attempt <> p_attempt or v_cart.stripe_session_id is distinct from p_seen or v_cart.episodes is distinct from p_episodes
    or v_cart.stripe_session_id is not null and v_cart.session_closed_at is null then
    return v_cart;
  end if;
  if v_story is not null then
    v_version := season_take_story_2612(v_story, v_cart.episodes, p_cart);
    if v_version is distinct from v_cart.story_version then
      raise exception 'season_story_changed: %', v_story;
    end if;
  elsif v_cart.face_video_id is not null then
    -- o piloto da própria pessoa, travado antes de renovar: quem está apagando espera e encontra a compra, ou já apagou e a compra não anda
    perform 1 from videos where id = v_cart.face_video_id and user_id = p_user and status = 'completed' for share;
    if not found then
      raise exception 'season_face_not_yours: %', v_cart.face_video_id;
    end if;
  end if;
  update season_carts set attempt = attempt + 1, opened_at = now(), stripe_session_id = null, session_closed_at = null, checked_at = null, hold_until = case when v_story is not null then now() + interval '15 minutes' end,
      price_minor = p_price, currency = p_currency, credits_per_episode = p_credits, updated_at = now()
   where id = p_cart returning * into v_cart;
  return v_cart;
end
$function$;

-- A página existe: fica anotada no carrinho antes de a pessoa receber o endereço. false = o carrinho anda com outra tentativa, ou a vez da história caiu: esta página não vale.
create or replace function public.season_cart_session_2612(p_cart uuid, p_user uuid, p_attempt integer, p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_carts set stripe_session_id = p_session, updated_at = now()
   where id = p_cart and user_id = p_user and attempt = p_attempt and order_id is null and session_closed_at is null
     and (stripe_session_id = p_session or (stripe_session_id is null and (story_id is null or hold_until > now())));
  return found;
end
$function$;

-- 4. PAGOU: O PEDIDO NASCE -----------------------------------------------------------------------------------------------------------------------------
-- Chamado pelo aviso da Stripe, com a assinatura conferida, ou pelo servidor que perguntou a ela. Carrinho, pedido e a marca de quem já pagou entram juntos, ou não entra
-- nada e a Stripe avisa de novo.
create or replace function public.season_pay_cart_2612(p_cart uuid, p_user uuid, p_session text, p_amount integer, p_currency text)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_story text;
  v_cart season_carts%rowtype;
  v_order uuid;
begin
  if nullif(p_session, '') is null then
    raise exception 'season_cart_session';
  end if;
  -- a mesma sessão de novo devolve o mesmo pedido, ainda que ele tenha sido cancelado: o aviso repetido de uma compra antiga não mexe na compra nova
  select id into v_order from season_orders where stripe_session_id = p_session and user_id = p_user;
  if found then
    return v_order;
  end if;
  select story_id into v_story from season_carts where id = p_cart and user_id = p_user;
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  if v_story is not null then
    perform 1 from season_stories where id = v_story for update;
  end if;
  select * into v_cart from season_carts where id = p_cart and user_id = p_user for update;
  -- a conta estava sendo excluída neste instante, e o carrinho foi junto
  if not found then
    raise exception 'season_cart_missing: %', p_cart;
  end if;
  if v_cart.order_id is not null then
    -- dois avisos juntos: o segundo esperou e acha o pedido pronto
    select id into v_order from season_orders where id = v_cart.order_id and stripe_session_id = p_session;
    if found then
      return v_order;
    end if;
    -- outra sessão paga para o mesmo carrinho: não vira temporada em dobro, e alguém devolve o dinheiro
    raise exception 'season_cart_already_paid: %', p_cart;
  end if;
  -- o que foi pago é o que está no carrinho: a página, o valor e a moeda desta tentativa
  if v_cart.stripe_session_id is distinct from p_session or v_cart.price_minor is distinct from p_amount or v_cart.currency is distinct from lower(p_currency) then
    raise exception 'season_cart_mismatch: %', p_cart;
  end if;
  perform set_config('kineo.season_cart', p_cart::text, true);
  v_order := season_create_order_2612(jsonb_build_object('user_id', p_user, 'stripe_session_id', p_session, 'credits_per_episode', v_cart.credits_per_episode, 'price_minor', v_cart.price_minor, 'currency', v_cart.currency)
    || case when v_cart.story_id is not null then jsonb_build_object('story_id', v_cart.story_id)
       else jsonb_build_object('bible', v_cart.bible, 'choices', v_cart.choices, 'language', v_cart.language, 'episodes_total', v_cart.episodes) || case when v_cart.face_video_id is not null then jsonb_build_object('face_video_id', v_cart.face_video_id) else '{}'::jsonb end end);
  perform set_config('kineo.season_cart', '', true);
  update season_carts set order_id = v_order, paid_at = now(), session_closed_at = now(), hold_until = null, updated_at = now() where id = p_cart;
  update profiles set has_paid = true where id = p_user;
  insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (p_session, p_cart, p_amount, v_cart.currency, 'delivered') on conflict (stripe_session_id) do nothing;
  return v_order;
end
$function$;

-- Pagou, e não há a quem entregar: o dinheiro de um meio lento chegou depois de a conta ser excluída. O comprovante fica guardado antes de se responder à Stripe. Se a venda já tinha
-- sido entregue antes da exclusão, o aviso repetido acha o comprovante dela, e não há o que devolver. Conta que existe não entra aqui: o erro é outro, e a Stripe avisa de novo.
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
  insert into season_receipts (stripe_session_id, cart_id, amount_minor, currency, outcome) values (p_session, p_cart, p_amount, lower(p_currency), 'refund_due') on conflict (stripe_session_id) do nothing;
  return (select outcome from season_receipts where stripe_session_id = p_session);
end
$function$;

-- 5. A PÁGINA FECHOU SEM PAGAMENTO ---------------------------------------------------------------------------------------------------------------------
-- Só quem sabe disso chama: o aviso de sessão expirada, ou o servidor depois de perguntar à Stripe. Solta a história. Sessão de uma tentativa antiga não mexe na nova.
create or replace function public.season_release_cart_2612(p_cart uuid, p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_carts set session_closed_at = now(), hold_until = null, updated_at = now() where id = p_cart and stripe_session_id = p_session and order_id is null and session_closed_at is null;
  return found;
end
$function$;

-- 6. A PERGUNTA DE HORA EM HORA -------------------------------------------------------------------------------------------------------------------------
-- As páginas que já deviam ter fim e ninguém contou, e as vendas pagas que ninguém conferiu se estão no registro. Quem foi perguntado agora vai para o fim da fila: vinte boletos lentos não escondem a página paga de número vinte e um.
create or replace function public.season_due_carts_2612(p_before timestamptz, p_limit integer)
returns setof public.season_carts
language sql
security definer
set search_path to 'public', 'pg_temp'
as $function$
  update season_carts set checked_at = clock_timestamp()
   where id in (select id from season_carts where (stripe_session_id is not null and session_closed_at is null and order_id is null and opened_at < p_before) or (paid_at is not null and recorded_at is null and paid_at < p_before)
                 order by checked_at nulls first, opened_at limit least(greatest(coalesce(p_limit, 20), 1), 50) for update skip locked)
  returning *
$function$;

-- A venda está no registro: esta compra não precisa de mais ninguém.
create or replace function public.season_cart_recorded_2612(p_cart uuid, p_session text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update season_carts set recorded_at = now(), updated_at = now() where id = p_cart and stripe_session_id = p_session and paid_at is not null and recorded_at is null;
  return found;
end
$function$;

revoke all on function public.season_story_busy_2612(text, uuid), public.season_take_story_2612(text, integer, uuid), public.season_order_respects_cart_2612(), public.season_story_stays_2612(), public.season_keep_pilot_2612(), public.season_open_cart_2612(jsonb),
  public.season_due_carts_2612(timestamptz, integer), public.season_cart_recorded_2612(uuid, text), public.season_retry_cart_2612(uuid, uuid, integer, text, integer, integer, text, integer), public.season_cart_session_2612(uuid, uuid, integer, text), public.season_pay_cart_2612(uuid, uuid, text, integer, text),
  public.season_release_cart_2612(uuid, text), public.season_orphan_payment_2612(text, uuid, uuid, integer, text) from public, anon, authenticated;
-- estas só o próprio banco chama
revoke all on function public.season_story_busy_2612(text, uuid), public.season_take_story_2612(text, integer, uuid), public.season_order_respects_cart_2612(), public.season_story_stays_2612(), public.season_keep_pilot_2612() from service_role;
grant execute on function public.season_open_cart_2612(jsonb), public.season_due_carts_2612(timestamptz, integer), public.season_cart_recorded_2612(uuid, text), public.season_retry_cart_2612(uuid, uuid, integer, text, integer, integer, text, integer), public.season_cart_session_2612(uuid, uuid, integer, text),
  public.season_pay_cart_2612(uuid, uuid, text, integer, text), public.season_release_cart_2612(uuid, text), public.season_orphan_payment_2612(text, uuid, uuid, integer, text) to service_role;
