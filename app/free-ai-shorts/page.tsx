
import KineoBolt from '@/components/KineoBolt'
import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { NICHE_SLUGS } from './[niche]/page'
import { LOTE1_NICHES } from '@/lib/seo/paginasLote1' // KINEO-PAGINAS-LOTE1-2026-10-12
import { IA0111_NICHES } from '@/lib/seo/paginasIa0111' // KINEO-PAGINAS-IA-0111
import { NICHOS_LOTE_0112_LIGADOS } from '@/lib/seo/seoLote0112' // KINEO-LINKS-INTERNOS-0612
import { nichoLote0112 } from '@/lib/seo/nichosLote0112' // KINEO-LINKS-INTERNOS-0612
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer, CARD_ENTRY_COPY } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_MO } from '@/lib/marketingPrice'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ORFA-LOCALBUSINESS-2026-08-17 — A PÁGINA MENTIA A PRÓPRIA CONTAGEM EM
// TRÊS NÚMEROS DIFERENTES, E UM DELES É O QUE O GOOGLE MOSTRA.
// ═══════════════════════════════════════════════════════════════════════════
// Lido na produção em 17/08, na MESMA resposta HTML:
//   <title> ............... "— 28 Faceless Formats"
//   og:description ........ "14 faceless Shorts formats"
//   H1 de apoio ........... "Choose one of 14 repeatable faceless formats"
//   <h2> .................. "14 formats with ideas ready to generate"
//   cards realmente na tela: 29
// Três afirmações, nenhuma verdadeira. O `<title>` é a linha que aparece no
// resultado de busca, então a família inteira se anunciava com um número
// errado no único lugar que o comprador lê antes de clicar.
//
// A causa é a de sempre nesta casa: número digitado à mão ao lado de uma lista
// que cresce. `faith` (29ª) e `localbusiness` (30ª) entraram sem que ninguém
// lembrasse dos quatro literais. Agora os quatro DERIVAM da mesma expressão
// que renderiza os cards, então a próxima página conserta os textos sozinha.
//
// `metadata` virou `generateMetadata()` de propósito: o objeto literal era
// avaliado na carga do módulo, ANTES de `NICHE_CARDS` existir (TDZ) — ler a
// contagem de lá teria estourado no build. A função roda depois.
// (as duas constantes vivem LOGO ABAIXO de NICHE_CARDS, não aqui — ver a nota
// de TDZ acima; declará-las neste ponto reproduziria exatamente o erro que
// este bloco existe para evitar.)

export function generateMetadata(): Metadata {
  return {
    title: `Free AI Shorts Generator by Niche — ${HUB_NICHE_COUNT} Faceless Formats | Kineo`,
    description:
      `Pick a niche and turn one idea into a complete faceless Short with script, voice, AI scenes and captions. ${ft(OFFER, 'Create up to 3 watermarked Fast videos every 24h, no card.', OFFER.copy.headline)}`,
    alternates: { canonical: 'https://www.usekineo.com/free-ai-shorts' },
    openGraph: {
      title: 'Free AI Shorts Generator by Niche | Kineo',
      description: `${HUB_NICHE_COUNT} faceless Shorts formats with ready-to-use ideas. ${ft(OFFER, 'Up to 3 watermarked Fast videos every 24h, no card.', OFFER.copy.headline)}`,
      url: 'https://www.usekineo.com/free-ai-shorts',
      type: 'website',
    },
  }
}

const HUB_CAMPAIGN = 'push63_niche_activation_hub'
const HUB_STARTER_PROMPT = 'The island nobody is allowed to visit'
const SIGNUP_URL = `/signup?utm_source=seo&utm_medium=organic&utm_campaign=${HUB_CAMPAIGN}&intent_campaign=${HUB_CAMPAIGN}&create_intent=fast&prompt=${encodeURIComponent(HUB_STARTER_PROMPT)}`
const CARD = { background: '#161618', border: '1px solid #2a2a2d' }

const NICHE_CARDS: Record<string, { label: string; title: string; example: string }> = {
  money: { label: 'Money & Finance', title: 'Money & Finance Shorts', example: 'The money habit most millionaires share' },
  // KINEO-SEO-FAITH-2026-08-13 — o card é obrigatório, não opcional: o hub
  // renderiza `NICHE_SLUGS.filter((slug) => NICHE_CARDS[slug])`, então uma
  // página sem card entra no sitemap e no rodapé de interlinking mas fica
  // FORA da única página que o Google trata como índice do conjunto. Seria uma
  // página órfã por esquecimento de um objeto.
  faith: { label: 'Faith & Devotional', title: 'Faith & Devotional Shorts', example: 'The verse for anyone tired of pretending they are fine' },
  mystery: { label: 'Mystery & Unsolved', title: 'Mystery Shorts', example: 'The disappearance nobody solved in 70 years' },
  history: { label: 'History', title: 'History Shorts', example: 'The war that lasted only 38 minutes' },
  motivation: { label: 'Motivation & Mindset', title: 'Motivation Shorts', example: 'Why discipline beats motivation every time' },
  facts: { label: 'Mind-Blowing Facts', title: 'Facts Shorts', example: 'The animal that is technically immortal' },
  ai: { label: 'AI & Tech', title: 'AI & Tech Shorts', example: 'The AI tool that replaces a full workflow' },
  geography: { label: 'Countries & Places', title: 'Geography Shorts', example: 'The country where it is illegal to die' },
  space: { label: 'Space', title: 'Space Shorts', example: 'What happens if you fall into a black hole' },
  truecrime: { label: 'True Crime', title: 'True Crime Shorts', example: 'The clue detectives missed for decades' },
  psychology: { label: 'Psychology', title: 'Psychology Shorts', example: 'The bias quietly changing every decision' },
  sports: { label: 'Sports', title: 'Sports Shorts', example: 'The record experts thought was impossible' },
  science: { label: 'Science', title: 'Science Shorts', example: 'The experiment that changed what we know' },
  conspiracy: { label: 'Conspiracy & Secrets', title: 'Conspiracy Shorts', example: 'The document that stayed classified for decades' },
  luxury: { label: 'Luxury & Billionaires', title: 'Luxury Shorts', example: 'What a superyacht really costs every day' },
  stoicism: { label: 'Stoicism & Philosophy', title: 'Stoicism Shorts', example: 'The Stoic rule that kills anxiety in seconds' },
  crypto: { label: 'Crypto & Investing', title: 'Crypto Shorts', example: 'The investing mistake that wipes out beginners' },
  business: { label: 'Business & Startups', title: 'Business Shorts', example: 'Why most startups die in the first year' },
  fitness: { label: 'Fitness & Gym', title: 'Fitness Shorts', example: 'The 20-minute habit that changes your body' },
  relationships: { label: 'Relationships & Dating', title: 'Relationship Shorts', example: 'The one text that changes how they see you' },
  horror: { label: 'Scary Stories & Horror', title: 'Horror Shorts', example: 'The 3am rule you should never break' },
  celebrity: { label: 'Celebrity & Fame', title: 'Celebrity Shorts', example: 'The clause that ended a career overnight' },
  animals: { label: 'Animals & Nature', title: 'Animal Shorts', example: 'The creature that can survive being frozen' },
  health: { label: 'Health & Longevity', title: 'Health Shorts', example: 'The 30-second habit that adds years to your life' },
  cars: { label: 'Cars & Supercars', title: 'Car Shorts', example: 'The $3 million car only 10 people can buy' },
  gaming: { label: 'Gaming', title: 'Gaming Shorts', example: 'The speedrun record thought to be impossible' },
  movies: { label: 'Movie & Film Facts', title: 'Movie Shorts', example: 'The movie scene that was completely unscripted' },
  food: { label: 'Food & Cooking Facts', title: 'Food Shorts', example: 'The food that never actually expires' },
  travel: { label: 'Travel & Places', title: 'Travel Shorts', example: 'The place tourists are banned from entering' },
  // KINEO-ORFA-LOCALBUSINESS-2026-08-17 — A 30ª PÁGINA ERA ÓRFÃ, E O AVISO
  // ESTAVA ESCRITO AQUI EM CIMA DESDE 13/08.
  //
  // A sprint das 10h de hoje criou `localbusiness` em NICHES (a página existe,
  // entra no sitemap e no rodapé de interlinking das 29 irmãs) e NÃO criou o
  // card — que é outro objeto, neste outro arquivo. O comentário de
  // KINEO-SEO-FAITH-2026-08-13, doze linhas acima, descreve o defeito palavra
  // por palavra: "página sem card ... fica FORA da única página que o Google
  // trata como índice do conjunto. Seria uma página órfã por esquecimento de
  // um objeto."
  //
  // Provado de fora, não deduzido: `www.usekineo.com/free-ai-shorts` renderiza
  // 29 cards e `localbusiness` não está entre eles.
  //
  // A lição de processo, e ela é maior que a página: "interlinking e sitemap
  // fecham sozinhos" era VERDADE (os dois derivam de NICHE_SLUGS) e ainda
  // assim a página nasceu invisível — porque a peça que NÃO deriva de
  // NICHE_SLUGS é justamente a única que o índice do Google lê. Derivação
  // automática em 2 de 3 lugares dá a sensação de cobertura total.
  localbusiness: { label: 'Local Business', title: 'Local Business Video Ads', example: 'The 30-second ad that fills your calendar next week' },
}

// KINEO-ORFA-LOCALBUSINESS-2026-08-17 — fonte ÚNICA da contagem do hub: a
// mesma expressão que decide quais cards aparecem decide todos os números que
// a página afirma sobre si mesma (<title>, og:description, subtítulo e <h2>).
// Enquanto os quatro eram literais, a página anunciava 28 no Google, 14 no
// texto e mostrava 29.
// KINEO-PAGINAS-LOTE1-2026-10-12 — o card de cada nicho do lote 1 (sem ele a página nasceria órfã do hub — a lição do
// localbusiness acima). Vem da MESMA fonte da página: LOTE1_NICHES[slug].hubCard.
for (const [slug, n] of Object.entries(LOTE1_NICHES)) {
  if (!NICHE_CARDS[slug]) NICHE_CARDS[slug] = { label: n.label, title: n.hubCard.title, example: n.hubCard.example }
}
// KINEO-PAGINAS-IA-0111 — o card dos 8 nichos de 01/11, da mesma fonte da página (sem ele a página nasceria órfã do hub).
for (const [slug, n] of Object.entries(IA0111_NICHES)) {
  if (!NICHE_CARDS[slug]) NICHE_CARDS[slug] = { label: n.label, title: n.hubCard.title, example: n.hubCard.example }
}

const HUB_NICHE_SLUGS = NICHE_SLUGS.filter((slug) => NICHE_CARDS[slug])
const HUB_NICHE_COUNT = HUB_NICHE_SLUGS.length

const FAQ = [
  {
    q: 'Can I create an AI Short for free?',
    a: `Yes. ${ft(OFFER, 'A new Kineo account can create, watch, download and share up to 3 watermarked Fast videos every 24 hours without a credit card.', OFFER.copy.sentence)} Paid plans unlock clean exports and premium AI engines.`,
  },
  {
    q: 'Which faceless niche should I start with?',
    a: 'Choose a niche you can publish consistently. Money, AI and psychology can attract higher-value audiences; mystery, facts, geography and space are broad, visual formats that are easier to repeat.',
  },
  {
    q: 'Does Kineo only write the script?',
    a: 'No. Kineo turns the idea into the finished 9:16 video: hook-first script, AI voiceover, footage matched to the narration and captions.',
  },
]

export default function FreeAiShortsHubPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <main style={{ minHeight: '100vh', background: '#000', color: '#f5f5f7', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '28px 18px 70px' }}>
        <Link href="/" style={{ color: '#2997ff', fontWeight: 800, textDecoration: 'none', fontSize: '1.05rem' }}>
          <KineoBolt /> Kineo
        </Link>

        <section style={{ marginTop: 38, textAlign: 'center' }}>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#2997ff', background: 'rgba(41,151,255,0.1)', border: '1px solid rgba(41,151,255,0.25)', borderRadius: 999, padding: '6px 14px' }}>
            Free AI Shorts by niche
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, lineHeight: 1.1, margin: '18px auto 0', maxWidth: 760 }}>
            Pick a niche. Turn one idea into a finished Short.
          </h1>
          <p style={{ fontSize: '1.05rem', color: '#86868b', lineHeight: 1.65, margin: '16px auto 0', maxWidth: 680 }}>
            Choose one of {HUB_NICHE_COUNT} repeatable faceless formats. Kineo writes the hook and script, records the AI voice, matches footage to every line and adds captions — ready for Shorts, TikTok or Reels.
          </p>
          <OrganicCtaLink
            href={SIGNUP_URL}
            source={HUB_CAMPAIGN}
            placement="hero"
            style={{ display: 'inline-block', marginTop: 24, background: '#f5f5f7', color: '#000', fontWeight: 900, padding: '15px 32px', borderRadius: 980, textDecoration: 'none', fontSize: '1.02rem' }}
          >
            {ft(OFFER, 'Make a Fast video free →', OFFER.copy.ctaPrimary)}
          </OrganicCtaLink>
          <p style={{ fontSize: '0.82rem', color: '#86868b', margin: '10px 0 0' }}>
            {ft(OFFER, 'Up to 3 watermarked Fast videos / 24h', OFFER.copy.chip)} · no card · Starter {STARTER_MO}
          </p>
        </section>

        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, textAlign: 'center', margin: '0 0 20px' }}>
            {HUB_NICHE_COUNT} formats with ideas ready to generate
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
            {HUB_NICHE_SLUGS.map((slug) => {
              const niche = NICHE_CARDS[slug]
              return (
                <Link key={slug} href={`/free-ai-shorts/${slug}`} style={{ ...CARD, display: 'block', borderRadius: 16, padding: '18px 20px', textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#2997ff' }}>
                    {niche.label}
                  </div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '8px 0 7px' }}>{niche.title}</h2>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#86868b', lineHeight: 1.55 }}>
                    {niche.example}
                  </p>
                  <div style={{ marginTop: 12, color: '#2997ff', fontSize: '0.84rem', fontWeight: 800 }}>See 5 ideas →</div>
                </Link>
              )
            })}
          </div>
        </section>

        {NICHOS_LOTE_0112_LIGADOS.length > 0 && (
          <section data-kineo="hub-nichos-lote0112" style={{ marginTop: 48 }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 900, textAlign: 'center', margin: '0 0 20px' }}>
              Dedicated AI video generators by niche
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
              {NICHOS_LOTE_0112_LIGADOS.map((slug) => {
                const n = nichoLote0112(slug)
                return (
                  <Link key={slug} href={`/${slug}`} style={{ ...CARD, display: 'block', borderRadius: 16, padding: '18px 20px', textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#2997ff' }}>
                      {n.label}
                    </div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: '8px 0 7px' }}>{n.h1}</h3>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#86868b', lineHeight: 1.55 }}>
                      {n.description}
                    </p>
                    <div style={{ marginTop: 12, color: '#2997ff', fontSize: '0.84rem', fontWeight: 800 }}>Open generator →</div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        <section style={{ marginTop: 50 }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 900, textAlign: 'center', margin: '0 0 18px' }}>Questions, answered</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {FAQ.map((item) => (
              <div key={item.q} style={{ ...CARD, borderRadius: 14, padding: '17px 19px' }}>
                <h3 style={{ fontSize: '0.98rem', margin: 0 }}>{item.q}</h3>
                <p style={{ margin: '7px 0 0', color: '#86868b', fontSize: '0.88rem', lineHeight: 1.6 }}>{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginTop: 46, textAlign: 'center', ...CARD, borderRadius: 18, padding: '30px 20px' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 900, margin: 0 }}>Start with one idea, not a blank timeline.</h2>
          <p style={{ color: '#86868b', margin: '9px 0 18px' }}>Try Fast free. Upgrade only when you want a clean export or premium AI scenes.</p>
          <OrganicCtaLink
            href={SIGNUP_URL}
            source={HUB_CAMPAIGN}
            placement="final"
            style={{ display: 'inline-block', background: '#2997ff', color: '#000', fontWeight: 900, padding: '14px 30px', borderRadius: 980, textDecoration: 'none' }}
          >
            {CARD_ENTRY_COPY.ctaLong}
          </OrganicCtaLink>
        </section>
      </div>
      <Footer />
    </main>
  )
}
