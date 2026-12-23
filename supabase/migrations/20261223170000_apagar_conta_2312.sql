-- KINEO-APAGAR-CONTA-2312 — pedido de apagar a conta, feito pela pessoa dentro do app. Só registra o pedido: nada aqui
-- apaga conta, filme ou assinatura. A equipe vê e conclui em /admin/exclusoes, em até 30 dias.
-- Só cria coisas novas; pode rodar de novo sem efeito extra.
-- Desfazer: drop function public.request_ios_account_deletion(uuid, text); drop table public.account_deletion_requests;
set local lock_timeout = '5s';

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(), -- é o recibo que a pessoa vê
  user_id uuid references auth.users(id) on delete set null, -- conta apagada: fica o recibo, sem a pessoa
  email text, -- para avisar quando terminar; some na conclusão
  status text not null default 'requested' check (status in ('requested', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  -- concluído quer dizer: a conta já não existe e o e-mail não ficou guardado
  constraint account_deletion_requests_done check (
    (status = 'requested' and completed_at is null)
    or (status = 'completed' and completed_at is not null and user_id is null and email is null)
  )
);
create unique index if not exists account_deletion_requests_open_idx
  on public.account_deletion_requests (user_id) where status = 'requested';

-- Só o servidor lê e conclui. Sem política: o navegador e o app não enxergam a tabela.
alter table public.account_deletion_requests enable row level security;
revoke all on table public.account_deletion_requests from public, anon, authenticated;
grant select, update on table public.account_deletion_requests to service_role;

create or replace function public.request_ios_account_deletion(expected_owner uuid, confirmation text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  dono uuid := auth.uid();
  contato text;
  recibo uuid;
begin
  -- O dono vem da sessão. expected_owner só confere se o app está na conta que a pessoa vê na tela.
  if dono is null or expected_owner is distinct from dono then
    raise exception 'account mismatch' using errcode = '42501';
  end if;
  if confirmation is distinct from 'DELETE' then
    raise exception 'confirmation required' using errcode = '22023';
  end if;
  select u.email into contato from auth.users u where u.id = dono;
  if not found then
    raise exception 'account mismatch' using errcode = '42501';
  end if;

  -- Toque repetido ou dois aparelhos: o mesmo pedido, o mesmo recibo.
  insert into public.account_deletion_requests (user_id, email) values (dono, contato)
    on conflict (user_id) where status = 'requested' do nothing
    returning id into recibo;
  if recibo is null then
    select r.id into strict recibo from public.account_deletion_requests r where r.user_id = dono and r.status = 'requested';
  end if;
  return jsonb_build_object('receipt', recibo, 'owner', dono, 'status', 'requested');
end;
$function$;

revoke all on function public.request_ios_account_deletion(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.request_ios_account_deletion(uuid, text) to authenticated;
