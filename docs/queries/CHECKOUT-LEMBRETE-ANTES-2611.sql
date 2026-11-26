-- Linha de base anterior à candidata, agregada por pessoa (caixa normalizada).
-- Quatro semanas de cadastro de checkout, BRT. Última semana parcialmente madura para D7.
with w as (
  select timestamptz '2026-10-26 00:00:00-03' as lo,
         timestamptz '2026-11-23 00:00:00-03' as hi,
         timestamptz '2026-11-26 15:47:00-03' as observed
),
p as (
  select id, lower(btrim(email)) as mailbox,
    case when coalesce(nullif(upper(btrim(signup_country)),''),upper(btrim(last_country))) ~ '^[A-Z]{2}$'
         then coalesce(nullif(upper(btrim(signup_country)),''),upper(btrim(last_country))) else 'UNKNOWN' end as country
  from public.profiles where btrim(email) <> ''
    and not lower(btrim(email)) like any(array[
      'joseph+%','joseph-%','victoriaskaf%','josephsskaf%','josephskaf%',
      '%@theresanaiforthat.com','%@shortsforgeai.com','%@usekineo.com','test%','%mailinator%','smoketest%'
    ])
),
first_checkout as (
  select distinct on (p.mailbox) p.mailbox, p.country, e.user_id, e.created_at as started,e.metadata->>'stripe_session_id' as stripe_session_id
  from public.events e join p on e.user_id=p.id cross join w
  where e.name='checkout_started' and e.created_at>=w.lo and e.created_at<w.hi
    and e.path='/api/stripe/checkout' and e.metadata->>'stripe_session_id' like 'cs_live_%'
    and e.metadata->>'tier' in ('starter','basic','pro') and e.metadata->>'billing' in ('monthly','annual')
  order by p.mailbox,e.created_at,e.id
),
activity as (
  select f.*, x.expired, m.paid, r.recovered, n.new_checkout
  from first_checkout f cross join w
  left join lateral (
    select min(c.expired_at) as expired
    from p alias join public.checkout_abandoned c on c.user_id=alias.id
    where alias.mailbox=f.mailbox and c.expired_at>=f.started and c.expired_at<w.observed
      and c.stripe_session_id=f.stripe_session_id and c.user_id=f.user_id
  ) x on true
  left join lateral (
    select min(e.created_at) as paid
    from p alias join public.events e on e.user_id=alias.id
    where alias.mailbox=f.mailbox and e.name='payment_success'
      and coalesce(e.metadata->>'dodo_mode','') not in ('test','test_mode','sandbox')
      and case when e.metadata->>'amount_total' ~ '^[0-9]+([.][0-9]+)?$'
               then (e.metadata->>'amount_total')::numeric>0 else true end
      and e.created_at>=f.started and e.created_at<w.observed
  ) m on true
  left join lateral (
    select min(c.recovery_sent_at) as recovered
    from p alias join public.checkout_abandoned c on c.user_id=alias.id
    where alias.mailbox=f.mailbox and c.recovery_sent_at>=greatest(f.started,c.expired_at) and c.recovery_sent_at<w.observed
  ) r on true
  left join lateral (
    select min(e.created_at) as new_checkout
    from p alias join public.events e on e.user_id=alias.id
    where alias.mailbox=f.mailbox and e.name='checkout_started'
      and e.created_at>f.started and e.created_at<w.observed
      and e.metadata->>'stripe_session_id' is distinct from f.stripe_session_id
      and nullif(e.metadata->>'stripe_session_id','') is not null
  ) n on true
),
flags as (
  select date_trunc('week',started at time zone 'America/Sao_Paulo')::date as week_brt,
         country, expired, paid, recovered, new_checkout,
         started+interval '24 hours' as due, started+interval '7 days' <= w.observed as mature7, started, w.observed
  from activity cross join w
)
select case when grouping(week_brt)=1 then 'TOTAL' else week_brt::text end as week_brt,
       case when grouping(country)=1 then 'ALL' else country end as country,
       count(*) as people_started,
       count(*) filter(where expired is not null) as people_expired,
       count(*) filter(where due <= observed and (paid is null or paid>due)) as unpaid_24h_after_opening,
       count(*) filter(where expired<=due) as expired_at_24h,
       count(*) filter(where due<=observed and (paid is null or paid>due) and (new_checkout is null or new_checkout>due)) as unresolved_24h,
       count(*) filter(where recovered is not null) as observed_old_recovery,
       count(*) filter(where new_checkout is not null) as new_checkout_after_opening,
       count(*) filter(where expired is not null and paid>expired) as paid_after_expiry,
       count(*) filter(where mature7) as mature_d7,
       count(*) filter(where mature7 and paid<started+interval '7 days') as paid_d7
from flags
group by grouping sets((),(week_brt),(week_brt,country))
order by grouping(week_brt) desc, week_brt, grouping(country) desc,country;
