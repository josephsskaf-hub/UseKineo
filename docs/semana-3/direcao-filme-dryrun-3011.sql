-- KINEO-FICHA-SO-ONDE-CITA-3011 · os 10 pedidos da auditoria 1 do Gemini (30/11), para o dry-run grátis. Só SELECT. Sem e-mail nem id de usuário na saída.
with g(n, pfx, d) as (values (1,'8080f7e8','2026-11-29'),(2,'f08cbcdf','2026-11-29'),(3,'50a39117','2026-11-29'),(4,'d02f83e9','2026-11-28'),(5,'07a146d4','2026-11-28'),
  (6,'cc5ad26a','2026-11-28'),(7,'4c1666be','2026-11-28'),(8,'da4bd182','2026-11-26'),(9,'007f5539','2026-11-27'),(10,'a9257c1f','2026-11-28'))
select g.n, left(e.session_id::text, 8) gen, e.metadata->'response'->>'prompt' roteiro, e.metadata->>'engine' engine, e.metadata->'response'->>'language' language
from g join events e on e.name = 'cinematic_submission_claim' and e.session_id::text like g.pfx || '%' and e.created_at > g.d::date
order by g.n;
