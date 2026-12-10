// KINEO-LOTE-COMPRADOR-TRIO2-0612 — componente de servidor do 2º trio para país comprador (en, de, es).
// Usa os tokens da casa (.kpl + app/appearance.css) para contraste WCAG AA/AAA claro/escuro, inclui atalho /pricing
// na 1ª dobra (lição TREM 12h) e links enxutos para /create/film (lição ROBOS-APURADO-0612).
// Deriva preços, motores, idiomas e cláusula de país das fontes únicas do repositório.
// Com a chave desligada, devolve 404 em produção e noindex.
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
  loteCompradorTrio2Aberto,
  loteCompradorTrio2IdeaHref,
  loteCompradorTrio2Page,
  loteCompradorTrio2Robots,
  type LoteCompradorTrio2Faq,
  type LoteCompradorTrio2Id,
  type LoteCompradorTrio2Lang,
  type LoteCompradorTrio2Row,
} from '@/lib/seo/loteCompradorTrio20612'

const PAGE_CSS = [
  '.lc26{max-width:920px;margin:0 auto;padding:40px 20px 72px;color:var(--kpl-text);font-family:var(--font-sans),Arial,sans-serif}',
  '.lc26-hero{text-align:center;max-width:740px;margin:0 auto}',
  '.lc26-eyebrow{margin:0 0 10px;color:var(--kpl-accent);font-size:12px;font-weight:750;letter-spacing:.1em;text-transform:uppercase}',
  '.lc26-h1{margin:0 0 16px;font-size:clamp(1.85rem,4.6vw,2.75rem);font-weight:750;letter-spacing:-.03em;line-height:1.12;color:var(--kpl-text)}',
  '.lc26-lead{margin:0 auto 24px;color:var(--kpl-body);font-size:1.05rem;line-height:1.65;max-width:680px}',
  '.lc26-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center}',
  '.lc26-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:13px 26px;border-radius:12px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:1rem;text-decoration:none;letter-spacing:-.01em}',
  '.lc26-btn-sec{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;border-radius:12px;border:1px solid var(--kpl-line);background:var(--kpl-card);color:var(--kpl-text)!important;font-weight:750;font-size:.98rem;text-decoration:none}',
  '.lc26-btn-sm{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:10px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:.94rem;text-decoration:none}',
  '.lc26-helper{margin:12px auto 0;max-width:600px;color:var(--kpl-muted);font-size:.86rem;line-height:1.5}',
  '.lc26-sec{margin-top:52px}',
  '.lc26-h2{margin:0 0 8px;font-size:clamp(1.25rem,2.6vw,1.5rem);font-weight:750;letter-spacing:-.02em;color:var(--kpl-text);text-align:center}',
  '.lc26-sub{margin:0 auto 20px;max-width:640px;text-align:center;color:var(--kpl-muted);font-size:.94rem;line-height:1.55}',
  '.lc26-card{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:16px;padding:20px}',
  '.lc26-tbl-wrap{overflow-x:auto;border:1px solid var(--kpl-line);border-radius:14px;background:var(--kpl-card)}',
  '.lc26-tbl{width:100%;border-collapse:collapse;font-size:.93rem;line-height:1.55;text-align:left}',
  '.lc26-tbl th,.lc26-tbl td{padding:13px 16px;border-bottom:1px solid var(--kpl-line);vertical-align:top}',
  '.lc26-tbl th{background:var(--kpl-zebra);color:var(--kpl-text);font-weight:750;font-size:.86rem;letter-spacing:.01em}',
  '.lc26-tbl td{color:var(--kpl-body)}',
  '.lc26-tbl td:first-child{color:var(--kpl-text);font-weight:700;white-space:nowrap}',
  '.lc26-tbl tr:last-child td{border-bottom:none}',
  '.lc26-steps{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc26-step-n{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--kpl-accent-soft);color:var(--kpl-accent);font-weight:800;font-size:.85rem;margin-bottom:10px}',
  '.lc26-step-t{margin:0 0 6px;font-size:1rem;font-weight:750;color:var(--kpl-text)}',
  '.lc26-step-b{margin:0;color:var(--kpl-body);font-size:.92rem;line-height:1.55}',
  '.lc26-film{display:grid;gap:22px;grid-template-columns:minmax(220px,280px) minmax(0,1fr);align-items:start}',
  '.lc26-vid{position:relative;aspect-ratio:9/16;overflow:hidden;border-radius:12px;background:#000;width:100%;max-width:280px;justify-self:center}',
  '.lc26-vid video{display:block;width:100%;height:100%;object-fit:cover}',
  '.lc26-badge{position:absolute;left:8px;top:8px;z-index:2;border-radius:6px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.68);padding:3px 8px;font-size:11px;font-weight:750;letter-spacing:.05em;color:#fff;text-transform:uppercase}',
  '.lc26-honest{margin:0 0 14px;padding:10px 14px;border-radius:10px;border:1px solid var(--kpl-line);background:var(--kpl-zebra);color:var(--kpl-body);font-size:.88rem;line-height:1.5}',
  '.lc26-quote{margin:0 0 16px;padding:12px 14px;border-left:3px solid var(--kpl-accent);background:var(--kpl-zebra);border-radius:0 10px 10px 0;color:var(--kpl-text);font-size:.95rem;line-height:1.55}',
  '.lc26-hooks{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc26-hook{display:flex;flex-direction:column;justify-content:space-between;gap:14px}',
  '.lc26-hook p{margin:0;color:var(--kpl-text);font-size:.94rem;line-height:1.55}',
  '.lc26-faq{display:grid;gap:10px}',
  '.lc26-faq details{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:14px;padding:14px 18px}',
  '.lc26-faq summary{cursor:pointer;font-weight:700;color:var(--kpl-text);font-size:.97rem;line-height:1.45}',
  '.lc26-faq p{margin:10px 0 0;color:var(--kpl-body);font-size:.93rem;line-height:1.6}',
  '.lc26-pricing{margin-top:44px;text-align:center;background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:16px;padding:22px 20px}',
  '.lc26-pricing p{margin:0 0 12px;color:var(--kpl-body);font-size:.96rem;line-height:1.55}',
  '.lc26-link{color:var(--kpl-accent);font-weight:750;text-decoration:none}',
  '.lc26-link:hover{text-decoration:underline}',
  '@media (max-width:780px){.lc26{padding:28px 14px 56px}.lc26-steps,.lc26-hooks,.lc26-film{grid-template-columns:1fr}.lc26-tbl{table-layout:fixed;font-size:.82rem}.lc26-tbl th,.lc26-tbl td{padding:9px 8px;word-break:break-word}.lc26-tbl td:first-child{white-space:normal;width:24%}}',
].join('')

function dynamicEnginesCell(lang: LoteCompradorTrio2Lang): string {
  if (lang === 'de') return `Generierte Szenen mit den aktuellen Kineo-Motoren (${motoresNoIdioma(lang)}).`
  if (lang === 'es') return `Escenas generadas con los motores actuales de Kineo (${motoresNoIdioma(lang)}).`
  return `Generated scenes on current Kineo engines (${KINEO_ENGINE_LIST}).`
}

function dynamicTrialAndPlansCell(lang: LoteCompradorTrio2Lang): string {
  if (lang === 'de') {
    return `Erster ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern (mit Wasserzeichen); sauberes MP4 in bezahlten Plänen ab ${starterPorMes(lang)}.`
  }
  if (lang === 'es') {
    return `Primer video de prueba de ${TRIAL_FREE_FILM_SECONDS} s gratis en países compatibles (con marca de agua); MP4 limpio en planes de pago desde ${starterPorMes(lang)}.`
  }
  // KINEO-LIGA-PAGINAS-COMPRADOR-1012 — era "First film: the first one is a …" (redundante).
  return `Your first film is a ${FREE_FILM_LABEL}${GRANT_COUNTRY_CLAUSE}, watermarked; watermark-free MP4 on paid plans from ${STARTER_MO}.`
}

function dynamicFaqAnswer(lang: LoteCompradorTrio2Lang, dynamic: LoteCompradorTrio2Faq['dynamic']): string {
  if (dynamic === 'trial') {
    if (lang === 'de') {
      return `Ja: Neue Konten erhalten ihren ersten ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern, mit Wasserzeichen und ohne Kreditkarte. Bezahlte Pläne starten ab ${starterPorMes(lang)} und entfernen das Wasserzeichen. ${precoDeReferencia(lang)}`
    }
    if (lang === 'es') {
      return `Sí: las nuevas cuentas pueden crear su primer cortometraje de prueba de ${TRIAL_FREE_FILM_SECONDS} s gratis en países compatibles, con marca de agua y sin tarjeta. Los planes de pago empiezan desde ${starterPorMes(lang)} para exportar sin marca de agua. ${precoDeReferencia(lang)}`
    }
    return `Yes: on Kineo, ${KINEO_FREE_FILM_LINE}, with no card. ${CITATION_WATERMARK} Paid plans start at ${STARTER_MO}.`
  }
  if (dynamic === 'engines') {
    if (lang === 'de') {
      return `Du wählst das Modell direkt im Studio aus den aktuellen Kineo-Motoren: ${motoresNoIdioma(lang)}. Außerdem unterstützt Kineo ${NARRATION_LANGUAGES.length} Erzählsprachen inklusive Deutsch.${vozPorMotor(lang)}`
    }
    if (lang === 'es') {
      return `Eliges el motor directamente en el estudio entre los motores actuales de Kineo: ${motoresNoIdioma(lang)}. Kineo también admite narración y subtítulos en ${NARRATION_LANGUAGES.length} idiomas, incluido el español.`
    }
    return `You pick the engine by name inside Kineo: ${KINEO_ENGINE_LIST}. Kineo also supports narration and captions in ${NARRATION_LANGUAGES.length} languages.`
  }
  return ''
}

/**
 * KINEO-LIGA-PAGINAS-COMPRADOR-1012 — o filme de exemplo foi feito num motor que saiu da oferta: o selo mostra o motor
 * real e esta frase diz que é anterior. O nome vem do filme (houseFilms), nunca digitado; some se o motor voltar à lista.
 */
function notaMotorAnterior(lang: LoteCompradorTrio2Lang, engineName: string): string | null {
  if (!engineName || KINEO_ENGINE_LIST.includes(engineName)) return null
  if (lang === 'de') return `Erstellt mit ${engineName}, einem früheren Kineo-Motor; neue Filme entstehen mit den oben genannten aktuellen Motoren.`
  if (lang === 'es') return `Hecho con ${engineName}, un motor anterior de Kineo; los videos nuevos usan los motores actuales indicados más arriba.`
  return `Made on ${engineName}, an earlier Kineo engine; new films use the current engines listed above.`
}

function resolveRowKineo(lang: LoteCompradorTrio2Lang, row: LoteCompradorTrio2Row): string {
  if (row.dynamic === 'engines') return dynamicEnginesCell(lang)
  if (row.dynamic === 'trial_and_plans') return dynamicTrialAndPlansCell(lang)
  return row.kineo
}

export function loteCompradorTrio2Metadata(id: LoteCompradorTrio2Id): Metadata {
  const p = loteCompradorTrio2Page(id)
  const url = `${CITATION_BASE}${p.path}`
  return {
    title: { absolute: `${p.title} | Kineo` },
    description: p.description,
    alternates: compradorAlternates(p.path, url),
    openGraph: { title: p.title, description: p.description, url, type: 'website' },
    robots: loteCompradorTrio2Robots(id),
  }
}

export default function PaginaCompradorTrio20612({ id }: { id: LoteCompradorTrio2Id }) {
  if (!loteCompradorTrio2Aberto(id)) notFound()
  const p = loteCompradorTrio2Page(id)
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
      data-kineo="lote-comprador-trio2-0612"
      data-page-id={p.id}
      style={{ minHeight: '100vh', background: 'var(--kpl-bg)', color: 'var(--kpl-text)' }}
    >
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }}
      />
      <PaginaClaraTopo primaryAction={{ href: loteCompradorTrio2IdeaHref(p.id, p.hooks[0]), label: p.navCtaLabel }} />

      <div className="lc26">
        <header className="lc26-hero">
          <p className="lc26-eyebrow">{p.eyebrow}</p>
          <h1 className="lc26-h1">{p.h1}</h1>
          <p className="lc26-lead">{p.lead}</p>
          <div className="lc26-actions">
            <OrganicCtaLink
              href={loteCompradorTrio2IdeaHref(p.id, p.hooks[0])}
              source={campaign}
              placement="hero"
              className="lc26-btn"
            >
              {p.ctaLabel}
            </OrganicCtaLink>
            <Link href="/pricing" data-kineo="hero-pricing-shortcut" className="lc26-btn-sec">
              {p.heroPricingLabel}
            </Link>
          </div>
          <p className="lc26-helper">
            {p.ctaHelperPrefix}
            {p.hooks[0]}
            {p.ctaHelperSuffix}
          </p>
        </header>

        <section className="lc26-sec" aria-labelledby="comparison-heading">
          <h2 id="comparison-heading" className="lc26-h2">{p.tableTitle}</h2>
          <p className="lc26-sub">{p.tableSub}</p>
          <div className="lc26-tbl-wrap">
            <table className="lc26-tbl">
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

        <section className="lc26-sec" aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="lc26-h2">{p.stepsTitle}</h2>
          <div className="lc26-steps">
            {p.steps.map((step) => (
              <div key={step.n} className="lc26-card">
                <span className="lc26-step-n">{step.n}</span>
                <h3 className="lc26-step-t">{step.title}</h3>
                <p className="lc26-step-b">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {film ? (
          <section className="lc26-sec" aria-labelledby="film-heading">
            <h2 id="film-heading" className="lc26-h2">{p.filmSectionTitle}</h2>
            <p className="lc26-sub">{p.filmSectionSub}</p>
            {p.filmHonestNote ? <p className="lc26-honest">{p.filmHonestNote}</p> : null}
            <div className="lc26-card lc26-film">
              <div className="lc26-vid">
                <video src={film.previewPath} poster={film.posterPath} muted playsInline controls preload="none" />
                <span className="lc26-badge">{film.engineName}</span>
              </div>
              <div>
                <h3 className="lc26-step-t" style={{ fontSize: '1.12rem', marginBottom: 10 }}>{film.title}</h3>
                {notaMotorAnterior(p.lang, film.engineName) ? (
                  <p className="lc26-step-b" data-kineo="motor-anterior" style={{ marginBottom: 12 }}>{notaMotorAnterior(p.lang, film.engineName)}</p>
                ) : null}
                <p style={{ margin: '0 0 8px', fontSize: '.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--kpl-muted)' }}>
                  {p.filmPromptLabel}
                </p>
                <blockquote className="lc26-quote">“{p.hooks[0]}”</blockquote>
                <OrganicCtaLink
                  href={loteCompradorTrio2IdeaHref(p.id, p.hooks[0])}
                  source={campaign}
                  placement="house_film"
                  className="lc26-btn-sm"
                >
                  {p.filmCtaLabel}
                </OrganicCtaLink>
              </div>
            </div>
          </section>
        ) : null}

        <section className="lc26-sec" aria-labelledby="hooks-heading">
          <h2 id="hooks-heading" className="lc26-h2">{p.hooksTitle}</h2>
          <p className="lc26-sub">{p.hooksSub}</p>
          <div className="lc26-hooks">
            {p.hooks.map((hook, idx) => (
              <div key={hook} className="lc26-card lc26-hook">
                <p>“{hook}”</p>
                <OrganicCtaLink
                  href={loteCompradorTrio2IdeaHref(p.id, hook)}
                  source={campaign}
                  placement={`hook_${idx + 1}`}
                  className="lc26-link"
                >
                  {p.ctaLabel}
                </OrganicCtaLink>
              </div>
            ))}
          </div>
        </section>

        <section className="lc26-sec" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="lc26-h2">{p.faqTitle}</h2>
          <div className="lc26-faq">
            {resolvedFaqs.map(({ q, a }) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lc26-pricing">
          <p>
            {p.pricingBannerPrefix}
            <strong>{starterPorMes(p.lang)}</strong>
            {p.pricingBannerSuffix}
          </p>
          <Link href="/pricing" className="lc26-link">{p.pricingLinkLabel}</Link>
        </section>
      </div>
      <Footer />
    </main>
  )
}
