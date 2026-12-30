WITH janela AS (
  SELECT now() - interval '7 days' AS inicio,
         now() - interval '2 minutes' AS fim
), paginas AS (
  SELECT DISTINCT e.path
  FROM public.events e
  WHERE e.name = 'landing_session_started'
    AND e.created_at >= now() - interval '30 days'
    AND e.created_at < now()
    AND e.path IS NOT NULL
    AND e.metadata->>'is_bot' = 'false'
    AND coalesce(e.metadata->>'bot_family', 'nenhum') = 'nenhum'
    AND coalesce(e.metadata->>'site_novo_reason', '') <> 'internal'
), eventos AS (
  SELECT e.id, e.name, e.created_at, e.path, j.fim,
         nullif(e.metadata->>'ip_hash', '') AS h,
         e.metadata->>'source' AS origem,
         coalesce(e.metadata->>'site_novo_reason', '') = 'internal' AS interno
  FROM public.events e CROSS JOIN janela j
  WHERE e.created_at >= j.inicio
    AND e.created_at < j.fim + interval '2 minutes'
    AND e.name IN ('arrival_seen', 'landing_session_started')
    AND e.path IS NOT NULL
    AND coalesce(e.metadata->>'is_bot' = 'false', e.name = 'arrival_seen')
    AND coalesce(e.metadata->>'bot_family', 'nenhum') = 'nenhum'
), sequencia AS (
  SELECT *,
         lead(name) OVER w AS proximo,
         lead(created_at) OVER w AS quando,
         lead(interno) OVER w AS da_casa
  FROM eventos
  WINDOW w AS (PARTITION BY h, path ORDER BY created_at, name, id)
), pares AS (
  SELECT (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
         CASE WHEN p.path IS NULL THEN 'endereco sem pagina'
              ELSE coalesce(origem, '(clique sem rótulo)') END AS origem, h, da_casa,
         h IS NOT NULL AND proximo = 'landing_session_started'
           AND quando <= created_at + interval '2 minutes' AS casou
  FROM sequencia s LEFT JOIN paginas p ON p.path = s.path
  WHERE name = 'arrival_seen' AND created_at < fim
)
SELECT dia, origem,
       count(*) AS chegadas,
       count(DISTINCT h) AS hashes_distintos,
       count(*) FILTER (WHERE casou) AS visitas_pareadas,
       count(*) FILTER (WHERE h IS NULL) AS sem_hash,
       count(*) FILTER (WHERE h IS NOT NULL AND casou IS NOT TRUE) AS com_hash_sem_visita
FROM pares
WHERE (casou AND da_casa) IS NOT TRUE
GROUP BY dia, origem
ORDER BY dia, chegadas DESC, origem;
