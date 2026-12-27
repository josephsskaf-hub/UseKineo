-- KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito da conta. Nula ou 'filme' = a conta de hoje; 'segundo' = um crédito por segundo no filme Standard.
-- As quatro regras (CEO, 26/12/2026):
--   1. A conta só anda de 'filme' para 'segundo', e cada conversão é teto(créditos × 60 / 35), a favor da pessoa. Num estorno em partes a soma é exata: 17 + 18 devolvem 60, nunca 61.
--   2. Vale o preço que a pessoa viu: filme pedido por 18 numa conta que muda antes do débito debita 18, uma vez, e a cobrança guarda a unidade do saldo naquele instante.
--   3. A unidade é a do saldo, não a da tabela de preço: vale para tudo que debita. Todo estorno corresponde a uma linha de cobrança; sem linha, não há conversão.
--      O que no saldo é de uma compra da Apple muda de unidade junto com ele, na mesma transação, cada compra pela própria conversão: é o que um reembolso dela tira, e desfeito põe.
--   4. A mesma compra nunca concede duas vezes, em qualquer ordem: regra, vínculo, saldo, cota e a marca da sessão entram numa transação só, com a linha da conta travada.
-- Aplicar ANTES de publicar o site que a usa: sem as colunas o site não cobra filme nem concede plano, ele para e pede para tentar de novo.
-- Nenhuma linha de cliente muda: as colunas nascem nulas em todas. Pode rodar de novo sem efeito extra. Rodar inteiro numa transação (apply_migration já faz isso).
-- Quem escreve é só o servidor: a compra de um plano e o nascimento da conta grátis. A pessoa só lê a própria conta.
set local lock_timeout = '5s';

-- 1) As colunas só entram com a tranca de 22/12 de pé (conta_trancada_2212): é ela que deixa a regra só para o servidor. E a troca de regra usa as compras da Apple (compra_apple_2312).
-- Faltou qualquer parte, nada disto fica.
do $confere$
begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.profiles'::regclass and tgname = 'enforce_profile_client_guard' and tgenabled in ('O', 'A'))
     or pg_get_functiondef('public.enforce_profile_client_guard()'::regprocedure) !~ 'linha\s*:=\s*old;'
     or pg_get_functiondef('public.enforce_profile_client_guard()'::regprocedure) ~ 'credit_rule'
     or has_table_privilege('authenticated', 'public.profiles', 'insert') or has_table_privilege('anon', 'public.profiles', 'insert') then
    raise exception 'credit_rule: the profiles guard is not in place, nothing was changed';
  end if;
  if to_regclass('public.apple_grants') is null or to_regprocedure('public.apple_settle(uuid)') is null or to_regprocedure('public.apple_spend(uuid, integer)') is null
     or to_regprocedure('public.apple_apply_transaction(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz)') is null then
    raise exception 'credit_rule: the Apple purchase tables are not in place, nothing was changed';
  end if;
end
$confere$;

-- 2) As tabelas travadas na ordem do débito e do estorno (cobrança, depois conta): nenhum dos dois fica preso no meio.
lock table public.credit_debits in access exclusive mode;
lock table public.profiles in access exclusive mode;
lock table public.apple_subscriptions in access exclusive mode;

-- 3) A regra da conta e a unidade de cada cobrança. A assinatura da Apple não leva a regra com que foi vendida: a marca dela fica na linha dela.
alter table public.profiles add column if not exists credit_rule text;
alter table public.profiles drop constraint if exists profiles_credit_rule_2612;
alter table public.profiles add constraint profiles_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'));
comment on column public.profiles.credit_rule is 'Credit rule of the account: null or filme = per film table; segundo = one credit per second on the Standard film. Moves only from filme to segundo. Server only.';
alter table public.credit_debits add column if not exists credit_rule text;
alter table public.credit_debits drop constraint if exists credit_debits_credit_rule_2612;
alter table public.credit_debits add constraint credit_debits_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'));
comment on column public.credit_debits.credit_rule is 'Unit of the balance when this charge left it: the credit rule of the account at that instant. Null = filme. Filled by the database.';
alter table public.apple_subscriptions add column if not exists credit_rule text;
alter table public.apple_subscriptions drop constraint if exists apple_subscriptions_credit_rule_2612;
alter table public.apple_subscriptions add constraint apple_subscriptions_credit_rule_2612 check (credit_rule is null or credit_rule = 'filme');
comment on column public.apple_subscriptions.credit_rule is 'filme = this subscription was sold by the per film table and the account moved to segundo later. Null = the rule of the account.';

-- 4) A troca de regra de uma compra, num sentido só. O saldo que a conta já tinha é convertido na MESMA gravação. O filme de 60 s é o que mais sobe (35 → 60), então a pessoa faz pelo
-- menos tantos filmes quanto fazia, em qualquer tamanho. Conta que já está em 'segundo' fica como está, e compra em 'filme' não muda conta nenhuma. O registro nasce junto com a troca.
create or replace function public.set_credit_rule_2612(p_user uuid, p_rule text, p_meta jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_antes integer;
  v_depois integer;
  v_da_apple integer;
begin
  if p_user is null or p_rule is null or p_rule not in ('filme', 'segundo') then
    raise exception 'credit_rule: invalid input';
  end if;
  -- A linha da conta fica travada até o fim: o débito, o estorno ou outra compra que chegar agora espera, e depois encontra o saldo já convertido.
  select coalesce(credit_rule, 'filme'), video_credits into v_regra, v_antes from public.profiles where id = p_user for update;
  if not found then
    return jsonb_build_object('changed', false, 'rule', null);
  end if;
  if v_regra = 'segundo' or p_rule = 'filme' then
    return jsonb_build_object('changed', false, 'rule', v_regra, 'before', v_antes, 'after', v_antes);
  end if;
  -- O gasto que ainda não saiu das compras da Apple sai antes, na unidade em que foi feito. E o que é delas nunca passa do saldo.
  perform public.apple_settle(p_user);
  perform public.apple_spend(p_user, (select (sum(remaining) - greatest(coalesce(v_antes, 0), 0))::integer from public.apple_grants where user_id = p_user));
  select coalesce(sum(remaining), 0) into v_da_apple from public.apple_grants where user_id = p_user;
  -- As assinaturas da Apple que a conta já tinha foram vendidas por filme: a renovação delas converte a cota.
  update public.apple_subscriptions set credit_rule = 'filme' where user_id = p_user and credit_rule is null;
  -- Cada compra da Apple vira por segundo sozinha, arredondada para cima (os meses de uma mesma compra, somados), e o que no saldo não é delas também. O saldo é a soma das partes. Assim um
  -- reembolso tira exatamente o que aquela compra vale e, desfeito, devolve o mesmo, em qualquer ordem, e o que fica na conta nunca é menos que a conversão do resto. O que a Apple já tirou e
  -- ainda pode mandar devolver (returnable) vira do mesmo jeito. Conta sem crédito da Apple: a conversão é a do saldo inteiro.
  update public.apple_grants g
     set remaining = x.fica, returnable = x.volta
    from (select key,
                 (ceil(ate::numeric * 60 / 35) - ceil((ate - remaining)::numeric * 60 / 35))::integer as fica,
                 (ceil(tirado::numeric * 60 / 35) - ceil((tirado - returnable)::numeric * 60 / 35))::integer as volta
            from (select key, remaining, returnable, sum(remaining) over compra as ate, sum(returnable) over compra as tirado
                    from public.apple_grants where user_id = p_user
                  window compra as (partition by environment, transaction_id order by n)) s) x
   where g.key = x.key and (g.remaining > 0 or g.returnable > 0);
  update public.profiles
     set credit_rule = 'segundo',
         video_credits = case when video_credits > 0
           then ceil((video_credits - v_da_apple)::numeric * 60 / 35)::integer + (select coalesce(sum(remaining), 0) from public.apple_grants where user_id = p_user)::integer
           else video_credits end
   where id = p_user
  returning video_credits into v_depois;
  insert into public.events (user_id, name, path, created_at, metadata)
  values (p_user, 'credit_rule_changed', '/credits/rule', clock_timestamp(),
    coalesce(p_meta, '{}'::jsonb) || jsonb_build_object('from', 'filme', 'to', 'segundo', 'before', coalesce(v_antes, 0), 'own', greatest(coalesce(v_antes, 0), 0) - v_da_apple, 'after', coalesce(v_depois, 0)));
  return jsonb_build_object('changed', true, 'rule', 'segundo', 'before', v_antes, 'after', v_depois);
end
$function$;

revoke all on function public.set_credit_rule_2612(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.set_credit_rule_2612(uuid, text, jsonb) to service_role;

-- 5) A unidade de cada cobrança, posta pelo banco no instante do débito, com a linha da conta travada: quem espera uma compra lê a regra de depois dela. Entra depois da linha da
-- cobrança (AFTER), para a ordem das travas ser a de sempre: cobrança, depois conta. Só conta em 'segundo' escreve; nas outras a coluna fica vazia, que é 'filme'.
create or replace function public.credit_rule_charge_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
begin
  select credit_rule into v_regra from public.profiles where id = new.user_id for update;
  if v_regra = 'segundo' then
    update public.credit_debits set credit_rule = 'segundo' where render_id = new.render_id;
  end if;
  return null;
end
$function$;

revoke all on function public.credit_rule_charge_2612() from public, anon, authenticated, service_role;
drop trigger if exists credit_rule_charge_2612 on public.credit_debits;
create trigger credit_rule_charge_2612 after insert on public.credit_debits for each row
  when (new.kind = 'video')
  execute function public.credit_rule_charge_2612();

-- 6) O crédito que volta: uma conta só, para o estorno inteiro e para o parcial. Quem chama já devolveu p_back na unidade da cobrança. Se ela saiu em 'filme' e a conta está em 'segundo',
-- entra o que falta para o total devolvido valer a conversão do total: teto((início + p_back) × 60 / 35) − teto(início × 60 / 35). O início é o que ESTA cobrança já tinha devolvido
-- (p_already). Se aquela parte voltou antes da troca, ela foi convertida junto com o saldo, e a conta continua de lá. Corre na transação de quem chama: se falhar, a volta inteira se desfaz.
create or replace function public.credit_rule_back_2612(p_render text, p_user uuid, p_unit text, p_already integer, p_back integer)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_inicio integer := p_already;
  v_com_o_saldo boolean := false;
  v_a_mais integer;
begin
  -- O que saiu por segundo volta igual, e o episódio de temporada volta para a reserva da temporada, não para o saldo: nesses dois a conta nem é travada.
  if p_unit = 'segundo' or coalesce(p_back, 0) <= 0 or exists (select 1 from public.season_charges where render_id = p_render) then
    return 0;
  end if;
  -- Com a linha da conta travada: uma compra que está trocando a regra agora termina antes, e o crédito volta já pela regra dela.
  select credit_rule into v_regra from public.profiles where id = p_user for update;
  if v_regra is distinct from 'segundo' then
    return 0;
  end if;
  -- Parte desta cobrança voltou e não foi por aqui: voltou antes da troca, dentro do saldo que ela converteu. O início passa a ser aquele saldo, mais os restos que já continuaram dele. O que
  -- nele era da Apple fica de fora (`own` é a parte que não era): virou à parte, e sai ou volta sozinho. Assim o resto devolvido vale o mesmo com o reembolso dela antes ou depois.
  if p_already > 0 and not exists (select 1 from public.events where user_id = p_user and name = 'credit_rule_refund_converted' and metadata->>'billing_reference' = p_render) then
    v_com_o_saldo := true;
    v_inicio := coalesce(
      (select max((metadata->>'start')::integer + (metadata->>'refunded')::integer) from public.events where user_id = p_user and name = 'credit_rule_refund_converted' and metadata->>'with_balance' = 'true'),
      (select (metadata->>'own')::integer from public.events where user_id = p_user and name = 'credit_rule_changed' order by created_at limit 1),
      p_already);
  end if;
  v_a_mais := (ceil((v_inicio + p_back)::numeric * 60 / 35) - ceil(v_inicio::numeric * 60 / 35))::integer - p_back;
  update public.profiles set video_credits = coalesce(video_credits, 0) + v_a_mais where id = p_user;
  insert into public.events (user_id, name, path, metadata)
  values (p_user, 'credit_rule_refund_converted', '/credits/rule', jsonb_build_object('billing_reference', p_render, 'start', v_inicio, 'with_balance', v_com_o_saldo, 'refunded', p_back, 'added', v_a_mais));
  return v_a_mais;
end
$function$;

revoke all on function public.credit_rule_back_2612(text, uuid, text, integer, integer) from public, anon, authenticated, service_role;

-- 7) O estorno inteiro: refund_render_credits marca a cobrança uma vez, e este gatilho completa o que ela devolve, na mesma transação.
create or replace function public.credit_rule_refund_2612()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_ja_voltou integer := 0;
begin
  -- Filme encurtado: a diferença de preço já tinha voltado, e o estorno só devolve o resto (a mesma conta de refund_render_credits).
  if new.render_id like 'cinematic-%' then
    select coalesce(min(d), 0) into v_ja_voltou from (
      select public.film_price_difference_2512(metadata, new.amount) as d from public.events
       where user_id = new.user_id and name = 'cinematic_duration_price_adjusted' and metadata->>'billing_reference' = new.render_id
    ) as provadas where d > 0;
  end if;
  perform public.credit_rule_back_2612(new.render_id, new.user_id, new.credit_rule, v_ja_voltou, new.amount - v_ja_voltou);
  return null;
end
$function$;

revoke all on function public.credit_rule_refund_2612() from public, anon, authenticated, service_role;
drop trigger if exists credit_rule_refund_2612 on public.credit_debits;
create trigger credit_rule_refund_2612 after update of refunded_at on public.credit_debits for each row
  when (old.refunded_at is null and new.refunded_at is not null and new.kind = 'video' and new.amount > 0)
  execute function public.credit_rule_refund_2612();

-- 8) O estorno parcial, do filme que saiu mais curto: a função que está no ar (2026-12-26_temporada_2612) com a conta do item 6 no fim. O valor que ela responde não muda. Se a do ar
-- já for outra, a migração para aqui, em vez de apagar a mudança de alguém.
do $guard$
declare
  v_adjust text := (select md5(replace(prosrc, E'\r', '')) from pg_proc where oid = to_regprocedure('public.adjust_cinematic_price_2512(text, uuid, integer, jsonb)'));
begin
  if coalesce(v_adjust, '') not in ('f9a8160e121eb2f8a89d1984f2d22b9e', 'd99815df51b0893289da73e897bde435') then
    raise exception 'adjust_cinematic_price_2512 changed since this migration was written: %', v_adjust;
  end if;
end
$guard$;

create or replace function public.adjust_cinematic_price_2512(p_render text, p_user uuid, p_delivered integer, p_meta jsonb default '{}'::jsonb)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_charged integer;
  v_unidade text;
  v_back integer;
  v_registros integer;
  v_provada integer;
begin
  if p_render is null or p_render not like 'cinematic-%' or p_user is null or p_delivered is null or p_delivered <= 0 then
    return 0;
  end if;
  -- A linha do débito fica travada até o fim: um estorno ao mesmo tempo espera, ou já passou e não há o que ajustar.
  select amount, credit_rule into v_charged, v_unidade from credit_debits
   where render_id = p_render and user_id = p_user and kind = 'video' and refunded_at is null
   for update;
  if not found then
    return 0;
  end if;
  -- TEMPORADA-2612: o episódio foi comprado inteiro e não saiu do saldo da pessoa: não há diferença a devolver.
  if exists (select 1 from season_charges where render_id = p_render) then
    return 0;
  end if;
  v_back := v_charged - p_delivered;
  if v_back <= 0 then
    return 0;
  end if;
  -- O registro anterior a esta função não tem o id calculado, e vale igual: se algum prova a diferença deste débito, ela já voltou.
  select count(*), coalesce(max(public.film_price_difference_2512(metadata, v_charged)), 0) into v_registros, v_provada from events
   where user_id = p_user and name = 'cinematic_duration_price_adjusted' and metadata->>'billing_reference' = p_render;
  -- Repetir o mesmo pedido não faz nada. Pedido com OUTRO preço também não credita, mas avisa, para alguém conferir.
  if v_provada > 0 then
    if v_provada <> v_back then
      raise exception 'film_price_conflict: % already had % back, now asked for %', p_render, v_provada, v_back;
    end if;
    return 0;
  end if;
  -- Há registro e nenhum fecha a conta: nada é creditado, e quem chamou fica sabendo, para o acerto à mão. Devolver 0 aqui diria que está tudo certo.
  if v_registros > 0 then
    raise exception 'film_price_conflict: % record(s) for % do not add up to the debit', v_registros, p_render;
  end if;
  insert into events (id, user_id, name, path, metadata)
  values (md5('cinematic_duration_price_adjusted:' || p_render)::uuid, p_user, 'cinematic_duration_price_adjusted', '/api/generate-video-cinematic',
    coalesce(p_meta, '{}'::jsonb) || jsonb_build_object('billing_reference', p_render, 'charged', v_charged, 'delivered_price', p_delivered, 'refunded', v_back))
  on conflict (id) do nothing;
  if not found then
    raise exception 'film_price_conflict: the record id of % is already taken', p_render;
  end if;
  perform public.add_video_credits(p_user, v_back);
  -- CREDITO-POR-SEGUNDO-2612: a unidade da cobrança contra a da conta. Se esta conta falhar, a volta inteira se desfaz.
  perform public.credit_rule_back_2612(p_render, p_user, v_unidade, 0, v_back);
  return v_back;
end
$function$;

revoke all on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.adjust_cinematic_price_2512(text, uuid, integer, jsonb) to service_role;

-- 9) A compra de um plano na Stripe, na regra da conta ou em outra: tudo junto, com a linha da conta travada. p_seen é a conta como quem chama a leu: se o saldo, o vínculo, o plano ou a
-- regra mudaram desde então, nada é gravado e a resposta é 'changed', para ler de novo. O mesmo aviso outra vez encontra a marca da sessão, ou a de que a compra que abriu esta
-- assinatura já entrou, e não concede. p_credits já vem na unidade em que a conta fica.
create or replace function public.grant_purchase_2612(p_user uuid, p_seen jsonb, p_rule text, p_session text, p_subscription text, p_customer text, p_plan text, p_credits integer, p_tokens integer)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_conta record;
  v_depois integer;
begin
  if p_user is null or p_seen is null or p_rule is null or p_rule not in ('filme', 'segundo') or coalesce(p_session, '') = '' or coalesce(p_subscription, '') = ''
     or coalesce(p_customer, '') = '' or coalesce(p_plan, '') = '' or p_credits is null or p_credits < 0 or p_tokens is null then
    raise exception 'grant_purchase: invalid input';
  end if;
  select video_credits, stripe_subscription_id, plan, is_pro, credit_rule into v_conta from public.profiles where id = p_user for update;
  if not found then
    return jsonb_build_object('state', 'missing');
  end if;
  if exists (select 1 from public.stripe_events where id in ('checkout_fulfilled:' || p_session, 'checkout_granted:' || p_subscription)) then
    return jsonb_build_object('state', 'already', 'before', v_conta.video_credits, 'after', v_conta.video_credits);
  end if;
  if not p_seen @> to_jsonb(v_conta) then
    return jsonb_build_object('state', 'changed');
  end if;
  perform public.set_credit_rule_2612(p_user, p_rule, jsonb_build_object('source', 'stripe', 'reference', p_session));
  update public.profiles
     set is_pro = true, plan = p_plan, stripe_customer_id = p_customer, stripe_subscription_id = p_subscription,
         video_credits = coalesce(video_credits, 0) + p_credits, cinematic_tokens = p_tokens, has_paid = true
   where id = p_user
  returning video_credits into v_depois;
  insert into public.stripe_events (id) values ('checkout_fulfilled:' || p_session);
  return jsonb_build_object('state', 'granted', 'before', v_conta.video_credits, 'after', v_depois);
end
$function$;

revoke all on function public.grant_purchase_2612(uuid, jsonb, text, text, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.grant_purchase_2612(uuid, jsonb, text, text, text, text, text, integer, integer) to service_role;

-- 10) A compra pela Apple: quem concede é apple_apply_transaction, como sempre, e a marca da assinatura entra na mesma transação. A marca diz como foi vendida a compra que a assinatura tem
-- agora, então só a muda a compra que o banco acabou de conceder: a atrasada, a recusada, a repetida e a renovação (p_sold_by nulo) deixam a que está. p_unit é a regra da conta em que
-- p_credits foi contado: se a conta mudou desde a leitura, nada é gravado e a resposta é 'changed', para o aviso vir de novo. As travas entram na ordem das funções da Apple.
create or replace function public.grant_apple_purchase_2612(p_user uuid, p_environment text, p_transaction_id text, p_original_id text, p_product_id text, p_plan text, p_yearly boolean, p_reason text, p_credits integer, p_started timestamptz, p_expires timestamptz, p_signed timestamptz, p_unit text, p_sold_by text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_regra text;
  v_feita jsonb;
begin
  if p_unit is null or p_unit not in ('filme', 'segundo') or p_sold_by not in ('filme', 'segundo') then
    raise exception 'grant_apple_purchase_2612: invalid input';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));
  perform public.apple_lock_user(p_user);
  select coalesce(credit_rule, 'filme') into v_regra from public.profiles where id = p_user;
  if found and v_regra <> p_unit then
    return jsonb_build_object('state', 'changed');
  end if;
  v_feita := public.apple_apply_transaction(p_user, p_environment, p_transaction_id, p_original_id, p_product_id, p_plan, p_yearly, p_reason, p_credits, p_started, p_expires, p_signed);
  if v_feita->>'state' = 'granted' and p_sold_by is not null then
    update public.apple_subscriptions set credit_rule = case when p_sold_by = 'filme' and p_unit = 'segundo' then 'filme' end
     where environment = p_environment and original_transaction_id = p_original_id;
  end if;
  return v_feita;
end
$function$;

revoke all on function public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text) to service_role;

notify pgrst, 'reload schema';
