-- KINEO-PAIS-NA-VISITA-0312 — fluxo POR DIA em país comprador (lista do filme grátis), fuso America/Sao_Paulo.
-- Só SELECT. Rodar no Supabase de produção (SQL editor ou execute_sql). Duas consultas: (A) total por dia; (B) por dia e origem.
--
-- DE ONDE VEM CADA NÚMERO
--   visitas       = sessões `landing_session_started` sem robô (metadata.is_bot <> 'true') com metadata.country_free_film = 'true'.
--                   O campo country/country_free_film só existe DEPOIS do deploy desta entrega; dias anteriores dão 0 visitas
--                   na lista (não é queda: é campo ausente). `visitas_sem_pais` mostra quantas ficaram sem o campo.
--   contas        = profiles criados no dia com signup_country na lista (cópia da lista abaixo).
--   filme_72h     = dessas contas, quantas têm vídeo `completed` criado em até 72 h do cadastro. Os 3 últimos dias ainda
--                   não fecharam a janela de 72 h (número parcial).
--   pagos         = dessas contas, quantas têm profiles.has_paid OU um evento payment_success com o mesmo user_id (qualquer data).
--
-- A LISTA abaixo é CÓPIA de PAISES_FILME_GRATIS (lib/freeFilmPolicy.ts) em 03/12/2026. Ela só é usada para as CONTAS
-- (signup_country); as visitas usam o booleano country_free_film gravado pelo servidor. Se a lista mudar no código, mudar aqui.
--
-- ORIGEM (consulta B): visita = metadata.source → referrer_host → utm_source; sem nada = direto.
--   chatgpt      = chatgpt.com / chatgpt / openai (atestado)
--   ia_estimada  = 'ai_assistant_likely' (ESTIMATIVA: pouso sem referrer nem utm em página de conteúdo; provável ChatGPT)
--   google, bing = o host/utm contém google / bing
--   direto       = sem pista;  outros = o resto
-- Conta = origem da PRIMEIRA sessão de pouso que tem um evento da conta (mesmo session_id, de 2 dias antes a 1 h depois do
-- cadastro); sem sessão ligada, cai no signup_utm_source / signup_referrer do perfil; sem nada, direto.

-- ═══ (A) por dia ═════════════════════════════════════════════════════════════════════════════════════════════════════
with params as (
  select
    array['US','CA','GB','IE','AU','NZ',
          'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IT','LV','LT','LU','MT','NL',
          'PL','PT','RO','SK','SI','ES','SE',
          'NO','IS','LI','CH',
          'JP','KR','SG','HK','TW',
          'AE','SA','QA','KW','BH','OM','IL',
          'BR','AR','ZA','TR','MX','MY','PR']::text[] as lista,
    now() - interval '30 days' as desde
),
visitas as (
  select (e.created_at at time zone 'America/Sao_Paulo')::date as dia,
         count(*) filter (where e.metadata->>'country_free_film' = 'true') as visitas_lista,
         count(*) filter (where e.metadata->>'country_free_film' = 'false') as visitas_fora,
         count(*) filter (where e.metadata->>'country' is null) as visitas_sem_pais
  from events e, params
  where e.name = 'landing_session_started'
    and e.created_at >= params.desde
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
  group by 1
),
contas as (
  select p.id, p.created_at, (p.created_at at time zone 'America/Sao_Paulo')::date as dia,
         exists (select 1 from videos v where v.user_id = p.id and v.status = 'completed'
                   and v.created_at < p.created_at + interval '72 hours') as filme_72h,
         (coalesce(p.has_paid, false)
           or exists (select 1 from events x where x.name = 'payment_success' and x.user_id = p.id)) as pago
  from profiles p, params
  where p.created_at >= params.desde
    and upper(trim(p.signup_country)) = any (params.lista)
),
contas_dia as (
  select dia, count(*) as contas_lista, count(*) filter (where filme_72h) as filme_72h, count(*) filter (where pago) as pagos
  from contas group by 1
)
select coalesce(v.dia, c.dia) as dia,
       coalesce(v.visitas_lista, 0) as visitas_lista,
       coalesce(v.visitas_fora, 0) as visitas_fora,
       coalesce(v.visitas_sem_pais, 0) as visitas_sem_pais,
       coalesce(c.contas_lista, 0) as contas_lista,
       coalesce(c.filme_72h, 0) as filme_72h,
       coalesce(c.pagos, 0) as pagos,
       round(100.0 * coalesce(c.contas_lista, 0) / nullif(v.visitas_lista, 0), 1) as pct_visita_conta
from visitas v
full join contas_dia c on c.dia = v.dia
order by 1 desc;

-- ═══ (B) por dia e origem ═══════════════════════════════════════════════════════════════════════════════════════════
with params as (
  select
    array['US','CA','GB','IE','AU','NZ',
          'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IT','LV','LT','LU','MT','NL',
          'PL','PT','RO','SK','SI','ES','SE',
          'NO','IS','LI','CH',
          'JP','KR','SG','HK','TW',
          'AE','SA','QA','KW','BH','OM','IL',
          'BR','AR','ZA','TR','MX','MY','PR']::text[] as lista,
    now() - interval '30 days' as desde
),
pousos as (
  select e.session_id, e.created_at, e.metadata,
         lower(nullif(trim(coalesce(e.metadata->>'source', e.metadata->>'referrer_host', e.metadata->>'utm_source')), '')) as s
  from events e, params
  where e.name = 'landing_session_started'
    and e.created_at >= params.desde - interval '2 days'
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
),
pousos_origem as (
  select *,
         case
           when s is null then 'direto'
           when s = 'ai_assistant_likely' then 'ia_estimada'
           when s ~ '(chatgpt|openai)' then 'chatgpt'
           when s ~ 'google' then 'google'
           when s ~ 'bing' then 'bing'
           else 'outros'
         end as origem
  from pousos
),
visitas as (
  select (created_at at time zone 'America/Sao_Paulo')::date as dia, origem, count(*) as visitas_lista
  from pousos_origem, params
  where created_at >= params.desde and metadata->>'country_free_film' = 'true'
  group by 1, 2
),
contas as (
  select p.id, p.created_at, (p.created_at at time zone 'America/Sao_Paulo')::date as dia,
         lower(nullif(trim(coalesce(p.signup_utm_source, p.signup_referrer)), '')) as s_perfil,
         exists (select 1 from videos v where v.user_id = p.id and v.status = 'completed'
                   and v.created_at < p.created_at + interval '72 hours') as filme_72h,
         (coalesce(p.has_paid, false)
           or exists (select 1 from events x where x.name = 'payment_success' and x.user_id = p.id)) as pago
  from profiles p, params
  where p.created_at >= params.desde
    and upper(trim(p.signup_country)) = any (params.lista)
),
origem_conta as (
  select distinct on (c.id) c.id, po.origem
  from contas c
  join events u on u.user_id = c.id and u.session_id is not null
             and u.created_at between c.created_at - interval '2 days' and c.created_at + interval '1 hour'
  join pousos_origem po on po.session_id = u.session_id
  order by c.id, po.created_at asc
),
contas_origem as (
  select c.dia,
         coalesce(oc.origem,
           case
             when c.s_perfil is null then 'direto'
             when c.s_perfil ~ '(chatgpt|openai)' then 'chatgpt'
             when c.s_perfil ~ 'google' then 'google'
             when c.s_perfil ~ 'bing' then 'bing'
             else 'outros'
           end) as origem,
         c.filme_72h, c.pago
  from contas c left join origem_conta oc on oc.id = c.id
),
contas_dia as (
  select dia, origem, count(*) as contas_lista, count(*) filter (where filme_72h) as filme_72h, count(*) filter (where pago) as pagos
  from contas_origem group by 1, 2
)
select coalesce(v.dia, c.dia) as dia,
       coalesce(v.origem, c.origem) as origem,
       coalesce(v.visitas_lista, 0) as visitas_lista,
       coalesce(c.contas_lista, 0) as contas_lista,
       coalesce(c.filme_72h, 0) as filme_72h,
       coalesce(c.pagos, 0) as pagos
from visitas v
full join contas_dia c on c.dia = v.dia and c.origem = v.origem
order by 1 desc, 2;
