begin;
alter table public.kling4_trial_films add column if not exists piso_envios_0201 integer not null default 0
  check (piso_envios_0201 between 0 and 60000);

-- Controle otimista. A soma feita pelo servidor só vale para as mesmas linhas e versões.
-- A confirmação e a reserva usam a mesma trava do dia das demais funções de orçamento.
create or replace function public.teto_envio_0201(
  p_job_id text, p_user_id uuid, p_versao text default null, p_total integer default null,
  p_piso integer default 0, p_motor text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  f public.kling4_trial_films%rowtype;
  versao text;
  inicio timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('kling4-trial:' || p_user_id::text || ':' || p_job_id, 0));
  select * into f from public.kling4_trial_films where user_id=p_user_id and job_id=p_job_id for update;
  if not found or f.released_at is not null or f.reserved_milliusd <= 0 or f.settled_milliusd is not null
     or f.estado_motor_0201 = 'entregar' then return jsonb_build_object('code','unavailable'); end if;
  perform 1 from public.kling4_trial_days where request_day=f.request_day for update;
  if not found then return jsonb_build_object('code','unavailable'); end if;
  inicio := f.request_day::timestamp at time zone 'UTC';
  select md5(jsonb_build_array(
    (select jsonb_agg(jsonb_build_array(k.job_id,k.user_id,k.xmin::text) order by k.job_id,k.user_id)
      from public.kling4_trial_films k where k.request_day=f.request_day),
    (select jsonb_agg(jsonb_build_array(e.id,e.xmin::text) order by e.id)
      from public.events e where e.name in ('reserva_vidu_3112','custo_fotos_3112')
      and e.created_at >= inicio and e.created_at < inicio + interval '24 hours')
  )::text) into versao;
  if p_versao is null then
    return jsonb_build_object('code','ler','versao',versao,'dia',f.request_day,'pais',f.country,'piso',f.piso_envios_0201);
  end if;
  if versao <> p_versao then return jsonb_build_object('code','mudou'); end if;
  if p_total is null or p_total not between 0 and 60000 or p_piso is null or p_piso not between f.piso_envios_0201 and p_total
    then return jsonb_build_object('code','cap'); end if;
  if p_motor is not null then
    return public.motor_filme_0201(p_job_id,p_user_id,p_motor,'reservar');
  end if;
  if p_piso > f.piso_envios_0201 then
    update public.kling4_trial_films set piso_envios_0201=p_piso where job_id=p_job_id and user_id=p_user_id;
  end if;
  return jsonb_build_object('code','ok');
end;
$$;
revoke all on function public.teto_envio_0201(text,uuid,text,integer,integer,text) from public,anon,authenticated;
grant execute on function public.teto_envio_0201(text,uuid,text,integer,integer,text) to service_role;
commit;
notify pgrst, 'reload schema';
