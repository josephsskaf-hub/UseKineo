-- A late delivery restarts the plan window, but its cost belongs to the original reservation.
alter table public.take2_runs
  add column cost_started timestamptz,
  add column late_video text;

create function public.expire_take2_0201(p_generation text)
returns boolean language plpgsql set search_path = public, pg_temp as $$
declare
  run take2_runs%rowtype;
  stamp timestamptz;
  delivered uuid;
begin
  perform pg_advisory_xact_lock(202701020018);
  select * into run from take2_runs where generation=p_generation for update;
  if not found or run.state not in ('writing','filming') then return false; end if;
  stamp := clock_timestamp();
  if run.started > stamp - interval '21 hours' then return false; end if;

  -- Only a stored film proves delivery. A submission alone may never complete.
  select v.id into delivered from events e join videos v
    on v.user_id=e.user_id and v.render_id::text=e.metadata->>'render_id'
    where e.user_id=run.owner_id and e.session_id=p_generation and e.name='compose_submission_claim'
      and e.path='/api/compose' and e.metadata->>'status'='done'
      and v.status='completed' and v.video_url is not null and v.published_via is distinct from 'quarantine';
  if found then
    update take2_runs set state='ready',finished=stamp,result=delivered where generation=p_generation;
    insert into events(name,user_id,path,metadata) values ('take2_ready',run.owner_id,'/api/take2',
      jsonb_build_object('video_id',run.original,'generation_id',p_generation,'result',delivered));
    return true;
  end if;

  update take2_runs set state='failed', finished=stamp where generation=p_generation;
  insert into events(name,user_id,path,metadata) values
    ('take2_failed',run.owner_id,'/api/take2',jsonb_build_object('video_id',run.original,'generation_id',p_generation)),
    ('take2_stuck',run.owner_id,'/api/take2',jsonb_build_object('video_id',run.original,'generation_id',p_generation,'state',run.state));
  return true;
end $$;
revoke all on function public.expire_take2_0201(text) from public, anon, authenticated;
grant execute on function public.expire_take2_0201(text) to service_role;

-- Serialize late delivery with reservations for the same original.
create function public.deliver_take2_0201(p_generation text, p_video jsonb)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  item videos%rowtype;
  run take2_runs%rowtype;
  saved uuid;
  repeated boolean;
  allowance integer;
  stamp timestamptz;
begin
  perform pg_advisory_xact_lock(202701020018);
  item := jsonb_populate_record(null::videos, p_video);
  select * into run from take2_runs where generation=p_generation and owner_id=item.user_id for update;
  if not found or run.state not in ('filming','failed','ready')
    or nullif(item.video_url,'') is null or not exists (
      select from events where name='compose_submission_claim' and user_id=run.owner_id
        and session_id=p_generation and path='/api/compose' and metadata->>'status'='done'
        and metadata->>'render_id'=item.render_id::text
    ) then return null; end if;

  -- A poll can beat the expiry cron. Apply the same cutoff under the reservation lock.
  if run.state='filming' and expire_take2_0201(p_generation) then
    select * into run from take2_runs where generation=p_generation;
  end if;
  if run.late_video like 'private:%' then return null; end if;
  if run.late_video is not null then return jsonb_build_object('late',true); end if;

  select id into saved from videos where user_id=run.owner_id and render_id=item.render_id
    and status='completed' and video_url is not null and published_via is distinct from 'quarantine';
  repeated := found;
  if run.state='ready' then
    if saved=run.result then return jsonb_build_object('id',saved,'duplicate',true); end if;
    return null;
  end if;
  if exists(select from take2_runs where original=run.original and state='ready') then return null; end if;

  if run.state='failed' then
    select case lower(trim(plan))
      when 'starter' then 1
      when 'basic' then 3
      when 'creator' then 3
      when 'pro' then 5
      when 'studio' then 5
      when 'business' then 10
      else 0 end into allowance
      from profiles where id=run.owner_id and is_pro and has_paid for update;
    stamp := clock_timestamp();
    -- A pending retry of this original shares its slot. Every other original counts.
    if (select count(*) from take2_runs where owner_id=run.owner_id and original<>run.original
        and started > stamp - interval '720 hours' and state in ('writing','filming','ready')) >= coalesce(allowance,0) then
      update take2_runs set late_video=item.video_url where generation=p_generation;
      insert into events(name,user_id,path,metadata) values ('take2_late',run.owner_id,'/api/take2',
        jsonb_build_object('video_id',run.original,'generation_id',p_generation));
      return jsonb_build_object('late',true);
    end if;
  end if;

  -- The first delivery wins even if a replacement has already started.
  update take2_runs set state='failed', finished=clock_timestamp()
    where original=run.original and generation<>p_generation and state in ('writing','filming');
  if not repeated then
    insert into videos(user_id,status,video_url,thumbnail_url,render_id,topic,title,platform,duration,
                       quality_mode,credits_used,engine_used,youtube_description,script)
      values(run.owner_id,'completed',item.video_url,item.thumbnail_url,item.render_id,item.topic,item.title,
             item.platform,item.duration,item.quality_mode,0,item.engine_used,item.youtube_description,item.script)
      returning id into saved;
  end if;
  update take2_runs set state='ready',result=saved,finished=clock_timestamp(),
    cost_started=started,started=coalesce(stamp,started) where generation=p_generation;
  insert into events(name,user_id,path,metadata) values('take2_ready',run.owner_id,'/api/take2',
    jsonb_build_object('video_id',run.original,'generation_id',p_generation,'result',saved));
  return jsonb_build_object('id',saved,'duplicate',repeated);
end $$;
revoke all on function public.deliver_take2_0201(text,jsonb) from public, anon, authenticated;
grant execute on function public.deliver_take2_0201(text,jsonb) to service_role;

-- Only the daily sum changes. Keep the original reservation checks and grants.
create or replace function public.reserve_take2_0201(p_owner uuid, p_video uuid, p_generation text,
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
  if (select coalesce(sum(cents),0) from take2_runs where coalesce(cost_started,started)>=midnight) + p_cents > p_daily then
    insert into take2_runs(generation,owner_id,original,result,started,state,cents) values(p_generation,p_owner,p_video,null,stamp,'extended',0) on conflict do nothing;
    return 'full';
  end if;
  insert into take2_runs(generation,owner_id,original,result,started,state,cents) values(p_generation,p_owner,p_video,null,stamp,'writing',p_cents);
  return 'writing';
end $$;
