-- KINEO-PAINEL-LIGACOES-2312 — NÃO APLICADO. Espera a aprovação de um sócio que não escreveu.
-- O cartão Desempenho trazia ~26 mil eventos, de mil em mil, para concluir ~80 ligações entre conta e endereço e
-- ~760 sessões da casa. Aqui o banco devolve só a conclusão. Duas funções que só leem, chamadas só pelo servidor.

create or replace function public.admin_sessoes_de_contas(p_contas uuid[], p_de timestamptz, p_ate timestamptz)
returns text[] language sql stable security invoker set search_path = '' as $$
  select coalesce(array_agg(distinct e.session_id), '{}')
  from public.events e
  where e.user_id = any(p_contas) and e.session_id is not null and e.created_at >= p_de and e.created_at <= p_ate
$$;

create or replace function public.admin_ligacoes_checkout(
  p_sessoes text[], p_ips text[], p_ligacao_de timestamptz, p_ips_convidado text[], p_rastro_de timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with sessoes as materialized (
    select distinct e.session_id, e.user_id, e.metadata ->> 'ip_hash' as ip_hash
    from public.events e
    where e.session_id = any(p_sessoes) and e.created_at >= p_ligacao_de
  ), enderecos as materialized (
    select coalesce(array_agg(distinct x.ip), '{}') as lista
    from (select unnest(p_ips) as ip union select s.ip_hash from sessoes s) x
    where x.ip is not null and btrim(x.ip) <> ''
  ), ips as (
    select distinct e.user_id, e.metadata ->> 'ip_hash' as ip_hash
    from public.events e
    where (e.metadata ->> 'ip_hash') = any((select lista from enderecos)::text[])
      and e.user_id is not null and e.created_at >= p_ligacao_de
  ), navegacao as (
    select e.created_at, e.metadata ->> 'ip_hash' as ip_hash
    from public.events e
    where (e.metadata ->> 'ip_hash') = any(p_ips_convidado) and e.session_id is not null and e.created_at >= p_rastro_de
  )
  select jsonb_build_object(
    'sessoes', coalesce((select jsonb_agg(to_jsonb(s)) from sessoes s), '[]'::jsonb),
    'ips', coalesce((select jsonb_agg(to_jsonb(i)) from ips i), '[]'::jsonb),
    'navegacao', coalesce((select jsonb_agg(to_jsonb(n)) from navegacao n), '[]'::jsonb))
$$;

revoke all on function public.admin_sessoes_de_contas(uuid[], timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_ligacoes_checkout(text[], text[], timestamptz, text[], timestamptz) from public, anon, authenticated;
grant execute on function public.admin_sessoes_de_contas(uuid[], timestamptz, timestamptz) to service_role;
grant execute on function public.admin_ligacoes_checkout(text[], text[], timestamptz, text[], timestamptz) to service_role;

-- Desfazer (o painel volta sozinho ao caminho antigo):
-- drop function if exists public.admin_sessoes_de_contas(uuid[], timestamptz, timestamptz);
-- drop function if exists public.admin_ligacoes_checkout(text[], text[], timestamptz, text[], timestamptz);
