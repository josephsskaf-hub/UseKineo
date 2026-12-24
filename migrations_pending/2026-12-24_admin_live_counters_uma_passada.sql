-- KINEO-ADMIN-NOVO-2312 — NÃO APLICADO. Espera a aprovação da CEO e a revisão do CEO Codex.
--
-- O que muda: admin_live_counters lia os eventos de 7 dias quatro vezes (visitantes e sessões da casa, em 7 dias e em
-- 24 horas). Com o banco ocupado passava do limite de 8 s da API e o painel ao vivo ficava sem leitura.
-- Agora lê os eventos uma vez só, agrupados por sessão, e tira as duas janelas dali.
-- Mesma assinatura, mesmas seis colunas, mesma regra: a sessão sai da janela em que uma conta da casa apareceu.
--
-- Conferido em 24/12/2026, só leitura, no banco de produção: as seis contagens iguais às da função atual.
-- Blocos lidos por chamada: de 109 mil para 43 mil. Tempo com o banco livre: de 227 ms para cerca de 100 ms.

create or replace function public.admin_live_counters(
  p_exact_emails text[],
  p_like_patterns text[]
)
returns table (
  visitors_7d    bigint,
  visitors_24h   bigint,
  signups_7d     bigint,
  signups_24h    bigint,
  videos_24h     bigint,
  checkouts_24h  bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with internos as materialized (
    select p.id
    from profiles p
    where lower(p.email) = any (array(select lower(x) from unnest(p_exact_emails) x))
       or lower(p.email) like any (array(select lower(x) from unnest(p_like_patterns) x))
  ),
  sessoes as materialized (
    select max(e.created_at) as ultimo,
           bool_or(i.id is not null) as casa_7d,
           bool_or(i.id is not null and e.created_at > now() - interval '24 hours') as casa_24h
    from events e
    left join internos i on i.id = e.user_id
    where e.created_at > now() - interval '7 days'
      and e.session_id is not null
    group by e.session_id
  ),
  visitas as (
    select count(*) filter (where not casa_7d) as em_7d,
           count(*) filter (where ultimo > now() - interval '24 hours' and not casa_24h) as em_24h
    from sessoes
  ),
  cadastros as (
    select count(*) as em_7d,
           count(*) filter (where p.created_at > now() - interval '24 hours') as em_24h
    from profiles p
    where p.created_at > now() - interval '7 days'
      and not exists (select 1 from internos i where i.id = p.id)
  )
  select visitas.em_7d, visitas.em_24h, cadastros.em_7d, cadastros.em_24h,
    (select count(*) from videos v
      where v.created_at > now() - interval '24 hours'
        and not exists (select 1 from internos i where i.id = v.user_id)),
    (select count(*) from events e
      where e.name = 'checkout_started'
        and e.created_at > now() - interval '24 hours'
        and not exists (select 1 from internos i where i.id = e.user_id))
  from visitas, cadastros;
$$;

revoke all on function public.admin_live_counters(text[], text[]) from public, anon, authenticated;
grant execute on function public.admin_live_counters(text[], text[]) to service_role;

-- OPCIONAL, só se ainda passar do limite depois da troca acima. Rodar sozinho, fora de transação: CONCURRENTLY não trava
-- a gravação de eventos. Deixa a leitura inteira dentro do índice, ao custo de espaço em disco.
-- create index concurrently if not exists events_created_sessao_conta_idx
--   on public.events (created_at desc) include (session_id, user_id) where session_id is not null;
-- select indisvalid from pg_index where indexrelid = 'public.events_created_sessao_conta_idx'::regclass; -- tem de dar true
--
-- Desfazer: rodar de novo supabase/migrations/20260827200000_admin_live_counters_exact.sql (a função atual, sem mudança)
-- e, se o índice foi criado, drop index concurrently if exists public.events_created_sessao_conta_idx;
