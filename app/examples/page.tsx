
import { RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: Recreate sai do menu de cima
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import { KineoBrandIcon } from '@/components/KineoBolt'
import type { Metadata } from 'next'
import Link from 'next/link'
import ExamplesGallery from './ExamplesGallery'
import BusinessAdExamples from './BusinessAdExamples'
import { examplesSprintVideo } from '@/lib/growth/examplesSprintIntent'
import styles from './ExamplesGallery.module.css'
import { MENU_CELULAR_VITRINE_CSS } from '@/lib/ui/menuCelularVitrine' // KINEO-MENU-CELULAR-VITRINE-1111
import { EXAMPLES_SELECTION_SEP24 } from '@/lib/ui/examplesSelectionSep24'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer, CARD_ENTRY_COPY } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
// KINEO-EXAMPLES-LOGADO-2026-08-24 — o fundador abriu /examples LOGADO e viu
// "Start free": a página tratava assinante como estranho. O header agora
// pergunta ao servidor quem está olhando.
import { createClient } from '@/lib/supabase/server'
import ExamplesBusinessProofBridge from './ExamplesBusinessProofBridge'
import { UiLabel } from '@/components/InterfaceLanguage'
import { ADS_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-ADS-3011 — dono 30/11 15:30: Product ads e UGC Ads saem do menu de cima
import NavUgcAdsLink from '@/components/NavUgcAdsLink' // KINEO-MENU-UGC-2010 — o item "AI UGC Ads" do menu do topo (par da home)
import { createEntryForContentHref, createEntryHref } from '@/lib/create/entry' // KINEO-ENTRADAS-CARTOES-1011 [fundador 10/11: "todos os menus da parte de cima do site estão indo ainda para os links antigos"] — logado: as abas da tela nova; visitante: o de hoje
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL, MADE_WITH_KINEO_NAV_ITEM } from '@/lib/homeGaleria' // KINEO-GALERIA-HOME-2710
import { RECREATE_MENU_HREF, RECREATE_MENU_LABEL, RECREATE_MENU_NAV_ITEM, MENU_CARTOON_HREF, MENU_CARTOON_LABEL, MENU_CARTOON_NAV_ITEM, MENU_CONNECTOR_HREF, MENU_CONNECTOR_LABEL, MENU_CONNECTOR_NAV_ITEM } from '@/lib/ui/homeRemodela2010' // KINEO-HOME-REMODELA-2010

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const metadata: Metadata = {
  title: 'Real AI Shorts Examples | Kineo',
  description:
    'Watch honest previews cut from real faceless Shorts created with Kineo, then remix the exact format with your own topic.',
  alternates: { canonical: 'https://www.usekineo.com/examples' },
  openGraph: {
    title: 'Real AI Shorts Examples | Kineo',
    description: 'Watch real Kineo output previews and start from the same production format.',
    url: 'https://www.usekineo.com/examples',
    images: [{ url: '/videos/example-turkmenistan.jpg', width: 360, height: 640 }],
  },
}

// Auth stays per-request; the public gallery is an explicit founder selection.
export const dynamic = 'force-dynamic'

export default async function ExamplesPage() {
  // KINEO-EXAMPLES-LOGADO-2026-08-24 — logado vê "Open Studio" (a porta do
  // produto), visitante vê "Start free" (a porta do funil). Mostrar signup a
  // um assinante é pedir para ele criar a conta que já paga.
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isLoggedIn = Boolean(user)
  return (
    <main className={styles.page}>
      <style dangerouslySetInnerHTML={{ __html: MENU_CELULAR_VITRINE_CSS }} />{/* KINEO-MENU-CELULAR-VITRINE-1111 — menu do topo numa linha só no celular */}
      <header className={styles.pageHeader}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}><KineoBrandIcon size={26} />Kineo</Link>
          <nav className={styles.nav} aria-label="Main navigation" data-nav-surface="top" data-nav-area="public">
            {/* KINEO-DUAS-PORTAS-2026-10-13 — par do topo da home: as 2 portas primeiro (filme narrado · anúncio de produto);
                Imagem segue à vista (fundador: "pode deixar Imagem no topo"); o resto mora no "More tools" da home. */}
            <Link href={createEntryHref('film', '/studio', isLoggedIn)} className={styles.navPrimary} data-nav-item="video"><UiLabel>Make a film</UiLabel></Link>
            {ADS_VISIVEL && <Link href={createEntryHref('ads', '/ads/new', isLoggedIn)} className={styles.navPrimary} data-nav-item="business"><UiLabel>Product ads</UiLabel></Link>}{/* KINEO-ESCONDE-ADS-3011 */}
            <NavUgcAdsLink data-nav-item="more:ugc" signedIn={isLoggedIn} />{/* KINEO-MENU-UGC-2010 — par do topo da home: logo depois de "Product ads" */}
            <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM}>{MADE_WITH_KINEO_LABEL}</Link>{/* KINEO-GALERIA-HOME-2710 — par do topo da home */}
            <Link href={createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', isLoggedIn)} data-nav-item={MENU_CARTOON_NAV_ITEM}><UiLabel>{MENU_CARTOON_LABEL}</UiLabel></Link>{/* KINEO-HOME-REMODELA-2010 — par do topo da home: os 4 principais + o conector; Images sai do topo (segue no rodapé) */}
            {RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF} data-nav-item={RECREATE_MENU_NAV_ITEM}>{RECREATE_MENU_LABEL}</Link>}
            <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>{/* KINEO-HOME-REMODELA-2010 */}
            <Link href="/pricing" data-nav-item="pricing"><UiLabel>Pricing</UiLabel></Link>
          </nav>
          <div className={styles.headerTools}>
            <SiteSettingsMenu />
            {isLoggedIn ? (
              <Link
                href={createEntryHref('film', '/studio', isLoggedIn)}
                className={styles.navCta}
              >
                <UiLabel>Open Studio</UiLabel>
              </Link>
            ) : (
              <OrganicCtaLink
                href="/signup?utm_source=examples&utm_medium=proof&utm_campaign=push31"
                source="examples_index"
                placement="header"
                className={styles.navCta}
              >
                <UiLabel>{CARD_ENTRY_COPY.ctaShort}</UiLabel>
              </OrganicCtaLink>
            )}
          </div>
        </div>
      </header>

      <section className={styles.content}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}><UiLabel>Real product proof</UiLabel></p>
            <h1><UiLabel>Watch what Kineo actually makes.</UiLabel></h1>
            <p><UiLabel>Explore selected previews from films made with Kineo. Find a style, watch it, and start with your own idea.</UiLabel></p>
          </div>
        </div>
        {/* Only explicitly approved, founder-owned public assets enter this collection. */}
        <ExamplesGallery videos={EXAMPLES_SELECTION_SEP24.map(examplesSprintVideo)} separateFeatured previewActionLabel="Make one like this" />
        <BusinessAdExamples />
        {/* KINEO-VITRINE-FILMES-2610 — owner-consented films, distinct from house examples. */}
        <p style={{ margin: '24px 0', lineHeight: 1.6 }}><Link href="/made-with-kineo" style={{ color: '#2997ff' }}>Made with Kineo — films shared by their creators ↗</Link></p>

        {/* KINEO-EXAMPLES-REVIEWS-2026-08-24 — pedido do fundador: "coloca
            todos os reviews que temos". Todos = UM (Rick, autorização escrita
            de 19 e 24/08) — e é exatamente por isso que ele entra inteiro e
            com nome, em vez de virar uma parede de estrelas anônimas: quem
            acabou de VER os renders acima lê uma voz real confirmando o que
            os olhos viram. Quando houver 3+, virar strip — não antes (mesma
            regra da home, #304). */}
        <figure className={styles.review}>
          <blockquote>
            “Too many good ideas die in the mind. This is a product that gives them an escape
            route. Stay with it.”
          </blockquote>
          <figcaption>
            — Rick Crossley, subscriber ·{' '}
            <Link href="/reviews">
              <UiLabel>read our honest reviews page →</UiLabel>
            </Link>
          </figcaption>
        </figure>

        <div className={styles.createBand}>
          <div>
            <h2><UiLabel>Bring your own topic.</UiLabel></h2>
            <p><UiLabel>{ft(OFFER, 'Try up to three watermarked Fast videos every 24 hours. No card required.', OFFER.copy.headline)}</UiLabel></p>
          </div>
          {/* Open the public editor directly; auth is requested when needed. */}
          <OrganicCtaLink
            href={createEntryHref('film', '/studio?utm_source=examples&utm_medium=proof&utm_campaign=push31', isLoggedIn)}
            source="examples_index"
            placement="footer_band"
            className={styles.navCta}
          >
            <UiLabel>Open Studio →</UiLabel>
          </OrganicCtaLink>
        </div>

        <div className={styles.businessBridge}><ExamplesBusinessProofBridge /></div>
      </section>
    </main>
  )
}
