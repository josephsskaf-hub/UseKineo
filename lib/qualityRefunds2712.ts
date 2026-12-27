// Corte e pausa independentes no banco. Mudar esta chave sozinha nunca devolve créditos.
export const QUALITY_REFUNDS_2712: boolean = true

/** Sem confirmação explícita da chave do banco e do corte, ficar em silêncio.
 * A RPC volta a conferir os dois sob trava, usando a hora do próprio banco. */
export function qualityWindowOpen2712(state: { paused?: unknown; enabled_at?: unknown } | null | undefined): boolean {
  return state?.paused === false && typeof state.enabled_at === 'string'
    && Date.parse(state.enabled_at) < Date.now()
}
