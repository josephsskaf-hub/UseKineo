import { FOOTER_PRESENTATION_CSS } from '@/lib/ui/footerPresentation'
import { isSiteNovoPublicSeoActive } from '@/lib/siteNovoSeo'
import { SEO_LUZ_FOOTER_CSS } from '@/components/siteNovo/seoLuzStyle'

export const footerStyle = isSiteNovoPublicSeoActive() ? FOOTER_PRESENTATION_CSS + '\n' + SEO_LUZ_FOOTER_CSS : FOOTER_PRESENTATION_CSS
