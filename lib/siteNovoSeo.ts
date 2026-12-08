// KINEO-SITE-NOVO-0812 — Chave estática pura para "roupa" Luz de set nas páginas de entrada do ChatGPT/SEO.
// Seguro para rotas `force-static` e testes offline sem auth/cookies/headers: enquanto OFF, emite 0 bytes.
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { SITE_NOVO_SPLIT_MODE, type SiteNovoSplitMode } from '@/lib/siteNovoSplit0812'

export function isSiteNovoPublicSeoActive(
  flag: boolean = SITE_NOVO_SALVIA_0712,
  mode: SiteNovoSplitMode = SITE_NOVO_SPLIT_MODE,
): boolean {
  return flag === true || mode === 'all'
}
