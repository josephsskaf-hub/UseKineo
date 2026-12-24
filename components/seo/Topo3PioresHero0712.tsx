// KINEO-TOPO-3-PIORES-0712 — bloco acima da dobra nativo da casa (claro + escuro) para as 3 piores páginas da Q1.
// Componente de servidor: 0 estado de cliente, 0 import de lista interna.
// Regras visuais invioláveis:
//   · Selo do motor SEMPRE fora do <video> (nunca sobre a marca d'água usekineo.com/free);
//   · Nome do motor lido de houseFilms() (nunca texto fixo);
//   · Preço derivado de lib/checkoutPricing.ts via lib/marketingPrice.ts;
//   · "free" sempre com cláusula de país (GRANT_COUNTRY_CLAUSE);
//   · 1 formulário só (recebido em `children`), atalho /pricing no topo, texto citado preservado.
import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  TOPO_3_PIORES_SPECS,
  topo3PioresHouseFilm,
  topo3PioresOfferLine,
  type Topo3PioresKey,
} from '@/lib/seo/topo3Piores0712'

export const TOPO_3_PIORES_MAIN_CLASS = 'kpl kpl-topo3-0712'
export const TOPO_3_PIORES_WRAP_CLASS = 'tp0712-wrap'

export const TOPO_3_PIORES_CSS = [
  // Fundo nativo da casa (claro por padrão, escuro em html[data-theme="dark"]) — mesmo sistema de citationFormatHero2411.
  `.kpl-topo3-0712{--tp-bg:radial-gradient(ellipse 1100px 650px at 0 0,#EEF3FF,transparent 72%),#F7F7F5;background:var(--tp-bg)!important;color:var(--kpl-text,#0E1116)!important;padding:0!important;width:100%;max-width:100vw;overflow-x:clip}`,
  `.kpl-topo3-0712 .tp0712-wrap{width:100%;max-width:920px!important;margin:0 auto;padding:34px 20px 88px!important;box-sizing:border-box}`,
  // Adapta o texto/cartões abaixo da dobra ao tema claro da casa sem tocar em 1 palavra do conteúdo citado.
  `.kpl-topo3-0712 .tp0712-wrap h1,.kpl-topo3-0712 .tp0712-wrap h2,.kpl-topo3-0712 .tp0712-wrap h3,.kpl-topo3-0712 .tp0712-wrap strong{color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap p,.kpl-topo3-0712 .tp0712-wrap li,.kpl-topo3-0712 .tp0712-wrap td,.kpl-topo3-0712 .tp0712-wrap th{color:var(--kpl-body,#2A2F37)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap nav[aria-label="Breadcrumb"] a,.kpl-topo3-0712 .tp0712-wrap nav[aria-label="Breadcrumb"] span{color:var(--kpl-muted,#5A5F67)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap a:not(.tp0712-btn-primary):not(.tp0712-btn-sec){color:var(--kpl-accent,#0A5CFF)}`,
  `.kpl-topo3-0712 .tp0712-wrap section[aria-labelledby="verified-answer"],.kpl-topo3-0712 .tp0712-wrap table,.kpl-topo3-0712 .tp0712-wrap div[style*="#161618"],.kpl-topo3-0712 .tp0712-wrap section[style*="#161618"],.kpl-topo3-0712 .tp0712-wrap div[style*="#101012"]{background:var(--kpl-card,#FFFFFF)!important;border-color:var(--kpl-line,#E4E4E0)!important;color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap div[style*="radial-gradient"]{background:var(--kpl-card,#FFFFFF)!important;border-color:var(--kpl-accent-line,rgba(10,92,255,0.35))!important;color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap a[style*="background:#f5f5f7"],.kpl-topo3-0712 .tp0712-wrap a[style*="background: #f5f5f7"]{background:var(--kpl-accent,#0A5CFF)!important;color:var(--kpl-on-accent,#FFFFFF)!important}`,
  `.kpl-topo3-0712 .tp0712-wrap a[style*="border:1px solid #48484a"],.kpl-topo3-0712 .tp0712-wrap a[style*="border: 1px solid #48484a"]{border-color:var(--kpl-line-2,#D2D2CD)!important;color:var(--kpl-text,#0E1116)!important;background:var(--kpl-card,#FFFFFF)!important}`,
  // Card de conversão acima da dobra (2 colunas no desktop, empilhado no celular).
  `.tp0712-card{margin:22px 0 24px;padding:clamp(18px,3vw,26px);border-radius:18px;background:var(--kpl-card,#FFFFFF);border:1px solid var(--kpl-accent-line,rgba(10,92,255,0.32));box-shadow:0 8px 28px -18px rgba(10,92,255,0.22);display:grid;grid-template-columns:minmax(0,1fr) 236px;gap:24px;align-items:start;max-width:100%}`,
  `.tp0712-left{min-width:0}`,
  `.kpl-topo3-0712 .tp0712-eyebrow{margin:0 0 6px;font-size:11.5px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;color:var(--kpl-accent,#0A5CFF)!important}`,
  `.kpl-topo3-0712 .tp0712-title{margin:0 0 8px;font-size:clamp(1.18rem,2.4vw,1.45rem);font-weight:750;letter-spacing:-.02em;line-height:1.2;color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-lead{margin:0 0 12px;font-size:.95rem;line-height:1.55;color:var(--kpl-body,#2A2F37)!important}`,
  `.tp0712-offer-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;padding:10px 12px;border-radius:12px;background:var(--kpl-accent-soft,#E8EFFF);border:1px solid var(--kpl-accent-line,rgba(10,92,255,0.28));margin:0 0 14px}`,
  `.tp0712-offer-row-after{margin:14px 0 0}`,
  `.kpl-topo3-0712 .tp0712-offer-text{margin:0;font-size:.84rem;line-height:1.45;font-weight:600;color:var(--kpl-text,#0E1116)!important;flex:1 1 220px}`,
  `.tp0712-btn-sec{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:7px 14px;border-radius:9px;border:1px solid var(--kpl-line-2,#D2D2CD);background:var(--kpl-card,#FFFFFF);color:var(--kpl-text,#0E1116)!important;font-size:.84rem;font-weight:750;text-decoration:none;white-space:nowrap}`,
  `.tp0712-btn-sec:hover{border-color:var(--kpl-accent,#0A5CFF);color:var(--kpl-accent,#0A5CFF)!important}`,
  `.tp0712-form-slot section{margin-top:0!important}`,
  // Coluna direita: filme real 9:16 com selo FORA do vídeo (zero sobreposição na marca d'água).
  `.tp0712-proof{margin:0;min-width:0;display:flex;flex-direction:column;gap:8px}`,
  `.tp0712-vid{width:100%;aspect-ratio:9/16;border-radius:14px;overflow:hidden;border:1px solid var(--kpl-line,#E4E4E0);background:#080c12}`,
  `.tp0712-vid video{display:block;width:100%;height:100%;object-fit:cover}`,
  `.tp0712-meta{display:flex;flex-direction:column;gap:4px}`,
  `.kpl-topo3-0712 .tp0712-engine{align-self:flex-start;display:inline-block;padding:2px 8px;border-radius:6px;background:var(--kpl-accent-soft,#E8EFFF);border:1px solid var(--kpl-accent-line,rgba(10,92,255,0.28));color:var(--kpl-accent,#0A5CFF)!important;font-size:11px;font-weight:750;letter-spacing:.04em;text-transform:uppercase}`,
  `.kpl-topo3-0712 .tp0712-cap-title{margin:0;font-size:.82rem;font-weight:700;line-height:1.35;color:var(--kpl-text,#0E1116)!important}`,
  `.kpl-topo3-0712 .tp0712-cap-idea{margin:0;font-size:.76rem;line-height:1.45;color:var(--kpl-muted,#5A5F67)!important}`,
  `.kpl-topo3-0712 .tp0712-cap-note{margin:0;font-size:.72rem;line-height:1.4;color:var(--kpl-muted,#5A5F67)!important}`,
  // Tema escuro nativo da casa (mesmos tokens de lib/growth/citationFormatHero2411.ts).
  `html[data-theme="dark"] .kpl-topo3-0712{--tp-bg:radial-gradient(ellipse 1100px 650px at 0 0,#12233b,transparent 72%),#090e16;--kpl-bg:#090e16;--kpl-card:#111b29;--kpl-text:#edf3fc;--kpl-body:#d3deed;--kpl-muted:#a8b8ce;--kpl-line:#2a3b52;--kpl-line-2:#3b4f6b;--kpl-accent:#78adff;--kpl-accent-soft:#162c4c;--kpl-accent-line:#38629d;--kpl-on-accent:#071a34;--kpl-zebra:#122037;color-scheme:dark}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .kpn{background:rgba(9,14,22,.9);color:var(--kpl-text);border-color:var(--kpl-line)}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .kpn-links a,html[data-theme="dark"] .kpl-topo3-0712 .kpn-login,html[data-theme="dark"] .kpl-topo3-0712 .kpn-menu a{color:var(--kpl-text)!important}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .kpn-menu{background:var(--kpl-card);border-color:var(--kpl-line)}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .kpn-bars i{background:var(--kpl-text)}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .kpn-right .kineo-interface-language{color:var(--kpl-text)!important;background:var(--kpl-card)!important;border-color:var(--kpl-line)!important;color-scheme:dark!important}`,
  `html[data-theme="dark"] .kpl-topo3-0712 .tp0712-card{box-shadow:0 12px 32px -18px rgba(0,0,0,0.65)}`,
  // Celular (390 px): zero overflow, tipografia ajustada, exemplo 9:16 compacto com texto ao lado logo abaixo do formulário.
  `@media(max-width:760px){.kpl-topo3-0712 .tp0712-wrap{padding:20px 14px 64px!important}.kpl-topo3-0712 .tp0712-wrap h1{font-size:1.72rem!important;line-height:1.15!important;word-break:break-word}.tp0712-card{grid-template-columns:minmax(0,1fr);gap:16px;padding:15px}.tp0712-btn-sec{white-space:normal;text-align:center}.tp0712-proof{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;align-items:start}.tp0712-vid{width:104px}}`,
].join('')

export default function Topo3PioresHero0712({
  pageKey,
  children,
}: {
  pageKey: Topo3PioresKey
  children: ReactNode
}) {
  const spec = TOPO_3_PIORES_SPECS[pageKey]
  const offerLine = topo3PioresOfferLine()
  const formFirst = pageKey === 'howMuchDoYoutubeShortsPay'
  const soCaixa = formFirst || pageKey === 'cheapestAiShortsMaker'
  const offerRow = (
    <div className="tp0712-offer-row">
      <p className="tp0712-offer-text">{offerLine}</p>
      <Link href="/pricing" className="tp0712-btn-sec" data-kineo="hero-pricing-shortcut">
        {spec.pricingLabel}
      </Link>
    </div>
  )

  // As aberturas de /how-much-do-youtube-shorts-pay e /cheapest-ai-shorts-maker são a do filme em tela cheia: aqui só a caixa de
  // ideia. O resto do cartão (título, frase, oferta e filme de exemplo) desce para Topo3PioresProof.
  if (soCaixa) return (
    <section className={formFirst ? 'cena-pedido' : 'cena-pedido cena-modos'} aria-labelledby={`tp0712-title-${pageKey}`} data-kineo="topo-3-piores-0712" data-topo-page={pageKey}>
      <style data-topo-3-piores-0712="" dangerouslySetInnerHTML={{ __html: TOPO_3_PIORES_CSS }} />
      <div className="tp0712-form-slot" data-kineo={formFirst ? 'shorts-pay-idea-first' : undefined}>{children}</div>
    </section>
  )

  return (
    <section
      className="tp0712-card"
      aria-labelledby={`tp0712-title-${pageKey}`}
      data-kineo="topo-3-piores-0712"
      data-topo-page={pageKey}
    >
      <style data-topo-3-piores-0712="" dangerouslySetInnerHTML={{ __html: TOPO_3_PIORES_CSS }} />
      <div className="tp0712-left">
        <p className="tp0712-eyebrow">{spec.cardEyebrow}</p>
        <h2 id={`tp0712-title-${pageKey}`} className="tp0712-title">
          {spec.cardTitle}
        </h2>
        <p className="tp0712-lead">{spec.cardLead}</p>
        {offerRow}
        <div className="tp0712-form-slot">{children}</div>
      </div>
      <FilmProof pageKey={pageKey} />
    </section>
  )
}

function FilmProof({ pageKey }: { pageKey: Topo3PioresKey }) {
  const film = topo3PioresHouseFilm(pageKey)
  return (
    <>
      {film ? (
        <figure className="tp0712-proof" data-kineo="topo-3-piores-film-0712">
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
    </>
  )
}

export function Topo3YoutubePayHero({ children }: { children: ReactNode }) {
  return <Topo3PioresHero0712 pageKey="howMuchDoYoutubeShortsPay">{children}</Topo3PioresHero0712>
}

/** O exemplo da casa, abaixo da abertura: o mesmo título, a mesma frase e o mesmo filme. */
export function Topo3YoutubePayProof() {
  return <Topo3PioresProof pageKey="howMuchDoYoutubeShortsPay" />
}

/** `children`: o que a página põe logo depois da oferta. */
export function Topo3PioresProof({ pageKey, children }: { pageKey: Topo3PioresKey; children?: ReactNode }) {
  const spec = TOPO_3_PIORES_SPECS[pageKey]
  return (
    <div className="cena-prova">
      <div>
        <p className="cena-nota">{spec.cardEyebrow}</p>
        <h2 id={`tp0712-title-${pageKey}`}>{spec.cardTitle}</h2>
        <p className="cena-lead">{spec.cardLead}</p>
        <div className="tp0712-offer-row tp0712-offer-row-after">
          <p className="tp0712-offer-text">{topo3PioresOfferLine()}</p>
          <Link href="/pricing" className="tp0712-btn-sec" data-kineo="hero-pricing-shortcut">{spec.pricingLabel}</Link>
        </div>
        {children}
      </div>
      <FilmProof pageKey={pageKey} />
    </div>
  )
}
