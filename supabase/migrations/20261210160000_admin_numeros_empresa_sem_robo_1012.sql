-- KINEO-VISITA-REAL-1012 — "Números da empresa" (/admin) conta só gente.
-- Dono 10/12 ~12:00: "colocar, tanto no admin quanto nas mensagens, o número real de pessoas que entram no site, e não robôs".
-- Antes: `visitas` e `chatgpt` contavam toda sessão de pouso, sem olhar robô (o painel mostrou 899 visitas em 09/12;
-- sem robô foram ~150 sessões de ~70 pessoas).
-- Agora a sessão de pouso é robô (e sai das duas contas) quando:
--   1) metadata.is_bot = true (User-Agent de robô; CN/SG/HK sem origem desde 09/12; pouso frio no cadastro desde ed6a4444b);
--   2) pouso direto em /signup ou /login sem source, referrer_host e utm_source (KINEO-VISITA-REAL-1012, mesma regra de
--      lib/pousoFrioCadastro.ts, vale para as linhas antigas);
--   3) país CN, SG ou HK com origem ai_assistant_likely (KINEO-ROBOS-0912, vale para as linhas de antes de 09/12).
-- Só a CTE `ev` muda; o resto da função é a definição viva de 10/12, byte a byte.
CREATE OR REPLACE FUNCTION public.admin_numeros_empresa(p_exact_emails text[], p_like_patterns text[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
 SET statement_timeout TO '25s'
AS $function$
  with hoje as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  internos as (
    select p.id from profiles p
    where lower(p.email) = any (select lower(x) from unnest(p_exact_emails) x)
       or exists (select 1 from unnest(p_like_patterns) pat where lower(p.email) like lower(pat))
  ),
  dias as (select generate_series((select d from hoje) - 30, (select d from hoje), '1 day')::date as dia),
  ev_base as (
    select e.created_at, e.name, e.session_id, e.user_id, e.metadata,
      coalesce(e.name = 'landing_session_started' and (
        coalesce(e.metadata->>'is_bot', 'false') = 'true'
        or (regexp_replace(lower(split_part(split_part(coalesce(e.path, ''), '?', 1), '#', 1)), '/+$', '') in ('/signup', '/login')
            and nullif(trim(e.metadata->>'source'), '') is null
            and nullif(trim(e.metadata->>'referrer_host'), '') is null
            and nullif(trim(e.metadata->>'utm_source'), '') is null)
        or (e.metadata->>'country' in ('CN', 'SG', 'HK') and e.metadata->>'source' = 'ai_assistant_likely')
      ), false) as robo  -- binário: país ou origem ausente nunca vira NULL (VOLTA do GPT 10/12)
    from events e
    where e.created_at > now() - interval '32 days'
      and e.name in ('landing_session_started','video_downloaded','payment_success')
      and (e.user_id is null or e.user_id not in (select id from internos))
  ),
  ev as (
    select (e.created_at at time zone 'America/Sao_Paulo')::date as dia,
      count(distinct e.session_id) filter (where e.name = 'landing_session_started' and not e.robo) as visitas,
      count(distinct e.session_id) filter (where e.name = 'landing_session_started' and not e.robo and lower(coalesce(e.metadata->>'utm_source', e.metadata->>'source', '')) = 'chatgpt.com') as chatgpt,
      count(*) filter (where e.name = 'video_downloaded') as downloads,
      count(distinct e.user_id) filter (where e.name = 'payment_success') as pagaram
    from ev_base e
    group by 1
  ),
  cl as (
    select (e.created_at at time zone 'America/Sao_Paulo')::date as dia,
      count(distinct e.session_id) as claude
    from events e
    where e.created_at > now() - interval '32 days'
      and e.session_id is not null
      and (lower(coalesce(e.metadata->>'utm_source', e.metadata->>'source', '')) like 'claude%'
           or lower(coalesce(e.metadata->>'referrer', '')) like '%claude.ai%')
      and (e.user_id is null or e.user_id not in (select id from internos))
    group by 1
  ),
  gente as (
    select p.id, p.email, p.created_at, (p.created_at at time zone 'America/Sao_Paulo')::date as dia, p.trial_status, p.signup_country, p.signup_utm_source, p.has_paid, p.video_credits
    from profiles p
    where p.created_at > now() - interval '32 days' and p.email is not null and p.id not in (select id from internos)
  ),
  primeiro as (
    select distinct on (v.user_id) v.user_id, v.id, coalesce(v.final_video_url, v.video_url) as link, v.engine_used, v.quality_mode, v.created_at
    from videos v
    where v.status = 'completed' and v.user_id in (select id from gente)
    order by v.user_id, v.created_at
  ),
  baixou as (
    select distinct pr.user_id from primeiro pr
    join events e on e.user_id = pr.user_id
      and e.name in ('video_downloaded','video_download_clicked','done_download_top_clicked','premiere_download_clicked')
      and e.metadata::text ilike '%' || pr.id::text || '%'
  ),
  ca as (
    select g.dia, count(*) as cadastros,
      count(*) filter (where g.trial_status is distinct from 'region_paid_only') as pais_que_paga,
      count(pr.user_id) as com_filme, count(b.user_id) as baixou_primeiro
    from gente g left join primeiro pr on pr.user_id = g.id left join baixou b on b.user_id = g.id
    group by g.dia
  ),
  notas as (
    select (n.quando at time zone 'America/Sao_Paulo')::date as dia, n.nota
    from film_review_notes n where n.produto = 'filme' and n.quando > now() - interval '32 days'
  ),
  base as (
    select d.dia, (select d from hoje) - d.dia as atras,
      coalesce(ev.visitas, 0) visitas, coalesce(ev.chatgpt, 0) chatgpt, coalesce(cl.claude, 0) claude, coalesce(ca.cadastros, 0) cadastros, coalesce(ca.pais_que_paga, 0) pais_que_paga,
      coalesce(ca.com_filme, 0) com_filme, coalesce(ca.baixou_primeiro, 0) baixou_primeiro, coalesce(ev.downloads, 0) downloads, coalesce(ev.pagaram, 0) pagaram
    from dias d left join ev on ev.dia = d.dia left join ca on ca.dia = d.dia left join cl on cl.dia = d.dia
  ),
  faixas(ordem, chave, de, ate) as (values
    (1,'hoje',0,0),(2,'ontem',1,1),(3,'d7',7,7),(4,'d10',10,10),(5,'media7',1,7),(6,'media7antes',8,14),(7,'media30',1,30)),
  periodos as (
    select f.ordem, f.chave,
      round(avg(b.visitas)) visitas, round(avg(b.chatgpt)) chatgpt, round(avg(b.claude), 1) claude, round(avg(b.cadastros), 1) cadastros, round(avg(b.pais_que_paga), 1) pais_que_paga,
      round(100.0 * sum(b.com_filme) / nullif(sum(b.cadastros), 0)) pct_com_filme,
      round(100.0 * sum(b.baixou_primeiro) / nullif(sum(b.com_filme), 0)) pct_baixou_primeiro,
      round(avg(b.downloads), 1) downloads, sum(b.pagaram) pagantes,
      (select round(avg(n.nota), 1) from notas n where (select d from hoje) - n.dia between f.de and f.ate) nota,
      (select count(*) from notas n where (select d from hoje) - n.dia between f.de and f.ate) filmes_vistos
    from faixas f join base b on b.atras between f.de and f.ate
    group by f.ordem, f.chave, f.de, f.ate
  ),
  nota_dias as (
    select n.dia, count(*) filmes, round(avg(n.nota), 1) nota from notas n
    where n.dia > (select d from hoje) - 14 group by n.dia
  ),
  cadastros as (
    select g.* from gente g order by g.created_at desc limit 200
  )
  select jsonb_build_object(
    'periodos', coalesce((select jsonb_agg(to_jsonb(p) - 'ordem' order by p.ordem) from periodos p), '[]'::jsonb),
    'nota_dias', coalesce((select jsonb_agg(to_jsonb(n) order by n.dia) from nota_dias n), '[]'::jsonb),
    'cadastros', coalesce((select jsonb_agg(jsonb_build_object(
        'id', c.id, 'email', c.email, 'entrou', c.created_at, 'pais', c.signup_country, 'origem', c.signup_utm_source, 'creditos', c.video_credits,
        'pagou', c.has_paid, 'sem_gratis', c.trial_status = 'region_paid_only',
        'filme', pr.link, 'motor', coalesce(pr.engine_used, pr.quality_mode),
        'baixou', b.user_id is not null,
        'nota', (select n.nota from film_review_notes n where n.link = pr.link)
      ) order by c.created_at desc)
      from cadastros c left join primeiro pr on pr.user_id = c.id left join baixou b on b.user_id = c.id), '[]'::jsonb)
  );
$function$;
