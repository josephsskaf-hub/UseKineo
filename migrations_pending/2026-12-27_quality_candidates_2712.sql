-- OBRA 7. Proposta para revisão. Nenhum dado é alterado pela seleção.
-- A RPC proprietária aplica a chave e o corte em created_at, trava o débito
-- e revalida a elegibilidade antes de devolver. Não conceder SELECT via API.
-- Requer PostgreSQL 15+ e a migração de temporada. A falta de tabela ou coluna
-- deve impedir a instalação, nunca remover uma das exclusões.
begin;

create view public.quality_candidates_2712
  with (security_barrier = true, security_invoker = true) as
with notes as (
  -- Só uma leitura Gemini inequívoca por URL, sem escolher a menor de várias.
  select n.link, min(case when n.nota::text ~ '^[0-9]([.][0-9]+)?$'
                          then n.nota::numeric end) as score
    from public.film_review_notes n
   where n.produto = 'filme' and n.fonte = 'gemini' and n.link <> ''
   group by n.link
  having count(*) = 1
), films as (
  select v.id as video_id, v.user_id, v.render_id::text as delivery_id,
         v.created_at, v.quality_mode, v.credits_used, n.score
    from notes n
    join public.videos v on coalesce(v.final_video_url, v.video_url) = n.link
    join auth.users u on u.id = v.user_id
    join public.profiles p on p.id = u.id
   where n.score >= 0 and n.score < 6 and v.status = 'completed'
     and v.quality_mode in ('fast','cinematic_ai','cinematic_kling','cinematic_veo',
             'cinematic_sora','cinematic_hollywood','cinematic_h3','cinematic_h3max',
             'cinematic_omni','cinematic_s25')
     and v.credits_used > 0 and v.render_id::text <> ''
     and v.created_at <= current_timestamp
     and lower(btrim(u.email)) = lower(btrim(p.email)) and btrim(u.email) <> ''
     -- contaDaCasaExata, lib/internalAccounts.ts:22-28,60-67 à data da proposta.
     -- Atualizar estes cinco SHA-256 se a lista exata mudar. Sem LIKE comercial.
     and encode(sha256(convert_to(lower(btrim(u.email)), 'UTF8')), 'hex') not in (
       'ef0e0d52de40af359573ff57b84c37233be3f3d96f52e8895bede61902dcaa83',
       'c67283337494ce9605af986a0b32c3b97005520d174339090d12c9c1683f30c0',
       '3af4a69adc561266502be754bfa315e96a11cbc18cbd8f1b673590025c69862b',
       '673ef5b84311bea5fd21ceaefea14acdd249b411811a721efd79c6e05ce4d3be',
       '5f1e5fe2fb039067598cbb2af79bdd1cdae974f54a823a65302d92f5729c7c02'
     )
     and not exists (select 1 from public.videos t where t.id <> v.id
         and (coalesce(t.final_video_url,t.video_url) = n.link or t.render_id = v.render_id))
     and not exists (select 1 from public.season_runs r where r.video_id = v.id)
     and not exists (select 1 from public.events e where e.user_id = v.user_id
         and e.name = 'film_gifted_2612' and e.metadata->>'video_id' = v.id::text)
), matched as (
  -- A chave do débito do motor é cinematic-<id do nascimento>, não o render de entrega.
  -- ID determinístico e metadados como em lib/composeClaim.ts e lib/cinematic/claim.ts.
  select f.*, c.session_id as generation_id,
         case when b.id is null then f.delivery_id else b.metadata->>'resolution_reference' end as debit_id,
         count(*) over (partition by f.video_id) as matches
    from films f
    join public.events c on c.user_id = f.user_id and c.name = 'compose_submission_claim'
       and c.metadata->>'render_id' = f.delivery_id
    left join public.events b on b.user_id = c.user_id and b.name = 'cinematic_submission_claim'
       and b.session_id = c.session_id
   where c.path = '/api/compose' and c.metadata->>'status' = 'done'
     and c.session_id ~ '^[A-Za-z0-9_-]{8,100}$' and c.session_id not like 'kids-%'
     and c.metadata->>'generation_id' = c.session_id
     and c.metadata->>'quality' = f.quality_mode
     and c.metadata->'cost' = to_jsonb(f.credits_used)
     and c.metadata->>'authority' ~ '^[a-f0-9]{64}$'
     and c.id = left(encode(sha256(convert_to('kineo:compose-submission:v1:' ||
         f.user_id::text || ':' || c.session_id,'UTF8')),'hex'),32)::uuid
     and (
       (b.id is null and f.quality_mode = 'fast'
        and c.metadata->'credit_hold' = 'true'::jsonb
        and c.metadata->>'credit_hold_settled_at' <> ''
        and c.metadata->>'credit_hold_settlement_reason' = 'debited')
       or
       (b.id is not null and f.quality_mode <> 'fast'
        and c.metadata->'credit_hold' = 'false'::jsonb
        and b.path = '/api/generate-video-cinematic'
        and b.id = left(encode(sha256(convert_to('kineo:cinematic-submission:v1:' ||
            f.user_id::text || ':' || c.session_id,'UTF8')),'hex'),32)::uuid
        and b.metadata->>'generation_id' = c.session_id
        and b.metadata->>'quality' = f.quality_mode
        and b.metadata->>'status' = 'settled'
        and b.metadata->>'resolution_reason' = 'provider_submitted_and_debited'
        and b.metadata->>'resolution_reference' = 'cinematic-' || b.id::text
        and b.metadata->'credit_cost' = to_jsonb(f.credits_used)
        and b.metadata->>'authority' ~ '^[a-f0-9]{64}$'
        and b.metadata->>'response_hash' ~ '^[a-f0-9]{64}$'
        and jsonb_typeof(b.metadata->'response') = 'object'
        -- Um Standard pago de 15 s pode usar a esteira do grátis.
        and (b.metadata#>'{response,kling4_trial}' is null
             or b.metadata#>>'{response,kling4_trial,porta_0212}' = 'pago'))
     )
), debits as (
  select m.video_id, m.user_id, d.render_id::text as render_id, m.created_at, m.score,
         least(m.created_at, d.created_at) as paid_before
    from matched m
    join public.credit_debits d on d.user_id = m.user_id and d.render_id = m.debit_id
   where m.matches = 1 and d.kind = 'video' and d.amount = m.credits_used
     and d.amount > 0 and d.refunded_at is null and d.created_at <= current_timestamp
     and not exists (select 1 from public.credit_debits x where x.render_id = m.delivery_id
                     and x.render_id <> d.render_id)
     and not exists (select 1 from public.season_charges s where s.render_id = d.render_id)
     and not exists (select 1 from public.season_runs r where r.user_id = d.user_id
                     and (r.generation_id = m.generation_id or r.charge_ref = d.render_id))
     and not exists (select 1 from public.trial_debit_ledger t where t.render_id = d.render_id)
     and not exists (select 1 from public.events x where x.user_id = m.user_id and (
           (x.name in ('credits_refunded','credit_rule_refund_converted')
            and x.metadata->>'billing_reference' = d.render_id)
        or (x.name = 'region_free_film_used' and x.metadata->>'generation_id' = m.generation_id)
        or (x.name = 'free_weekly_film_admitted' and x.metadata->>'generation_id' = m.generation_id)
     ))
), live as (
  -- payment_success precede a concessão. O marcador de checkout também é obrigatório.
  -- O timestamp de ambos precisa preceder a criação e o débito.
  select e.user_id, e.metadata as md, greatest(e.created_at, guard.received_at) as paid_at
    from public.events e
    join public.stripe_events guard on guard.id = 'checkout_fulfilled:' || (e.metadata->>'stripe_session_id')
   where e.name = 'payment_success' and e.path = '/api/stripe/webhook'
     and e.metadata->>'source' = 'stripe_webhook'
     -- Os recibos históricos não tinham os dois campos. Exigir o checkout
     -- live, chave determinística, valor, carimbo do servidor e confirmação adicional.
     and ((e.metadata->'stripe_livemode' = 'true'::jsonb and e.metadata->>'stripe_payment_status' = 'paid')
       or (not (e.metadata ?| array['stripe_livemode','stripe_payment_status'])
        and exists (select 1 from public.profiles pp where pp.id=e.user_id and pp.has_paid is true)))
     and e.metadata->>'stripe_session_id' like 'cs\_live\_%' escape '\'
     and jsonb_typeof(e.metadata->'amount_total') = 'number'
     and e.metadata->>'amount_total' ~ '^[1-9][0-9]*$'
     and e.created_at is not null and guard.received_at is not null
     and e.id = left(encode(sha256(convert_to('payment_success:' ||
         (e.metadata->>'stripe_session_id'),'UTF8')),'hex'),32)::uuid
)
select d.video_id::uuid, d.user_id::uuid, d.render_id::text, d.created_at::timestamptz, d.score::numeric
  from debits d
 where exists (
   select 1 from live l where l.user_id = d.user_id and l.paid_at < d.paid_before and (
     (not (l.md ?| array['stripe_livemode','stripe_payment_status']) and l.md->>'card_trial' is distinct from 'true')
     or
     (l.md->>'checkout_mode' = 'subscription' and l.md->>'stripe_subscription_id' <> ''
      and l.md->'card_trial' = 'false'::jsonb and l.md->'intro' = 'false'::jsonb
      and l.md->>'credits_granted' ~ '^[1-9][0-9]*$')
     or
     (l.md->>'checkout_mode' = 'payment' and l.md->>'pack' = 'recarga_assinante_1111'
      and exists (select 1 from public.events t where t.user_id = d.user_id
          and t.name = 'recarga_assinante_paid' and t.path = '/api/stripe/webhook'
          and t.metadata->>'stripe_session_id' = l.md->>'stripe_session_id'
          and t.metadata->'amount_total' = l.md->'amount_total'
          and t.metadata->>'currency' = l.md->>'currency'
          and t.metadata->>'credits' ~ '^[1-9][0-9]*$' and t.created_at < d.paid_before))
     or
     (l.md->>'checkout_mode' = 'subscription' and exists (
        select 1 from public.events i
        join public.stripe_events g on g.id = 'renewal_granted:' || (i.metadata->>'stripe_invoice_id')
        where i.user_id = l.user_id and i.name = 'subscription_invoice_paid'
          and i.metadata->>'source' = 'stripe_webhook'
          and i.metadata->>'stripe_subscription_id' = l.md->>'stripe_subscription_id'
          and i.metadata->>'billing_reason' = 'subscription_cycle'
          and i.metadata->>'amount_paid' ~ '^[1-9][0-9]*$'
          and i.metadata->>'credits_granted' ~ '^[1-9][0-9]*$'
          and i.created_at >= l.paid_at and i.created_at < d.paid_before
          and g.received_at < d.paid_before))
   )
 );

revoke all on public.quality_candidates_2712 from public, anon, authenticated, service_role;
commit;
