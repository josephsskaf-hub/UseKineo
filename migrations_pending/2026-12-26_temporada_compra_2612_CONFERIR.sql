-- Só leitura. Antes de aplicar, tudo 'falta'; depois, tudo 'certo'.
with f(nome, alvo) as (values
  ('abre o carrinho', 'public.season_open_cart_2612(jsonb)'), ('outra tentativa', 'public.season_retry_cart_2612(uuid, uuid, integer, integer, text, integer)'), ('anota a página', 'public.season_cart_session_2612(uuid, uuid, integer, text)'),
  ('pagou', 'public.season_pay_cart_2612(uuid, uuid, text, integer, text)'), ('expirou', 'public.season_release_cart_2612(uuid, text)'))
select 'função: ' || nome as item, case when to_regprocedure(alvo) is null then 'falta' when has_function_privilege('anon', to_regprocedure(alvo), 'execute') or has_function_privilege('authenticated', to_regprocedure(alvo), 'execute') then 'ABERTA'
  when has_function_privilege('service_role', to_regprocedure(alvo), 'execute') then 'certo' else 'sem o servidor' end as estado from f
union all select 'tabela dos carrinhos', case when to_regclass('public.season_carts') is null then 'falta'
  when has_table_privilege('anon', to_regclass('public.season_carts'), 'select') or has_table_privilege('authenticated', to_regclass('public.season_carts'), 'select') then 'ABERTA'
  when not (select relrowsecurity from pg_class where oid = to_regclass('public.season_carts')) then 'sem RLS' else 'certo' end
union all select 'depende dos pedidos', case when to_regprocedure('public.season_create_order_2612(jsonb)') is null then 'falta' else 'certo' end;
