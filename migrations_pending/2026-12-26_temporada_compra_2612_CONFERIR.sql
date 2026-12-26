-- Só leitura. Antes de aplicar, tudo 'falta'; depois, tudo 'certo'.
with f(nome, alvo, servidor) as (values
  ('abre o carrinho', 'public.season_open_cart_2612(jsonb)', true), ('outra tentativa', 'public.season_retry_cart_2612(uuid, uuid, integer, text, integer, integer, text, integer)', true), ('a pergunta de hora em hora', 'public.season_due_carts_2612(timestamptz, integer)', true), ('a venda está no registro', 'public.season_cart_recorded_2612(uuid, text)', true), ('anota a página', 'public.season_cart_session_2612(uuid, uuid, integer, text)', true),
  ('pagou', 'public.season_pay_cart_2612(uuid, uuid, text, integer, text)', true), ('fechou sem pagar', 'public.season_release_cart_2612(uuid, text)', true), ('pagou e a conta não existe', 'public.season_orphan_payment_2612(text, uuid, uuid, integer, text)', true),
  ('alguém está pagando', 'public.season_story_busy_2612(text, uuid)', false), ('confere a história', 'public.season_take_story_2612(text, integer, uuid)', false))
select 'função: ' || nome as item, case when to_regprocedure(alvo) is null then 'falta' when has_function_privilege('anon', to_regprocedure(alvo), 'execute') or has_function_privilege('authenticated', to_regprocedure(alvo), 'execute') then 'ABERTA'
  when has_function_privilege('service_role', to_regprocedure(alvo), 'execute') = servidor then 'certo' else 'permissão do servidor' end as estado from f
union all select 'tabela: ' || b.nome, case when to_regclass(b.tabela) is null then 'falta'
  when has_table_privilege('anon', to_regclass(b.tabela), 'select') or has_table_privilege('authenticated', to_regclass(b.tabela), 'select') then 'ABERTA'
  when has_table_privilege('service_role', to_regclass(b.tabela), 'insert, update, delete') then 'escrita aberta'
  when not (select relrowsecurity from pg_class where oid = to_regclass(b.tabela)) then 'sem RLS' else 'certo' end
  from (values ('os carrinhos', 'public.season_carts'), ('os comprovantes', 'public.season_receipts')) as b(nome, tabela)
union all select 'gatilho: ' || t.nome, case when exists (select 1 from pg_trigger g where g.tgname = t.gatilho and g.tgrelid = to_regclass(t.tabela) and g.tgenabled = 'O') then 'certo' else 'falta' end
  from (values ('o pedido respeita quem está pagando', 'season_order_respects_cart', 'public.season_orders'), ('o estoque não muda por baixo', 'season_story_stays', 'public.season_stories'), ('o piloto não se apaga', 'season_keep_pilot', 'public.videos')) as t(nome, gatilho, tabela)
union all select 'versão da história', case when exists (select 1 from pg_attribute where attrelid = to_regclass('public.season_stories') and attname = 'version' and attgenerated = 's') then 'certo' else 'falta' end
union all select 'depende dos pedidos', case when to_regprocedure('public.season_create_order_2612(jsonb)') is null then 'falta' else 'certo' end;
