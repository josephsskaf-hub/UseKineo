-- TEMPORADA-2612 — conferência da migração do crédito. Só lê: roda antes e depois, a mesma consulta. Uma linha por item; `estado` diz o que ela achou.
-- ANTES de aplicar: tudo 'ausente', e as duas funções 'a de antes'. DEPOIS: tudo 'certo', e as duas funções 'a nova'. Qualquer outra coisa: não siga.
with t(nome) as (values ('season_stories'), ('season_orders'), ('season_runs'), ('season_charges')),
f(nome, args) as (values ('season_open_run_2612', 'uuid, integer'), ('season_charge_run_2612', 'uuid, uuid, text, integer, text'), ('season_close_run_2612', 'uuid, text, boolean'), ('season_deliver_run_2612', 'uuid, uuid'),
  ('season_request_remake_2612', 'uuid, uuid, integer'), ('season_create_order_2612', 'jsonb'), ('season_generation_belongs_2612', 'text, text'), ('season_keep_charged_2612', ''), ('refund_render_credits', 'text'), ('adjust_cinematic_price_2512', 'text, uuid, integer, jsonb')),
g(nome, antes, depois) as (values ('refund_render_credits(text)', '5542b0dc0f780a082350c4874c22df56', '21c2728d26330955a156cde1e1dcd068'), ('adjust_cinematic_price_2512(text, uuid, integer, jsonb)', 'e42f7eec15ddfe3d74aa719faf66522f', 'f9a8160e121eb2f8a89d1984f2d22b9e'))
select 'tabela ' || nome as item, case when c.oid is null then 'ausente' when not c.relrowsecurity then 'ERRO: aberta' when has_table_privilege('anon', c.oid, 'select, insert, update, delete') or has_table_privilege('authenticated', c.oid, 'insert, update, delete') then 'ERRO: escrita aberta' else 'certo' end as estado
  from t left join pg_class c on c.oid = to_regclass('public.' || nome)
union all
select 'função ' || nome, case when p.oid is null then 'ausente' when has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute') then 'ERRO: aberta' else 'certo' end
  from f left join pg_proc p on p.oid = to_regprocedure('public.' || nome || '(' || args || ')')
  where nome like 'season%' or p.oid is null or has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
union all
select 'corpo ' || nome, case md5(p.prosrc) when antes then 'a de antes' when depois then 'a nova' else 'ERRO: outra versão ' || coalesce(md5(p.prosrc), 'nenhuma') end from g left join pg_proc p on p.oid = to_regprocedure('public.' || nome)
union all
select 'trava de apagar ' || x.t, case when exists (select 1 from pg_trigger where tgrelid = to_regclass('public.' || x.t) and tgname = x.t || '_keep_charged' and tgenabled = 'O') then 'certo' else 'ausente' end from (values ('season_orders'), ('season_runs')) x(t)
union all
select 'índice ' || i, case when to_regclass('public.' || i) is null then 'ausente' else 'certo' end from (values ('season_orders_session_unique'), ('season_orders_story_unique'), ('season_orders_request_unique'), ('season_runs_one_live'), ('season_runs_one_delivered'), ('season_runs_video_unique'), ('season_runs_charge_unique'), ('season_charges_generation')) y(i)
order by 1;
