-- Read-only. :pairs_json is [{origin,destination}] from the published LINKS-PARA-AS-18 map.
-- :anchor is the confirmed first exposure of the click event, not the link deployment.
-- Bind account exclusion arrays with the canonical lib/internalAccounts.ts values.
with params as (
  select :'anchor'::timestamptz as t0, :'pairs_json'::jsonb as route_map,
    :'internal_exact'::text[] as exact, :'internal_like'::text[] as patterns
), pairs as (
  select distinct r.origin, r.destination
  from params p cross join lateral jsonb_to_recordset(p.route_map) r(origin text, destination text)
), house as (
  select u.id
  from public.profiles u cross join params p
  where lower(u.email) = any (select lower(x) from unnest(p.exact) x)
     or exists (select 1 from unnest(p.patterns) pat where lower(u.email) like lower(pat))
), house_sessions as (
  select distinct e.session_id
  from public.events e cross join params p join house h on h.id = e.user_id
  where e.session_id is not null
    and e.created_at >= p.t0
    and e.created_at < p.t0 + interval '24 hours'
), events as (
  select e.name, e.id, e.created_at, e.session_id, e.path, e.metadata
  from public.events e cross join params p
  where e.created_at >= p.t0 and e.created_at < p.t0 + interval '24 hours'
    and e.session_id is not null
    and e.name in ('landing_session_started', 'buyer_related_link_clicked')
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
    and not exists (select 1 from house_sessions h where h.session_id = e.session_id)
), landings as (
  select distinct on (session_id) session_id, path,
    coalesce(lower(nullif(trim(metadata->>'referrer_host'), '')),
      lower(nullif(trim(metadata->>'utm_source'), '')), 'unknown') as source
  from events where name = 'landing_session_started'
  order by session_id, created_at, id
)
select 'click' as metric, p.origin, p.destination,
       count(e.id) as events, count(distinct e.session_id) as sessions, null::bigint as chatgpt_sessions
from pairs p
left join events e on e.name = 'buyer_related_link_clicked'
  and e.path = p.origin and e.metadata->>'destination' = p.destination
group by p.origin, p.destination
union all
select 'landing', null, d.destination, null::bigint, count(l.session_id),
       count(l.session_id) filter (where l.source in ('chatgpt', 'chatgpt.com'))
from (select distinct destination from pairs) d
left join landings l on l.path = d.destination
group by d.destination
order by metric, destination, origin;
