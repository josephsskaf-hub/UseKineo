import { externalAccountsSqlCondition } from '@/lib/internalAccounts'

// Server-side analysis only. Bind $1 inclusive and $2 exclusive with a timezone.
// Each row counts external accounts with a full 72h window. Columns are associations,
// not causal attribution. The clock uses creation time of completed video records.
// In remix_signup the next film is the referred account's first completed film.
export function continuationReportSql() {
  return `with external as (select p.id from public.profiles p where nullif(trim(p.email),'') is not null and ${externalAccountsSqlCondition("trim(p.email)")}), charges as (
select user_id,created_at,name,metadata m from public.events where name in ('payment_success','subscription_invoice_paid') and metadata->>'source'='stripe_webhook' and nullif(metadata->>'stripe_subscription_id','') is not null and created_at<=now()
), trials as (select user_id, m->>'stripe_subscription_id' sid, min(created_at) as started from charges where name='payment_success' and m->>'card_trial'='true' and m->>'stripe_livemode'='true' and m->>'checkout_mode'='subscription' and nullif(m->>'stripe_session_id','') is not null group by 1,2),
paid as (select c.user_id,min(c.created_at) ts from charges c left join trials t on t.user_id=c.user_id and t.sid=c.m->>'stripe_subscription_id' where coalesce(c.m->>'pack','')='' and coalesce(c.m->>'kind','')<>'dfy' and (
(c.name='payment_success' and c.m->>'stripe_livemode'='true' and c.m->>'checkout_mode'='subscription' and c.m->>'stripe_payment_status'='paid' and c.m->>'card_trial' is distinct from 'true' and nullif(c.m->>'stripe_session_id','') is not null and (c.m->>'amount_total')::numeric>0 and coalesce(c.m->>'billing_reason','') not in ('subscription_cycle','subscription_update'))
or (c.name='subscription_invoice_paid' and (c.m->>'stripe_livemode'='true' or (c.m->>'stripe_livemode' is null and t.started<=c.created_at)) and c.m->>'trial_conversion'='true' and nullif(c.m->>'stripe_invoice_id','') is not null and (c.m->>'amount_paid')::numeric>0)) group by 1), sources as (
  select e.user_id, min(e.created_at) enrolled
  from public.events e join external x on x.id=e.user_id
  join public.videos original on original.id::text=e.metadata->>'source_video_id'
    and original.user_id <> e.user_id
  where e.name='remix_signup' and e.path='/api/remix/signup'
  group by e.user_id
), ranked as (
  select v.user_id, v.id, v.created_at,
    row_number() over(partition by v.user_id order by v.created_at,v.id) pos
  from public.videos v join external x on x.id=v.user_id
  where v.status='completed' and coalesce(nullif(trim(v.video_url),''),nullif(trim(v.final_video_url),'')) is not null
), firsts as (
  select a.user_id,a.id,a.created_at began,b.created_at second_at
  from ranked a left join ranked b on a.user_id=b.user_id and b.pos=2
  where a.pos=1
), impressions as (
  select f.user_id,min(e.created_at) seen from firsts f join public.events e on e.user_id=f.user_id
    and e.metadata->>'video_id'=f.id::text and e.name='film_next_step_shown'
    and e.metadata->>'format' in ('cartoon','film')
    and e.created_at >= f.began and e.created_at < f.began + interval '72 hours'
    and (f.second_at is null or e.created_at < f.second_at)
  group by 1
), cohort as (
  select 'first_film' as channel,f.user_id,f.began,f.second_at as outcome,i.seen, p.ts
  from firsts f left join impressions i using(user_id) left join paid p using(user_id)
  where p.ts is null or p.ts>f.began
  union all
  select 'remix_signup',s.user_id,s.enrolled,f.began,null,p.ts
  from sources s left join firsts f using(user_id) left join paid p using(user_id)
  where (p.ts is null or p.ts>s.enrolled) and (f.began is null or f.began>=s.enrolled)
)
select channel,count(*) as eligible,
 count(seen) as saw_directions,
 count(*) filter(where outcome>began and outcome < began+interval '72 hours') as completed_next_film,
 count(*) filter(where outcome>seen and outcome < began+interval '72 hours') as completed_after_view,
 count(*) filter(where ts>began and ts<began+interval '72 hours') as first_paid
from cohort
where began >= $1::timestamptz and began < $2::timestamptz and began<=now()-interval '72 hours'
group by 1`
}
