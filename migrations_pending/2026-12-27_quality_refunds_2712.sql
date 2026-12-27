-- DEVOLUCAO-2712. Pendente de revisão. Rodar somente DEPOIS de quality_candidates_2712.
-- A aplicação não pode ativar nem alterar o corte. Sem linha ativa a RPC não faz nada.
begin;
create table public.quality_control_2712 (
  singleton boolean primary key default true check (singleton),
  enabled_at timestamptz, paused boolean not null default true,
  last_limit_day date,
  check (paused or enabled_at is not null)
);
insert into public.quality_control_2712(singleton) values (true);
create table public.quality_receipts_2712 (
  video_id uuid primary key,
  user_id uuid not null,
  render_id text unique not null,
  credits integer not null check (credits > 0),
  returned_at timestamptz not null,
  local_day date not null,
  slot smallint not null check (slot between 1 and 5),
  unique (local_day, slot)
);
create index quality_owner_2712 on public.quality_receipts_2712(user_id, returned_at desc);
alter table public.quality_receipts_2712 enable row level security;
alter table public.quality_control_2712 enable row level security;
revoke all on public.quality_control_2712,public.quality_receipts_2712 from public, anon, authenticated, service_role;
grant select on public.quality_receipts_2712,public.quality_control_2712 to service_role;

create function public.return_quality_2712() returns jsonb language plpgsql
security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  cfg public.quality_control_2712%rowtype;
  film record;
  day_br date;
  clock_at timestamptz;
  slots int;
  counted int := 0;
  waiting boolean := false;
  previous int;
  actual int;
  claimed int;
begin
  -- A trava única cobre a escolha da cota, o débito, o recibo e os eventos.
  select * into strict cfg from public.quality_control_2712 where singleton for update;
  if cfg.paused or cfg.enabled_at is null or cfg.enabled_at >= clock_timestamp() then
    return jsonb_build_object('enabled',false,'returned',0,'waiting',false);
  end if;
  clock_at := clock_timestamp();
  day_br := (clock_at at time zone 'America/Sao_Paulo')::date;
  select count(*) into slots from public.quality_receipts_2712 where local_day = day_br;
  for film in
    select c.video_id,c.user_id,c.render_id from public.quality_candidates_2712 c
     where c.created_at > cfg.enabled_at
       and not exists (select 1 from public.quality_receipts_2712 x
                        where x.video_id = c.video_id or x.render_id = c.render_id)
     -- A releitura abaixo pode descartar candidatos. Só a sexta elegível encerra a busca.
     order by c.created_at, c.video_id
  loop
    -- Releitura depois da espera pelo débito. Uma devolução por falha ganha a corrida sem duplicar.
    perform 1 from public.credit_debits d where d.render_id = film.render_id
      and d.user_id = film.user_id and d.kind = 'video' and d.refunded_at is null for update;
    if not found then continue; end if;
    perform 1 from public.videos v join public.film_review_notes n
      on n.link = coalesce(v.final_video_url,v.video_url)
      where v.id = film.video_id and v.user_id = film.user_id and v.created_at > cfg.enabled_at
        and n.fonte = 'gemini' and n.nota >= 0 and n.nota < 6 for share of v,n;
    if not found then continue; end if;
    select coalesce(video_credits,0) into strict previous from public.profiles
      where id = film.user_id for update;
    if not exists (select 1 from public.quality_candidates_2712 c
      where c.video_id=film.video_id and c.user_id=film.user_id and c.render_id=film.render_id
        and c.created_at > cfg.enabled_at) then continue; end if;
    if slots >= 5 then
      waiting := true;
      if cfg.last_limit_day is distinct from day_br then
        update public.quality_control_2712 set last_limit_day=day_br where singleton;
        insert into public.events(id, name, path, created_at, metadata)
          values(gen_random_uuid(),'film_quality_limit_2712','/api/cron/quality-refunds',clock_at,
                 jsonb_build_object('day_br',day_br,'limit',5));
      end if;
      exit;
    end if;
    -- Não escrever saldo aqui. A rotina oficial abate diferenças de preço e seus
    -- gatilhos cuidam da troca de unidade. O aviso usa o que a conta recebeu.
    claimed := public.refund_render_credits(film.render_id);
    select video_credits - previous into strict actual from public.profiles where id=film.user_id;
    if coalesce(claimed,0) <= 0 or coalesce(actual,0) <= 0
       or not exists (select 1 from public.credit_debits where render_id=film.render_id
                      and user_id=film.user_id and refunded_at is not null) then
      raise exception 'quality_receipt_not_confirmed';
    end if;
    slots := slots + 1;
    insert into public.quality_receipts_2712(video_id,user_id,render_id,credits,local_day,slot,returned_at)
      values(film.video_id,film.user_id,film.render_id,actual,day_br,slots,clock_at);
    insert into public.events(id,user_id,name,path,created_at,metadata)
      values(gen_random_uuid(),film.user_id,'film_quality_refund_2712','/api/cron/quality-refunds',clock_at,
        jsonb_build_object('video_id',film.video_id,'credits',actual,'day_br',day_br));
    counted := counted + 1;
  end loop;
  return jsonb_build_object('enabled',true,'returned',counted,'waiting',waiting);
end;
$$;
revoke all on function public.return_quality_2712() from public,anon,authenticated;
grant execute on function public.return_quality_2712() to service_role;
commit;
