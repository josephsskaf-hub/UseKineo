-- Conferência de KINEO-CREDITO-POR-SEGUNDO-2612. Só leitura: rode antes e depois da migração, e de vez em quando depois da virada. Nenhum dado de cliente aparece.
-- Antes: 'falta' de 01 a 08, 10 e 11, e 'certo' no 09. Depois: 'certo' de 01 a 11. As outras linhas contam: 12 é zero até 01/01/2027 05:00 UTC; de 13 a 17 é zero sempre.
-- Depois desta migração, a conferência da temporada (2026-12-26_temporada_2612_CONFERIR) mostra 'outra versão d99815df51b0893289da73e897bde435' em adjust_cinematic_price_2512: é a
-- desta, que faz o mesmo e converte o que volta. Para desfazer a temporada, desfaça esta antes.
with f as (
  select p.oid, p.proname, p.prosecdef, p.prosrc, coalesce(p.proconfig::text, '') ~ 'search_path' as caminho,
    not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute') as fechada, has_function_privilege('service_role', p.oid, 'execute') as servidor
  from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('set_credit_rule_2612', 'credit_rule_charge_2612', 'credit_rule_back_2612', 'credit_rule_refund_2612', 'grant_purchase_2612', 'grant_apple_purchase_2612', 'adjust_cinematic_price_2512')
), c as (
  select table_name from information_schema.columns where table_schema = 'public' and column_name = 'credit_rule' and data_type = 'text' and is_nullable = 'YES' and column_default is null
), t as (
  select tgname from pg_trigger where tgrelid = 'public.credit_debits'::regclass and tgenabled in ('O', 'A')
), conta as (
  select p.id, to_jsonb(p)->>'credit_rule' as regra from public.profiles p
), trocas as (
  select user_id, min(created_at) as desde, count(*) as vezes from public.events where name = 'credit_rule_changed' group by 1
), cobranca as (
  select d.render_id, d.user_id, d.refunded_at, to_jsonb(d)->>'credit_rule' as unidade from public.credit_debits d
   where d.kind = 'video' and d.amount > 0 and not exists (select 1 from public.season_charges s where s.render_id = d.render_id)
), volta as (
  select user_id, metadata->>'billing_reference' as filme, (metadata->>'start')::numeric as ja, (metadata->>'refunded')::numeric as agora, (metadata->>'added')::numeric as a_mais
    from public.events where name = 'credit_rule_refund_converted'
)
select item, case when ok then 'certo' else 'falta' end as estado from (values
  ('01. a regra da conta: texto, nasce vazia', exists (select 1 from c where table_name = 'profiles')),
  ('02. a unidade da cobrança: texto, nasce vazia', exists (select 1 from c where table_name = 'credit_debits')),
  ('03. a marca da assinatura da Apple: texto, nasce vazia', exists (select 1 from c where table_name = 'apple_subscriptions')),
  ('04. só entram os valores certos, nas três', (select count(*) = 3 from pg_constraint where pg_get_constraintdef(oid) ~ 'filme'
    and (conname = 'apple_subscriptions_credit_rule_2612' or (conname in ('profiles_credit_rule_2612', 'credit_debits_credit_rule_2612') and pg_get_constraintdef(oid) ~ 'segundo')))),
  ('05. a troca de regra, com o que é da Apple, e as compras: caminho fixo, só o servidor chama', (select count(*) = 3 and bool_and(prosecdef and caminho and fechada and servidor) from f where proname in ('set_credit_rule_2612', 'grant_purchase_2612', 'grant_apple_purchase_2612'))
    and exists (select 1 from f where proname = 'set_credit_rule_2612' and prosrc ~ 'update public\.apple_grants g' and prosrc ~ '''own''')),
  ('06. a cobrança guarda a unidade: gatilho ligado', exists (select 1 from t where tgname = 'credit_rule_charge_2612')),
  ('07. o crédito que volta: gatilho ligado', exists (select 1 from t where tgname = 'credit_rule_refund_2612')),
  ('08. ninguém chama de fora os gatilhos nem a conta da volta', (select count(*) = 3 and bool_and(prosecdef and caminho and fechada and not servidor) from f where proname in ('credit_rule_charge_2612', 'credit_rule_refund_2612', 'credit_rule_back_2612'))),
  ('09. a tranca da conta (22/12) de pé', exists (select 1 from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname = 'enforce_profile_client_guard' and tgenabled in ('O', 'A'))),
  ('10. o estorno inteiro e o parcial usam a mesma conta', (select count(*) = 2 from f where proname in ('credit_rule_refund_2612', 'adjust_cinematic_price_2512') and prosrc ~ 'perform public\.credit_rule_back_2612\(')),
  ('11. uma falha na conta desfaz a volta inteira', (select count(*) = 4 and bool_and(prosrc !~* 'exception\s+when') from f where proname in ('credit_rule_refund_2612', 'credit_rule_back_2612', 'credit_rule_charge_2612', 'adjust_cinematic_price_2512')))
) as x (item, ok)
union all
select '12. contas em segundo', count(*)::text from conta where regra = 'segundo'
union all
select '13. contas que mudaram de regra mais de uma vez', count(*)::text from trocas where vezes > 1
union all
select '14. contas que mudaram e não estão em segundo', count(*)::text from trocas t join conta on conta.id = t.user_id where conta.regra is distinct from 'segundo'
union all
select '15. cobranças em segundo numa conta que não está nela', count(*)::text from cobranca d join conta on conta.id = d.user_id where d.unidade = 'segundo' and conta.regra is distinct from 'segundo'
union all
select '16. voltas que não fecham com a conversão do total', count(*)::text from volta where a_mais <> ceil((ja + agora) * 60 / 35) - ceil(ja * 60 / 35) - agora
union all
select '17. cobranças por filme estornadas depois da troca sem conversão', count(*)::text from cobranca d join trocas t on t.user_id = d.user_id
 where d.unidade is distinct from 'segundo' and d.refunded_at >= t.desde and not exists (select 1 from volta v where v.user_id = d.user_id and v.filme = d.render_id)
order by item;
