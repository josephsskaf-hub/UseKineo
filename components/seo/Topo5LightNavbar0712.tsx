// KINEO-TOPO-5-ZERO-CONTAS-0712 — topo leve (.kpn) para /can-you-monetize-ai-videos (compatível com o harness offline sem react-dom)
// e wrapper do PaginaClaraTopo para as demais páginas do lote.
import Link from 'next/link'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { KINEO_LANDING_THEME_CSS } from '@/app/kineoLandingTheme'
import { publicCreateCtaHref } from '@/lib/create/entry'
import { CARD_ENTRY_COPY } from '@/lib/entryPolicy'
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL, MADE_WITH_KINEO_NAV_ITEM } from '@/lib/homeGaleria'
import { PAGINA_CLARA_CSS } from '@/lib/seo/paginasIaClaras2110'
import {
  MENU_CARTOON_LABEL,
  MENU_CARTOON_NAV_ITEM,
  MENU_CONNECTOR_HREF,
  MENU_CONNECTOR_LABEL,
  MENU_CONNECTOR_NAV_ITEM,
} from '@/lib/ui/homeRemodela2010'
import { TOPO_5_ZERO_SPECS, type Topo5ZeroKey } from '@/lib/seo/topo5ZeroContas0712'
import { isSiteNovoPublicSeoActive } from '@/lib/siteNovoSeo'
import { SEO_LUZ_STYLE_CSS } from '@/components/siteNovo/seoLuzStyle'

const LIGHT_NAV_CSS = KINEO_LANDING_THEME_CSS.replace(/\/\*[\s\S]*?\*\//g, '') + '\n' + PAGINA_CLARA_CSS

export function Topo5LightNavbar({ pageKey }: { pageKey: Topo5ZeroKey }) {
  const spec = TOPO_5_ZERO_SPECS[pageKey]
  const href = spec.navActionHref || publicCreateCtaHref('/signup?utm_source=nav')
  const label = spec.navActionLabel || CARD_ENTRY_COPY.ctaShort
  const seoLuz = isSiteNovoPublicSeoActive()
  return (
    <header className="kpn" data-pagina-clara="topo">
      <style dangerouslySetInnerHTML={{ __html: seoLuz ? LIGHT_NAV_CSS + '\n' + SEO_LUZ_STYLE_CSS : LIGHT_NAV_CSS }} />
      <nav aria-label="Main" className="kpn-in">
        <Link href="/" className="kpn-logo">
          <KineoBrandIcon className="mk" size={30} />
          Kineo
        </Link>
        <div className="kpn-links" data-nav-surface="top" data-nav-area="public">
          <Link href={publicCreateCtaHref('/studio')} className="kpn-primary" data-nav-item="video">Make a film</Link>
          <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>
          <Link href={publicCreateCtaHref('/kids-cartoon', 'cartoon')} data-nav-item={MENU_CARTOON_NAV_ITEM}>{MENU_CARTOON_LABEL}</Link>
          <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>
          <Link href="/pricing" data-nav-item="pricing">Pricing</Link>
        </div>
        <div className="kpn-right">
          <Link className="kpn-login" href="/login" data-nav-item="login">Log in</Link>
          <Link className="kpn-cta" href={href}>{label}</Link>
          <div className="kpn-toggle">
            <input type="checkbox" id="kpn-toggle" aria-label="Menu" aria-controls="kpn-menu" />
            <span className="kpn-bars" aria-hidden="true"><i /><i /><i /></span>
            <label htmlFor="kpn-toggle" id="kpn-menu" className="kpn-menu" data-nav-surface="mobile" data-nav-area="public">
              <Link href={publicCreateCtaHref('/studio')} data-nav-item="video">Make a film</Link>
              <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>
              <Link href={publicCreateCtaHref('/kids-cartoon', 'cartoon')} data-nav-item={MENU_CARTOON_NAV_ITEM}>{MENU_CARTOON_LABEL}</Link>
              <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>
              <Link href="/pricing" data-nav-item="pricing">Pricing</Link>
              <Link href="/login" data-nav-item="login">Log in</Link>
            </label>
          </div>
        </div>
      </nav>
    </header>
  )
}
