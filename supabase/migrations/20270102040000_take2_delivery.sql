-- Keep the original provision for late deliveries without charging it to the expiry day.
alter table public.take2_runs add column expired_cents integer check (expired_cents >= 0);

create function public.expire_take2_0201(p_generation text)
returns boolean language plpgsql set search_path = public, pg_temp as $$
declare
  run take2_runs%rowtype;
  stamp timestamptz;
  midnight timestamptz;
begin
  perform pg_advisory_xact_lock(202701020018);
  select * into run from take2_runs where generation=p_generation for update;
  if not found or run.state not in ('writing','filming') then return false; end if;
  stamp := clock_timestamp();
  if run.started > stamp - interval '21 hours' or exists (
    select from events where user_id=run.owner_id and session_id=p_generation
      and name='compose_submission_claim' and path='/api/compose'
      and nullif(metadata->>'render_id','') is not null
  ) then return false; end if;

  midnight := date_trunc('day',stamp at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  update take2_runs set state='failed', finished=stamp, expired_cents=cents,
    cents=case when started<midnight then 0 else cents end where generation=p_generation;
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

  select id into saved from videos where user_id=run.owner_id and render_id=item.render_id
    and status='completed' and video_url is not null and published_via is distinct from 'quarantine';
  repeated := found;
  if run.state='ready' then
    if saved=run.result then return jsonb_build_object('id',saved,'duplicate',true); end if;
    return null;
  end if;
  if exists(select from take2_runs where original=run.original and state='ready') then return null; end if;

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
    cents=coalesce(expired_cents,cents),expired_cents=null where generation=p_generation;
  insert into events(name,user_id,path,metadata) values('take2_ready',run.owner_id,'/api/take2',
    jsonb_build_object('video_id',run.original,'generation_id',p_generation,'result',saved));
  return jsonb_build_object('id',saved,'duplicate',repeated);
end $$;
revoke all on function public.deliver_take2_0201(text,jsonb) from public, anon, authenticated;
grant execute on function public.deliver_take2_0201(text,jsonb) to service_role;
