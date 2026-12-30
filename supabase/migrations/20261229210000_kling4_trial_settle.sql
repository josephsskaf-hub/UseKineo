-- O valor original continua servindo à admissão, às 24h e à release_kling4_trial.
-- Só filmes registrados (portanto já não liberáveis por release) podem competir.
begin;
alter table public.kling4_trial_films
  add column if not exists race_reserved boolean not null default false,
  add column if not exists settled_milliusd integer check (settled_milliusd in (1229, 2355, 3584));

create or replace function public.settle_kling4_trial(p_job_id text, p_user_id uuid, p_result text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  f public.kling4_trial_films%rowtype;
  total integer;
  held integer;
  amount integer;
  extra boolean;
  patch jsonb;
begin
  if p_user_id is null or p_job_id is null or length(btrim(p_job_id)) not between 1 and 200
     or p_result is null or p_result not in ('reserve_race','omni','kling4','both','rejected_kling4','cancelled_omni','cancelled_kling4') then
    return jsonb_build_object('code','unavailable');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('kling4-trial:' || p_user_id::text || ':' || p_job_id, 0));
  select * into f from public.kling4_trial_films where user_id=p_user_id and job_id=p_job_id for update;
  if not found or f.reserved_milliusd <> 2355 or f.released_at is not null
     or f.engine_used is distinct from 'kling4' or f.cost_milliusd is distinct from 2355 then
    return jsonb_build_object('code','unavailable');
  end if;
  extra := p_result = 'reserve_race';
  if f.settled_milliusd is not null or (extra and f.race_reserved) then
    -- Nunca autoriza outro POST, mesmo se a primeira resposta se perdeu.
    return jsonb_build_object('code','unchanged','settled_milliusd',f.settled_milliusd);
  end if;
  if (p_result in ('both','rejected_kling4','cancelled_omni','cancelled_kling4') and not f.race_reserved)
     or (p_result in ('omni','kling4') and f.race_reserved) then
    return jsonb_build_object('code','unavailable');
  end if;

  select reserved_milliusd into total from public.kling4_trial_days where request_day=f.request_day for update;
  held := case when f.race_reserved then 3584 else 2355 end;
  if total is null or total < held then return jsonb_build_object('code','unavailable'); end if;
  amount := case when p_result in ('omni','rejected_kling4','cancelled_kling4') then 1229
                 when p_result in ('kling4','cancelled_omni') then 2355 else 3584 end;
  if total - held + amount > 60000 then return jsonb_build_object('code','cap'); end if;
  update public.kling4_trial_days set reserved_milliusd = total - held + amount
    where request_day=f.request_day and reserved_milliusd=total;
  if not found then return jsonb_build_object('code','unavailable'); end if;

  update public.kling4_trial_films set race_reserved = f.race_reserved or extra,
    settled_milliusd = case when extra then null else amount end
    where user_id=p_user_id and job_id=p_job_id;
  patch := jsonb_build_object('cost_usd',amount::numeric/1000,'teto_reservado_usd',amount::numeric/1000,
    'race_reserved',f.race_reserved or extra,'cost_basis',case when extra or p_result='both' then 'reserved_upper_bound' else 'settled' end);
  if not extra then patch := patch || jsonb_build_object('settled_milliusd',amount); end if;
  update public.events set metadata=coalesce(metadata,'{}'::jsonb) || patch
    where id=md5('free_film_engine_used:'||p_user_id::text||':'||p_job_id)::uuid
      and name='free_film_engine_used' and user_id=p_user_id;
  return jsonb_build_object('code','ok','request_day',f.request_day,'amount_milliusd',amount);
end;
$$;
revoke all on function public.settle_kling4_trial(text,uuid,text) from public, anon, authenticated;
grant execute on function public.settle_kling4_trial(text,uuid,text) to service_role;
commit;
notify pgrst, 'reload schema';
