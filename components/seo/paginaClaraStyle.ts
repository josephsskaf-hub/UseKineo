import { KINEO_LANDING_THEME_CSS } from '@/app/kineoLandingTheme'
import { isSiteNovoPublicSeoActive } from '@/lib/siteNovoSeo'
import { SEO_LUZ_STYLE_CSS } from '@/components/siteNovo/seoLuzStyle'
import { CENA_STYLE_CSS } from '@/components/seo/cenaStyle'
import { PAGINA_CLARA_CSS } from '@/lib/seo/paginasIaClaras2110'

/** O tema claro da home (para a faixa dos cards) + a camada desta entrega, sem os comentários (como a home faz). */
const CSS = KINEO_LANDING_THEME_CSS.replace(/\/\*[\s\S]*?\*\//g, '') + '\n' + PAGINA_CLARA_CSS

export const paginaClaraStyle = isSiteNovoPublicSeoActive() ? CSS + '\n' + SEO_LUZ_STYLE_CSS + CENA_STYLE_CSS : CSS
