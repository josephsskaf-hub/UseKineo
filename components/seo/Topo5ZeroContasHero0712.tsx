// KINEO-TOPO-5-ZERO-CONTAS-0712 — bloco acima da dobra nativo da casa (claro + escuro) para as 5 páginas com 0% de cadastro.
// Reutiliza o mesmo padrão visual aprovado em Topo3PioresHero0712:
//   · selo do motor (.tp0712-engine) SEMPRE fora do <video> (nunca sobre a marca d'água usekineo.com/free);
//   · nome do motor derivado de houseFilms();
//   · preço derivado de STARTER_MO (lib/marketingPrice.ts) e "free" sempre com GRANT_COUNTRY_CLAUSE;
//   · atalho /pricing no topo + proteção 375px no cabeçalho + 0 texto citado apagado.
import type { ReactNode } from 'react'
import Link from 'next/link'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { Topo5LightNavbar } from '@/components/seo/Topo5LightNavbar0712'
import { TOPO_3_PIORES_CSS, TOPO_3_PIORES_MAIN_CLASS, TOPO_3_PIORES_WRAP_CLASS } from '@/components/seo/Topo3PioresHero0712'
import {
  TOPO_5_ZERO_SPECS,
  topo5CreateHref,
  topo5HouseFilm,
  topo5OfferLine,
  type Topo5ZeroKey,
} from '@/lib/seo/topo5ZeroContas0712'

export const TOPO_5_MAIN_CLASS = TOPO_3_PIORES_MAIN_CLASS
export const TOPO_5_WRAP_CLASS = TOPO_3_PIORES_WRAP_CLASS

const TOPO_5_EXTRA_CSS = [
  `.tp0712-card .tp0712-eyebrow{margin:0 0 6px;font-size:11.5px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;color:var(--kpl-accent,#0A5CFF)!important}`,
  `.tp0712-card .tp0712-title{margin:0 0 8px;font-size:clamp(1.18rem,2.4vw,1.45rem);font-weight:750;letter-spacing:-.02em;line-height:1.2;color:var(--kpl-text,#0E1116)!important}`,
  `.tp0712-card .tp0712-lead{margin:0 0 12px;font-size:.95rem;line-height:1.55;color:var(--kpl-body,#2A2F37)!important}`,
  `.tp0712-card .tp0712-offer-text{margin:0;font-size:.84rem;line-height:1.45;font-weight:600;color:var(--kpl-text,#0E1116)!important;flex:1 1 220px}`,
  `.tp0712-card .tp0712-engine{align-self:flex-start;display:inline-block;padding:2px 8px;border-radius:6px;background:var(--kpl-accent-soft,#E8EFFF);border:1px solid var(--kpl-accent-line,rgba(10,92,255,0.28));color:var(--kpl-accent,#0A5CFF)!important;font-size:11px;font-weight:750;letter-spacing:.04em;text-transform:uppercase}`,
  `.tp0712-card .tp0712-cap-title{margin:0;font-size:.82rem;font-weight:700;line-height:1.35;color:var(--kpl-text,#0E1116)!important}`,
  `.tp0712-card .tp0712-cap-idea{margin:0;font-size:.76rem;line-height:1.45;color:var(--kpl-muted,#5A5F67)!important}`,
  `.tp0712-card .tp0712-cap-note{margin:0;font-size:.72rem;line-height:1.4;color:var(--kpl-muted,#5A5F67)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap [data-google-creator-door]{background:var(--kpl-accent-soft,#E8EFFF)!important;border-color:var(--kpl-accent-line,rgba(10,92,255,0.28))!important}`,
  `.kpl-topo3-0712 .tp0712-wrap [data-google-creator-door] p{color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap [data-google-creator-door] a{background:var(--kpl-accent,#0A5CFF)!important;color:var(--kpl-on-accent,#FFFFFF)!important}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .tp0712-wrap [data-google-creator-door]{background:#111b25!important;border-color:#264f73!important}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .tp0712-wrap [data-google-creator-door] p{color:#d2d2d7!important}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .tp0712-wrap [data-google-creator-door] a{background:#2997ff!important;color:#071522!important}`,
  `.tp0712-btn-primary{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:11px 22px;border-radius:11px;background:var(--kpl-accent,#0A5CFF);color:var(--kpl-on-accent,#FFFFFF)!important;font-size:.96rem;font-weight:750;text-decoration:none;letter-spacing:-.01em}`,
  `.tp0712-btn-primary:hover{filter:brightness(1.06)}`,
  `.tp0712-cta-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}`,
  `.tp0712-cta-note{margin:10px 0 0;font-size:.82rem;line-height:1.5;color:var(--kpl-muted,#5A5F67)!important}`,
  `@media(max-width:420px){.kpn-in{gap:10px!important;padding-right:12px!important}.kpn-right>.kpn-cta{padding:4px 10px!important;font-size:12.5px!important;max-width:calc(100vw - 172px);white-space:normal!important;text-align:center;line-height:1.15;min-height:36px;height:auto!important}}`,
].join('')

const COMBINED_CSS = TOPO_3_PIORES_CSS + TOPO_5_EXTRA_CSS

export function Topo5Navbar({ pageKey }: { pageKey: Topo5ZeroKey }) {
  return <Topo5LightNavbar pageKey={pageKey} />
}

export default function Topo5ZeroContasHero0712({
  pageKey,
  children,
}: {
  pageKey: Topo5ZeroKey
  children?: ReactNode
}) {
  const spec = TOPO_5_ZERO_SPECS[pageKey]
  const film = topo5HouseFilm(pageKey)
  const offerLine = topo5OfferLine()
  const createHref = topo5CreateHref(pageKey)

  return (
    <section
      className="tp0712-card"
      aria-labelledby={`tp5-title-${pageKey}`}
      data-kineo="topo-5-zero-contas-0712"
      data-topo-page={pageKey}
    >
      <style data-topo-5-zero-contas-0712="" dangerouslySetInnerHTML={{ __html: COMBINED_CSS }} />
      <div className="tp0712-left">
        <p className="tp0712-eyebrow">{spec.cardEyebrow}</p>
        <h2 id={`tp5-title-${pageKey}`} className="tp0712-title">
          {spec.cardTitle}
        </h2>
        <p className="tp0712-lead">{spec.cardLead}</p>
        <div className="tp0712-offer-row">
          <p className="tp0712-offer-text">{offerLine}</p>
          <Link href="/pricing" className="tp0712-btn-sec" data-kineo="hero-pricing-shortcut">
            {spec.pricingLabel}
          </Link>
        </div>
        {children ? (
          <div className="tp0712-form-slot">{children}</div>
        ) : (
          <div>
            <div className="tp0712-cta-row">
              <OrganicCtaLink
                href={createHref}
                source={spec.campaign}
                placement="hero_topo5"
                className="tp0712-btn-primary"
              >
                {spec.ctaLabel}
              </OrganicCtaLink>
            </div>
            <p className="tp0712-cta-note">
              Opens Studio pre-filled with “{spec.defaultPrompt}” — replace it with your own idea or script.
            </p>
          </div>
        )}
      </div>
      {film ? (
        <figure className="tp0712-proof" data-kineo="topo-5-zero-film-0712">
          <div className="tp0712-vid">
            <video
              controls
              muted
              playsInline
              preload="metadata"
              src={film.previewPath}
              poster={film.posterPath}
              aria-label={film.title}
            />
          </div>
          <figcaption className="tp0712-meta">
            {film.engineName ? <span className="tp0712-engine">{film.engineName}</span> : null}
            <p className="tp0712-cap-title">Made with Kineo · {film.title}</p>
            <p className="tp0712-cap-idea">“{film.idea.length > 125 ? `${film.idea.slice(0, 122).trimEnd()}…` : film.idea}”</p>
            <p className="tp0712-cap-note">Real 9:16 house export. Shows output format, not views or earnings.</p>
          </figcaption>
        </figure>
      ) : null}
    </section>
  )
}

export function Topo5RpmNavbar() {
  return <Topo5Navbar pageKey="youtubeShortsRpmByNiche" />
}

export function Topo5RpmHero() {
  return <Topo5ZeroContasHero0712 pageKey="youtubeShortsRpmByNiche" />
}

export function Topo5SeedanceNavbar() {
  return <Topo5Navbar pageKey="seedanceVsVeoVsKling" />
}

export function Topo5SeedanceHero() {
  return <Topo5ZeroContasHero0712 pageKey="seedanceVsVeoVsKling" />
}

export function Topo5FreeShortsHero({ children }: { children: ReactNode }) {
  return <Topo5ZeroContasHero0712 pageKey="freeAiShortsGenerator">{children}</Topo5ZeroContasHero0712>
}

export function Topo5TiktokPayNavbar() {
  return <Topo5Navbar pageKey="howMuchDoesTiktokPay" />
}

export function Topo5TiktokPayHero({ children }: { children?: ReactNode }) {
  return <Topo5ZeroContasHero0712 pageKey="howMuchDoesTiktokPay">{children}</Topo5ZeroContasHero0712>
}

export function Topo5MonetizeNavbar() {
  return <Topo5Navbar pageKey="canYouMonetizeAiVideos" />
}

export function Topo5MonetizeHero() {
  return <Topo5ZeroContasHero0712 pageKey="canYouMonetizeAiVideos" />
}
