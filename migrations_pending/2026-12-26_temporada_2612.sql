-- TEMPORADA-2612 (T2) — a temporada pedida, os episódios gravados e as histórias prontas (estoque de pilotos).
-- O código que usa isto só existe para a conta da casa. Sem estas tabelas nada quebra: a fila não acha pedido e a tela não mostra história pronta.
--
-- Quem escreve é só o servidor (service_role). A pessoa lê os próprios pedidos e episódios. As histórias prontas não são lidas direto por ninguém: a rota
-- mostra só título, linha e piloto, porque o resto da história é o que está à venda.
--
-- O crédito da temporada NUNCA passa pelo saldo da pessoa. Cada episódio nasce com a reserva dele (season_open_run_2612); o filme é cobrado dessa reserva
-- (season_charge_run_2612), com o mesmo registro em credit_debits de qualquer filme; o estorno volta para ela (refund_render_credits, no fim deste arquivo);
-- e fechar o episódio que não virou filme a solta (season_close_run_2612). O que a pessoa comprou à parte não entra nem sai.

-- 1. AS HISTÓRIAS PRONTAS ------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.season_stories (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  active boolean not null default false,
  position smallint not null default 100,
  language text not null check (language ~ '^[a-z]{2}$'),
  title text not null check (char_length(title) between 1 and 80),
  line text not null check (char_length(line) between 1 and 160),
  bible jsonb not null check (case when jsonb_typeof(bible->'episodios') = 'array' then jsonb_array_length(bible->'episodios') in (4, 8, 12) else false end),
  choices jsonb not null check (jsonb_typeof(choices) = 'object'),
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
  bible jsonb not null,
  choices jsonb not null check (jsonb_typeof(choices) = 'object'),
  language text not null check (language ~ '^[a-z]{2}$'),
  duration smallint not null default 30 check (duration in (30)),
  episodes_total smallint not null check (episodes_total in (4, 8, 12)),
  episodes_delivered smallint not null default 0 check (episodes_delivered between 0 and 12),
  -- até que episódio a fila pode gravar agora: o ensaio da casa abre dois, confere, e só depois abre o resto. Pedido pago abre todos.
  episodes_open smallint not null,
  -- o filme de onde sai o rosto de todos os episódios, e de quem ele é (a casa, quando a história é pronta)
  face_video_id uuid,
  face_owner_id uuid references auth.users (id) on delete set null,
  -- crédito: quanto custa um episódio. O limite do pedido é contado em episódios: um filme por episódio, os refeitos pedidos (remakes_max), e os filmes que
  -- foram cobrados e nunca chegaram (losses_max), cada um com a sua conta: retentativa não gasta o refeito da pessoa.
  credits_per_episode smallint not null check (credits_per_episode between 1 and 100),
  losses_max smallint not null default 2 check (losses_max between 0 and 4),
  remakes_used smallint not null default 0,
  remakes_max smallint not null default 0 check (remakes_max between 0 and 3),
  next_run_at timestamptz,
  pause_reason text,
  stripe_session_id text,
  -- a chave de quem pediu: repetir o mesmo pedido, porque a resposta se perdeu, devolve o que já existe em vez de abrir outra fila de filmes
  request_key text not null check (char_length(request_key) between 8 and 200),
  -- o que foi pedido, inteiro: história, escolhas, piloto, episódios abertos, preço e moeda. A mesma chave com qualquer coisa diferente não é repetição
  request_hash text not null,
  price_minor integer,
  currency text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- sem o array o jsonb_typeof devolve nulo, e nulo passaria: o case responde não
  constraint season_orders_bible_size check (case when jsonb_typeof(bible->'episodios') = 'array' then jsonb_array_length(bible->'episodios') = episodes_total else false end),
  constraint season_orders_owner_key unique (id, user_id),
  constraint season_orders_open check (episodes_open between 1 and episodes_total),
  constraint season_orders_remakes check (remakes_used between 0 and remakes_max)
);
create unique index if not exists season_orders_session_unique on public.season_orders (stripe_session_id) where stripe_session_id is not null;
-- uma história pronta se vende uma vez: cancelou, volta para a lista
create unique index if not exists season_orders_story_unique on public.season_orders (story_id) where story_id is not null and status <> 'cancelled';
create unique index if not exists season_orders_request_unique on public.season_orders (user_id, request_key);
create index if not exists season_orders_due on public.season_orders (next_run_at) where status = 'active';
create index if not exists season_orders_user on public.season_orders (user_id, created_at desc);

-- 3. OS EPISÓDIOS GRAVADOS ------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.season_runs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  user_id uuid not null,
  episode smallint not null check (episode between 1 and 12),
  -- take 1 = o original, 2 = o refeito que a pessoa pediu; attempt conta as tentativas do episódio inteiro
  take smallint not null default 1 check (take in (1, 2)),
  attempt smallint not null default 1 check (attempt between 1 and 9),
  -- pending: nasceu, antes de gastar · dispatched: a rota aceitou · parked: a rota guardou o pedido e outro cron retoma · stuck: cobrado e sem filme
  -- replaced: entregue e trocado por um refeito
  status text not null default 'pending' check (status in ('pending', 'dispatched', 'parked', 'stuck', 'delivered', 'failed', 'replaced')),
  generation_id text,
  resume_generation_id text,
  -- a retomada que a rota está abrindo agora: até o débito nascer, o pedido dela não conta como crédito preso da pessoa
  holding_generation text,
  -- a reserva: none (o piloto) · reserved (guardada) · charged (virou filme cobrado) · released (solta: o episódio não virou filme)
  reserve text not null default 'none' check (reserve in ('none', 'reserved', 'charged', 'released')),
  credits integer not null default 0 check (credits between 0 and 100),
  charge_ref text,
  script text,
  title text,
  caption text,
  hashtags jsonb,
  render_id text,
  video_id uuid,
  -- a pessoa pediu este episódio de novo: ele continua valendo até o novo chegar
  remake_requested_at timestamptz,
  error text,
  started_at timestamptz not null default now(),
  dispatched_at timestamptz,
  parked_at timestamptz,
  finished_at timestamptz,
  constraint season_runs_slot_unique unique (order_id, episode, attempt),
  -- o episódio é do dono do pedido, sempre
  constraint season_runs_order_owner foreign key (order_id, user_id) references public.season_orders (id, user_id) on delete cascade
);
create unique index if not exists season_runs_charge_unique on public.season_runs (charge_ref) where charge_ref is not null;
create unique index if not exists season_runs_generation_unique on public.season_runs (generation_id) where generation_id is not null;
-- a trava contra dois filmes do mesmo episódio: uma gravação viva e um entregue, no máximo. Os dois juntos só existem no refeito.
create unique index if not exists season_runs_one_live on public.season_runs (order_id, episode) where status in ('pending', 'dispatched', 'parked', 'stuck');
create unique index if not exists season_runs_one_delivered on public.season_runs (order_id, episode) where status = 'delivered';
-- um filme vale por um episódio só
create unique index if not exists season_runs_video_unique on public.season_runs (order_id, video_id) where video_id is not null;
create index if not exists season_runs_open on public.season_runs (started_at) where status in ('pending', 'dispatched', 'parked', 'stuck');

-- De onde saiu cada cobrança. Não depende do pedido: é por aqui que o estorno e o acerto de preço sabem que o crédito não é da pessoa, mesmo anos depois.
create table if not exists public.season_charges (
  render_id text primary key references public.credit_debits (render_id) on delete cascade,
  run_id uuid not null,
  order_id uuid not null,
  user_id uuid not null,
  generation_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists season_charges_order on public.season_charges (order_id);
-- uma geração é cobrada uma vez
create unique index if not exists season_charges_generation on public.season_charges (generation_id);

-- Pedido ou episódio com filme cobrado não se apaga: o que se faz é cancelar. A exceção é a conta que foi excluída, que leva tudo junto.
create or replace function public.season_keep_charged_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if exists (select 1 from auth.users where id = old.user_id) and exists (
    select 1 from season_charges c join credit_debits d on d.render_id = c.render_id
     where d.refunded_at is null and ((tg_table_name = 'season_orders' and c.order_id = old.id) or (tg_table_name = 'season_runs' and c.run_id = old.id))) then
    raise exception 'season_has_charge: cancel % instead of deleting', old.id;
  end if;
  return old;
end
$function$;
revoke all on function public.season_keep_charged_2612() from public, anon, authenticated;
drop trigger if exists season_orders_keep_charged on public.season_orders;
create trigger season_orders_keep_charged before delete on public.season_orders for each row execute function public.season_keep_charged_2612();
drop trigger if exists season_runs_keep_charged on public.season_runs;
create trigger season_runs_keep_charged before delete on public.season_runs for each row execute function public.season_keep_charged_2612();

alter table public.season_charges enable row level security;
alter table public.season_stories enable row level security;
alter table public.season_orders enable row level security;
alter table public.season_runs enable row level security;
revoke all on table public.season_stories, public.season_orders, public.season_runs, public.season_charges from anon, authenticated, public, service_role;
grant select on table public.season_orders, public.season_runs to authenticated;
grant select, insert, update, delete on table public.season_stories, public.season_orders, public.season_runs to service_role;
-- só as funções abaixo escrevem aqui
grant select on table public.season_charges to service_role;
drop policy if exists season_orders_select_own on public.season_orders;
create policy season_orders_select_own on public.season_orders for select to authenticated using (user_id = auth.uid());
drop policy if exists season_runs_select_own on public.season_runs;
create policy season_runs_select_own on public.season_runs for select to authenticated using (user_id = auth.uid());

-- 4. O EPISÓDIO E A RESERVA DELE ------------------------------------------------------------------------------------------------------------------------
-- O episódio nasce com o crédito reservado. Aqui moram os limites: dono, número do episódio, um filme vivo por vez, três tentativas, e as perdas.
create or replace function public.season_open_run_2612(p_order uuid, p_episode integer)
returns public.season_runs
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
  v_take smallint;
  v_id uuid := gen_random_uuid();
begin
  -- O pedido é travado antes de qualquer conta: dois episódios do mesmo pedido passam um de cada vez.
  select * into v_order from season_orders where id = p_order for update;
  if not found then
    raise exception 'season_order_missing: %', p_order;
  end if;
  if v_order.status <> 'active' then
    raise exception 'season_order_not_active: %', v_order.status;
  end if;
  if p_episode is null or p_episode < 1 or p_episode > v_order.episodes_open then
    raise exception 'season_episode_out_of_order: % of %', p_episode, v_order.episodes_open;
  end if;
  -- Episódio entregue só se grava de novo com o refeito pedido (season_request_remake_2612), e o original fica valendo até o novo chegar.
  select case when count(*) = 0 then 1 when bool_and(take = 1 and remake_requested_at is not null) then 2 end into v_take from season_runs where order_id = p_order and episode = p_episode and status = 'delivered';
  if v_take is null or exists (select 1 from season_runs where order_id = p_order and episode = p_episode and status in ('pending', 'dispatched', 'parked', 'stuck')) then
    raise exception 'season_episode_busy: %', p_episode;
  end if;
  if (select count(*) from season_runs where order_id = p_order and episode = p_episode and take = v_take and status = 'failed') >= 3 then
    raise exception 'season_attempts_exhausted: %', p_episode;
  end if;
  -- filme cobrado que nunca chegou: a casa paga outro, até o limite do pedido
  if (select count(*) from season_runs where order_id = p_order and status = 'failed' and reserve = 'charged') > v_order.losses_max then
    raise exception 'season_losses_exhausted: %', p_order;
  end if;
  insert into season_runs (id, order_id, user_id, episode, take, attempt, status, generation_id, reserve, credits, title)
  values (v_id, p_order, v_order.user_id, p_episode, v_take, (select coalesce(max(attempt), 0) + 1 from season_runs where order_id = p_order and episode = p_episode), 'pending',
    'serie-season-' || v_id, 'reserved', v_order.credits_per_episode, v_order.bible->'episodios'->(p_episode - 1)->>'titulo')
  returning * into v_run;
  return v_run;
end
$function$;

-- Esta geração é deste episódio? É a que ele recebeu ao nascer, ou uma retomada que a casa abriu para ela: o cron que retoma filmes guardados registra o aluguel
-- (render_parked_taken, com o número da tentativa) antes de pedir o filme, e o id da retomada sai da geração e desse número, pela mesma conta de
-- lib/filaQuedaFalIds.ts (idDaRetomada). Sem aluguel registrado, não é retomada.
create or replace function public.season_generation_belongs_2612(p_run_generation text, p_generation text)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  select coalesce(p_generation = p_run_generation, false) or exists (
    select 1 from events e where e.session_id = p_run_generation and e.name = 'render_parked_taken' and e.metadata->>'attempt' ~ '^[0-9]{1,4}$'
     and p_generation = 'parked-' || left(encode(sha256(convert_to('["kineo:fila-queda-fal:v1","resume",' || to_json(p_run_generation)::text || ',"' || (e.metadata->>'attempt') || '"]', 'UTF8')), 'hex'), 24))
$function$;
revoke all on function public.season_generation_belongs_2612(text, text) from public, anon, authenticated;

-- O filme é cobrado da reserva do episódio, uma vez. Grava o débito de sempre em credit_debits e não toca no saldo; devolve o saldo da pessoa, que não mudou.
-- Repetir a mesma cobrança não cobra outra. Outra cobrança com a primeira viva é erro: seriam dois filmes.
create or replace function public.season_charge_run_2612(p_run uuid, p_user uuid, p_render text, p_cost integer, p_generation text)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
begin
  if p_render is null or p_render not like 'cinematic-%' or coalesce(p_generation, '') = '' then
    raise exception 'season_charge_reference';
  end if;
  select o.* into v_order from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for share of o;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  select * into v_run from season_runs where id = p_run for update;
  if p_user is null or v_run.user_id <> p_user then
    raise exception 'season_run_owner: %', p_run;
  end if;
  -- vale também para repetir a cobrança: a mesma referência com outra geração não é repetição
  if not season_generation_belongs_2612(v_run.generation_id, p_generation) then
    raise exception 'season_generation_not_of_run: %', p_run;
  end if;
  if v_run.reserve = 'charged' and v_run.charge_ref = p_render then
    if not exists (select 1 from season_charges where render_id = p_render and run_id = p_run and generation_id = p_generation) then
      raise exception 'season_generation_not_of_run: %', p_run;
    end if;
    return (select coalesce(video_credits, 0) from profiles where id = p_user);
  end if;
  if v_order.status = 'cancelled' or v_run.reserve <> 'reserved' or v_run.status not in ('pending', 'dispatched', 'parked', 'stuck') then
    raise exception 'season_run_not_chargeable: order %, run %, reserve %', v_order.status, v_run.status, v_run.reserve;
  end if;
  if p_cost is distinct from v_run.credits then
    raise exception 'season_charge_price: asked %, reserved %', p_cost, v_run.credits;
  end if;
  -- referência já usada (cobrada e estornada antes, ou de outro filme) quebra na chave de credit_debits, e nada muda
  insert into credit_debits (render_id, user_id, kind, amount) values (p_render, p_user, 'video', v_run.credits);
  insert into season_charges (render_id, run_id, order_id, user_id, generation_id) values (p_render, p_run, v_run.order_id, p_user, p_generation);
  update season_runs set reserve = 'charged', charge_ref = p_render where id = p_run;
  return (select coalesce(video_credits, 0) from profiles where id = p_user);
end
$function$;

-- O episódio não virou filme: marca a falha e solta a reserva, juntos. Com o filme cobrado e não estornado, só fecha se já estava parado
-- ('stuck') e quem chama diz que ele se perdeu (p_lost), e aí a reserva fica como gasta. Devolve true quando fechou; false quando está cobrado e ninguém disse que se perdeu, ou já tinha acabado.
create or replace function public.season_close_run_2612(p_run uuid, p_error text, p_lost boolean default false)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_run season_runs%rowtype;
  v_order season_orders%rowtype;
  v_spent boolean;
  v_back integer;
begin
  select o.* into v_order from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for update of o;
  select * into v_run from season_runs where id = p_run for update;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  if v_run.status not in ('pending', 'dispatched', 'parked', 'stuck') or (v_run.reserve = 'charged' and (p_lost is not true or v_run.status <> 'stuck')) then
    return false;
  end if;
  update season_runs set status = 'failed', error = left(p_error, 300), finished_at = now(), reserve = case when reserve = 'reserved' then 'released' else reserve end where id = p_run;
  -- O refeito não tem mais como sair: falhou três vezes, ou o pedido gastou o limite de filmes perdidos, e aí isso vale para todos os refeitos que esperam. O original
  -- continua sendo o episódio, a pessoa recebe de volta o pedido de refeito e a temporada segue inteira. O que está em curso termina.
  v_spent := (select count(*) from season_runs where order_id = v_run.order_id and status = 'failed' and reserve = 'charged') > v_order.losses_max;
  if v_spent or (v_run.take = 2 and (select count(*) from season_runs where order_id = v_run.order_id and episode = v_run.episode and take = 2 and status = 'failed') >= 3) then
    update season_runs d set remake_requested_at = null where d.order_id = v_run.order_id and d.status = 'delivered' and d.remake_requested_at is not null and (v_spent or d.episode = v_run.episode)
      and not exists (select 1 from season_runs l where l.order_id = d.order_id and l.episode = d.episode and l.status in ('pending', 'dispatched', 'parked', 'stuck'));
    get diagnostics v_back = row_count;
    if v_back > 0 then
      update season_orders o set remakes_used = greatest(remakes_used - v_back, 0), updated_at = now(),
        status = case when status = 'active' and episodes_delivered >= episodes_total and not exists (select 1 from season_runs r where r.order_id = o.id and r.status = 'delivered' and r.remake_requested_at is not null) then 'completed' else status end
      where id = v_run.order_id;
      update season_orders set completed_at = now(), next_run_at = null where id = v_run.order_id and status = 'completed';
    end if;
  end if;
  return true;
end
$function$;

-- O filme chegou: episódio, contagem, rosto e fim da temporada juntos. Só vale o filme que a casa montou PARA a geração cobrada nesta tentativa, com a cobrança
-- de pé: filme de outra geração, de outro episódio ou já estornado não entra. O primeiro episódio de quem não trouxe piloto vira o pai do rosto dos outros. O
-- refeito toma o lugar do original aqui, e só aqui. Devolve quantos estão prontos; repetir a mesma entrega devolve a mesma conta.
create or replace function public.season_deliver_run_2612(p_run uuid, p_video uuid)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
  v_generation text;
  v_done integer;
  v_end boolean;
begin
  select o.* into v_order from season_orders o join season_runs r on r.order_id = o.id where r.id = p_run for update of o;
  if not found then
    raise exception 'season_run_missing: %', p_run;
  end if;
  select * into v_run from season_runs where id = p_run for update;
  if v_run.status in ('pending', 'dispatched', 'parked', 'stuck') then
    select c.generation_id into v_generation from season_charges c join credit_debits d on d.render_id = c.render_id
     where c.render_id = v_run.charge_ref and c.run_id = p_run and d.user_id = v_run.user_id and d.refunded_at is null;
    if v_run.reserve <> 'charged' or v_generation is null then
      raise exception 'season_run_not_charged: %', p_run;
    end if;
    perform 1 from videos v where v.id = p_video and v.user_id = v_run.user_id and v.status = 'completed' and exists (
      select 1 from events e where e.session_id = v_generation and e.name in ('stranded_composed', 'stranded_recovery_composed') and e.metadata->>'render_id' = v.render_id);
    if not found then
      raise exception 'season_video_not_from_run: %', p_video;
    end if;
    if v_run.take = 2 then
      update season_runs set status = 'replaced', remake_requested_at = null where order_id = v_order.id and episode = v_run.episode and take = 1 and status = 'delivered';
    end if;
    update season_runs set status = 'delivered', video_id = p_video, error = null, finished_at = now() where id = p_run;
  elsif v_run.status <> 'delivered' or v_run.video_id is distinct from p_video then
    raise exception 'season_run_not_deliverable: %', v_run.status;
  end if;
  select count(*), count(*) >= v_order.episodes_total and count(*) filter (where remake_requested_at is not null) = 0 into v_done, v_end from season_runs where order_id = v_order.id and status = 'delivered';
  update season_orders set episodes_delivered = v_done,
    face_video_id = case when face_video_id is null and v_run.episode = 1 then p_video else face_video_id end,
    face_owner_id = case when face_video_id is null and v_run.episode = 1 then v_run.user_id else face_owner_id end,
    status = case when v_end and status in ('active', 'paused') then 'completed' else status end,
    completed_at = case when v_end then coalesce(completed_at, now()) else completed_at end,
    next_run_at = case when v_end then null else now() end, updated_at = now()
  where id = v_order.id;
  return v_done;
end
$function$;

-- A pessoa pede um episódio de novo: a fila grava outro, e o que ela tem continua valendo até ele chegar. Um por episódio, até o limite do pedido. O piloto da
-- história pronta não é refeito: é dele que sai o rosto.
create or replace function public.season_request_remake_2612(p_user uuid, p_order uuid, p_episode integer)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_order season_orders%rowtype;
  v_run season_runs%rowtype;
begin
  select * into v_order from season_orders where id = p_order and user_id = p_user for update;
  if not found then
    raise exception 'season_order_missing: %', p_order;
  end if;
  if v_order.status not in ('active', 'completed') then
    raise exception 'season_order_not_active: %', v_order.status;
  end if;
  select * into v_run from season_runs where order_id = p_order and episode = p_episode and status = 'delivered' for update;
  if not found or v_run.generation_id is null then
    raise exception 'season_episode_not_remakeable: %', p_episode;
  end if;
  if v_run.take > 1 or v_run.remake_requested_at is not null or v_order.remakes_used >= v_order.remakes_max
     or (select count(*) from season_runs where order_id = p_order and episode = p_episode and take = 2 and status = 'failed') >= 3
     or (select count(*) from season_runs where order_id = p_order and status = 'failed' and reserve = 'charged') > v_order.losses_max then
    raise exception 'season_remakes_exhausted: %', p_order;
  end if;
  update season_runs set remake_requested_at = now() where id = v_run.id;
  update season_orders set remakes_used = remakes_used + 1, status = 'active', completed_at = null, next_run_at = now(), updated_at = now() where id = p_order;
  return v_order.remakes_max - v_order.remakes_used - 1;
end
$function$;

-- 5. O PEDIDO NASCE INTEIRO ----------------------------------------------------------------------------------------------------------------------------
-- Pedido e episódio 1 juntos. Com história pronta, o episódio 1 já está gravado (o piloto) e o rosto sai dele. Repetir a mesma sessão da Stripe, ou
-- a mesma chave de pedido (request_key), devolve o mesmo pedido. História já vendida é erro: quem chamou não cobra, ou devolve.
create or replace function public.season_create_order_2612(p jsonb)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_user uuid := (p->>'user_id')::uuid;
  v_session text := nullif(p->>'stripe_session_id', '');
  v_hash text := md5((p - 'request_key' - 'stripe_session_id' - 'credits_per_episode')::text);
  v_key text := coalesce('stripe:' || nullif(p->>'stripe_session_id', ''), nullif(p->>'request_key', ''));
  v_story season_stories%rowtype;
  v_bible jsonb := p->'bible';
  v_choices jsonb := p->'choices';
  v_language text := p->>'language';
  v_face uuid := nullif(p->>'face_video_id', '')::uuid;
  v_owner uuid := null;
  v_total smallint := (p->>'episodes_total')::smallint;
  v_first smallint := 0;
  v_old season_orders%rowtype;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'season_order_user';
  end if;
  if v_key is null then
    raise exception 'season_order_key';
  end if;
  if v_session is not null then
    -- duas entregas do mesmo aviso da Stripe esperam uma pela outra
    perform pg_advisory_xact_lock(hashtextextended('season:' || v_session, 0));
    select * into v_old from season_orders where stripe_session_id = v_session;
    if found then
      -- o mesmo aviso de novo devolve o mesmo pedido; a mesma sessão com outra conta, história, valor ou moeda é erro, e alguém confere
      if v_old.request_hash <> v_hash then
        raise exception 'season_session_mismatch: %', v_session;
      end if;
      return v_old.id;
    end if;
  else
    -- a resposta se perdeu e quem pediu repete: um pedido só, e só se for o mesmo pedido
    perform pg_advisory_xact_lock(hashtextextended('season:' || v_user || ':' || v_key, 0));
    select * into v_old from season_orders where user_id = v_user and request_key = v_key;
    if found then
      if v_old.request_hash <> v_hash then
        raise exception 'season_request_mismatch: %', v_key;
      end if;
      return v_old.id;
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
    v_total := jsonb_array_length(v_bible->'episodios'); v_first := 1;
    -- o piloto é entregue como episódio 1: tem de existir, estar pronto e ser de quem o estoque diz
    perform 1 from videos where id = v_face and user_id = v_owner and status = 'completed';
    if not found then
      raise exception 'season_pilot_not_ready: %', v_story.id;
    end if;
  elsif v_face is not null then
    -- piloto da própria pessoa: tem de ser dela e estar pronto
    perform 1 from videos where id = v_face and user_id = v_user and status = 'completed';
    if not found then
      raise exception 'season_face_not_yours: %', v_face;
    end if;
    v_owner := v_user;
  end if;
  insert into season_orders (user_id, story_id, title, bible, choices, language, episodes_total, episodes_delivered, episodes_open, face_video_id, face_owner_id, credits_per_episode, remakes_max, next_run_at,
    stripe_session_id, request_key, request_hash, price_minor, currency)
  values (v_user, v_story.id, coalesce(nullif(v_bible->>'nome', ''), 'Season'), v_bible, v_choices, v_language, v_total, v_first, least(coalesce((p->>'episodes_open')::smallint, v_total), v_total), v_face, v_owner,
    (p->>'credits_per_episode')::smallint, v_total / 4, now(), v_session, v_key, v_hash, (p->>'price_minor')::integer, p->>'currency')
  returning id into v_id;
  if v_story.id is not null then
    insert into season_runs (order_id, user_id, episode, attempt, status, video_id, title, finished_at)
    values (v_id, v_user, 1, 1, 'delivered', v_story.pilot_video_id, v_bible->'episodios'->0->>'titulo', now());
  end if;
  return v_id;
end
$function$;

revoke all on function public.season_open_run_2612(uuid, integer), public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_close_run_2612(uuid, text, boolean), public.season_deliver_run_2612(uuid, uuid),
  public.season_request_remake_2612(uuid, uuid, integer), public.season_create_order_2612(jsonb) from public, anon, authenticated;
grant execute on function public.season_open_run_2612(uuid, integer), public.season_charge_run_2612(uuid, uuid, text, integer, text), public.season_close_run_2612(uuid, text, boolean), public.season_deliver_run_2612(uuid, uuid),
  public.season_request_remake_2612(uuid, uuid, integer), public.season_create_order_2612(jsonb) to service_role;

-- 6. O ESTORNO E O ACERTO DE PREÇO ------------------------------------------------------------------------------------------------------------------------
-- As duas funções que estão no ar (2026-12-25_ajuste_preco_junto_2512), cada uma com um bloco a mais: filme de temporada não credita o saldo da pessoa. Para
-- qualquer outro filme nada muda. Se alguma do ar já for outra, esta parte para tudo, em vez de apagar a mudança de alguém.
do $guard$
declare
  v_refund text := (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.refund_render_credits(text)'));
  v_adjust text := (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.adjust_cinematic_price_2512(text, uuid, integer, jsonb)'));
begin
  if coalesce(v_refund, '') not in ('5542b0dc0f780a082350c4874c22df56', '21c2728d26330955a156cde1e1dcd068') then
    raise exception 'refund_render_credits changed since this migration was written: %', v_refund;
  end if;
  if coalesce(v_adjust, '') not in ('e42f7eec15ddfe3d74aa719faf66522f', 'f9a8160e121eb2f8a89d1984f2d22b9e') then
    raise exception 'adjust_cinematic_price_2512 changed since this migration was written: %', v_adjust;
  end if;
end
$guard$;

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

  -- TEMPORADA-2612: a season episode is charged from its own reserve, never from the person's balance (season_charges remembers it, even without the order).
  -- The refund goes back to that reserve, in this same transaction. An episode that already ended keeps nothing reserved.
  if exists (select 1 from season_charges where render_id = p_render) then
    update season_runs set reserve = case when status in ('pending', 'dispatched', 'parked', 'stuck') then 'reserved' else 'released' end
     where charge_ref = p_render and reserve = 'charged';
    return v_amount;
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

revoke all on function public.refund_render_credits(text) from public, anon, authenticated;
grant execute on function public.refund_render_credits(text) to service_role;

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

revoke all on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) to service_role;
