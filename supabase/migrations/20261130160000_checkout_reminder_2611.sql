-- Lembrete único de checkout (24 h) · livro de envio e funções da fila.
-- NÃO APLICADA. Migration pede revisão da CEO Codex (CLAUDE.md). Este repositório não
-- aplica migrations sozinho: a CEO aplica pelo apply_migration do Supabase, uma vez.
-- Revisada em 30/11 (codex/lembrete-checkout-3011) a partir da proposta de 26/11:
--  · fila e snapshot deixam de exigir profiles.stripe_customer_id. O gatilho
--    enforce_profile_client_guard desfaz a gravação feita pela rota de checkout com o
--    cliente do usuário; em 30/11, 0 de 299 contas grátis com checkout tinham o campo,
--    então a versão de 26/11 não alcançaria ninguém. O Customer vem da sessão Stripe
--    (lib/lifecycle/checkoutReminder2611Server.ts); um Customer no perfil, se houver,
--    precisa ser o mesmo da sessão.
--  · o livro de envio perde DELETE e TRUNCATE para a service_role: o limite vitalício
--    por conta e por caixa não pode ser apagado pela aplicação.
-- Volta da CEO Codex (30/11), dois defeitos provados em banco descartável:
--  · a service_role reabria um selo por UPDATE direto. Agora ela só LÊ a tabela; claim e
--    seal escrevem como SECURITY DEFINER, com search_path vazio e execução só dela.
--  · uma reserva vencida e sem selo prendia conta e caixa ao par original. Agora o claim
--    trava toda linha da conta ou da caixa; selo ou lease vivo em qualquer uma recusa; as
--    reservas vencidas sem selo saem e o par novo entra na mesma transação. Linha selada
--    nunca sai.
-- O marco de transição NÃO faz parte desta migration (docs/semana-2/LIGAR-LEMBRETE-CHECKOUT-3011.md).
-- Nenhuma caixa em texto ou identificador de sessão fica persistido no livro de envio.
begin;

create table public.checkout_reminder_2611 (
  user_id uuid primary key,
  mailbox_hash text not null unique check (mailbox_hash ~ '^[a-f0-9]{64}$'),
  token uuid not null,
  lease_until timestamptz not null,
  sealed_at timestamptz
);
alter table public.checkout_reminder_2611 enable row level security;
-- Só leitura para a aplicação: toda escrita passa por claim e seal (SECURITY DEFINER).
revoke all on public.checkout_reminder_2611 from public, anon, authenticated, service_role;
grant select on public.checkout_reminder_2611 to service_role;

create function public.checkout_reminder_claim_2611(p_user uuid,p_hash text,p_token uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Trava toda reserva desta conta OU desta caixa. Quem chegar junto espera aqui.
  perform 1 from public.checkout_reminder_2611
  where user_id=p_user or mailbox_hash=p_hash
  for update;
  -- Selo (vitalício) ou lease ainda vivo em qualquer das duas chaves: recusa.
  if exists (
    select 1 from public.checkout_reminder_2611
    where (user_id=p_user or mailbox_hash=p_hash)
      and (sealed_at is not null or lease_until>clock_timestamp())
  ) then
    return false;
  end if;
  -- Só reservas vencidas e sem selo saem; o par pode mudar de caixa ou de conta.
  delete from public.checkout_reminder_2611
  where (user_id=p_user or mailbox_hash=p_hash)
    and sealed_at is null and lease_until<=clock_timestamp();
  -- Uma inserção concorrente que confirmou antes ganha pela chave primária ou pela caixa única.
  insert into public.checkout_reminder_2611(user_id,mailbox_hash,token,lease_until)
  values (p_user,p_hash,p_token,clock_timestamp()+interval '90 seconds')
  on conflict do nothing;
  return found;
end;
$$;

-- Recheck de identidade e de registros locais num único snapshot PostgreSQL.
-- A assinatura é SECURITY DEFINER para cruzar a caixa confirmada em auth.users.
-- Somente a service role pode chamá-la. A consulta não devolve linhas inelegíveis.
create function public.checkout_reminder_snapshot_2611(p_user uuid,p_session text)
returns table(mailbox text, customer_id text, started_at timestamptz, tier text, billing text)
language sql stable security definer set search_path = ''
as $$
  select lower(btrim(p.email)), p.stripe_customer_id, started.created_at, started.metadata->>'tier', started.metadata->>'billing'
  from public.profiles p
  join auth.users u on u.id=p.id
  join lateral (
    select e.created_at,e.path,e.metadata
    from public.events e
    where e.user_id=p.id and e.name='checkout_started'
    order by e.created_at desc,e.id desc limit 1
  ) started on true
  where p.id=p_user
    and p.has_paid is false and p.is_pro is false and p.plan='free'
    and nullif(btrim(p.stripe_subscription_id),'') is null
    and nullif(btrim(p.paypal_subscription_id),'') is null
    and nullif(btrim(p.paddle_subscription_id),'') is null
    and nullif(btrim(to_jsonb(p)->>'dodo_subscription_id'),'') is null
    and coalesce(p.billing_provider,'stripe')='stripe'
    and p.email_opted_out is false and p.email_opted_out_at is null
    and u.email_confirmed_at is not null and lower(btrim(u.email))=lower(btrim(p.email))
    and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
    and p.abandon_emailed is false
    and started.path='/api/stripe/checkout'
    and p_session like 'cs\_live\_%'
    and started.metadata->>'stripe_session_id'=p_session
    and started.metadata->>'tier' in ('starter','basic','pro')
    and started.metadata->>'billing' in ('monthly','annual')
    and started.created_at<=now()-interval '24 hours'
    and not exists (select 1 from public.profiles alias
                    where alias.id<>p.id and lower(btrim(alias.email))=lower(btrim(p.email)))
    and not exists (select 1 from auth.users alias
                    where alias.id<>p.id and lower(btrim(alias.email))=lower(btrim(p.email)))
    and not exists (
      select 1 from public.checkout_abandoned other
      where other.user_id=p.id and other.recovery_sent_at>=timestamptz '2020-01-01 00:00:00+00'
    )
    and not exists (
      select 1 from public.events e where e.user_id=p.id and (
        (e.name='dodo_checkout_started' and coalesce(e.metadata->>'mode','') not in ('test','test_mode','sandbox')
         and e.created_at>=started.created_at-interval '24 hours')
        or e.name in (
          'payment_success','dfy_order_paid','payment_confirmed','email_bounced','email_complained',
          'email_suppressed','email_unsubscribed','email_opted_out','email.bounced','email.complained',
          'email.suppressed','resend_bounced','resend_complained','checkout_recovery_emailed_v1',
          'checkout_hot_nudge_emailed_v1','checkout_rescue_emailed_v1','card_declined_emailed_v1'
        )
      )
    )
    and not exists (
      select 1 from public.events e
      where e.name in ('payment_success','dfy_order_paid')
        and lower(btrim(e.metadata->>'customer_email'))=lower(btrim(p.email))
    )
    and not exists (
      select 1 from public.email_send_log x where x.user_id=p.id and x.ok is true
        and x.kind in ('checkout_recovery','checkout_hot_nudge','checkout_rescue','card_declined','abandon_recovery','checkout_reminder_24h_2611')
    )
    and not exists (select 1 from public.one_time_item_purchases x where x.user_id=p.id and x.amount_total>0)
    and not exists (select 1 from public.hotmart_payments x
                    where x.amount_brl>0 and (x.user_id=p.id or lower(btrim(x.email))=lower(btrim(p.email))))
    and not exists (select 1 from public.mp_payments x where x.user_id=p.id and x.amount_brl>0)
    and not exists (select 1 from public.done_for_you_orders x where x.paid_at is not null and x.amount_total>0
                    and (x.user_id=p.id or lower(btrim(x.email))=lower(btrim(p.email))))
    and not exists (select 1 from public.shopify_usage_charges x where x.user_id=p.id and x.usd>0 and x.status='sent');
$$;

-- Revalidate the session and all local vetoes in the same statement as the seal.
create function public.checkout_reminder_seal_2611(
  p_user uuid,p_hash text,p_token uuid,p_session text,p_mailbox text,
  p_started timestamptz,p_tier text,p_billing text
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.checkout_reminder_2611 set sealed_at=clock_timestamp()
  where user_id=p_user and mailbox_hash=p_hash and token=p_token
    and sealed_at is null and lease_until>clock_timestamp()
    and exists (
      select 1 from public.events cutover
      where cutover.id='9c8b61b5-e258-4603-bc9b-c86c80f32611'
        and cutover.name='checkout_reminder_cutover_2611'
        and cutover.path='/internal/checkout-reminder-cutover-2611' and cutover.user_id is null
    )
    and exists (
      select 1 from public.checkout_reminder_snapshot_2611(p_user,p_session) live
      where live.mailbox=p_mailbox and date_trunc('milliseconds',live.started_at)=p_started
        and live.tier=p_tier and live.billing=p_billing
    );
  return found;
end;
$$;

-- Bounded inventory. A newer attempt moves the clock to its own opening.
-- Rotate the shortlist among unclaimed accounts every UTC hour. No maximum age.
create function public.checkout_reminder_candidates_2611()
returns table(user_id uuid, stripe_session_id text)
language sql stable security invoker set search_path = ''
as $$
  with latest as (
    select distinct on (e.user_id) e.user_id, e.created_at, e.path, e.metadata
    from public.events e
    join public.profiles p on p.id=e.user_id
    where e.name='checkout_started' and p.has_paid is false and p.is_pro is false
      and p.plan='free' and p.email_opted_out is false and p.email_opted_out_at is null
      and p.abandon_emailed is false
    order by e.user_id,e.created_at desc,e.id desc
  )
  select l.user_id,l.metadata->>'stripe_session_id'
  from latest l
  where l.created_at<=now()-interval '24 hours'
    and l.path='/api/stripe/checkout' and l.metadata->>'stripe_session_id' like 'cs\_live\_%'
    and l.metadata->>'tier' in ('starter','basic','pro')
    and l.metadata->>'billing' in ('monthly','annual')
    and not exists (
      select 1 from public.checkout_reminder_2611 log where log.user_id=l.user_id
        and (log.sealed_at is not null or log.lease_until>now())
    )
    and not exists (
      select 1 from public.checkout_abandoned old where old.user_id=l.user_id
        and old.recovery_sent_at>=timestamptz '2020-01-01 00:00:00+00'
    )
  order by md5(l.user_id::text || floor(extract(epoch from now())/3600)::text),l.user_id
  limit 3;
$$;

revoke all on function public.checkout_reminder_candidates_2611() from public, anon, authenticated;
grant execute on function public.checkout_reminder_candidates_2611() to service_role;
revoke all on function public.checkout_reminder_claim_2611(uuid,text,uuid) from public, anon, authenticated;
revoke all on function public.checkout_reminder_seal_2611(uuid,text,uuid,text,text,timestamptz,text,text) from public, anon, authenticated;
revoke all on function public.checkout_reminder_snapshot_2611(uuid,text) from public, anon, authenticated;
grant execute on function public.checkout_reminder_claim_2611(uuid,text,uuid) to service_role;
grant execute on function public.checkout_reminder_seal_2611(uuid,text,uuid,text,text,timestamptz,text,text) to service_role;
grant execute on function public.checkout_reminder_snapshot_2611(uuid,text) to service_role;

commit;

-- Ativação (marco em public.events) e rollback: docs/semana-2/LIGAR-LEMBRETE-CHECKOUT-3011.md.
