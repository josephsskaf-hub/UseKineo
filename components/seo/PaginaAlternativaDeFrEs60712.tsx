// KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 — componente de servidor das 6 páginas de alternativa a InVideo AI / CapCut
// em país comprador (2 de · 2 fr · 2 es).
// Padrão nativo da casa (claro + escuro) com selo do motor (.lc27-badge) FORA do <video>, atalho /pricing no hero,
// proteção 375px no cabeçalho, bloco honesto "Quando ficar / Quando mudar", fatos do rival com fonte oficial e data
// (LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO, zero preço de concorrente chutado) e todos os números da Kineo derivados em runtime.
// KINEO-LIGA-PAGINAS-COMPRADOR-1012 — preço e lista de motores no idioma da página (lib/seo/compradorLocal1012), aviso de
// preço de referência em USD, as línguas que os motores de voz própria falam (HOLLYWOOD_LANGUAGES), os dois links de fonte
// do rival (início e preços) e o aviso de motor antigo quando o selo do filme não está mais na lista pública.
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { CITATION_BASE } from '@/lib/growth/citationAnswers'
import { KINEO_ENGINE_LIST } from '@/lib/growth/vsRivaisAnswers'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { motoresNoIdioma, precoDeReferencia, starterPorMes } from '@/lib/seo/compradorLocal1012'
import { houseFilms } from '@/lib/seo/houseFilmIdeas'
import { PAGINA_CLARA_CLASSE } from '@/lib/seo/paginasIaClaras2110'
import { HOLLYWOOD_LANGUAGES, NARRATION_LANGUAGES } from '@/lib/textLanguage'
import {
  LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO,
  loteAlternativaAberto,
  loteAlternativaIdeaHref,
  loteAlternativaPage,
  loteAlternativaRobots,
  type LoteAlternativaDeFrEs6Id,
  type LoteAlternativaFaq,
  type LoteAlternativaLang,
  type LoteAlternativaRow,
} from '@/lib/seo/loteAlternativasDeFrEs60712'

const PAGE_CSS = [
  '.lc27{max-width:920px;margin:0 auto;padding:36px 20px 72px;color:var(--kpl-text);font-family:var(--font-sans),Arial,sans-serif}',
  '.lc27-hero{text-align:center;max-width:760px;margin:0 auto}',
  '.lc27-eyebrow{margin:0 0 10px;color:var(--kpl-accent);font-size:12px;font-weight:750;letter-spacing:.1em;text-transform:uppercase}',
  '.lc27-h1{margin:0 0 14px;font-size:clamp(1.85rem,4.6vw,2.75rem);font-weight:750;letter-spacing:-.03em;line-height:1.12;color:var(--kpl-text)}',
  '.lc27-lead{margin:0 auto 22px;color:var(--kpl-body);font-size:1.04rem;line-height:1.62;max-width:700px}',
  '.lc27-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center}',
  '.lc27-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:13px 26px;border-radius:12px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:1rem;text-decoration:none;letter-spacing:-.01em}',
  '.lc27-btn-sec{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;border-radius:12px;border:1px solid var(--kpl-line);background:var(--kpl-card);color:var(--kpl-text)!important;font-weight:750;font-size:.98rem;text-decoration:none}',
  '.lc27-btn-sm{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:10px;background:var(--kpl-accent);color:var(--kpl-on-accent)!important;font-weight:750;font-size:.94rem;text-decoration:none}',
  '.lc27-helper{margin:12px auto 0;max-width:620px;color:var(--kpl-muted);font-size:.86rem;line-height:1.5}',
  '.lc27-source{margin:10px auto 0;max-width:640px;color:var(--kpl-muted);font-size:.8rem;line-height:1.5}',
  '.lc27-sec{margin-top:44px}',
  '.lc27-h2{margin:0 0 8px;font-size:clamp(1.25rem,2.6vw,1.5rem);font-weight:750;letter-spacing:-.02em;color:var(--kpl-text);text-align:center}',
  '.lc27-sub{margin:0 auto 18px;max-width:640px;text-align:center;color:var(--kpl-muted);font-size:.94rem;line-height:1.55}',
  '.lc27-card{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:16px;padding:20px}',
  '.lc27-fit{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}',
  '.lc27-fit-kineo{border-color:var(--kpl-accent-line,rgba(10,92,255,0.35));background:var(--kpl-accent-soft,var(--kpl-card))}',
  '.lc27-tbl-wrap{overflow-x:auto;border:1px solid var(--kpl-line);border-radius:14px;background:var(--kpl-card)}',
  '.lc27-tbl{width:100%;border-collapse:collapse;font-size:.93rem;line-height:1.55;text-align:left}',
  '.lc27-tbl th,.lc27-tbl td{padding:13px 16px;border-bottom:1px solid var(--kpl-line);vertical-align:top}',
  '.lc27-tbl th{background:var(--kpl-zebra);color:var(--kpl-text);font-weight:750;font-size:.86rem;letter-spacing:.01em}',
  '.lc27-tbl td{color:var(--kpl-body)}',
  '.lc27-tbl td:first-child{color:var(--kpl-text);font-weight:700;white-space:nowrap}',
  '.lc27-tbl tr:last-child td{border-bottom:none}',
  '.lc27-steps{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc27-step-n{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--kpl-accent-soft);color:var(--kpl-accent);font-weight:800;font-size:.85rem;margin-bottom:10px}',
  '.lc27-step-t{margin:0 0 6px;font-size:1rem;font-weight:750;color:var(--kpl-text)}',
  '.lc27-step-b{margin:0;color:var(--kpl-body);font-size:.92rem;line-height:1.55}',
  '.lc27-film{display:grid;gap:22px;grid-template-columns:minmax(220px,280px) minmax(0,1fr);align-items:start}',
  '.lc27-vid{position:relative;aspect-ratio:9/16;overflow:hidden;border-radius:12px;background:#000;width:100%;max-width:280px;justify-self:center}',
  '.lc27-vid video{display:block;width:100%;height:100%;object-fit:cover}',
  '.lc27-badge{display:inline-flex;align-items:center;margin:0 0 10px;border-radius:999px;border:1px solid var(--kpl-line);background:var(--kpl-zebra);padding:4px 10px;font-size:11px;font-weight:750;letter-spacing:.05em;color:var(--kpl-muted);text-transform:uppercase}',
  '.lc27-honest{margin:0 0 14px;padding:10px 14px;border-radius:10px;border:1px solid var(--kpl-line);background:var(--kpl-zebra);color:var(--kpl-body);font-size:.88rem;line-height:1.5}',
  '.lc27-quote{margin:0 0 16px;padding:12px 14px;border-left:3px solid var(--kpl-accent);background:var(--kpl-zebra);border-radius:0 10px 10px 0;color:var(--kpl-text);font-size:.95rem;line-height:1.55}',
  '.lc27-hooks{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lc27-hook{display:flex;flex-direction:column;justify-content:space-between;gap:14px}',
  '.lc27-hook p{margin:0;color:var(--kpl-text);font-size:.94rem;line-height:1.55}',
  '.lc27-faq{display:grid;gap:10px}',
  '.lc27-faq details{background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:14px;padding:14px 18px}',
  '.lc27-faq summary{cursor:pointer;font-weight:700;color:var(--kpl-text);font-size:.97rem;line-height:1.45}',
  '.lc27-faq p{margin:10px 0 0;color:var(--kpl-body);font-size:.93rem;line-height:1.6}',
  '.lc27-pricing{margin-top:44px;text-align:center;background:var(--kpl-card);border:1px solid var(--kpl-line);border-radius:16px;padding:22px 20px}',
  '.lc27-pricing p{margin:0 0 12px;color:var(--kpl-body);font-size:.96rem;line-height:1.55}',
  '.lc27-link{color:var(--kpl-accent);font-weight:750;text-decoration:none}',
  '.lc27-link:hover{text-decoration:underline}',
  '@media (max-width:780px){.lc27{padding:26px 14px 56px}.lc27-steps,.lc27-hooks,.lc27-film,.lc27-fit{grid-template-columns:1fr}.lc27-tbl{table-layout:fixed;font-size:.82rem}.lc27-tbl th,.lc27-tbl td{padding:9px 8px;word-break:break-word}.lc27-tbl td:first-child{white-space:normal;width:24%}}',
  '@media (max-width:420px){.kpn-in{gap:10px!important;padding-right:12px!important}.kpn-right>.kpn-cta{padding:4px 10px!important;font-size:12.5px!important;max-width:calc(100vw - 172px);white-space:normal!important;text-align:center;line-height:1.15;min-height:36px;height:auto!important}}',
].join('')

// As línguas que os motores de voz própria narram saem de HOLLYWOOD_LANGUAGES; aqui só o nome de cada uma no idioma da página.
const NOME_DA_LINGUA: Record<'de' | 'fr', Record<string, string>> = {
  de: { en: 'Englisch', pt: 'Portugiesisch', es: 'Spanisch' },
  fr: { en: 'anglais', pt: 'portugais', es: 'espagnol' },
}

function juntarNomes(nomes: readonly string[], conj: string): string {
  return nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')}${conj}${nomes[nomes.length - 1]}`
}

/** Standard uses the same video model across narration languages. */
function avisoVozPropria(lang: LoteAlternativaLang): string {
  if (lang !== 'de' && lang !== 'fr') return ''
  if ((HOLLYWOOD_LANGUAGES as readonly string[]).includes(lang)) return ''
  const nomes = HOLLYWOOD_LANGUAGES.map(
    (code) => NOME_DA_LINGUA[lang][code] ?? NARRATION_LANGUAGES.find((l) => l.code === code)?.native ?? code,
  )
  if (lang === 'de') {
    return `Das Standardvideo nutzt ${STANDARD_FILM_NAME} mit deutscher Erzählstimme. Die übrigen Modelle mit eigener Stimme unterstützen nur ${juntarNomes(nomes, ' und ')}.`
  }
  return `Le film Standard utilise ${STANDARD_FILM_NAME} avec une narration en français. Les autres modèles à voix intégrée proposent uniquement ${juntarNomes(nomes, ' et ')}.`
}

function dynamicEnginesCell(lang: LoteAlternativaLang): string {
  const motores = motoresNoIdioma(lang)
  const aviso = avisoVozPropria(lang)
  if (lang === 'de') return `Generierte Szenen mit den aktuellen Kineo-Motoren (${motores}). ${aviso}`
  if (lang === 'fr') return `Scènes générées sur les moteurs actuels de Kineo (${motores}). ${aviso}`
  return `Escenas generadas con los motores actuales de Kineo (${motores}).`
}

function dynamicTrialAndPlansCell(lang: LoteAlternativaLang): string {
  const preco = starterPorMes(lang)
  if (lang === 'de') {
    return `Erster ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern (mit Wasserzeichen); MP4 ohne Wasserzeichen in bezahlten Plänen ab ${preco}.`
  }
  if (lang === 'fr') {
    return `Premier film test de ${TRIAL_FREE_FILM_SECONDS} s gratuit dans les pays éligibles (avec filigrane) ; MP4 sans filigrane avec une offre payante, dès ${preco}.`
  }
  return `Primer video de prueba de ${TRIAL_FREE_FILM_SECONDS} s gratis en países compatibles (con marca de agua); MP4 sin marca de agua en planes de pago desde ${preco}.`
}

function dynamicFaqAnswer(lang: LoteAlternativaLang, dynamic: LoteAlternativaFaq['dynamic']): string {
  if (dynamic === 'trial') {
    const preco = starterPorMes(lang)
    if (lang === 'de') {
      return `Ja: Neue Konten erhalten ihren ersten ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Testfilm kostenlos in unterstützten Ländern, mit Wasserzeichen und ohne Kreditkarte. Bezahlte Pläne starten ab ${preco} und entfernen das Wasserzeichen. ${precoDeReferencia(lang)}`
    }
    if (lang === 'fr') {
      return `Oui : les nouveaux comptes bénéficient d’un premier film test de ${TRIAL_FREE_FILM_SECONDS} s gratuit dans les pays éligibles, avec filigrane et sans carte bancaire. Les offres payantes commencent à ${preco} pour exporter sans filigrane. ${precoDeReferencia(lang)}`
    }
    return `Sí: las nuevas cuentas pueden crear su primer video de prueba de ${TRIAL_FREE_FILM_SECONDS} s gratis en países compatibles, con marca de agua y sin tarjeta. Los planes de pago empiezan desde ${preco} para exportar sin marca de agua. ${precoDeReferencia(lang)}`
  }
  if (dynamic === 'engines') {
    const motores = motoresNoIdioma(lang)
    const aviso = avisoVozPropria(lang)
    if (lang === 'de') {
      return `Du wählst das Modell direkt im Studio aus den aktuellen Kineo-Motoren: ${motores}. Kineo unterstützt ${NARRATION_LANGUAGES.length} Erzählsprachen inklusive Deutsch. ${aviso}`
    }
    if (lang === 'fr') {
      return `Vous choisissez le moteur directement dans Studio parmi les moteurs actuels de Kineo : ${motores}. Kineo prend en charge ${NARRATION_LANGUAGES.length} langues de narration dont le français. ${aviso}`
    }
    return `Eliges el motor directamente en el estudio entre los motores actuales de Kineo: ${motores}. Kineo admite narración y subtítulos en ${NARRATION_LANGUAGES.length} idiomas, incluido el español.`
  }
  return ''
}

/** Aviso honesto quando o selo do filme de exemplo é de um motor que saiu da lista pública atual. */
function avisoMotorAntigo(lang: LoteAlternativaLang, engineName: string): string {
  if (KINEO_ENGINE_LIST.includes(engineName)) return ''
  if (lang === 'de') return `Erstellt mit einem früheren Motor (${engineName}), der heute nicht mehr zur Auswahl steht.`
  if (lang === 'fr') return `Réalisé avec un ancien moteur (${engineName}), qui n’est plus proposé aujourd’hui.`
  return `Creado con un motor anterior (${engineName}), que hoy ya no está disponible.`
}

function resolveRowKineo(lang: LoteAlternativaLang, row: LoteAlternativaRow): string {
  if (row.dynamic === 'engines') return dynamicEnginesCell(lang)
  if (row.dynamic === 'trial_and_plans') return dynamicTrialAndPlansCell(lang)
  return row.kineo
}

export function loteAlternativaMetadata(id: LoteAlternativaDeFrEs6Id): Metadata {
  const p = loteAlternativaPage(id)
  const url = `${CITATION_BASE}${p.path}`
  return {
    title: { absolute: `${p.title} | Kineo` },
    description: p.description,
    alternates: { canonical: url },
    openGraph: { title: p.title, description: p.description, url, type: 'website' },
    robots: loteAlternativaRobots(id),
  }
}

export default function PaginaAlternativaDeFrEs60712({ id }: { id: LoteAlternativaDeFrEs6Id }) {
  if (!loteAlternativaAberto(id)) notFound()
  const p = loteAlternativaPage(id)
  const film = houseFilms().find((f) => f.id === p.filmId)
  const campaign = `seo_alternativa_defres_0712_${p.id}`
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
      data-kineo="lote-alternativas-de-fr-es-6-0712"
      data-page-id={p.id}
      data-rival={p.rival}
      data-rivals-checked={LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}
      style={{ minHeight: '100vh', background: 'var(--kpl-bg)', color: 'var(--kpl-text)' }}
    >
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }}
      />

      <PaginaClaraTopo primaryAction={{ href: loteAlternativaIdeaHref(p.id), label: p.navCtaLabel }} />

      <div className="lc27">
        <header className="lc27-hero">
          <p className="lc27-eyebrow">{p.eyebrow}</p>
          <h1 className="lc27-h1">{p.h1}</h1>
          <p className="lc27-lead">{p.lead}</p>
          <div className="lc27-actions">
            <OrganicCtaLink href={loteAlternativaIdeaHref(p.id)} source={campaign} placement="hero" className="lc27-btn">
              {p.ctaLabel}
            </OrganicCtaLink>
            <Link href="/pricing" className="lc27-btn-sec" data-kineo="hero-pricing-shortcut">
              {p.heroPricingLabel}
            </Link>
          </div>
          <p className="lc27-helper">
            {p.ctaHelperPrefix} {TRIAL_FREE_FILM_SECONDS} s {p.ctaHelperSuffix}{' '}
            {p.lang === 'de'
              ? `Bezahlte Pläne ab ${starterPorMes(p.lang)}.`
              : p.lang === 'fr'
                ? `Offres payantes dès ${starterPorMes(p.lang)}.`
                : `Planes de pago desde ${starterPorMes(p.lang)}.`}{' '}
            {precoDeReferencia(p.lang)}
          </p>
          <p className="lc27-source" data-kineo="rival-sources-home-and-pricing">
            {p.sourceNotePrefix}{' '}
            <a href={p.rivalHomeUrl} target="_blank" rel="noopener noreferrer" className="lc27-link">
              {p.rivalHomeUrl.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}
            </a>
            {' · '}
            <a href={p.rivalPricingUrl} target="_blank" rel="noopener noreferrer" className="lc27-link">
              {p.sourceNoteLinkLabel}
            </a>
          </p>
        </header>

        {film ? (
          <section className="lc27-sec" aria-labelledby="alt-film-heading">
            <h2 id="alt-film-heading" className="lc27-h2">
              {p.filmSectionTitle}
            </h2>
            <p className="lc27-sub">{p.filmSectionSub}</p>
            <div className="lc27-card lc27-film">
              <div className="lc27-vid">
                <video src={film.previewPath} poster={film.posterPath} controls playsInline preload="metadata" />
              </div>
              <div>
                <span className="lc27-badge" data-kineo="engine-badge-outside-video">
                  {film.engineName}
                </span>
                <p className="lc27-honest" data-kineo="film-honest-note">
                  {p.filmHonestNote} {avisoMotorAntigo(p.lang, film.engineName)}
                </p>
                <p style={{ margin: '0 0 8px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--kpl-muted)' }}>
                  {p.filmPromptLabel}
                </p>
                <blockquote className="lc27-quote">{p.defaultPrompt}</blockquote>
                <OrganicCtaLink
                  href={loteAlternativaIdeaHref(p.id, p.defaultPrompt)}
                  source={campaign}
                  placement="film_proof"
                  className="lc27-btn-sm"
                >
                  {p.filmCtaLabel}
                </OrganicCtaLink>
              </div>
            </div>
          </section>
        ) : null}

        <section className="lc27-sec" aria-labelledby="alt-table-heading">
          <h2 id="alt-table-heading" className="lc27-h2">
            {p.tableTitle}
          </h2>
          <p className="lc27-sub">{p.tableSub}</p>
          <div className="lc27-tbl-wrap">
            <table className="lc27-tbl">
              <thead>
                <tr>
                  <th>{p.tableCols[0]}</th>
                  <th>{p.tableCols[1]}</th>
                  <th>{p.tableCols[2]}</th>
                </tr>
              </thead>
              <tbody>
                {p.tableRows.map((row) => (
                  <tr key={row.criterion}>
                    <td>{row.criterion}</td>
                    <td>{row.rival}</td>
                    <td>{resolveRowKineo(p.lang, row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lc27-sec" aria-labelledby="alt-fit-heading">
          <h2 id="alt-fit-heading" className="lc27-h2">
            {p.fitTitle}
          </h2>
          <div className="lc27-fit">
            <article className="lc27-card">
              <h3 className="lc27-step-t">{p.stayWithRivalTitle}</h3>
              <p className="lc27-step-b">{p.stayWithRivalBody}</p>
            </article>
            <article className="lc27-card lc27-fit-kineo">
              <h3 className="lc27-step-t">{p.switchToKineoTitle}</h3>
              <p className="lc27-step-b">{p.switchToKineoBody}</p>
            </article>
          </div>
        </section>

        <section className="lc27-sec" aria-labelledby="alt-steps-heading">
          <h2 id="alt-steps-heading" className="lc27-h2">
            {p.stepsTitle}
          </h2>
          <div className="lc27-steps">
            {p.steps.map((s) => (
              <article key={s.n} className="lc27-card">
                <span className="lc27-step-n">{s.n}</span>
                <h3 className="lc27-step-t">{s.title}</h3>
                <p className="lc27-step-b">{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lc27-sec" aria-labelledby="alt-hooks-heading">
          <h2 id="alt-hooks-heading" className="lc27-h2">
            {p.hooksTitle}
          </h2>
          <p className="lc27-sub">{p.hooksSub}</p>
          <div className="lc27-hooks">
            {p.hooks.map((hook, idx) => (
              <article key={hook} className="lc27-card lc27-hook">
                <p>“{hook}”</p>
                <OrganicCtaLink
                  href={loteAlternativaIdeaHref(p.id, hook)}
                  source={campaign}
                  placement={`hook_${idx + 1}`}
                  className="lc27-btn-sm"
                >
                  {p.filmCtaLabel}
                </OrganicCtaLink>
              </article>
            ))}
          </div>
        </section>

        <section className="lc27-sec" aria-labelledby="alt-faq-heading">
          <h2 id="alt-faq-heading" className="lc27-h2">
            {p.faqTitle}
          </h2>
          <div className="lc27-faq">
            {resolvedFaqs.map(({ q, a }) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lc27-pricing" aria-label={p.lang === 'de' ? 'Preise' : p.lang === 'fr' ? 'Tarifs' : 'Precios'}>
          <p>
            {p.pricingBannerPrefix}{' '}
            <strong>{starterPorMes(p.lang)}</strong>
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--kpl-muted)' }}>{precoDeReferencia(p.lang)}</p>
          <Link href="/pricing" className="lc27-link">
            {p.pricingBannerLink}
          </Link>
        </section>
      </div>

      <Footer />
    </main>
  )
}
