-- KINEO-FICHA-SO-ONDE-CITA-3011 · prova dos 10 pedidos da auditoria 1 do Gemini (30/11): o ANTES (claim do dia) e o DEPOIS (evento do dry-run).
-- Só SELECT. Sem e-mail nem id de usuário na saída. Rodar depois dos 10 dry-runs (docs/semana-3/DIRECAO-DO-FILME-DRYRUN-3011.md).
with g(n, pfx, d) as (values (1,'8080f7e8','2026-11-29'),(2,'f08cbcdf','2026-11-29'),(3,'50a39117','2026-11-29'),(4,'d02f83e9','2026-11-28'),(5,'07a146d4','2026-11-28'),
  (6,'cc5ad26a','2026-11-28'),(7,'4c1666be','2026-11-28'),(8,'da4bd182','2026-11-26'),(9,'007f5539','2026-11-27'),(10,'a9257c1f','2026-11-28')),
antes as (
  select g.n, left(e.session_id::text, 8) gen, e.metadata->'response'->>'prompt' roteiro, e.metadata->'response'->'scene_prompts' cenas_antes,
    (select string_agg(x->>'prompt', E'\n---\n') from jsonb_array_elements(coalesce(e.metadata->'response'->'scene_fal_inputs'->0->'multi_prompt', '[]'::jsonb)) x) planos_k4_antes,
    e.metadata->'response'->'scene_fal_inputs'->0->>'prompt' pedido_unico_antes
  from g join events e on e.name = 'cinematic_submission_claim' and e.session_id::text like g.pfx || '%' and e.created_at > g.d::date),
depois as (
  select distinct on (left(e.metadata->>'roteiro_inicio', 120)) left(e.metadata->>'roteiro_inicio', 120) inicio, e.created_at, e.metadata->'sem_ficha' sem_ficha,
    e.metadata->'nao_humanos' nao_humanos, e.metadata->'ser_personificado' ser_personificado, e.metadata->>'sem_protagonista' sem_protagonista, e.metadata->'cegos' cegos,
    e.metadata->'depois' cenas_depois
  from events e where e.name = 'ficha_so_onde_cita_3011' and (e.metadata->>'dry_run')::boolean is true and e.created_at > now() - interval '2 days'
  order by left(e.metadata->>'roteiro_inicio', 120), e.created_at desc)
select a.n, a.gen, d.created_at dry_run_em, d.sem_ficha, d.nao_humanos, d.ser_personificado, d.sem_protagonista, d.cegos,
  a.cenas_antes, d.cenas_depois, a.planos_k4_antes, a.pedido_unico_antes
from antes a left join depois d on d.inicio = left(a.roteiro, 120)
order by a.n;
-- Sem linha em "depois" = o passe não rodou naquele pedido (sem elenco: 01, 04, 07 e 09 não têm personagem, e o evento só nasce quando há elenco).
