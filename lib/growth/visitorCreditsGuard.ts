// KINEO-FLUXO-10X-0912-5 — guarda única para eliminar 401 de /api/credits em páginas de visitante deslogado.
// Evidência (docs/semana-3/AUDITORIA-SITE-0912.md:134): páginas públicas e telas abertas a visitante
// (`/pricing`, `/studio`, `/create/film`, `/clips`, `/animate`, `/affiliate`, `/ai-shorts-for-agencies`, `/`)
// chamavam GET /api/credits sem cookie de sessão, gerando 401 no console e tráfego morto no servidor.
// Reaproveita `temCookieDeSessao` (lib/growth/visitanteEscreveAntes.ts, já validado no middleware e no StudioSimples).
import { temCookieDeSessao } from './visitanteEscreveAntes'

/**
 * Decide se o navegador deve consultar `GET /api/credits`.
 * - `signedIn === false` (prova explícita do servidor ou contexto de conta) → `false`.
 * - `cookie` explícito (testes) ou `document.cookie` no navegador → `true` apenas se existir cookie de sessão Supabase (`sb-*-auth-token`, excluindo `code-verifier`).
 * - Sem `document` (SSR / teste sem DOM) e sem `signedIn === false` → `true` (preserva harnesses offline).
 */
export function shouldFetchCreditsForBrowser(
  options: { signedIn?: boolean | null; cookie?: string | null } = {},
): boolean {
  if (options.signedIn === false) return false
  if (typeof options.cookie === 'string') return temCookieDeSessao(options.cookie)
  if (typeof document === 'undefined') return true
  return temCookieDeSessao(document.cookie)
}
