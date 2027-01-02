-- A permissão não é saldo. Uma linha por tentativa, inclusive depois da devolução.
create table public.second_free_0201 (
  user_id uuid not null, job_id text not null, person bytea not null, device text not null,
  day_br date not null, started_at timestamptz not null default now(),
  -- released_at devolve a vez da pessoa. Só a falha antes do envio devolve a vaga do dia.
  released_at timestamptz, day_released_at timestamptz, delivered_at timestamptz, video_id text,
  internal_run boolean not null, forfeited boolean not null default false,
  primary key (user_id,job_id),
  check (day_released_at is null or released_at is not null),
  check (released_at is null or delivered_at is null)
);
alter table public.second_free_0201 enable row level security;
revoke all on public.second_free_0201 from public, anon, authenticated;
grant select, insert, update on public.second_free_0201 to service_role;
create unique index second_free_account on public.second_free_0201(user_id) where released_at is null;
create unique index second_free_person on public.second_free_0201(person) where released_at is null;
create unique index second_free_device on public.second_free_0201(device) where released_at is null;
create index second_free_day on public.second_free_0201(day_br) where day_released_at is null;

-- As quatro operações usam a mesma trava. A hora é lida depois de entrar na fila.
-- Expirar libera a permissão, sem apagar custos já incorridos no fornecedor.
create function public.second_free_expire_0201()
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('second-free-0201',0));
  update public.second_free_0201 set released_at=clock_timestamp()
    where released_at is null and delivered_at is null and not forfeited
      and started_at <= clock_timestamp() - interval '21 hours';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.second_free_expire_0201() from public,anon,authenticated;
grant execute on function public.second_free_expire_0201() to service_role;

create function public.second_free_state_0201(p_user uuid, p_job text)
returns text language sql security invoker set search_path = '' as $$
  select case when delivered_at is not null then 'delivered'
    when released_at is not null or forfeited or started_at <= clock_timestamp() - interval '21 hours' then 'closed'
    else 'reserved' end
  from public.second_free_0201 where user_id=p_user and job_id=p_job;
$$;
revoke all on function public.second_free_state_0201(uuid,text) from public,anon,authenticated;
grant execute on function public.second_free_state_0201(uuid,text) to service_role;

-- Sem job só limpa vagas vencidas. A lista de países e a normalização são as da aplicação, só via service_role.
create function public.second_free_reserve_0201(p_user uuid, p_email text, p_person text,
  p_country text, p_countries text[], p_job text, p_internal boolean)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  dia date;
  budget_day date;
  pessoa bytea := sha256(convert_to(p_person,'UTF8'));
  aparelho text;
  primeira timestamptz;
  saldo integer;
  reserva jsonb;
begin
  if pessoa is null or p_internal is null or (not p_internal and not coalesce(p_country = any(p_countries),false)) then return false; end if;
  perform public.second_free_expire_0201();
  dia := (clock_timestamp() at time zone 'America/Sao_Paulo')::date;
  budget_day := (now() at time zone 'UTC')::date;
  if p_job is not null then
    if p_job !~ '^second0201-[a-f0-9-]{36}$' then return false; end if;
    perform 1 from public.profiles where id=p_user for update;
    if not exists (select 1 from public.events where name='cinematic_submission_claim'
      and path='/api/generate-video-cinematic' and user_id=p_user and session_id=p_job
      and metadata->>'status'='pending' and metadata->>'engine'='second-free-0201'
      and metadata->>'credit_cost'='0') then return false; end if;
  end if;
  -- p_internal vem só do servidor autenticado, nunca do JSON do navegador.
  if p_internal then
    aparelho := 'internal:' || p_user::text;
  else
    if not exists (select 1 from public.profiles where id=p_user and lower(email)=lower(p_email)
      and plan='free' and has_paid is false and is_pro is not true and stripe_subscription_id is null
      and (trial_status is null or trial_status in ('active','expired','downgraded')))
      or exists (select 1 from public.courtesy_grants where user_id=p_user)
      or exists (select 1 from public.events where user_id=p_user and name in ('payment_success','admin_courtesy_granted'))
      then return false; end if;
    select fingerprint_hash into aparelho from public.trial_signup_fingerprints
      where user_id=p_user and outcome='activated' order by created_at limit 1;
    if nullif(aparelho,'') is null or exists (select 1 from public.trial_signup_fingerprints
      where fingerprint_hash=aparelho and outcome='activated' and user_id<>p_user)
      then return false; end if;
    -- Uma entrega real, ligada pelo compose ao recibo do grátis.
    if (select count(*) from public.videos where user_id=p_user and status='completed') <> 1 then return false; end if;
    select v.created_at into primeira from public.videos v
      join public.events c on c.user_id=v.user_id and c.name='compose_submission_claim' and c.path='/api/compose'
        and c.metadata->>'status'='done' and c.metadata->>'render_id'=v.render_id
      join public.kling4_trial_films f on f.user_id=v.user_id and f.job_id=c.metadata->>'generation_id'
      where v.user_id=p_user and v.status='completed' and v.quality_mode='cinematic_ai'
        and v.video_url<>'' and v.published_via is distinct from 'quarantine'
        and f.recorded_at is not null and f.country=any(p_countries) limit 1;
    if primeira is null or not exists (select 1 from public.events where user_id=p_user
      and name='checkout_started' and path='/api/stripe/checkout' and created_at>=primeira
      and nullif(metadata->>'stripe_session_id','') is not null) then return false; end if;
  end if;
  if exists (select 1 from public.second_free_0201 where released_at is null
      and (user_id=p_user or person=pessoa or device=aparelho))
    or (select count(*) from public.second_free_0201 where day_br=dia and day_released_at is null) >= 3
    then return false; end if;
  select reserved_milliusd into saldo from public.kling4_trial_days where request_day=budget_day;
  if coalesce(saldo,0)+2355 > 60000 then return false; end if;
  if p_job is null then return true; end if;
  -- Só a janela pessoal de 24 h é substituída. O mesmo razão trava o orçamento global.
  reserva := public.reserve_kling4_trial(p_job,p_user,p_country,false,2355);
  if reserva->>'code' is distinct from 'ok' or reserva->>'reserved_milliusd' is distinct from '2355' then return false; end if;
  insert into public.second_free_0201(user_id,job_id,person,device,day_br,internal_run,started_at)
    values(p_user,p_job,pessoa,aparelho,dia,p_internal,clock_timestamp());
  insert into public.events(id,user_id,name,path,session_id,metadata)
    values(gen_random_uuid(),p_user,'second_free_started','/api/generate-video-cinematic',p_job,
      jsonb_build_object('country',p_country,'day_br',dia,'internal',p_internal));
  return true;
end $$;
revoke all on function public.second_free_reserve_0201(uuid,text,text,text,text[],text,boolean) from public,anon,authenticated;
grant execute on function public.second_free_reserve_0201(uuid,text,text,text,text[],text,boolean) to service_role;

-- Se o vídeo já ganhou, a exceção desfaz também o UPDATE do pedido assinado.
create function public.second_free_release_0201() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('second-free-0201',0));
  if exists (select 1 from public.second_free_0201 where user_id=new.user_id
    and job_id=new.session_id and delivered_at is not null) then
    raise exception 'second_free_already_delivered';
  end if;
  if new.metadata->'response'->>'motivo' is distinct from 'conteudo' then
    update public.second_free_0201 set released_at=now()
      where user_id=new.user_id and job_id=new.session_id and released_at is null and delivered_at is null;
    -- O pedido pode ainda estar pending quando o motor falha após o POST.
    -- A expiração sem desfecho também não comprova ausência de envio.
    if found and old.metadata->>'status'='pending'
       and new.metadata->'response'->>'second_free_posted' is distinct from 'true'
       and coalesce(new.metadata->>'resolution_reason','') not like 'stale_pending%'
       and not exists (select 1 from public.kling4_trial_films f
         where f.user_id=new.user_id and f.job_id=new.session_id
           and (f.recorded_at is not null or f.cost_milliusd > 0)) then
      -- A RPC trava o lançamento e recusa liberar custo já registrado.
      if public.release_kling4_trial(new.session_id,new.user_id)->>'code' in ('ok','unchanged') then
        update public.second_free_0201 set day_released_at=now()
          where user_id=new.user_id and job_id=new.session_id and day_released_at is null;
      end if;
    end if;
  else
    update public.second_free_0201 set forfeited=true
      where user_id=new.user_id and job_id=new.session_id and released_at is null;
  end if;
  return new;
end $$;
revoke all on function public.second_free_release_0201() from public,anon,authenticated;
create trigger second_free_release after update of metadata on public.events
  for each row when (new.name='cinematic_submission_claim' and new.metadata->>'engine'='second-free-0201'
    and new.path='/api/generate-video-cinematic' and old.metadata->>'engine'='second-free-0201'
    and new.metadata->>'status'='released' and old.metadata->>'status'<>'released')
  execute function public.second_free_release_0201();

-- O recibo identifica a tentativa exata, inclusive depois da devolução e de uma nova reserva.
-- RAISE desfaz a gravação em videos. Uma repetição do mesmo vídeo é idempotente.
create function public.second_free_delivery_0201() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  job text;
  slot public.second_free_0201%rowtype;
begin
  if not exists(select 1 from public.second_free_0201 where user_id=new.user_id) then return new; end if;
  select c.session_id into job from public.events c where c.user_id=new.user_id
    and c.name='compose_submission_claim' and c.path='/api/compose'
    and c.metadata->>'status'='done' and c.metadata->>'render_id'=new.render_id::text
    and c.session_id like 'second0201-%' and c.metadata->>'generation_id'=c.session_id;
  if not found then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('second-free-0201',0));
  select * into slot from public.second_free_0201 where user_id=new.user_id and job_id=job for update;
  if not found or slot.released_at is not null or slot.forfeited then
    raise exception 'second_free_closed';
  end if;
  if slot.delivered_at is not null then
    if slot.video_id is distinct from new.id::text then raise exception 'second_free_duplicate'; end if;
    return new;
  end if;
  if slot.started_at <= clock_timestamp() - interval '21 hours' then raise exception 'second_free_expired'; end if;
  update public.second_free_0201 set delivered_at=clock_timestamp(),video_id=new.id::text
    where user_id=new.user_id and job_id=job;
  insert into public.events(id,user_id,name,path,session_id,metadata)
    values(gen_random_uuid(),new.user_id,'second_free_delivered','/api/compose/status',job,
      jsonb_build_object('video_id',new.id,'internal',slot.internal_run));
  return new;
end $$;
revoke all on function public.second_free_delivery_0201() from public,anon,authenticated;
create trigger second_free_delivery after insert or update of status,video_url,published_via on public.videos
  for each row when (new.status='completed' and new.video_url<>'' and new.published_via is distinct from 'quarantine')
  execute function public.second_free_delivery_0201();

-- Uma pessoa por linha, primeira compra posterior à entrega, sem multiplicar renovações.
create view public.second_free_outcome_0201 with (security_invoker=true) as
  select s.user_id,s.delivered_at,min(e.created_at) as paid_at
  from public.second_free_0201 s left join public.events e on e.user_id=s.user_id
    and e.name='payment_success' and e.created_at>s.delivered_at
  where not s.internal_run and s.delivered_at is not null group by s.user_id,s.delivered_at;
revoke all on public.second_free_outcome_0201 from public,anon,authenticated;
grant select on public.second_free_outcome_0201 to service_role;
