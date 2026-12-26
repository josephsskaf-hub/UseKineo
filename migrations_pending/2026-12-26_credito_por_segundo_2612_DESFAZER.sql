-- Desfaz KINEO-CREDITO-POR-SEGUNDO-2612. Antes, desligue a chave CREDITO_POR_SEGUNDO_2701_LIGADO e publique: ninguém mais nasce na regra nova.
-- Com alguém em 'segundo' este arquivo recusa: a conta tem a cota de uma regra e passaria a gastar pela outra. Primeiro resolva essas contas uma a uma.
set local lock_timeout = '5s';
do $confere$
begin
  if exists (select 1 from public.profiles where credit_rule = 'segundo') then
    raise exception 'credit_rule: there are accounts on the per-second rule, nothing was changed';
  end if;
end
$confere$;
alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
alter table public.profiles drop column if exists credit_rule;
notify pgrst, 'reload schema';
