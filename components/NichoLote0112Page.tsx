// KINEO-SEO-LOTE-0112 — a página de nicho do doc 14E (lote 1, inglês): moldura clara da casa (PaginaClaraTopo, mesmo tema claro/escuro
// das /free-ai-shorts/<nicho>), o filme REAL da casa pelo NicheHouseFilm com o botão "Use this idea" levando a ideia ao /create/film,
// 3 ganchos com o mesmo botão, FAQ de 4 perguntas com schema FAQPage e o link para /pricing. Nada renderiza sozinho, nada cobra.
// LIGADA OU ESCONDIDA pela lista de lib/seo/seoLote0112.ts (dono 01/12, opção A): fora da lista, 404 em produção e noindex.
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import NicheHouseFilm from '@/components/NicheHouseFilm'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { KINEO_ENGINE_LIST, KINEO_FREE_FILM_LINE } from '@/lib/growth/vsRivaisAnswers'
import { CITATION_BASE, CITATION_WATERMARK } from '@/lib/growth/citationAnswers'
import { STARTER_MO } from '@/lib/marketingPrice'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { houseFilms } from '@/lib/seo/houseFilmIdeas'
import { nichoLote0112, type NichoLote0112, type NichoLote0112Slug } from '@/lib/seo/nichosLote0112'
import { PAGINA_CLARA, PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110'
import { nichoLote0112Ligado, seoLote0112Aberto, seoLote0112Robots } from '@/lib/seo/seoLote0112'

export const NICHO_LOTE_0112_CTA = 'Use this idea →'

/** O destino do "Use this idea": a caixa do filme (/create/film) com a ideia preenchida e a campanha do nicho. Não gera nada sozinho. */
export function nichoLote0112IdeaHref(slug: NichoLote0112Slug, idea: string, placement: string): string {
  const q = new URLSearchParams({ prompt: idea.trim().slice(0, 4000), intent_campaign: `seo_nicho0112_${slug.replace(/-/g, '_')}`, utm_source: 'seo', utm_medium: 'organic', utm_content: placement })
  return `/create/film?${q.toString()}`
}

export function nichoLote0112Metadata(slug: NichoLote0112Slug): Metadata {
  const n = nichoLote0112(slug)
  const url = `${CITATION_BASE}/${n.slug}`
  return {
    title: { absolute: `${n.title} | Kineo` },
    description: n.description,
    alternates: { canonical: url },
    openGraph: { title: n.title, description: n.description, url, type: 'website' },
    robots: seoLote0112Robots(nichoLote0112Ligado(slug)),
  }
}

function faqs(n: NichoLote0112): { q: string; a: string }[] {
  return [
    { q: `Can I make a ${n.label} Short for free?`, a: `Yes: on Kineo, ${KINEO_FREE_FILM_LINE}, with no card. ${CITATION_WATERMARK}` },
    { q: 'Which AI video engines does Kineo use?', a: `You pick the engine by name: ${KINEO_ENGINE_LIST}. Every scene is generated, not matched from stock.` },
    { q: 'Can the narration be in another language?', a: `Yes. Kineo narrates in ${NARRATION_LANGUAGES.length} languages, and the captions follow the narration language.` },
    n.faq,
  ]
}

const CARD = { background: '#FFFFFF', border: '1px solid #E4E4E0' } as const

export default function NichoLote0112Page({ slug }: { slug: NichoLote0112Slug }) {
  if (!seoLote0112Aberto(nichoLote0112Ligado(slug))) notFound()
  const n = nichoLote0112(slug)
  const film = houseFilms().find((f) => f.id === n.filmId)
  const campaign = `seo_nicho0112_${n.slug.replace(/-/g, '_')}`
  const list = faqs(n)
  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: list.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  return (
    <main className={PAGINA_CLARA_CLASSE} data-kineo="nicho-lote-0112" data-nicho={n.slug} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }} />
      <PaginaClaraTopo primaryAction={{ href: nichoLote0112IdeaHref(n.slug, n.hooks[0], 'nav'), label: 'Make a film' }} />
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '36px 18px 64px' }}>
        <header style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 8px', color: '#0A5CFF', fontSize: 12, fontWeight: 750, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Narrated vertical films · 9:16</p>
          <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.8rem)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1, margin: '0 0 14px', color: '#0E1116' }}>{n.h1}</h1>
          <p style={{ color: '#2A2F37', fontSize: '1.05rem', lineHeight: 1.6, margin: '0 auto 20px', maxWidth: 640 }}>{n.intro}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, alignItems: 'center' }}>
            <OrganicCtaLink href={nichoLote0112IdeaHref(n.slug, n.hooks[0], 'hero')} source={campaign} placement="hero"
              style={{ display: 'inline-block', background: '#0A5CFF', color: '#fff', fontWeight: 800, padding: '14px 24px', borderRadius: 12, textDecoration: 'none' }}>
              {NICHO_LOTE_0112_CTA}
            </OrganicCtaLink>
            <Link href="/pricing" data-kineo="hero-pricing-shortcut"
              style={{ display: 'inline-block', border: '1px solid #D2D2CD', background: '#FFFFFF', color: '#0E1116', fontWeight: 750, padding: '13px 20px', borderRadius: 12, textDecoration: 'none' }}>
              See plans &amp; pricing →
            </Link>
          </div>
          <p style={{ color: '#5A5F67', fontSize: '0.85rem', margin: '10px 0 0' }}>Opens the film editor with the idea “{n.hooks[0]}” filled in. Nothing is generated until you press Generate.</p>
        </header>

        {film ? (
          <NicheHouseFilm tone="clara" film={{ ...film, kind: n.kind }} nicheLabel={n.label} honestNote={n.honestNote}
            ctaHref={nichoLote0112IdeaHref(n.slug, film.idea, 'house_film')} ctaLabel={NICHO_LOTE_0112_CTA} source={campaign} stateRank={null} />
        ) : null}

        <section data-kineo="nicho-0112-hooks" style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, textAlign: 'center', margin: '0 0 6px', color: '#0E1116' }}>Three {n.label} ideas to start from</h2>
          <p style={{ textAlign: 'center', color: '#5A5F67', fontSize: '0.9rem', margin: '0 auto 18px', maxWidth: 620 }}>Each one opens the editor with the idea filled in; change it before you generate.</p>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {n.hooks.map((hook, i) => (
              <div key={hook} style={{ ...CARD, borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: 0, color: '#2A2F37', fontSize: '0.95rem', lineHeight: 1.55, flex: 1 }}>“{hook}”</p>
                <OrganicCtaLink href={nichoLote0112IdeaHref(n.slug, hook, `hook_${i + 1}`)} source={campaign} placement={`hook_${i + 1}`}
                  style={{ color: '#0A5CFF', fontWeight: 800, textDecoration: 'none', fontSize: '0.92rem' }}>{NICHO_LOTE_0112_CTA}</OrganicCtaLink>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-heading" style={{ marginTop: 48 }}>
          <h2 id="faq-heading" style={{ fontSize: '1.3rem', fontWeight: 700, textAlign: 'center', margin: '0 0 18px', color: '#0E1116' }}>Frequently asked questions</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {list.map(({ q, a }) => (
              <details key={q} style={{ ...CARD, borderRadius: 12, padding: '14px 16px' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#0E1116' }}>{q}</summary>
                <p style={{ margin: '10px 0 0', color: '#2A2F37', lineHeight: 1.6 }}>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section style={{ marginTop: 40, textAlign: 'center' }}>
          <p style={{ color: '#2A2F37', margin: '0 0 8px' }}>Paid plans start at {STARTER_MO} and export watermark-free MP4s.</p>
          <Link href="/pricing" style={{ color: PAGINA_CLARA.accent, fontWeight: 800, textDecoration: 'none' }}>See current plans →</Link>
        </section>
      </div>
      <Footer />
    </main>
  )
}
