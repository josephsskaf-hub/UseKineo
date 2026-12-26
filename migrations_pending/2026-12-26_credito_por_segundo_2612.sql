-- KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito da conta. Nula ou 'filme' = a conta de hoje; 'segundo' = um crédito por segundo no filme Standard.
-- Aplicar ANTES de publicar o site que a usa. Nenhuma linha de cliente muda: a coluna nasce nula em todas. Pode rodar de novo sem efeito extra.
-- Quem escreve é só o servidor: o caixa (webhook da Stripe) e o nascimento da conta grátis. A pessoa só lê a própria conta.
set local lock_timeout = '5s';

-- A coluna só entra com a tranca de 22/12 de pé (conta_trancada_2212): sem ela a pessoa escolheria a própria regra. Faltou qualquer parte, nada disto fica.
do $confere$
begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname = 'enforce_profile_client_guard' and tgenabled in ('O', 'A'))
     or pg_get_functiondef('public.enforce_profile_client_guard()'::regprocedure) !~ 'linha\s*:=\s*old;'
     or pg_get_functiondef('public.enforce_profile_client_guard()'::regprocedure) ~ 'credit_rule'
     or has_table_privilege('authenticated', 'public.profiles', 'insert') or has_table_privilege('anon', 'public.profiles', 'insert') then
    raise exception 'credit_rule: the profiles guard is not in place, nothing was changed';
  end if;
end
$confere$;

alter table public.profiles add column if not exists credit_rule text;
alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
alter table public.profiles add constraint profiles_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'));
comment on column public.profiles.credit_rule is 'Credit rule of the account: null or filme = per film table; segundo = one credit per second on the Standard film. Server only.';

notify pgrst, 'reload schema';
