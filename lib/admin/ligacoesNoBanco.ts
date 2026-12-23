import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * KINEO-PAINEL-LIGACOES-2312 — pede ao banco a conclusão em vez das linhas (migrations_pending/2026-12-23_admin_ligacoes_painel.sql).
 * Sem a função, ou com erro nela, devolve null e quem chama lê do jeito antigo: mais lento, mesmo número.
 */
export async function pedeAoBanco<T>(db: SupabaseClient, nome: string, args: Record<string, unknown>, serve: (data: unknown) => data is T): Promise<T | null> {
  if (typeof db.rpc !== 'function') return null
  const { data, error } = await db.rpc(nome, args)
  if (!error && serve(data)) return data
  console.warn('[admin_ligacoes] caminho antigo', { nome, code: error?.code ?? 'formato' })
  return null
}
