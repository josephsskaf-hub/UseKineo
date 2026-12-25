'use client'

import { useAccountActor } from '@/components/AccountActorContext'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { ADS_VISIVEL, RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: Recreate sai do menu de cima
import { UiLabel } from '@/components/InterfaceLanguage'
import { FOCUSED_PRODUCT_NAV_2511 } from '@/lib/ui/workspaceNavigation'
import NavUgcAdsLink from '@/components/NavUgcAdsLink'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import { createEntryForContentHref, createEntryHref, publicCreateCtaHref } from '@/lib/create/entry'
import { CARD_ENTRY_COPY } from '@/lib/entryPolicy'
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL, MADE_WITH_KINEO_NAV_ITEM } from '@/lib/homeGaleria'
import { PAGINA_CLARA_CSS } from '@/lib/seo/paginasIaClaras2110'
import { MENU_CARTOON_HREF, MENU_CARTOON_NAV_ITEM, MENU_CONNECTOR_HREF, MENU_CONNECTOR_LABEL, MENU_CONNECTOR_NAV_ITEM, RECREATE_MENU_HREF, RECREATE_MENU_LABEL, RECREATE_MENU_NAV_ITEM } from '@/lib/ui/homeRemodela2010'
import { NOMES_DE_PRODUTO } from '@/lib/ui/nomesDeProduto'
import { CAMINHO_DA_COMPRA_0312 } from '@/lib/growth/purchasePath0312'
import NavCreditsBadge from '@/components/NavCreditsBadge'
import Link from 'next/link'

// No celular, com Create, créditos e conta na barra, a marca fica só com o raio, como no menu da home. A tela de planos tem a regra dela.
const CELULAR_DA_CONTA_CSS = '@media(max-width:560px){.kpn[data-menu-da-conta] .kpn-logo{font-size:0!important;gap:0!important}}'

export default function PublicSiteHeader({ signedIn: informado, currentPath, signupHref, signupLabel, comoNaAbertura = false }: {
  /** Quem a página já sabe que entrou. Sem isto, o cabeçalho pergunta à conta aberta no navegador. */
  signedIn?: boolean
  currentPath?: string
  signupHref?: string
  signupLabel?: string
  /** O visitante também vê os itens do menu da página inicial (Originals e Create). Quem entrou vê sempre esse menu, com Library e os créditos ao lado da conta. */
  comoNaAbertura?: boolean
}) {
  // As páginas estáticas não sabem quem entrou. O servidor e o primeiro desenho são os do visitante, então para ele nada pisca;
  // quem tem conta aberta passa a ver o menu da conta assim que o navegador a reconhece.
  const conta = useAccountActor()
  const signedIn = informado ?? (typeof conta === 'string' ? true : undefined)
  const daCasa = comoNaAbertura || signedIn === true
  const filmHref = createEntryHref('film', '/studio', !!signedIn)
  const links = (<>
    <Link href={filmHref} data-nav-item="video"><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></Link>
    {!FOCUSED_PRODUCT_NAV_2511 && ADS_VISIVEL && <Link href={createEntryHref('ads', '/ads/new', !!signedIn)} data-nav-item="business"><UiLabel>{NOMES_DE_PRODUTO.product_ads.curto}</UiLabel></Link>}
    {!FOCUSED_PRODUCT_NAV_2511 && <NavUgcAdsLink data-nav-item="more:ugc" signedIn={signedIn} label={NOMES_DE_PRODUTO.ugc_ads.curto} />}
    <Link href={createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', !!signedIn)} data-nav-item={MENU_CARTOON_NAV_ITEM} aria-current={currentPath === MENU_CARTOON_HREF ? 'page' : undefined}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>
    {RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF} data-nav-item={RECREATE_MENU_NAV_ITEM} aria-current={currentPath === RECREATE_MENU_HREF ? 'page' : undefined}>{RECREATE_MENU_LABEL}</Link>}
    {signedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}
    {daCasa && <Link href="/originals" prefetch={false}>Originals</Link>}
    <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM} aria-current={currentPath === MADE_WITH_KINEO_HREF ? 'page' : undefined}>{MADE_WITH_KINEO_LABEL}</Link>
    <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>
    <Link href="/pricing" data-nav-item="pricing" aria-current={currentPath === '/pricing' ? 'page' : undefined}><UiLabel>Pricing</UiLabel></Link>
  </>)
  const login = signedIn ? null : <Link className="kpn-login" href="/login" data-nav-item="login"><UiLabel>Log in</UiLabel></Link>
  const action = (mobile: boolean) => <Link className="kpn-cta" data-purchase-start={CAMINHO_DA_COMPRA_0312 === "on" && currentPath === "/pricing" && !signedIn || undefined} href={signedIn ? filmHref : publicCreateCtaHref(signupHref ?? (mobile ? '/signup?utm_source=nav-mobile' : '/signup?utm_source=nav'))}>
    <UiLabel>{daCasa ? 'Create' : signupLabel ?? CARD_ENTRY_COPY.ctaShort}</UiLabel>
  </Link>
  return (
    <header className="kpn" data-public-site-header data-menu-da-conta={(signedIn && !comoNaAbertura) || undefined}>
      <style dangerouslySetInnerHTML={{ __html: signedIn && !comoNaAbertura ? PAGINA_CLARA_CSS + CELULAR_DA_CONTA_CSS : PAGINA_CLARA_CSS }} />
      <nav aria-label="Main" className="kpn-in">
        <Link href="/" className="kpn-logo"><KineoBrandIcon className="mk" size={30} />Kineo</Link>
        <div className="kpn-links" data-nav-surface="top" data-nav-area="public">{links}</div>
        <div className="kpn-right">
          {signedIn
            ? <>{action(false)}<NavCreditsBadge opensAccount /><SiteSettingsMenu signedIn={signedIn} /></>
            : <><SiteSettingsMenu signedIn={signedIn} />{login}{action(false)}</>}
          <div className="kpn-toggle">
            <input type="checkbox" id="kpn-toggle" aria-label="Menu" aria-controls="kpn-menu" />
            <span className="kpn-bars" aria-hidden="true"><i /><i /><i /></span>
            <label htmlFor="kpn-toggle" id="kpn-menu" className="kpn-menu" data-nav-surface="mobile" data-nav-area="public">
              {links}{login}{action(true)}
            </label>
          </div>
        </div>
      </nav>
    </header>
  )
}
