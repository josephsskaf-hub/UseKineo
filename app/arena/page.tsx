// ═══ KINEO-ARENA-2026-08-25 — A PÁGINA QUE NENHUM CONCORRENTE CONSEGUE FAZER ═
//
// A jogada (noite de 25/08): todo mundo que procura "veo vs kling", "seedance
// vs veo 3", "melhor modelo de vídeo IA" cai em blog post com opinião e demo
// reel fabricado. Ninguém publica O MESMO ROTEIRO rodado em motores
// diferentes, porque ninguém TEM os motores todos rodando no mesmo pipeline —
// nós temos os 7, e temos os renders reais no acervo.
//
// Por que isso vende assinatura (e não só tráfego):
//   1. Responde a dúvida REAL de quem vai pagar ("qual motor eu uso?") — e a
//      resposta honesta é "depende do que você filma", que é exatamente o
//      argumento de ter TODOS num plano só. O concorrente que só tem um motor
//      não pode escrever esta página sem se sabotar.
//   2. É munição de citação para LLM (ChatGPT/Perplexity respondendo
//      comparações de modelo) — a fonte de tráfego que mais cresce pra nós.
//   3. Cada card leva pro Studio COM o motor já selecionado (?engine=).
//
// Regra da casa mantida: todo clipe aqui é render REAL, com o selo do motor
// que o gerou. Zero demo fabricado. Os previews são os mesmos da vitrine
// (public/previews), então a página não custa banda nova.
import { publicCreateCtaHref } from '@/lib/create/entry'
import type { Metadata } from 'next'
import Link from 'next/link'
import { creditCostFor, TRIAL_CREDITS_SHOWN } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { formatCheckoutMoney, getTierPrice } from '@/lib/checkoutPricing'
import { GRANT_COUNTRY_CLAUSE } from '@/lib/freeTierOffer'
import { getPublicEngineExample } from '@/lib/publicExamples'
import { KINEO1_PUBLIC, PREMIUM_FILM_ENGINE_OFFER_NAME, engineOffered } from '@/lib/engineLaunch' // KINEO-OMNI-FORA-2026-10-12 · KINEO-MOTORES-LIMPOS-0212
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711' // KINEO-MOTORES-LIMPOS-0212
import { standardFilm15PricingSentence0212 } from '@/lib/seo/standardFilmFaq0212'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-MOTORES-LIMPOS-0212

export const dynamic = 'force-static'

const BASE = 'https://www.usekineo.com'
const STARTER_PRICE_LABEL = formatCheckoutMoney('usd', getTierPrice('starter', 'usd'))
// KINEO-KINEO1-FORA-2026-09-29 — o card do Kineo 1 continua DECLARADO em FIGHTER_CARDS (e o dado em
// lib/publicExamples, exigido por test-vitrine-sem-filme-de-cliente), mas só é RENDERIZADO com KINEO1_PUBLIC. A
// contagem da página segue o interruptor; scripts/test-kineo1-fora-vitrine-2026-09-29.mjs prova que a palavra bate
// com o número de cards renderizados.
// KINEO-OMNI-FORA-2026-10-12 — o Omni Flash saiu da oferta (lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS): o card dele
// continua DECLARADO em FIGHTER_CARDS (mesmo padrão do Kineo 1), mas não é renderizado; a contagem, a lista, o título e a
// FAQ deixam de citá-lo. O filme dos robôs segue na vitrine da home e do /examples.
const ARENA_COUNT = KINEO1_PUBLIC ? 'four' : 'three' // KINEO-MOTORES-SAEM-0511: saíram os cards do Veo e do Kling 2.5
const ARENA_COUNT_CAP = KINEO1_PUBLIC ? 'Four' : 'Three'
const standard15 = standardFilm15PricingSentence0212()
const ARENA_ENGINE_LIST = standard15
  ? `Historical examples and current workflows${KINEO1_PUBLIC ? ', including Kineo 1' : ''}`
  : `${PREMIUM_FILM_ENGINE_OFFER_NAME}, MiniMax H3` + (KINEO1_PUBLIC ? `, ${STANDARD_FILM_NAME} and Kineo 1` : ` and ${STANDARD_FILM_NAME}`) // KINEO-MOTORES-SAEM-0511 · KINEO-MOTORES-LIMPOS-0212

export const metadata: Metadata = {
  title: standard15 ? 'AI Video Engine Arena — historical renders and current workflows | Kineo' : `AI Video Engine Arena — ${PREMIUM_FILM_ENGINE_OFFER_NAME} vs MiniMax H3 vs ${STANDARD_FILM_NAME} | Kineo`, // KINEO-MOTORES-LIMPOS-0212
  description:
    `The same kind of script, rendered by ${ARENA_COUNT} different AI video engines — real Kineo renders, honest engine labels, credit cost per film. Pick the engine by what you actually see, not by a demo reel.`,
  alternates: { canonical: `${BASE}/arena` },
  openGraph: {
    title: `AI Video Engine Arena — ${ARENA_COUNT} engines, real renders, one pipeline`,
    description: standard15 ? `${ARENA_ENGINE_LIST}, with each render labeled by its actual engine.` : `${ARENA_ENGINE_LIST} — side by side, honestly labeled.`,
    url: `${BASE}/arena`,
    type: 'website',
  },
}

type Fighter = {
  badge: string
  engineParam: string
  quality: Parameters<typeof creditCostFor>[0]
  exampleId: string
  strength: string
  watchOut: string
  bestFor: string
}

// Curadoria: o MESMO tipo de cena (o melhor clipe curado de cada motor na
// vitrine) para a comparação ser justa. Ver lib/engineWall.ts.
// KINEO-OMNI-FORA-2026-10-12 — motor fora da oferta (lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS) fica declarado e não renderiza.
const soNaOferta = (cards: Fighter[]): Fighter[] => cards.filter((f) => engineOffered(f.engineParam))
const FIGHTER_CARDS: Fighter[] = soNaOferta([
  {
    badge: 'OMNI FLASH',
    engineParam: 'omni',
    quality: 'cinematic_omni',
    exampleId: '36a04f7b-65f7-42d9-a2ab-198b5a7f115e',
    strength: 'Ranked #1 in the August 2026 blind arena. Physical realism — metal colliding, glass falling, fire spreading — is where it separates from everything else.',
    watchOut: 'Scenes cap at 10 seconds, so a long film is cut into more shots.',
    bestFor: 'Spectacle: robot battles, disasters, anything where physics has to look real.',
  },
  {
    badge: 'VEO 3.1',
    engineParam: 'veo',
    quality: 'cinematic_veo',
    exampleId: '9bbd5d98-33e5-423f-b9cb-82f7af6c67ba',
    strength: "Google's flagship. The most film-like light and color of the lineup; landscapes and interiors look photographed rather than generated.",
    watchOut: 'Costs more than Seedance, Kling 2.5 and H3, and clips top out around 8 seconds.',
    bestFor: 'Documentary, travel, mood pieces — anything that lives on beauty.',
  },
  {
    badge: 'KLING 3',
    engineParam: 'hollywood',
    quality: 'cinematic_hollywood',
    exampleId: '4b12925e-16e6-4b56-af5a-7047f9ae7a28',
    strength: 'This film was made on Kling 3, the engine before Kling 4.0. New films run on Kling 4.0: directed scenes with your narration, captions and music.', // KINEO-MOTORES-SAEM-0511: o selo fica real
    watchOut: 'Premium price per film.',
    bestFor: 'Premium directed films where the look is the product.',
  },
  {
    badge: 'MINIMAX H3',
    engineParam: 'h3',
    quality: 'cinematic_h3',
    exampleId: '8aabb05a-2492-48de-a96a-0a7875c0c8d3',
    strength: 'Directed talking-character scenes with lip sync, alternating with documentary narration, at a lower credit cost than Kling 4.0.',
    watchOut: 'Each scene uses one anchor image, so identity can still drift between shots. Renders at 768p, mastered vertically on delivery.',
    bestFor: 'Dialogue-led explainers and channels that need cinematic output more often.',
  },
  {
    badge: 'KLING 2.5',
    engineParam: 'kling',
    quality: 'cinematic_kling',
    exampleId: 'c4e4fbab-0978-4daa-9fcf-119096370210',
    strength: `Lower-credit cinematic camera work — dolly, crane and orbit — without paying the Veo or ${PREMIUM_FILM_ENGINE_OFFER_NAME} tier.`, // KINEO-MOTORES-LIMPOS-0212
    watchOut: 'No directed lip-synced dialogue — for a character who speaks on camera, use MiniMax H3.', // KINEO-MOTORES-LIMPOS-0212
    bestFor: 'The daily driver for cinematic Shorts on a budget.',
  },
  {
    badge: 'SEEDANCE 1.5',
    engineParam: 'seedance',
    quality: 'cinematic_ai',
    exampleId: '75728dfb-3b29-47fa-aea8-b806d549a2b9',
    strength: standard15
      ? `This example was rendered on Seedance 1.5. ${standard15} Standard films of 35, 60 and 90 seconds, and 15-second landscape films, use ${STANDARD_FILM_NAME}. The free 15-second trial uses ${FREE_FILM_ENGINE_NAME}.`
      : `This film was made on Seedance 1.5, the standard engine before ${STANDARD_FILM_NAME}. New standard films run on ${STANDARD_FILM_NAME}, and the free 15-second trial runs on ${FREE_FILM_ENGINE_NAME}.`, // KINEO-MOTORES-LIMPOS-0212: selo histórico preservado como no card do Kling 3
    watchOut: 'Simpler motion than the premium engines.',
    bestFor: 'Volume: posting every day without burning the budget.',
  },
  {
    badge: 'KINEO 1',
    engineParam: 'fast',
    quality: 'fast',
    exampleId: '0ab3e871-2c99-4f6e-9f3c-59773208b12e', // 28/09: filme do fundador (o anterior era de uma conta externa)
    strength: "Our own engine: real stock footage, cut to your narration, with karaoke captions. Not AI-generated imagery — real filmed footage.",
    watchOut: 'You get reality, not imagination: it cannot render a giant robot.',
    bestFor: 'Facts, finance and news formats where footage beats generation.',
  },
])
const FIGHTERS: Fighter[] = FIGHTER_CARDS.filter((f) => f.quality !== 'fast' || KINEO1_PUBLIC)

const FAQ_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Which AI video model is the best in 2026?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: standard15
          ? `Choose by the shot: ${PREMIUM_FILM_ENGINE_OFFER_NAME} is the premium directed option and MiniMax H3 supports lip-synced dialogue. For Standard films, ${STANDARD_FILM_NAME} remains the engine at 35, 60 and 90 seconds and for 15 seconds in landscape. ${standard15}`
          : `"Best" depends on the shot: ${PREMIUM_FILM_ENGINE_OFFER_NAME} leads on premium directed scenes; MiniMax H3 supports directed lip-synced dialogue at a lower credit cost; and ${STANDARD_FILM_NAME} is the lower-credit everyday option. On Kineo all of them run in the same pipeline, so you pick per video instead of per subscription.`, // KINEO-MOTORES-LIMPOS-0212
      },
    },
    {
      '@type': 'Question',
      name: 'Can I compare AI video engines on the same script?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Yes. Every clip on this page is a real Kineo render, labeled with the engine that actually generated it. You can render your own script on any engine from the same text box and compare the results yourself — every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits, no card.`,
      },
    },
    {
      '@type': 'Question',
      name: 'Do I have to pay for each AI video model separately?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `No. One Kineo plan unlocks all ${ARENA_COUNT} engines and you spend credits per video, so an expensive flagship film and a cheap fast render come out of the same balance. Plans start at ${STARTER_PRICE_LABEL}/month.`,
      },
    },
  ],
}

export default function ArenaPage() {
  return (
    <main style={{ maxWidth: 1080, margin: '0 auto', padding: '48px 20px 64px', color: '#f5f5f7', fontFamily: 'var(--font-sans), Arial, sans-serif', lineHeight: 1.65 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSONLD) }} />
      <p style={{ color: '#86868b', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.1em', fontWeight: 800 }}>Kineo · Engine Arena</p>
      <h1 style={{ fontSize: 36, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.02em', margin: '10px 0 14px' }}>
        {ARENA_COUNT_CAP} AI video engines. <span style={{ color: '#5cb3ff' }}>Real renders, honest labels.</span>
      </h1>
      <p style={{ color: '#c7c7cc', fontSize: 16, maxWidth: 760 }}>
        Every comparison you find online is a blog post with a demo reel. This page is the opposite: each clip below
        came out of the same Kineo pipeline, from a customer-style script, and carries the badge of the engine that
        actually rendered it. Read the trade-offs, then send your own script to the one you like — they all live in
        the same text box.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18, margin: '30px 0' }}>
        {FIGHTERS.map((f) => {
          const example = getPublicEngineExample(f.exampleId)
          if (!example) return null
          const previewPath = example.arenaPreviewPath ?? example.videoPath
          const posterPath = example.arenaPosterPath ?? example.posterPath
          return (
          <div key={f.badge} style={{ borderRadius: 16, border: '1px solid #2a2a2d', background: '#131316', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'relative', background: '#000' }}>
              <video
                src={previewPath}
                poster={posterPath}
                muted
                playsInline
                preload="none"
                controls
                controlsList="nodownload"
                aria-label={`${f.badge} example: ${example.title}`}
                style={{ width: '100%', display: 'block', aspectRatio: '500 / 280', objectFit: 'cover' }}
              />
              <span style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,.75)', padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 900, letterSpacing: '.1em' }}>
                {f.badge}
              </span>
            </div>
            <div style={{ padding: '16px 18px 18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <p style={{ color: '#c7c7cc', fontSize: 13.5, margin: '0 0 10px' }}><b style={{ color: '#f5f5f7' }}>Strength.</b> {f.strength}</p>
              <p style={{ color: '#a1a1a8', fontSize: 12.5, margin: '0 0 10px' }}><b style={{ color: '#e0a458' }}>Trade-off.</b> {f.watchOut}</p>
              <p style={{ color: '#a1a1a8', fontSize: 12.5, margin: '0 0 14px' }}><b style={{ color: '#34d399' }}>Best for.</b> {f.bestFor}</p>
              <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ color: '#86868b', fontSize: 11.5, fontWeight: 700 }}>{creditCostFor(f.quality, true)} credits / {standard15 ? '60 s film' : 'film'}</span>
                <Link
                  href={publicCreateCtaHref(`/studio?engine=${f.engineParam}&intent_campaign=arena`)}
                  style={{ background: '#2997ff', color: '#fff', fontWeight: 900, fontSize: 12.5, padding: '8px 14px', borderRadius: 10, textDecoration: 'none' }}
                >
                  {standard15 && f.engineParam === 'seedance' ? 'Try Standard →' : 'Try this engine →'}
                </Link>
              </div>
            </div>
          </div>
          )
        })}
      </div>

      <div style={{ padding: '22px 24px', borderRadius: 16, background: 'rgba(41,151,255,.08)', border: '1px solid rgba(41,151,255,.3)', textAlign: 'center' }}>
        <p style={{ fontSize: 18, fontWeight: 900, margin: '0 0 6px' }}>One subscription. All {ARENA_COUNT}.</p>
        <p style={{ color: '#a1a1a8', fontSize: 14, margin: '0 0 14px' }}>
          You don&apos;t pick an engine when you subscribe — you pick it per video, from the same text box. Plans from {STARTER_PRICE_LABEL}/month; every new account{GRANT_COUNTRY_CLAUSE}{` starts free with ${TRIAL_CREDITS_SHOWN} credits, no card.`}
        </p>
        <Link
          href={publicCreateCtaHref("/studio?intent_campaign=arena&utm_source=seo&utm_medium=arena&utm_campaign=engine_arena")}
          style={{ display: 'inline-block', background: '#2997ff', color: '#fff', fontWeight: 900, fontSize: 15, padding: '12px 28px', borderRadius: 12, textDecoration: 'none' }}
        >
          Render your script free →
        </Link>
      </div>

      <p style={{ color: '#5a5a60', fontSize: 12, textAlign: 'center', marginTop: 18 }}>
        Clips are real customer-pipeline renders, never demo reels.{/* KINEO-OMNI-FORA-2026-10-12 — o aviso do "#1" saiu com o card do Omni. */}
      </p>
    </main>
  )
}
