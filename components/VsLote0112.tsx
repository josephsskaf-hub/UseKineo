// KINEO-SEO-LOTE-0112 — as 10 comparações "Kineo vs X" (docs 8B e 12C do diretor Gemini) no MESMO visual das /vs/*-alternative
// (CitationAnswerPage + classes kc-*): carimbo da data em que o rival foi lido, tabela de duas colunas com fonte e data em cada fato
// do rival, preços lado a lado, FAQ com schema FAQPage (CitationAnswerPage) e JSON-LD de página com dateModified = dia da leitura.
// LIGADA OU ESCONDIDA pela lista de lib/seo/seoLote0112.ts (dono 01/12, opção A): fora da lista, 404 em produção e noindex.
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import BuyCreatorCta from '@/components/BuyCreatorCta'
import CitationAnswerPage, { citationAnswerMetadata } from '@/components/CitationAnswerPage'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { CITATION_BASE, CITATION_CTA, CITATION_PLANS, CITATION_REFERENCE_SECONDS, CITATION_TRIAL, CITATION_WATERMARK } from '@/lib/growth/citationAnswers'
import { VS_LOTE_0112_ANSWERS } from '@/lib/growth/vsLote0112Answers'
import { KINEO_FREE_FILM_LINE, KINEO_REFERENCE_COSTS, KINEO_ROWS } from '@/lib/growth/vsRivaisAnswers'
import { creditosDesde, dataDoPreco, getFreeTierOffer } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { dayMonthYear } from '@/lib/seo/engineCitation'
import {
  SEO_LOTE_0112_CHECKED_ISO, VS_LOTE_0112_BEST_IDS, VS_LOTE_0112_PAGES, VS_LOTE_0112_RIVALS,
  seoLote0112Aberto, seoLote0112Robots, vsLote0112CheckedIso, vsLote0112Ligada, vsLote0112FactUrls, type VsLote0112Id, type VsLote0112PageId,
} from '@/lib/seo/seoLote0112'
import type { VsRivalFact } from '@/lib/seo/vsRivais0311'

const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
function checkedLabel(iso: string): string { const [a, m] = iso.split('-'); return 'Checked ' + MESES[Number(m) - 1] + ' ' + a }

function Sourced({ fact }: { fact: VsRivalFact }) {
  return <>{fact.text}<span className="kc-source"><br /><a href={fact.url} rel="nofollow noopener noreferrer">{fact.label}</a> ({fact.checkedOn})</span></>
}

export function vsLote0112Metadata(id: VsLote0112PageId): Metadata {
  return { ...citationAnswerMetadata(VS_LOTE_0112_ANSWERS[id]), robots: seoLote0112Robots(vsLote0112Ligada(id)) }
}

function Hero({ id, iso, rivals, urls }: { id: VsLote0112PageId; iso: string; rivals: { name: string; homepage: string }[]; urls: string[] }) {
  const names = rivals.map((x) => x.name)
  const answer = VS_LOTE_0112_ANSWERS[id]
  const url = `${CITATION_BASE}${VS_LOTE_0112_PAGES[id].path}`
  const label = getFreeTierOffer().cardEntry ? CITATION_CTA : 'Make your first film free →'
  const page = {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': url, url,
    name: answer.question, description: answer.description, inLanguage: 'en',
    isPartOf: { '@type': 'WebSite', name: 'Kineo', url: CITATION_BASE },
    about: [...rivals.map((x) => ({ '@type': 'SoftwareApplication', name: x.name, url: x.homepage })), { '@type': 'SoftwareApplication', name: 'Kineo', url: CITATION_BASE }],
    datePublished: iso, dateModified: dataDoPreco(iso),
    publisher: { '@type': 'Organization', name: 'Kineo', url: CITATION_BASE },
    citation: urls,
  }
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: CITATION_BASE },
      { '@type': 'ListItem', position: 2, name: 'Comparisons', item: `${CITATION_BASE}/vs` },
      { '@type': 'ListItem', position: 3, name: VS_LOTE_0112_PAGES[id].label, item: url },
    ],
  }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(page).replace(/</g, '\\u003c') }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, '\\u003c') }} />
    <OrganicCtaLink className="kc-cta" href={answer.startHref ?? '/signup'} source={answer.ctaSource ?? `seo_vs0112_${id}`} placement="hero">{label}</OrganicCtaLink>
    <p className="kc-source" data-vs0112-checked={id}>{checkedLabel(iso)}: {names.join(', ')} facts were read on {names.length > 1 ? 'their' : 'its'} own pages on {dayMonthYear(iso)} and are linked next to each one.</p>
  </>
}

function Comparison({ id }: { id: VsLote0112Id }) {
  const c = VS_LOTE_0112_RIVALS[id]
  const iso = vsLote0112CheckedIso(id)
  const rows: { label: string; them: VsRivalFact; kineo: string }[] = [
    { label: 'What you start with', them: c.start, kineo: KINEO_ROWS.start },
    { label: 'What you get', them: c.output, kineo: KINEO_ROWS.output },
    { label: 'Visuals and models', them: c.visuals, kineo: KINEO_ROWS.visuals },
    { label: 'Publishing', them: c.publish, kineo: KINEO_ROWS.publish },
    { label: 'Monthly entry price', them: c.price, kineo: KINEO_ROWS.price },
    { label: 'Free option', them: c.free, kineo: `${CITATION_TRIAL} ${CITATION_WATERMARK}` },
  ]
  return <div data-kineo="vs0112-comparison" data-vs0112={id}>
    <p className="kc-source">{checkedLabel(iso)}{creditosDesde(iso)}. Prices use monthly billing unless stated. A fact we could not confirm on {c.name}’s own pages is left out, not guessed; vendors change tiers, so confirm before you pay. Kineo figures come from the <Link href="/llms.txt">public fact sheet</Link> and <Link href="/pricing">current plans</Link>.</p>
    <div className="kc-table-scroll" role="region" aria-label={`${c.name} and Kineo comparison, scroll horizontally for all columns`} tabIndex={0}>
      <table className="kc-table">
        <caption>{c.name} and Kineo · sources checked {iso}{creditosDesde(iso, 'iso')}</caption>
        <thead><tr><th scope="col">&nbsp;</th><th scope="col">{c.name}</th><th scope="col">Kineo</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td><Sourced fact={row.them} /></td><td>{row.kineo}</td></tr>)}</tbody>
      </table>
    </div>
  </div>
}

function KineoPlans() {
  return <>{CITATION_PLANS.map((plan) => `${plan.name}: ${plan.price}, ${plan.credits} credits a month.`).join(' ')} A finished {CITATION_REFERENCE_SECONDS}-second film uses {KINEO_REFERENCE_COSTS}. Credits refresh monthly and do not roll over.</>
}

function Pricing({ id }: { id: VsLote0112Id }) {
  const c = VS_LOTE_0112_RIVALS[id]
  return <section className="kc-section" aria-labelledby="pricing-heading" data-kineo="vs0112-pricing" data-vs0112={id}>
    <h2 id="pricing-heading">Pricing compared</h2>
    <p>The two tools sell different units, so a lower monthly number is not automatically a cheaper film. Compare what you would actually make in a month.</p>
    <div className="kc-table-scroll" role="region" aria-label={`${c.name} and Kineo pricing, scroll horizontally for all columns`} tabIndex={0}>
      <table className="kc-table">
        <caption>Published plans · sources checked {vsLote0112CheckedIso(id)}{creditosDesde(vsLote0112CheckedIso(id), 'iso')}</caption>
        <thead><tr><th scope="col">{c.name}</th><th scope="col">Kineo</th></tr></thead>
        <tbody><tr><td><Sourced fact={c.plans} /></td><td><KineoPlans /></td></tr></tbody>
      </table>
    </div>
    <p className="kc-note">On Kineo, {KINEO_FREE_FILM_LINE}. When you want clean downloads and longer films, Creator is the monthly plan below; cancel anytime.</p>
    <BuyCreatorCta page={`vs0112_${id}`} align="left" />
  </section>
}

/** A tabela da página "best": os rivais do doc 8B, um por linha, cada célula com fonte e data. */
function BestTable() {
  const ids = VS_LOTE_0112_BEST_IDS
  return <div data-kineo="vs0112-best">
    <p className="kc-source">{checkedLabel(SEO_LOTE_0112_CHECKED_ISO)}{creditosDesde(SEO_LOTE_0112_CHECKED_ISO)}. Every rival fact was read on that tool’s own page and is linked; a fact we could not confirm there is left out. Kineo figures come from the <Link href="/llms.txt">public fact sheet</Link> and <Link href="/pricing">current plans</Link>.</p>
    <div className="kc-table-scroll" role="region" aria-label="Five AI faceless Shorts tools compared, scroll horizontally for all columns" tabIndex={0}>
      <table className="kc-table">
        <caption>Five tools · sources checked {SEO_LOTE_0112_CHECKED_ISO}{creditosDesde(SEO_LOTE_0112_CHECKED_ISO, 'iso')}</caption>
        <thead><tr><th scope="col">Tool</th><th scope="col">What you get</th><th scope="col">Visuals and models</th><th scope="col">Publishing</th><th scope="col">Monthly entry price</th><th scope="col">Free option</th></tr></thead>
        <tbody>
          <tr><th scope="row">Kineo<small>Idea to a finished narrated film</small></th><td>{KINEO_ROWS.output}</td><td>{KINEO_ROWS.visuals}</td><td>{KINEO_ROWS.publish}</td><td>{KINEO_ROWS.price}</td><td>{CITATION_TRIAL} {CITATION_WATERMARK}</td></tr>
          {ids.map((id) => { const c = VS_LOTE_0112_RIVALS[id]; return <tr key={id}>
            <th scope="row"><Link href={VS_LOTE_0112_PAGES[id].path}>{c.name}</Link></th>
            <td><Sourced fact={c.output} /></td><td><Sourced fact={c.visuals} /></td><td><Sourced fact={c.publish} /></td><td><Sourced fact={c.price} /></td><td><Sourced fact={c.free} /></td>
          </tr> })}
        </tbody>
      </table>
    </div>
  </div>
}

/** A página inteira de uma comparação do lote (404 em produção com o interruptor fechado). */
export default function VsLote0112Page({ id }: { id: VsLote0112PageId }) {
  if (!seoLote0112Aberto(vsLote0112Ligada(id))) notFound()
  const answer = VS_LOTE_0112_ANSWERS[id]
  if (id === 'best') {
    const ids = VS_LOTE_0112_BEST_IDS
    const urls = Array.from(new Set(ids.flatMap((x) => vsLote0112FactUrls(VS_LOTE_0112_RIVALS[x]))))
    return <CitationAnswerPage answer={answer}
      heroActions={<Hero id={id} iso={SEO_LOTE_0112_CHECKED_ISO} rivals={ids.map((x) => VS_LOTE_0112_RIVALS[x])} urls={urls} />}
      planComparison={<BestTable />}
      comparisonSection={<section className="kc-section" aria-labelledby="pricing-heading"><h2 id="pricing-heading">Kineo plans</h2><p><KineoPlans /></p><BuyCreatorCta page="vs0112_best" align="left" /></section>}
      reviewDate={SEO_LOTE_0112_CHECKED_ISO} />
  }
  const c = VS_LOTE_0112_RIVALS[id]
  const iso = vsLote0112CheckedIso(id)
  return <CitationAnswerPage answer={answer}
    heroActions={<Hero id={id} iso={iso} rivals={[c]} urls={vsLote0112FactUrls(c)} />}
    planComparison={<Comparison id={id} />}
    comparisonSection={<Pricing id={id} />}
    reviewDate={iso} />
}
