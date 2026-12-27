-- Conferência de KINEO-COMPRA-APPLE-2712. Só leitura: rode antes e depois da migração, e no dia de enviar o app. Nenhum dado de cliente aparece.
-- Antes: 'falta' de 01 a 04, e 'certo' em 05 e 06. Depois: 'certo' de 01 a 06. As outras linhas contam: 09 e 10 são zero sempre.
-- 05 é o que a renovação do site passa a usar com a compra ligada no código: não publique sem ele.
with f as (
  select p.proname, p.prosecdef, p.prosrc, coalesce(p.proconfig::text, '') ~ 'search_path' as caminho,
    not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute') as fechada, has_function_privilege('service_role', p.oid, 'execute') as servidor
  from pg_proc p where p.pronamespace = 'public'::regnamespace
), t as (
  select c.relname, c.relrowsecurity and not has_table_privilege('anon', c.oid, 'select, insert, update, delete') and not has_table_privilege('authenticated', c.oid, 'select, insert, update, delete')
    and not has_table_privilege('service_role', c.oid, 'select, insert, update, delete')
    and not exists (select 1 from pg_policy p where p.polrelid = c.oid) as fechada
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname in ('apple_sandbox_accounts', 'apple_review_window')
), lista as (
  select (l->>'user_id')::uuid as user_id, (l->>'credit_cap')::integer as teto, (l->>'counted_from')::timestamptz as desde
    from jsonb_array_elements(coalesce((xpath('/row/l/text()', query_to_xml(case when to_regclass('public.apple_sandbox_accounts') is null then 'select ''[]''::jsonb as l'
      else 'select coalesce(jsonb_agg(jsonb_build_object(''user_id'', user_id, ''credit_cap'', credit_cap, ''counted_from'', counted_from)), ''[]'') as l from public.apple_sandbox_accounts' end, true, true, '')))[1]::text, '[]')::jsonb) l
), janela as (
  select coalesce((xpath('/row/j/text()', query_to_xml(case when to_regclass('public.apple_review_window') is null then 'select ''fechada'' as j'
    else 'select coalesce((select ''aberta até '' || to_char(w.closes_at at time zone ''America/Sao_Paulo'', ''DD/MM HH24:MI'') || '' (Brasília), vagas livres: '' || greatest(0, w.seats - (select count(*) from public.apple_sandbox_accounts a where a.by_window and a.created_at >= w.opened_at))
      from public.apple_review_window w where w.closes_at > now()), ''fechada'') as j' end, true, true, '')))[1]::text, 'fechada') as j
), teste as (
  select g.user_id, sum(greatest(g.balance_after - g.balance_before, 0)) filter (where g.created_at >= l.desde) as somou, max(l.teto) as teto, bool_or(l.user_id is not null) as na_lista
    from public.apple_grants g left join lista l on l.user_id = g.user_id where g.environment = 'Sandbox' and g.user_id is not null and g.mode <> 'blocked' group by g.user_id
)
select item, case when ok then 'certo' else 'falta' end as estado from (values
  ('01. a lista das contas de teste: ninguém mexe direto, nem o servidor', exists (select 1 from t where relname = 'apple_sandbox_accounts' and fechada)),
  ('02. a janela do revisor: ninguém mexe direto, nem o servidor', exists (select 1 from t where relname = 'apple_review_window' and fechada)),
  ('03. a compra troca a regra, confere a lista e o teto na mesma transação', exists (select 1 from f where proname = 'grant_apple_purchase_2612' and prosecdef and caminho and fechada and servidor and prosrc ~ 'apple_sandbox_accounts where user_id = p_user and expires_at > ' and prosrc ~ 'KNCAP' and prosrc ~ 'perform public\.set_credit_rule_2612')
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'apple_subscriptions' and column_name = 'undelivered_rule')),
  ('04. as portas são do servidor; abrir a janela, só a equipe; a volta do plano ligada', (select count(*) = 2 and bool_and(prosecdef and caminho and fechada and servidor) from f where proname in ('apple_sandbox_account_2712', 'apple_refill_month_2712'))
    and (select count(*) = 3 and bool_and(prosecdef and caminho and fechada and not servidor) from f where proname in ('apple_review_open_2712', 'apple_sandbox_used_2712', 'apple_sandbox_back_2712'))
    and exists (select 1 from pg_trigger where tgrelid = 'public.apple_subscriptions'::regclass and tgname = 'apple_sandbox_back_2712' and tgenabled in ('O', 'A'))),
  ('05. a renovação do site: a coluna do recado e os gatilhos da Apple ligados', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'apple_site_quota')
    and (select count(*) = 3 from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname in ('zz_apple_site_renewal', 'zz_apple_track_spent', 'zz_apple_keep_plan') and tgenabled in ('O', 'A'))),
  ('06. a regra do crédito (26/12) de pé', (select count(*) = 1 from f where proname = 'set_credit_rule_2612' and prosecdef and fechada and servidor))
) as x (item, ok)
union all select '07. contas na lista', count(*)::text from lista
union all select '08. a janela do revisor', j from janela
union all select '09. contas que receberam compra de teste e não estão na lista', count(*)::text from teste where not na_lista
union all select '10. contas acima do teto', count(*)::text from teste where somou > teto
union all select '11. assinaturas de verdade vivas pela Apple', count(*)::text from public.apple_subscriptions s where s.environment = 'Production' and public.apple_sub_alive(s.status, s.expires_at, s.grace_until)
order by item;
