import type { SupabaseClient } from '@supabase/supabase-js'
import { quemFez } from './quemFez0201'

const PRAZO = 8_000
const falha = () => new Error('Filmes sem leitura agora')

export async function lerQuemFez(db: SupabaseClient, agora = Date.now()) {
  const controle = new AbortController()
  let prazo: ReturnType<typeof setTimeout> | undefined
  const limite = new Promise<never>((_, rejeitar) => {
    prazo = setTimeout(() => { controle.abort(); rejeitar(falha()) }, PRAZO)
  })
  try {
    const consulta = db.rpc('admin_quem_fez_0201', { p_agora: new Date(agora).toISOString() })
      .retry(false).abortSignal(controle.signal)
    const { data, error } = await Promise.race([consulta, limite])
    if (error || !Array.isArray(data)) throw falha()
    return quemFez(data, agora)
  } catch {
    throw falha()
  } finally {
    clearTimeout(prazo)
    controle.abort()
  }
}
