-- KINEO-PAINEL-LEITURA-2312 — NÃO APLICADO. Espera a aprovação do CEO Codex.
-- A ligação entre compra e visitante busca eventos por metadata->>'ip_hash' sem índice: lê todos os eventos
-- do período (161 mil linhas, cerca de 1 s com o banco livre) para achar poucos.
-- Rodar sozinho, fora de transação: CONCURRENTLY não trava a gravação de eventos.
create index concurrently if not exists events_ip_hash_created_idx
  on public.events ((metadata ->> 'ip_hash'), created_at desc);

-- Conferir depois (tem de dar true; se der false, apagar o índice e refazer):
-- select indisvalid from pg_index where indexrelid = 'public.events_ip_hash_created_idx'::regclass;
-- Desfazer:
-- drop index concurrently if exists public.events_ip_hash_created_idx;
