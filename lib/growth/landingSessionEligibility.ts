// KINEO-FLUXO-10X-0912-2 — limpa o denominador de `landing_session_started` (Item 4: Pouso → cadastro).
//
// Evidência de produção (docs/semana-3/AUDITORIA-SITE-0912.md:121-127, 09/12 02:25, 14 dias, país comprador):
//   /admin (57 sessões, todas BR), /library (11, BR) e /widget/embed (21, iframe de afiliados)
//   somavam ~89 de 565 sessões (~16%) no relatório de pouso "humano de país comprador", sem serem
//   visitantes novos de aquisição. Isso distorcia o denominador de Pouso → cadastro e quais páginas
//   pareciam trazer demanda.
//
// Módulo PURO (sem import, sem env, sem DOM): roda no cliente (`components/SourceCapture.tsx`) e no
// guardião `scripts/test-fluxo-10x-0912-2-pouso-limpo.mjs`.

/** Prefixos que NUNCA representam pouso de visitante novo (admin, iframe de afiliados, acervo logado). */
export const NON_LANDING_PATH_PREFIXES = ['/admin', '/widget/embed', '/library'] as const

/**
 * Esta rota deve emitir `landing_session_started`?
 * Checa fronteira exata de segmento (`/admin` e `/admin/*` são ignorados; `/admin-guide` continua válido).
 */
export function shouldRecordLandingSession(pathname: string | null | undefined): boolean {
  if (typeof pathname !== 'string') return true
  const clean = pathname.trim().split(/[?#]/)[0].toLowerCase().replace(/\/+$/, '') || '/'
  for (const prefix of NON_LANDING_PATH_PREFIXES) {
    if (clean === prefix || clean.startsWith(`${prefix}/`)) return false
  }
  return true
}
