// KINEO-LOTE-COMPRADOR-0612 — componente de servidor das Top 3 páginas para país comprador (en, de, fr).
// Usa os tokens da casa (.kpl + app/appearance.css) para garantir contraste WCAG AA/AAA no tema claro e no tema escuro,
// e deriva preços, motores, idiomas e cláusula de país das fontes únicas do repositório.
// Nada renderiza sozinho, nada cobra. Com a chave desligada, devolve 404 em produção e noindex.
import type { Metadata } from 'next'
import { compradorAlternates } from '@/lib/seo/compradorAlternates1012'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { CITATION_BASE, CITATION_WATERMARK } from '@/lib/growth/citationAnswers'
import { KINEO_ENGINE_LIST, KINEO_FREE_FILM_LINE } from '@/lib/growth/vsRivaisAnswers'
import { FREE_FILM_LABEL, GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { STARTER_MO } from '@/lib/marketingPrice'
import { motoresNoIdioma, precoDeReferencia, starterPorMes, vozPorMotor } from '@/lib/seo/compradorLocal1012'
import { houseFilms } from '@/lib/seo/houseFilmIdeas'
import { PAGINA_CLARA_CLASSE } from '@/lib/seo/paginasIaClaras2110'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import {
  loteComprador0612Aberto,
  loteComprador0612IdeaHref,
  loteComprador0612Page,
  loteComprador0612Robots,
  type LoteComprador0612Faq,
  type LoteComprador0612Id,
  type LoteComprador0612Lang,
  type LoteComprador0612Row,
} from '@/lib/seo/loteComprador0612'

const PAGE_CSS = [
  '.lc06{max-width:920px;margin:0 auto;padding:40px 20px 72px;color:var(--kpl-text);font-family:var(--font-sans),Arial,sans-serif}',
  '.lc06-hero{text-align:center;max-width:740px;margin:0 auto}',
  '.lc06-eyebrow{margin:0 0 10px;color:var(--kpl-accent);font-size:12px;font-weight:750;letter-spacing:.1em;text-transform:uppercase}',
  '.lc06-h1{margin:0 0 16px;font-size:clamp(1.85rem,4.6vw,2.75rem);font-weight:750;letter-spacing:-.03em;line-height:1.12;color:var(--kpl-text)}',
  '.lc06-lead{margin:0 auto 24px;color:var(--kpl-body);font-size:1.05rem;line-height:1.65;max-width:680px}',
  '.lc06-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:13px 26px;border-radius:12px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:1rem;text-decoration:none;letter-spacing:-.01em}',
  '.lc06-btn-sm{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:10px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:.94rem;text-decoration:none}',
  '.lc06-helper{margin:12px auto 0;max-width:600px;color:var(--kpl-muted);font-size:.86rem;line-height:1.5}',
  '.lc06-sec{margin-top:52px}',
  '.lc06-h2{margin:0 0 8px;font-size:clamp(1.25rem,2.6vw,1.5rem);font-weight:750;letter-spacing:-.02em;color:var(--kpl-text);text-align:center}',
  '.lc06-sub{margin:0 auto 20px;max-width:640px;text-align:center;color:var(--kpl-muted);font-size:.94rem;line-height:1.55}',
  '.lc06-card{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:16px;padding:20px}',
  '.lc06-tbl-wrap{overflow-x:auto;border:1px solid var(--kpl-line);border-radius:14px;background:var(--kpl-card)}',
  '.lc06-tbl{width:100%;border-collapse:collapse;font-size:.93rem;line-height:1.55;text-align:left}',
  '.lc06-tbl th,.lc06-tbl td{padding:13px 16px;border-bottom:1px solid var(--kpl-line);vertical-align:top}',
  '.lc06-tbl th{background:var(--kpl-zebra);color:var(--kpl-text);font-weight:750;font-size:.86rem;letter-spacing:.01em}',
  '.lc06-tbl td{color:var(--kpl-body)}',
  '.lc06-tbl td:first-child{color:var(--kpl-text);font-weight:700;white-space:nowrap}',
  '.lc06-tbl tr:last-child td{border-bottom:none}',
  '.lc06-steps{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc06-step-n{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--kpl-accent-soft);color:var(--kpl-accent);font-weight:800;font-size:.85rem;margin-bottom:10px}',
  '.lc06-step-t{margin:0 0 6px;font-size:1rem;font-weight:750;color:var(--kpl-text)}',
  '.lc06-step-b{margin:0;color:var(--kpl-body);font-size:.92rem;line-height:1.55}',
  '.lc06-film{display:grid;gap:22px;grid-template-columns:minmax(220px,280px) minmax(0,1fr);align-items:start}',
  '.lc06-vid{position:relative;aspect-ratio:9/16;overflow:hidden;border-radius:12px;background:#000;width:100%;max-width:280px;justify-self:center}',
  '.lc06-vid video{display:block;width:100%;height:100%;object-fit:cover}',
  '.lc06-badge{position:absolute;left:8px;top:8px;z-index:2;border-radius:6px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.68);padding:3px 8px;font-size:11px;font-weight:750;letter-spacing:.05em;color:#fff;text-transform:uppercase}',
  '.lc06-quote{margin:0 0 18px;padding:12px 14px;border-left:3px solid var(--kpl-accent);background:var(--kpl-accent-soft);border-radius:0 10px 10px 0;color:var(--kpl-text);font-size:.95rem;line-height:1.6}',
  '.lc06-honest{margin:0 auto 18px;max-width:640px;text-align:center;color:var(--kpl-warn);background:var(--kpl-warn-soft);border:1px solid var(--kpl-line);border-radius:10px;padding:10px 14px;font-size:.88rem;line-height:1.5}',
  '.lc06-hooks{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc06-hook{display:flex;flex-direction:column;gap:14px}',
  '.lc06-hook p{margin:0;color:var(--kpl-body);font-size:.94rem;line-height:1.58;flex:1}',
  '.lc06-link{color:var(--kpl-accent);font-weight:750;text-decoration:none;font-size:.94rem}',
  '.lc06-faq{display:grid;gap:10px}',
  '.lc06-faq details{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:12px;padding:14px 16px}',
  '.lc06-faq summary{cursor:pointer;font-weight:700;color:var(--kpl-text);line-height:1.45}',
  '.lc06-faq p{margin:10px 0 0;color:var(--kpl-body);line-height:1.6;font-size:.94rem}',
  '.lc06-pricing{margin-top:44px;text-align:center;padding:24px 20px;border-radius:16px;background:var(--kpl-card);border:1px solid var(--kpl-line)}',
  '.lc06-pricing p{margin:0 0 10px;color:var(--kpl-body);font-size:.98rem;line-height:1.55}',
  '@media(max-width:760px){.lc06{padding:28px 16px 56px;max-width:100%;overflow-x:clip}.lc06-steps,.lc06-hooks,.lc06-film{grid-template-columns:minmax(0,1fr)}.lc06-tbl{table-layout:fixed;font-size:.84rem}.lc06-tbl th,.lc06-tbl td{padding:10px 8px;word-break:break-word;overflow-wrap:anywhere}.lc06-tbl td:first-child{white-space:normal;width:26%}}',
].join('\n')

function dynamicEnginesCell(lang: LoteComprador0612Lang): string {
  if (lang === 'de') return `Generierte Szenen statt Stock-Material auf den aktuellen Kineo-Motoren (${motoresNoIdioma(lang)}).`
  if (lang === 'fr') return `Scènes générées (sans vidéos de stock) sur les moteurs actuels de Kineo (${motoresNoIdioma(lang)}).`
  return `Generated scenes (no stock loops) on current Kineo engines: ${KINEO_ENGINE_LIST}.`
}

function dynamicTrialAndPlansCell(lang: LoteComprador0612Lang): string {
  if (lang === 'de') {
    return `Erster ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern (mit Wasserzeichen); sauberes MP4 in bezahlten Plänen ab ${starterPorMes(lang)}.`
  }
  if (lang === 'fr') {
    return `Premier film test de ${TRIAL_FREE_FILM_SECONDS} s gratuit dans les pays éligibles (avec filigrane) ; MP4 propre sur offre payante dès ${starterPorMes(lang)}.`
  }
  // KINEO-LIGA-PAGINAS-COMPRADOR-1012 — era "First film: the first one is a …" (redundante).
  return `Your first film is a ${FREE_FILM_LABEL}${GRANT_COUNTRY_CLAUSE}, watermarked; watermark-free MP4 on paid plans from ${STARTER_MO}.`
}

function dynamicFaqAnswer(lang: LoteComprador0612Lang, dynamic: LoteComprador0612Faq['dynamic']): string {
  if (dynamic === 'trial') {
    // KINEO-LIGA-PAGINAS-COMPRADOR-1012 — sem lista de país à mão (a cláusula segue a política); preço com sufixo do idioma.
    if (lang === 'de') {
      return `Ja: Neue Konten erhalten ihren ersten ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern, mit Wasserzeichen und ohne Kreditkarte. Bezahlte Pläne starten ab ${starterPorMes(lang)} und entfernen das Wasserzeichen. ${precoDeReferencia(lang)}`
    }
    if (lang === 'fr') {
      return `Oui : les nouveaux comptes disposent d’un premier film test de ${TRIAL_FREE_FILM_SECONDS} s gratuit dans les pays éligibles, avec filigrane et sans carte bancaire. Les abonnements démarrent à ${starterPorMes(lang)} pour un export MP4 propre. ${precoDeReferencia(lang)}`
    }
    return `Yes: on Kineo, ${KINEO_FREE_FILM_LINE}, with no card. ${CITATION_WATERMARK} Paid plans start at ${STARTER_MO}.`
  }
  if (dynamic === 'engines') {
    if (lang === 'de') {
      return `Du wählst das Modell direkt im Studio aus den aktuellen Kineo-Motoren: ${motoresNoIdioma(lang)}. Außerdem unterstützt Kineo ${NARRATION_LANGUAGES.length} Erzählsprachen inklusive Deutsch.${vozPorMotor(lang)}`
    }
    if (lang === 'fr') {
      return `Vous choisissez le moteur directement dans le studio parmi les moteurs actuels de Kineo : ${motoresNoIdioma(lang)}. Kineo propose aussi ${NARRATION_LANGUAGES.length} langues de narration, dont le français.${vozPorMotor(lang)}`
    }
    return `You pick the engine by name inside Kineo: ${KINEO_ENGINE_LIST}. Kineo also supports narration and captions in ${NARRATION_LANGUAGES.length} languages.`
  }
  return ''
}

/**
 * KINEO-LIGA-PAGINAS-COMPRADOR-1012 — o filme de exemplo foi feito num motor que saiu da oferta: o selo mostra o motor
 * real e esta frase diz que é anterior. O nome vem do filme (houseFilms), nunca digitado; some se o motor voltar à lista.
 */
function notaMotorAnterior(lang: LoteComprador0612Lang, engineName: string): string | null {
  if (!engineName || KINEO_ENGINE_LIST.includes(engineName)) return null
  if (lang === 'de') return `Erstellt mit ${engineName}, einem früheren Kineo-Motor; neue Filme entstehen mit den oben genannten aktuellen Motoren.`
  if (lang === 'fr') return `Réalisé avec ${engineName}, un ancien moteur de Kineo ; les nouveaux films utilisent les moteurs actuels cités plus haut.`
  return `Made on ${engineName}, an earlier Kineo engine; new films use the current engines listed above.`
}

function resolveRowKineo(lang: LoteComprador0612Lang, row: LoteComprador0612Row): string {
  if (row.dynamic === 'engines') return dynamicEnginesCell(lang)
  if (row.dynamic === 'trial_and_plans') return dynamicTrialAndPlansCell(lang)
  return row.kineo
}

export function loteComprador0612Metadata(id: LoteComprador0612Id): Metadata {
  const p = loteComprador0612Page(id)
  const url = `${CITATION_BASE}${p.path}`
  return {
    title: { absolute: `${p.title} | Kineo` },
    description: p.description,
    alternates: compradorAlternates(p.path, url),
    openGraph: { title: p.title, description: p.description, url, type: 'website' },
    robots: loteComprador0612Robots(id),
  }
}

export default function PaginaComprador0612({ id }: { id: LoteComprador0612Id }) {
  if (!loteComprador0612Aberto(id)) notFound()
  const p = loteComprador0612Page(id)
  const film = houseFilms().find((f) => f.id === p.filmId)
  const campaign = `seo_comprador0612_${p.id}`
  const resolvedFaqs = p.faqs.map((item) => ({
    q: item.q,
    a: item.dynamic ? dynamicFaqAnswer(p.lang, item.dynamic) : item.a,
  }))
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: resolvedFaqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }

  return (
    <main
      className={PAGINA_CLARA_CLASSE}
      lang={p.lang}
      data-kineo="lote-comprador-0612"
      data-page-id={p.id}
      style={{ minHeight: '100vh', background: 'var(--kpl-bg)', color: 'var(--kpl-text)' }}
    >
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }}
      />
      <PaginaClaraTopo primaryAction={{ href: loteComprador0612IdeaHref(p.id, p.hooks[0], 'nav'), label: p.navCtaLabel }} />

      <div className="lc06">
        <header className="lc06-hero">
          <p className="lc06-eyebrow">{p.eyebrow}</p>
          <h1 className="lc06-h1">{p.h1}</h1>
          <p className="lc06-lead">{p.lead}</p>
          <OrganicCtaLink
            href={loteComprador0612IdeaHref(p.id, p.hooks[0], 'hero')}
            source={campaign}
            placement="hero"
            className="lc06-btn"
          >
            {p.ctaLabel}
          </OrganicCtaLink>
          <p className="lc06-helper">
            {p.ctaHelperPrefix}
            {p.hooks[0]}
            {p.ctaHelperSuffix}
          </p>
        </header>

        <section className="lc06-sec" aria-labelledby="comparison-heading">
          <h2 id="comparison-heading" className="lc06-h2">{p.tableTitle}</h2>
          <p className="lc06-sub">{p.tableSub}</p>
          <div className="lc06-tbl-wrap">
            <table className="lc06-tbl">
              <thead>
                <tr>
                  <th scope="col">{p.tableCols[0]}</th>
                  <th scope="col">{p.tableCols[1]}</th>
                  <th scope="col">{p.tableCols[2]}</th>
                </tr>
              </thead>
              <tbody>
                {p.tableRows.map((row) => (
                  <tr key={row.stage}>
                    <td>{row.stage}</td>
                    <td>{row.singleClip}</td>
                    <td>{resolveRowKineo(p.lang, row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lc06-sec" aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="lc06-h2">{p.stepsTitle}</h2>
          <div className="lc06-steps">
            {p.steps.map((step) => (
              <div key={step.n} className="lc06-card">
                <span className="lc06-step-n">{step.n}</span>
                <h3 className="lc06-step-t">{step.title}</h3>
                <p className="lc06-step-b">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {film ? (
          <section className="lc06-sec" aria-labelledby="film-heading">
            <h2 id="film-heading" className="lc06-h2">{p.filmSectionTitle}</h2>
            <p className="lc06-sub">{p.filmSectionSub}</p>
            {p.filmHonestNote ? <p className="lc06-honest">{p.filmHonestNote}</p> : null}
            <div className="lc06-card lc06-film">
              <div className="lc06-vid">
                <video src={film.previewPath} poster={film.posterPath} muted playsInline controls preload="none" />
                <span className="lc06-badge">{film.engineName}</span>
              </div>
              <div>
                <h3 className="lc06-step-t" style={{ fontSize: '1.12rem', marginBottom: 10 }}>{film.title}</h3>
                {notaMotorAnterior(p.lang, film.engineName) ? (
                  <p className="lc06-step-b" data-kineo="motor-anterior" style={{ marginBottom: 12 }}>{notaMotorAnterior(p.lang, film.engineName)}</p>
                ) : null}
                <p style={{ margin: '0 0 8px', fontSize: '.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--kpl-muted)' }}>
                  {p.filmPromptLabel}
                </p>
                <blockquote className="lc06-quote">“{p.hooks[0]}”</blockquote>
                <OrganicCtaLink
                  href={loteComprador0612IdeaHref(p.id, p.hooks[0], 'house_film')}
                  source={campaign}
                  placement="house_film"
                  className="lc06-btn-sm"
                >
                  {p.filmCtaLabel}
                </OrganicCtaLink>
              </div>
            </div>
          </section>
        ) : null}

        <section className="lc06-sec" aria-labelledby="hooks-heading">
          <h2 id="hooks-heading" className="lc06-h2">{p.hooksTitle}</h2>
          <p className="lc06-sub">{p.hooksSub}</p>
          <div className="lc06-hooks">
            {p.hooks.map((hook, idx) => (
              <div key={hook} className="lc06-card lc06-hook">
                <p>“{hook}”</p>
                <OrganicCtaLink
                  href={loteComprador0612IdeaHref(p.id, hook, `hook_${idx + 1}`)}
                  source={campaign}
                  placement={`hook_${idx + 1}`}
                  className="lc06-link"
                >
                  {p.ctaLabel}
                </OrganicCtaLink>
              </div>
            ))}
          </div>
        </section>

        <section className="lc06-sec" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="lc06-h2">{p.faqTitle}</h2>
          <div className="lc06-faq">
            {resolvedFaqs.map(({ q, a }) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lc06-pricing">
          <p>
            {p.pricingBannerPrefix}
            <strong>{starterPorMes(p.lang)}</strong>
            {p.pricingBannerSuffix}
          </p>
          <Link href="/pricing" className="lc06-link">{p.pricingLinkLabel}</Link>
        </section>
      </div>
      <Footer />
    </main>
  )
}
