'use client'

import { articleFilmHref } from '@/lib/growth/articleFilmHref'

import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import { KineoBrandIcon } from '@/components/KineoBolt'
import NavCreditsBadge from '@/components/NavCreditsBadge'
import CaixaDePresente0511 from '@/components/CaixaDePresente0511'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import RotuloZero from '@/components/homeZero/Rotulo'
import { createEntryForContentHref, createEntryHref, publicCreateCtaHref } from '@/lib/create/entry'
import { CAMINHO_DA_COMPRA_0312 } from '@/lib/growth/purchasePath0312'
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL, MADE_WITH_KINEO_NAV_ITEM } from '@/lib/homeGaleria'
import { MENU_CARTOON_HREF, MENU_CARTOON_NAV_ITEM, MENU_CONNECTOR_HREF, MENU_CONNECTOR_LABEL, MENU_CONNECTOR_NAV_ITEM } from '@/lib/ui/homeRemodela2010'
import { NOMES_DE_PRODUTO } from '@/lib/ui/nomesDeProduto'
import { ACCOUNT_MENU_RELEASE } from '@/lib/ui/unifiedAccountMenu'
import './topoZero.css'
import './homeZero.css'

/** A barra do topo da home (app/KineoLanding.tsx) para as outras páginas do site: mesmos itens, mesma ordem, mesma conta e mesmos créditos.
 *  Precisa estar dentro de `<main className="klp edition-home vit">` com um `.hz` ao lado. O Create fica sempre à vista: aqui não há outro igual na tela. */
export default function TopoZero({ signedIn, atual, cadastro, cadastroCelular = cadastro, acao, filmCampaign }: { filmCampaign?: string; signedIn: boolean; /** Endereço da página, para o leitor de tela saber onde está. */ atual?: string; /** Cadastro do visitante, com a origem desta página. */ cadastro: string; /** O mesmo cadastro com a origem do menu do celular, quando a página mede os dois. */ cadastroCelular?: string; /** No lugar do Create: leva à caixa de ideia da própria página. */ acao?: { href: string; label: string } }) {
  const film = (href: string) => articleFilmHref(href, filmCampaign)
  const criar = film(signedIn ? createEntryHref('film', '/studio', true) : publicCreateCtaHref(cadastro))
  const criarCelular = signedIn ? criar : film(publicCreateCtaHref(cadastroCelular))
  const criarCadastra = criar.startsWith('/signup?') ? 'signup' : undefined
  const compra = !signedIn && CAMINHO_DA_COMPRA_0312 === 'on'
  const aqui = (href: string) => (href === atual ? 'page' as const : undefined)
  const desenho = createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', signedIn)
  return <nav aria-label="Main" data-criar=""><div className="wrap nav-in">
    <Link href="/" className="logo"><KineoBrandIcon className="mk" size={30} />Kineo</Link>
    <div className="nav-links" data-nav-surface="top" data-nav-area="public">
      <Link href={film(createEntryHref('film', '/studio?intent_campaign=nav_door', signedIn))} data-nav-item="video" className="nav-primary"><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></Link>
      <Link href={desenho} data-nav-item={MENU_CARTOON_NAV_ITEM}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>
      {signedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}
      <Link href="/originals" prefetch={false}>Originals</Link>
      <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM} aria-current={aqui(MADE_WITH_KINEO_HREF)}>{MADE_WITH_KINEO_LABEL}</Link>
      <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM} className="nav-connector">{MENU_CONNECTOR_LABEL}</Link>
      <Link href="/pricing" data-nav-item="pricing"><UiLabel>Pricing</UiLabel></Link>
    </div>
    <div className="nav-right">
      {acao
        ? <Link className="btn btn-w" href={acao.href}><UiLabel>{acao.label}</UiLabel></Link>
        : <Link className={signedIn ? 'btn btn-w nav-dashboard' : 'btn btn-w'} href={criar} data-purchase-start={compra || undefined} data-auth-modal={criarCadastra}><RotuloZero>Create</RotuloZero></Link>}
      {compra && <Link href="/pricing" className="home-plans-mobile"><UiLabel>Pricing</UiLabel></Link>}
      {!signedIn && <SiteSettingsMenu signedIn={false} />}
      {(!signedIn || ACCOUNT_MENU_RELEASE !== 'public') && <CaixaDePresente0511 visitante={!signedIn} />}
      {signedIn
        ? <><div className="nav-cta"><NavCreditsBadge opensAccount /></div><SiteSettingsMenu signedIn /></>
        : <Link className="nav-login" href="/login" data-nav-item="login" data-auth-modal="login"><UiLabel>Log in</UiLabel></Link>}
      <div className="nav-toggle-wrap">
        <input type="checkbox" id="nav-toggle" className="nav-toggle-input" aria-label="Menu" aria-controls="mobile-nav-menu" />
        <span className="nav-toggle-btn" aria-hidden="true"><span className="bar" /><span className="bar" /><span className="bar" /></span>
        <label htmlFor="nav-toggle" id="mobile-nav-menu" className="nav-mobile-menu" data-nav-surface="mobile" data-nav-area="public">
          <Link href={film(createEntryHref('film', '/studio', signedIn))} data-nav-item="video"><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></Link>
          <Link href={desenho} data-nav-item={MENU_CARTOON_NAV_ITEM}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>
          {signedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}
          <Link href="/originals" prefetch={false}>Originals</Link>
          <Link href={MADE_WITH_KINEO_HREF} data-nav-item={MADE_WITH_KINEO_NAV_ITEM} aria-current={aqui(MADE_WITH_KINEO_HREF)}>{MADE_WITH_KINEO_LABEL}</Link>
          <Link href={MENU_CONNECTOR_HREF} data-nav-item={MENU_CONNECTOR_NAV_ITEM}>{MENU_CONNECTOR_LABEL}</Link>
          <Link href="/pricing" data-nav-item="pricing"><UiLabel>Pricing</UiLabel></Link>
          {signedIn
            ? <Link className="btn btn-w" href={film(createEntryHref('film', '/studio', true))}><RotuloZero>Create</RotuloZero></Link>
            : <><Link href="/login" data-nav-item="login" data-auth-modal="login"><UiLabel>Log in</UiLabel></Link>
              {acao
                ? <Link className="btn btn-w" href={acao.href}><UiLabel>{acao.label}</UiLabel></Link>
                : <Link className="btn btn-w" href={criarCelular} data-auth-modal={criarCadastra}><RotuloZero>Create</RotuloZero></Link>}</>}
        </label>
      </div>
    </div>
  </div></nav>
}
