-- Conferência de KINEO-CREDITO-POR-SEGUNDO-2612. Só leitura: rode antes e depois da migração. Antes: 'falta' nos itens 1 a 7 e 'certo' no 8. Depois: 'certo' em todos.
-- A última linha conta as contas em 'segundo': zero até 01/01/2027 05:00 UTC. Nenhum dado de cliente aparece.
with f as (
  select p.oid, p.proname, p.prosecdef, coalesce(p.proconfig::text, '') ~ 'search_path' as caminho,
    not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute') as fechada, has_function_privilege('service_role', p.oid, 'execute') as servidor
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('set_credit_rule_2612', 'credit_rule_refund_2612')
), c as (
  select column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name in ('credit_rule', 'credit_rule_since')
)
select item, case when ok then 'certo' else 'falta' end as estado from (values
  ('1. profiles.credit_rule: texto, nasce vazia', exists (select 1 from c where column_name = 'credit_rule' and data_type = 'text' and is_nullable = 'YES' and column_default is null)),
  ('2. profiles.credit_rule_since: data, nasce vazia', exists (select 1 from c where column_name = 'credit_rule_since' and data_type = 'timestamp with time zone' and is_nullable = 'YES' and column_default is null)),
  ('3. só entram os dois valores', exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_credit_rule_2612' and pg_get_constraintdef(oid) ~ 'filme' and pg_get_constraintdef(oid) ~ 'segundo')),
  ('4. a troca de regra existe, com caminho fixo', exists (select 1 from f where proname = 'set_credit_rule_2612' and prosecdef and caminho)),
  ('5. só o servidor troca a regra', exists (select 1 from f where proname = 'set_credit_rule_2612' and fechada and servidor)),
  ('6. o crédito antigo que volta: gatilho ligado', exists (select 1 from pg_trigger where tgrelid = 'public.credit_debits'::regclass and tgname = 'credit_rule_refund_2612' and tgenabled in ('O', 'A'))),
  ('7. ninguém de fora chama o gatilho', exists (select 1 from f where proname = 'credit_rule_refund_2612' and prosecdef and caminho and fechada)),
  ('8. a tranca da conta (22/12) de pé', exists (select 1 from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname = 'enforce_profile_client_guard' and tgenabled in ('O', 'A')))
) as t (item, ok)
union all
select '9. contas em segundo', count(*)::text from public.profiles p where to_jsonb(p)->>'credit_rule' = 'segundo'
order by item;
