-- Private reservations. No balance mutations.
create table public.take2_runs (
  generation text primary key check (generation like 'take2-%'),
  owner_id uuid not null, original uuid not null, result uuid unique,
  started timestamptz not null default now(),
  state text not null check (state in ('extended','writing','filming','ready','failed','refused')),
  cents integer not null check (cents >= 0),
  finished timestamptz,
  check ((state in ('ready','failed','refused')) = (finished is not null)),
  check ((state = 'ready') = (result is not null))
);
create unique index take2_once on public.take2_runs(original) where state in ('writing','filming','ready');
create unique index take2_extension on public.take2_runs(original) where state = 'extended';
create index take2_month on public.take2_runs(owner_id,started);
alter table public.take2_runs enable row level security;
revoke all on public.take2_runs from anon, authenticated, public;
grant select, insert, update on public.take2_runs to service_role;

create function public.reserve_take2_0201(p_owner uuid, p_video uuid, p_generation text,
  p_debit text, p_cents integer, p_daily integer)
returns text language plpgsql set search_path = public, pg_temp as $$
declare
  stamp timestamptz;
  deadline timestamptz;
  midnight timestamptz;
  extra timestamptz;
  allowance integer;
begin
  perform pg_advisory_xact_lock(202701020018);
  select case lower(trim(plan))
    when 'starter' then 1
    when 'basic' then 3
    when 'creator' then 3
    when 'pro' then 5
    when 'studio' then 5
    when 'business' then 10
    else 0 end into allowance
    from profiles where id=p_owner and is_pro and has_paid for update;
  if coalesce(allowance,0) = 0 then return 'refused'; end if;
  stamp := clock_timestamp();
  midnight := date_trunc('day',stamp at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  select created_at + interval '24 hours' into deadline from videos
    where id=p_video and user_id=p_owner and status='completed' and video_url is not null
      and published_via is distinct from 'quarantine' and credits_used > 0 for update;
  select started into extra from take2_runs where original=p_video and state='extended';
  if extra is not null then deadline := deadline + interval '24 hours'; end if;
  if deadline is null or stamp > deadline or p_cents <= 0 or p_cents > p_daily
    or exists(select from take2_runs where result=p_video or (original=p_video and state in ('writing','filming','ready')))
    or exists(select from events where user_id=p_owner and name='film_gifted_2612' and metadata->>'video_id'=p_video::text)
    or (select count(*) from take2_runs where owner_id=p_owner and started > stamp - interval '720 hours' and state in ('writing','filming','ready')) >= allowance
    then return 'refused'; end if;
  perform 1 from credit_debits where user_id=p_owner and render_id=p_debit and kind='video' and amount>0 and refunded_at is null for update;
  if not found then return 'refused'; end if;
  if extra >= midnight then return 'full'; end if;
  if (select coalesce(sum(cents),0) from take2_runs where started>=midnight or finished>=midnight or state in ('writing','filming')) + p_cents > p_daily then
    insert into take2_runs(generation,owner_id,original,result,started,state,cents) values(p_generation,p_owner,p_video,null,stamp,'extended',0) on conflict do nothing;
    return 'full';
  end if;
  insert into take2_runs(generation,owner_id,original,result,started,state,cents) values(p_generation,p_owner,p_video,null,stamp,'writing',p_cents);
  return 'writing';
end $$;
revoke all on function public.reserve_take2_0201(uuid,uuid,text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.reserve_take2_0201(uuid,uuid,text,text,integer,integer) to service_role;
