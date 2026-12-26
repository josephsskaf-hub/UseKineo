import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { PAGINA_CLARA_CLASSE } from '@/lib/seo/paginasIaClaras2110'
import PhotoToVideoHeroCta, { PhotoToVideoActionLink } from './PhotoToVideoHeroCta'
import { dataDoPreco, dataPorExtenso } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import {
  PHOTO_TO_VIDEO_ANIMATE_ENGINE,
  PHOTO_TO_VIDEO_FIRST_SENTENCE,
  PHOTO_TO_VIDEO_PAGE_LIVE,
  PHOTO_TO_VIDEO_PATH,
  PHOTO_TO_VIDEO_REVIEWED_ISO,
  PHOTO_TO_VIDEO_STEPS,
  photoToVideoComparisonRows,
  photoToVideoEntryHref,
  photoToVideoExamples,
  photoToVideoFaq,
  photoToVideoPlanSummary,
} from '@/lib/seo/photoToVideo1012'

export const dynamic = 'force-static'

const CANONICAL = `https://www.usekineo.com${PHOTO_TO_VIDEO_PATH}`

export const metadata: Metadata = {
  title: 'AI Photo to Video Generator — Turn Any Photo Into a 5-Second Clip | Kineo',
  description: `${PHOTO_TO_VIDEO_FIRST_SENTENCE} Animate portraits, old photos, pets or products with ${PHOTO_TO_VIDEO_ANIMATE_ENGINE}.`,
  alternates: { canonical: CANONICAL },
  robots: PHOTO_TO_VIDEO_PAGE_LIVE ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    title: 'AI Photo to Video Generator | Kineo',
    description: PHOTO_TO_VIDEO_FIRST_SENTENCE,
    url: CANONICAL,
    type: 'website',
  },
}

const PAGE_CSS = `
.kpl[data-kineo="ai-photo-to-video-page"]{background:var(--sp-base,var(--kpl-bg,#121416))!important;color:var(--sp-text,var(--kpl-text,#f2f0eb))!important}
.kpl .ptv-wrap{max-width:920px;margin:0 auto;padding:clamp(32px,5vw,56px) 20px 80px;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-head{text-align:center}
.kpl .ptv-kicker{font-size:.76rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sp-action,var(--kpl-accent,#f0a44a));margin:0 0 10px}
.kpl .ptv-head h1{font-size:clamp(2rem,4.6vw,3.1rem);font-weight:750;letter-spacing:-.03em;line-height:1.08;margin:0 0 14px;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-lead{font-size:clamp(1.02rem,2vw,1.16rem);line-height:1.6;color:var(--sp-muted,var(--kpl-muted,#aeb3b8));max-width:680px;margin:0 auto}
.kpl .ptv-reviewed{font-size:.82rem;color:var(--sp-muted,var(--kpl-muted,#aeb3b8));margin:12px 0 0}
.kpl .ptv-sec{margin-top:48px}
.kpl .ptv-sec h2{font-size:clamp(1.3rem,2.6vw,1.65rem);font-weight:700;letter-spacing:-.02em;margin:0 0 14px;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-sec-sub{margin:0 0 18px;font-size:.94rem;line-height:1.6;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.kpl .ptv-card{border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:14px;background:var(--sp-paper,var(--kpl-card,#1b1e21));padding:18px;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-step-n{width:30px;height:30px;border-radius:8px;background:color-mix(in srgb,var(--sp-action,#f0a44a) 16%,var(--sp-paper,#1b1e21));color:var(--sp-action,var(--kpl-accent,#f0a44a));font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-bottom:10px}
.kpl .ptv-card h3{margin:0 0 6px;font-size:1rem;font-weight:750;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-card p{margin:0;font-size:.9rem;line-height:1.55;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-table-wrap{overflow-x:auto;border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:14px;background:var(--sp-paper,var(--kpl-card,#1b1e21))}
.kpl .ptv-table{width:100%;border-collapse:collapse;font-size:.92rem;text-align:left}
.kpl .ptv-table th,.kpl .ptv-table td{padding:12px 14px;border-top:1px solid var(--sp-rule,var(--kpl-line,#596068));vertical-align:top;line-height:1.5}
.kpl .ptv-table thead th{border-top:0;font-size:.78rem;letter-spacing:.08em;text-transform:uppercase;color:var(--sp-muted,var(--kpl-muted,#aeb3b8));font-weight:800}
.kpl .ptv-table tbody th{font-weight:700;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-table tbody td{color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-examples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.kpl .ptv-ex{border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:16px;background:var(--sp-paper,var(--kpl-card,#1b1e21));overflow:hidden;display:flex;flex-direction:column}
.kpl .ptv-ex-media{position:relative;aspect-ratio:9/16;background:#0c0d0f}
.kpl .ptv-ex video{width:100%;height:100%;object-fit:cover;display:block}
.kpl .ptv-badge{position:absolute;top:10px;left:10px;padding:4px 9px;border-radius:999px;background:rgba(12,13,15,.8);color:#f2f0eb;border:1px solid rgba(255,255,255,.18);font-size:.72rem;font-weight:750;letter-spacing:.04em}
.kpl .ptv-ex-body{padding:14px;display:flex;flex-direction:column;gap:6px;flex:1}
.kpl .ptv-ex-body h3{margin:0;font-size:1rem;font-weight:750;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-ex-body p{margin:0;font-size:.86rem;line-height:1.5;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-ex-note{font-size:.76rem!important;opacity:.88}
.kpl .ptv-ex-link{margin-top:auto;padding-top:8px;font-size:.86rem;font-weight:750;color:var(--sp-action,var(--kpl-accent,#f0a44a));text-decoration:none}
.kpl .ptv-ex-link:hover{text-decoration:underline}
.kpl .ptv-faq{display:flex;flex-direction:column;gap:10px}
.kpl .ptv-faq-item{border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:14px;background:var(--sp-paper,var(--kpl-card,#1b1e21));padding:16px 18px}
.kpl .ptv-faq-item h3{margin:0 0 6px;font-size:1rem;font-weight:750;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-faq-item p{margin:0;font-size:.92rem;line-height:1.6;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-bottom{margin-top:44px;text-align:center;border:1px solid var(--sp-rule,var(--kpl-line,#596068));border-radius:18px;background:var(--sp-paper,var(--kpl-card,#1b1e21));padding:28px 20px}
.kpl .ptv-bottom h2{margin:0 0 8px;font-size:1.35rem;color:var(--sp-text,var(--kpl-text,#f2f0eb))}
.kpl .ptv-bottom p{margin:0 0 18px;font-size:.94rem;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-bottom-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:12px 24px;border-radius:11px;background:var(--sp-action,var(--kpl-accent,#f0a44a));color:var(--sp-action-ink,var(--kpl-on-accent,#1c1205));font-weight:800;font-size:.96rem;text-decoration:none}
.kpl .ptv-links{margin-top:28px;text-align:center;font-size:.86rem;color:var(--sp-muted,var(--kpl-muted,#aeb3b8))}
.kpl .ptv-links a{color:var(--sp-action,var(--kpl-accent,#f0a44a));font-weight:700;text-decoration:none}
@media(max-width:760px){
  .kpl .ptv-steps,.kpl .ptv-examples{grid-template-columns:1fr}
  .kpl .ptv-ex-media{aspect-ratio:4/5;max-height:360px}
}
`

export default function AiPhotoToVideoPage() {
  if (!PHOTO_TO_VIDEO_PAGE_LIVE) notFound()

  const summary = photoToVideoPlanSummary()
  const rows = photoToVideoComparisonRows()
  const examples = photoToVideoExamples()
  const faq = photoToVideoFaq()

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Kineo AI Photo to Video',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    url: CANONICAL,
    dateModified: dataDoPreco(PHOTO_TO_VIDEO_REVIEWED_ISO),
    description: PHOTO_TO_VIDEO_FIRST_SENTENCE,
  }

  return (
    <main className={PAGINA_CLARA_CLASSE} data-kineo="ai-photo-to-video-page">
      <PaginaClaraTopo primaryAction={{ href: photoToVideoEntryHref(false, 'bring_to_life'), label: 'Animate a photo' }} />
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="ptv-wrap">
        <header className="ptv-head">
          <p className="ptv-kicker">AI Photo to Video · Kineo Animate</p>
          <h1>AI Photo to Video Generator</h1>
          <p className="ptv-lead" data-kineo="photo-to-video-direct-answer">
            {PHOTO_TO_VIDEO_FIRST_SENTENCE}
          </p>
          <p className="ptv-reviewed">
            Updated <time dateTime={dataDoPreco(PHOTO_TO_VIDEO_REVIEWED_ISO)}>{dataPorExtenso(dataDoPreco(PHOTO_TO_VIDEO_REVIEWED_ISO))}</time> · Powered by{' '}
            {PHOTO_TO_VIDEO_ANIMATE_ENGINE}
          </p>
          <PhotoToVideoHeroCta summary={summary} />
        </header>

        <section className="ptv-sec" aria-labelledby="ptv-steps-title">
          <h2 id="ptv-steps-title">How it works in 3 steps</h2>
          <div className="ptv-steps">
            {PHOTO_TO_VIDEO_STEPS.map((step) => (
              <article key={step.n} className="ptv-card">
                <div className="ptv-step-n" aria-hidden="true">
                  {step.n}
                </div>
                <h3>{step.t}</h3>
                <p>{step.d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="ptv-sec" aria-labelledby="ptv-table-title">
          <h2 id="ptv-table-title">What it does, credits and real engine</h2>
          <p className="ptv-sec-sub">
            Credit counts and plan prices below are read directly from Kineo&apos;s billing table. Animating a photo
            uses credits from your balance ({summary.animateCost} credits per clip).
          </p>
          <div className="ptv-table-wrap">
            <table className="ptv-table" data-kineo="photo-to-video-table">
              <thead>
                <tr>
                  <th scope="col">What it does</th>
                  <th scope="col">Cost</th>
                  <th scope="col">Real engine</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.whatItDoes}>
                    <th scope="row">{row.whatItDoes}</th>
                    <td>{row.cost}</td>
                    <td>{row.engine}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ptv-sec" aria-labelledby="ptv-examples-title">
          <h2 id="ptv-examples-title">Real photo-to-video examples made in Kineo</h2>
          <p className="ptv-sec-sub">
            Every clip below was rendered in Kineo from a single still image. Each card shows the real engine that
            generated that sample.
          </p>
          <div className="ptv-examples" data-kineo="photo-to-video-examples">
            {examples.map((ex) => (
              <article key={ex.key} className="ptv-ex">
                <div className="ptv-ex-media">
                  <video
                    controls
                    playsInline
                    muted
                    preload="none"
                    src={ex.video}
                    poster={ex.poster}
                    aria-label={ex.title}
                  />
                  <span className="ptv-badge" data-engine-seal={ex.engineLabel}>
                    {ex.engineLabel}
                  </span>
                </div>
                <div className="ptv-ex-body">
                  <h3>{ex.title}</h3>
                  <p>{ex.sub}</p>
                  <p className="ptv-ex-note">{ex.note}</p>
                  <PhotoToVideoActionLink
                    className="ptv-ex-link"
                    effect={ex.effectParam}
                    placement={`example_${ex.key}`}
                  >
                    Try in Animate →
                  </PhotoToVideoActionLink>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ptv-sec" aria-labelledby="ptv-faq-title">
          <h2 id="ptv-faq-title">AI Photo to Video: frequently asked questions</h2>
          <div className="ptv-faq" data-kineo="photo-to-video-faq">
            {faq.map((item) => (
              <article key={item.q} className="ptv-faq-item">
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="ptv-bottom">
          <h2>Ready to animate your photo?</h2>
          <p>
            {summary.animateCost} credits per clip on {PHOTO_TO_VIDEO_ANIMATE_ENGINE}. Plans start at{' '}
            {summary.starterPrice}/month ({summary.starterCredits} credits · {summary.starterClips} clips).
          </p>
          <PhotoToVideoActionLink
            className="ptv-bottom-btn"
            effect="bring_to_life"
            placement="bottom_cta"
          >
            Open Kineo Animate →
          </PhotoToVideoActionLink>
        </section>

        <p className="ptv-links">
          Looking for a narrated multi-scene story?{' '}
          <Link href="/ai-short-film-generator">AI short film generator</Link> ·{' '}
          <Link href="/free-ai-shorts/cartoon">AI 3D cartoon Shorts</Link> ·{' '}
          <Link href="/pricing">Plans &amp; pricing</Link>
        </p>
      </div>

      <Footer />
    </main>
  )
}
