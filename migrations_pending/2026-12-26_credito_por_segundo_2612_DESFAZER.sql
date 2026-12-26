-- Desfaz KINEO-CREDITO-POR-SEGUNDO-2612. Antes: (1) desligue a chave CREDITO_POR_SEGUNDO_2701_LIGADO e publique, para ninguém mais entrar na regra nova; (2) publique a versão
-- do site que não lê a coluna: a que lê para de cobrar e de conceder sem ela.
-- Com alguém em 'segundo' este arquivo recusa: a conta tem a cota de uma regra e passaria a gastar pela outra. Primeiro resolva essas contas uma a uma.
-- Um comando só: a trava, a conferência e a remoção acontecem juntas, ou nada acontece. Pode rodar de novo.
do $desfaz$
begin
  perform set_config('lock_timeout', '5s', true);
  -- A mesma ordem do débito e do estorno. Com profiles travada, nenhuma compra entra entre a conferência e a remoção: a que já começou termina antes, e é vista aqui.
  lock table public.credit_debits in share row exclusive mode;
  lock table public.profiles in access exclusive mode;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'credit_rule') then
    if exists (select 1 from public.profiles where credit_rule = 'segundo') then
      raise exception 'credit_rule: there are accounts on the per-second rule, nothing was changed';
    end if;
  end if;
  drop trigger if exists credit_rule_refund_2612 on public.credit_debits;
  drop function if exists public.credit_rule_refund_2612();
  drop function if exists public.set_credit_rule_2612(uuid, text, jsonb);
  alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
  alter table public.profiles drop column if exists credit_rule_since;
  alter table public.profiles drop column if exists credit_rule;
  perform pg_notify('pgrst', 'reload schema');
end
$desfaz$;
