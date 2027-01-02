begin;
-- A reserva anterior permanece disponível até sabermos qual fila entregou o clipe.
alter table public.kling4_trial_films add column if not exists motor_0201 text,
  add column if not exists estado_motor_0201 text;

create or replace function public.motor_filme_0201(p_job_id text, p_user_id uuid, p_motor text, p_acao text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  f public.kling4_trial_films%rowtype;
  micros integer;
  adicional integer;
  delta integer;
begin
  micros := case p_motor when 'muse2' then 1200000 when 'pixverse7' then 1065600
    when 'kling45' then 3690000 when 'happywan' then 1500000 when 'magi2' then 1500000 end;
  if micros is null or p_acao is null or p_acao not in ('reservar','soltar','entregar') then
    return jsonb_build_object('code','unavailable');
  end if;
  adicional := (micros + 999) / 1000;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('kling4-trial:' || p_user_id::text || ':' || p_job_id, 0));
  select * into f from public.kling4_trial_films where user_id=p_user_id and job_id=p_job_id for update;
  if not found or f.reserved_milliusd <> 2355 or f.released_at is not null or f.race_reserved or f.settled_milliusd is not null then
    return jsonb_build_object('code','unavailable');
  end if;
  if p_acao = 'reservar' then
    if f.motor_0201 is not null or f.engine_used is not null then return jsonb_build_object('code','unchanged'); end if;
    delta := adicional;
  else
    if f.motor_0201 is distinct from p_motor or f.estado_motor_0201 is distinct from 'reservar' then
      return jsonb_build_object('code','unchanged');
    end if;
    delta := case when p_acao='soltar' then -adicional else -2355 end;
  end if;
  update public.kling4_trial_days set reserved_milliusd = reserved_milliusd + delta
    where request_day=f.request_day and reserved_milliusd + delta between 0 and 60000;
  if not found then return jsonb_build_object('code','cap'); end if;
  update public.kling4_trial_films set motor_0201=p_motor, estado_motor_0201=p_acao
    where user_id=p_user_id and job_id=p_job_id;
  if p_acao='entregar' then
    update public.events set metadata=coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
      'engine_used',p_motor,'motor_do_clipe',p_motor,'cost_usd',micros::numeric / 1000000,
      'teto_reservado_usd',adicional::numeric / 1000,'cost_basis','assumed_per_second','seconds',15)
      where id=md5('free_film_engine_used:'||p_user_id::text||':'||p_job_id)::uuid
        and name='free_film_engine_used' and user_id=p_user_id;
  end if;
  return jsonb_build_object('code','ok');
end;
$$;
revoke all on function public.motor_filme_0201(text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.motor_filme_0201(text,uuid,text,text) to service_role;
commit;
