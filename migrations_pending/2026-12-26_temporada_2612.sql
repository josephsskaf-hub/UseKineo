-- TEMPORADA-2612 (T2) — a temporada pedida, os episódios gravados e as histórias prontas (estoque de pilotos).
-- O código que usa isto só existe para a conta da casa. Sem estas tabelas nada quebra: a fila não acha pedido e a tela não mostra história pronta.
--
-- Quem escreve é só o servidor (service_role). A pessoa lê os próprios pedidos e episódios. As histórias prontas não são lidas direto por ninguém: a rota
-- mostra só título, linha e piloto, porque o resto da história é o que está à venda.
--
-- O crédito de cada episódio e o registro dele nascem juntos, ou não nasce nenhum dos dois: season_fund_run_2612 e season_unfund_run_2612.

-- 1. AS HISTÓRIAS PRONTAS ------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.season_stories (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  active boolean not null default false,
  position smallint not null default 100,
  language text not null check (language ~ '^[a-z]{2}$'),
  title text not null check (char_length(title) between 1 and 80),
  line text not null check (char_length(line) between 1 and 160),
  bible jsonb not null check (jsonb_typeof(bible->'episodios') = 'array'),
  choices jsonb not null,
  -- o piloto: o filme da casa que é o episódio 1 e o pai do rosto
  pilot_video_id uuid,
  pilot_owner_id uuid references auth.users (id) on delete set null,
  pilot_url text check (pilot_url is null or pilot_url ~ '^https://'),
  pilot_poster text check (pilot_poster is null or pilot_poster ~ '^https://'),
  created_at timestamptz not null default now(),
  -- só vai à tela história com piloto gravado
  constraint season_stories_ready check (not active or (pilot_video_id is not null and pilot_owner_id is not null and pilot_url is not null))
);

-- 2. O PEDIDO -------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.season_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'cancelled')),
  -- a história pronta que foi vendida; nulo = a pessoa escreveu a dela
  story_id text references public.season_stories (id),
  title text not null check (char_length(title) between 1 and 200),
  bible jsonb not null check (jsonb_typeof(bible->'episodios') = 'array'),
  choices jsonb not null,
  language text not null check (language ~ '^[a-z]{2}$'),
  duration smallint not null default 30 check (duration in (30)),
  episodes_total smallint not null check (episodes_total in (4, 8, 12)),
  episodes_delivered smallint not null default 0 check (episodes_delivered between 0 and 12),
  -- o filme de onde sai o rosto de todos os episódios, e de quem ele é (a casa, quando a história é pronta)
  face_video_id uuid,
  face_owner_id uuid references auth.users (id) on delete set null,
  -- crédito: quanto custa um episódio e o teto do pedido inteiro, com os refeitos
  credits_per_episode smallint not null check (credits_per_episode between 1 and 100),
  credits_cap integer not null check (credits_cap > 0),
  remakes_used smallint not null default 0,
  remakes_max smallint not null default 0 check (remakes_max between 0 and 3),
  next_run_at timestamptz,
  pause_reason text,
  stripe_session_id text,
  price_minor integer,
  currency text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint season_orders_bible_size check (jsonb_array_length(bible->'episodios') = episodes_total),
  constraint season_orders_remakes check (remakes_used between 0 and remakes_max)
);
create unique index if not exists season_orders_session_unique on public.season_orders (stripe_session_id) where stripe_session_id is not null;
-- uma história pronta se vende uma vez: cancelou, volta para a lista
create unique index if not exists season_orders_story_unique on public.season_orders (story_id) where story_id is not null and status <> 'cancelled';
create index if not exists season_orders_due on public.season_orders (next_run_at) where status = 'active';
create index if not exists season_orders_user on public.season_orders (user_id, created_at desc);

-- 3. OS EPISÓDIOS GRAVADOS ------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.season_runs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.season_orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  episode smallint not null check (episode between 1 and 12),
  attempt smallint not null default 1 check (attempt between 1 and 9),
  -- pending: nasceu, antes de gastar · dispatched: a rota aceitou · parked: a rota guardou o pedido e outro cron retoma · stuck: cobrado e sem filme
  -- replaced: entregue e trocado por um refeito
  status text not null default 'pending' check (status in ('pending', 'dispatched', 'parked', 'stuck', 'delivered', 'failed', 'replaced')),
  generation_id text,
  resume_generation_id text,
  credits_funded integer not null default 0 check (credits_funded >= 0),
  credits_returned integer not null default 0 check (credits_returned >= 0),
  script text,
  title text,
  caption text,
  hashtags jsonb,
  render_id text,
  video_id uuid,
  error text,
  started_at timestamptz not null default now(),
  dispatched_at timestamptz,
  parked_at timestamptz,
  finished_at timestamptz,
  constraint season_runs_slot_unique unique (order_id, episode, attempt),
  constraint season_runs_returned check (credits_returned <= credits_funded)
);
create unique index if not exists season_runs_generation_unique on public.season_runs (generation_id) where generation_id is not null;
-- a trava contra dois filmes do mesmo episódio: só uma gravação viva ou entregue por vez
create unique index if not exists season_runs_one_live on public.season_runs (order_id, episode) where status in ('pending', 'dispatched', 'parked', 'stuck', 'delivered');
create index if not exists season_runs_open on public.season_runs (started_at) where status in ('pending', 'dispatched', 'parked', 'stuck');

alter table public.season_stories enable row level security;
alter table public.season_orders enable row level security;
alter table public.season_runs enable row level security;
revoke all on table public.season_stories, public.season_orders, public.season_runs from anon, authenticated, public;
grant select on table public.season_orders, public.season_runs to authenticated;
grant all on table public.season_stories, public.season_orders, public.season_runs to service_role;
drop policy if exists season_orders_select_own on public.season_orders;
create policy season_orders_select_own on public.season_orders for select to authenticated using (user_id = auth.uid());
drop policy if exists season_runs_select_own on public.season_runs;
create policy season_runs_select_own on public.season_runs for select to authenticated using (user_id = auth.uid());

-- 4. O CRÉDITO DO EPISÓDIO -----------------------------------------------------------------------------------------------------------------------------
-- Financia o episódio uma vez só. Devolve quanto creditou AGORA: 0 quando já tinha creditado. Qualquer coisa errada é erro, e nada muda.
create or replace function public.season_fund_run_2612(p_run uuid)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_run season_runs%rowtype;
  v_order season_orders%rowtype;
  v_live integer;
begin
  -- O pedido é travado antes do episódio, sempre nesta ordem: dois episódios do mesmo pedido passam um de cada vez, e o teto é conferido com a conta fechada.
  select o.* into v_order from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for update of o;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  select * into v_run from season_runs where id = p_run for update;
  if v_run.user_id <> v_order.user_id then
    raise exception 'season_run_owner: %', p_run;
  end if;
  if v_run.credits_funded > 0 then
    return 0;
  end if;
  if v_order.status <> 'active' or v_run.status <> 'pending' then
    raise exception 'season_run_not_fundable: order %, run %', v_order.status, v_run.status;
  end if;
  select coalesce(sum(credits_funded - credits_returned), 0) into v_live from season_runs where order_id = v_order.id;
  if v_live + v_order.credits_per_episode > v_order.credits_cap then
    raise exception 'season_credit_cap: % + % > %', v_live, v_order.credits_per_episode, v_order.credits_cap;
  end if;
  perform 1 from profiles where id = v_order.user_id for update;
  if not found then
    raise exception 'season_profile_missing: %', v_order.user_id;
  end if;
  perform public.add_video_credits(v_order.user_id, v_order.credits_per_episode::integer);
  update season_runs set credits_funded = v_order.credits_per_episode where id = p_run;
  return v_order.credits_per_episode;
end
$function$;

-- Tira de volta o que financiou um episódio que não virou filme. Só depois de a gravação estar marcada como 'failed': quem marca já leu que nada foi
-- cobrado, ou que a rota devolveu. Nunca deixa saldo negativo: tira o que houver, e o que faltar fica registrado em credits_funded - credits_returned.
create or replace function public.season_unfund_run_2612(p_run uuid)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_run season_runs%rowtype;
  v_owed integer;
  v_have integer;
  v_take integer;
begin
  perform 1 from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for update of o;
  select * into v_run from season_runs where id = p_run for update;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  v_owed := v_run.credits_funded - v_run.credits_returned;
  if v_owed <= 0 then
    return 0;
  end if;
  if v_run.status <> 'failed' then
    raise exception 'season_run_not_failed: %', v_run.status;
  end if;
  select greatest(coalesce(video_credits, 0), 0) into v_have from profiles where id = v_run.user_id for update;
  if not found then
    raise exception 'season_profile_missing: %', v_run.user_id;
  end if;
  v_take := least(v_owed, v_have);
  if v_take > 0 then
    perform public.add_video_credits(v_run.user_id, -v_take);
    update season_runs set credits_returned = credits_returned + v_take where id = p_run;
  end if;
  return v_take;
end
$function$;

-- 5. O PEDIDO NASCE INTEIRO ----------------------------------------------------------------------------------------------------------------------------
-- Pedido e episódio 1 juntos. Com história pronta, o episódio 1 já está gravado (o piloto) e o rosto sai dele. Repetir a mesma sessão da Stripe devolve o
-- mesmo pedido. História já vendida é erro: quem chamou não cobra, ou devolve.
create or replace function public.season_create_order_2612(p jsonb)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user uuid := (p->>'user_id')::uuid;
  v_session text := nullif(p->>'stripe_session_id', '');
  v_story season_stories%rowtype;
  v_bible jsonb := p->'bible';
  v_choices jsonb := p->'choices';
  v_language text := p->>'language';
  v_face uuid := nullif(p->>'face_video_id', '')::uuid;
  v_owner uuid := null;
  v_total smallint := (p->>'episodes_total')::smallint;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'season_order_user';
  end if;
  if v_session is not null then
    -- duas entregas do mesmo aviso da Stripe esperam uma pela outra
    perform pg_advisory_xact_lock(hashtextextended('season:' || v_session, 0));
    select id into v_id from season_orders where stripe_session_id = v_session;
    if found then
      return v_id;
    end if;
  end if;
  if nullif(p->>'story_id', '') is not null then
    select * into v_story from season_stories where id = p->>'story_id' and active for update;
    if not found then
      raise exception 'season_story_unavailable: %', p->>'story_id';
    end if;
    if exists (select 1 from season_orders where story_id = v_story.id and status <> 'cancelled') then
      raise exception 'season_story_sold: %', v_story.id;
    end if;
    -- a história, a língua e o rosto são os do estoque: nada disso vem de quem comprou
    v_bible := v_story.bible; v_choices := v_story.choices; v_language := v_story.language; v_face := v_story.pilot_video_id; v_owner := v_story.pilot_owner_id;
    v_total := jsonb_array_length(v_bible->'episodios');
  elsif v_face is not null then
    -- piloto da própria pessoa: tem de ser dela e estar pronto
    perform 1 from videos where id = v_face and user_id = v_user and status = 'completed';
    if not found then
      raise exception 'season_face_not_yours: %', v_face;
    end if;
    v_owner := v_user;
  end if;
  insert into season_orders (user_id, story_id, title, bible, choices, language, episodes_total, episodes_delivered, face_video_id, face_owner_id, credits_per_episode, credits_cap, remakes_max,
    next_run_at, stripe_session_id, price_minor, currency)
  values (v_user, v_story.id, coalesce(nullif(v_bible->>'nome', ''), 'Season'), v_bible, v_choices, v_language, v_total, case when v_story.id is null then 0 else 1 end, v_face, v_owner,
    (p->>'credits_per_episode')::smallint, (p->>'credits_per_episode')::integer * (v_total - case when v_story.id is null then 0 else 1 end + v_total / 4), v_total / 4,
    now(), v_session, (p->>'price_minor')::integer, p->>'currency')
  returning id into v_id;
  if v_story.id is not null then
    insert into season_runs (order_id, user_id, episode, attempt, status, video_id, title, finished_at)
    values (v_id, v_user, 1, 1, 'delivered', v_story.pilot_video_id, v_bible->'episodios'->0->>'titulo', now());
  end if;
  return v_id;
end
$function$;

revoke all on function public.season_fund_run_2612(uuid), public.season_unfund_run_2612(uuid), public.season_create_order_2612(jsonb) from public, anon, authenticated;
grant execute on function public.season_fund_run_2612(uuid), public.season_unfund_run_2612(uuid), public.season_create_order_2612(jsonb) to service_role;
