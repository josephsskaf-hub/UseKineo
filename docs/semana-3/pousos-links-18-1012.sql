-- Read-only. Bind :destinations from the published editorial map, exactly 18 paths.
-- Bind both account exclusion arrays from lib/internalAccounts.ts.
-- Use after 2026-12-11 17:29 BRT. The two intervals count landings, never clicks.
with params as (
  select timestamptz '2026-12-10 17:29:00-03' as t0,
         :'destinations'::text[] as destinations,
         :'internal_exact'::text[] as exact,
         :'internal_like'::text[] as patterns
), house as (
  select p.id
  from public.profiles p cross join params a
  where lower(p.email) = any (select lower(x) from unnest(a.exact) x)
     or exists (select 1 from unnest(a.patterns) pat where lower(p.email) like lower(pat))
), house_sessions as (
  select distinct e.session_id
  from public.events e cross join params p join house h on h.id = e.user_id
  where e.session_id is not null
    and e.created_at >= p.t0 - interval '24 hours'
    and e.created_at < p.t0 + interval '24 hours'
), paths as (
  select distinct path from params p cross join lateral unnest(p.destinations) r(path)
), first_landing as (
  select distinct on (e.session_id)
    e.session_id, e.created_at, e.path,
    coalesce(lower(nullif(trim(e.metadata->>'referrer_host'), '')),
      lower(nullif(trim(e.metadata->>'utm_source'), '')), 'unknown') as source
  from public.events e cross join params p
  where e.name = 'landing_session_started' and e.session_id is not null
    and e.created_at >= p.t0 - interval '24 hours'
    and e.created_at < p.t0 + interval '24 hours'
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
    and not exists (select 1 from house_sessions h where h.session_id = e.session_id)
  order by e.session_id, e.created_at, e.id
)
select d.path,
       count(l.session_id) filter (where l.created_at < p.t0) as before_sessions,
       count(l.session_id) filter (where l.created_at >= p.t0) as after_sessions,
       count(l.session_id) filter (where l.source in ('chatgpt', 'chatgpt.com') and l.created_at < p.t0) as before_chatgpt,
       count(l.session_id) filter (where l.source in ('chatgpt', 'chatgpt.com') and l.created_at >= p.t0) as after_chatgpt
from paths d cross join params p
left join first_landing l on l.path = d.path
group by d.path
order by d.path;
