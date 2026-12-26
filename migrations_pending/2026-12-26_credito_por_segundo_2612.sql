-- KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito da conta. Nula ou 'filme' = a conta de hoje; 'segundo' = um crédito por segundo no filme Standard.
-- Aplicar ANTES de publicar o site que a usa: sem a coluna o site não cobra filme nem concede plano, ele para e pede para tentar de novo.
-- Nenhuma linha de cliente muda: as colunas nascem nulas em todas. Pode rodar de novo sem efeito extra. Rodar inteiro numa transação (apply_migration já faz isso).
-- Quem escreve é só o servidor: a compra de um plano (set_credit_rule_2612) e o nascimento da conta grátis. A pessoa só lê a própria conta.
set local lock_timeout = '5s';

-- 1) A coluna só entra com a tranca de 22/12 de pé (conta_trancada_2212): é ela que deixa a coluna só para o servidor. Faltou qualquer parte, nada disto fica.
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

-- 2) As duas tabelas travadas na ordem do débito e do estorno (cobrança, depois conta): nenhum dos dois fica preso no meio.
lock table public.credit_debits in share row exclusive mode;
lock table public.profiles in access exclusive mode;

-- 3) A regra da conta, e desde quando ela está nessa regra (vazio = nasceu nela, ou nunca mudou).
alter table public.profiles add column if not exists credit_rule text;
alter table public.profiles add column if not exists credit_rule_since timestamptz;
alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
alter table public.profiles add constraint profiles_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'));
comment on column public.profiles.credit_rule is 'Credit rule of the account: null or filme = per film table; segundo = one credit per second on the Standard film. Server only.';
comment on column public.profiles.credit_rule_since is 'When a purchase moved the account to its credit rule. Null = never moved. Server only.';

-- 4) A troca de regra de uma compra. De 'filme' para 'segundo', o saldo que a conta já tinha é convertido na MESMA gravação: ceil(saldo × 60 / 35). O filme de 60 s é o que
-- mais sobe (35 → 60), então a pessoa faz pelo menos tantos filmes quanto fazia, em qualquer tamanho. De 'segundo' para 'filme' (compra aberta antes da virada) o saldo fica
-- como está: ali o crédito vale mais. Chamar de novo não faz nada. O registro nasce junto com a troca.
create or replace function public.set_credit_rule_2612(p_user uuid, p_rule text, p_meta jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_de text;
  v_antes integer;
  v_depois integer;
begin
  if p_user is null or p_rule is null or p_rule not in ('filme', 'segundo') then
    raise exception 'credit_rule: invalid input';
  end if;
  -- A linha da conta fica travada até o fim: o débito, o estorno ou o mesmo aviso que chegar agora espera, e depois encontra o saldo já convertido.
  select coalesce(credit_rule, 'filme'), video_credits into v_de, v_antes from public.profiles where id = p_user for update;
  if not found then
    return jsonb_build_object('changed', false, 'rule', null);
  end if;
  update public.profiles
     set credit_rule = p_rule,
         credit_rule_since = clock_timestamp(),
         video_credits = case when p_rule = 'segundo' and video_credits > 0 then ceil(video_credits::numeric * 60 / 35)::integer else video_credits end
   where id = p_user and coalesce(credit_rule, 'filme') <> p_rule
  returning video_credits into v_depois;
  if not found then
    return jsonb_build_object('changed', false, 'rule', p_rule, 'before', v_antes, 'after', v_antes);
  end if;
  insert into public.events (user_id, name, path, metadata)
  values (p_user, 'credit_rule_changed', '/credits/rule', coalesce(p_meta, '{}'::jsonb) || jsonb_build_object('from', v_de, 'to', p_rule, 'before', coalesce(v_antes, 0), 'after', coalesce(v_depois, 0)));
  return jsonb_build_object('changed', true, 'rule', p_rule, 'before', v_antes, 'after', v_depois);
end
$function$;

revoke all on function public.set_credit_rule_2612(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.set_credit_rule_2612(uuid, text, jsonb) to service_role;

-- 5) O crédito que volta de um filme cobrado ANTES da troca é saldo antigo, e volta com o mesmo valor: o estorno devolve o que foi cobrado e este gatilho soma a diferença,
-- na mesma transação e uma vez só (o estorno marca a cobrança uma vez). Conta que nunca trocou de regra sai na primeira leitura. Se a conta não fechar, o estorno segue sem a diferença.
create or replace function public.credit_rule_refund_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_desde timestamptz;
  v_volta integer;
  v_ja_voltou integer := 0;
  v_da_temporada boolean := false;
  v_a_mais integer;
begin
  -- Com a linha da conta travada: uma compra que está trocando a regra agora termina antes, e o crédito volta já pela regra dela.
  select credit_rule, credit_rule_since into v_regra, v_desde from public.profiles where id = new.user_id for update;
  if v_regra is distinct from 'segundo' or v_desde is null or new.created_at >= v_desde then
    return null;
  end if;
  -- Episódio de temporada volta para a reserva da temporada, não para o saldo.
  if to_regclass('public.season_charges') is not null then
    execute 'select exists (select 1 from public.season_charges where render_id = $1)' into v_da_temporada using new.render_id;
    if v_da_temporada then
      return null;
    end if;
  end if;
  -- Filme encurtado: a diferença de preço já tinha voltado, e o estorno só devolve o resto (a mesma conta de refund_render_credits).
  if new.render_id like 'cinematic-%' then
    select coalesce(min(d), 0) into v_ja_voltou from (
      select public.film_price_difference_2512(metadata, new.amount) as d from public.events
       where user_id = new.user_id and name = 'cinematic_duration_price_adjusted' and metadata->>'billing_reference' = new.render_id
    ) as provadas where d > 0;
  end if;
  v_volta := new.amount - v_ja_voltou;
  v_a_mais := ceil(v_volta::numeric * 60 / 35)::integer - v_volta;
  if v_a_mais > 0 then
    update public.profiles set video_credits = coalesce(video_credits, 0) + v_a_mais where id = new.user_id;
    insert into public.events (user_id, name, path, metadata)
    values (new.user_id, 'credit_rule_refund_converted', '/credits/rule', jsonb_build_object('billing_reference', new.render_id, 'refunded', v_volta, 'added', v_a_mais));
  end if;
  return null;
exception when others then
  raise warning 'credit_rule_refund_2612 %: % (%)', new.render_id, sqlerrm, sqlstate;
  return null;
end
$function$;

revoke all on function public.credit_rule_refund_2612() from public, anon, authenticated;
drop trigger if exists credit_rule_refund_2612 on public.credit_debits;
create trigger credit_rule_refund_2612 after update of refunded_at on public.credit_debits for each row
  when (old.refunded_at is null and new.refunded_at is not null and new.kind = 'video' and new.amount > 0)
  execute function public.credit_rule_refund_2612();

notify pgrst, 'reload schema';
