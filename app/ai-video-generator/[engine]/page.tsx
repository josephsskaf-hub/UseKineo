import { STANDARD_FILM_ROUTE } from '@/lib/seo/citacoesRotina1711'
import ArrivalFold from '@/components/seo/ArrivalFold'
import ArrivalIdeaForm from '@/components/seo/ArrivalIdeaForm'
// KINEO-ENGINE-SEO-2026-08-15 — o cluster de SEO por MOTOR.
//
// POR QUE ESTA PÁGINA EXISTE (docs/SPRINT-2026-08-15-10H.md, seção 5):
// desde 15/08 a home lidera pelos NOMES dos motores — Seedance 1.5, Kling 2.5,
// Veo 3.1, Kling 3, Kineo 1 — e o site não tinha UMA página mirando esses
// nomes. As 29 páginas programáticas existentes são por NICHO (money, mystery,
// faith…) e as de comparação são por CONCORRENTE. O vocabulário que a nossa
// própria home passou a usar era, até aqui, um buraco no cluster.
//
// POR QUE A NOSSA GANHA EM VEZ DE VIRAR A DÉCIMA QUINTA: WaveSpeed, OpenArt,
// vo3ai, veo3ai e o blog da HeyGen disputam "free AI video generator — Veo /
// Kling / Seedance" mostrando DEMO REEL PRÓPRIO. Nós mostramos Shorts 9:16
// REAIS, terminados, de usuários reais, naquele motor, com o tópico em texto e
// link para a página pública do vídeo (/v/[id], indexável, com video-sitemap).
// A infra já existia inteira — getEngineHero/buildWall, /v/[id], video-sitemap.
//
// HONESTIDADE (a regra que o conserto das 10h de hoje pagou caro para aprender):
// Kling 2.5, Veo 3.1 e Kling 3 são motores de STUDIO. O trial Creator NÃO os
// destrava. Esta página diz isso na cara, no chip do hero e no FAQ — nunca
// "grátis" para um motor que o visitante não consegue rodar de graça. Toda copy
// de free tier passa por ft(OFFER, …), como as outras ~45 frases do repositório.
import { publicCreateCtaHref } from '@/lib/create/entry'
import { BuyerLead2011, BuyerDecision2011 } from '@/components/seo/BuyerDecision2011'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import H3TurboDetails from '@/components/H3TurboDetails'
import { H3_TURBO_PAGE } from '@/lib/growth/h3TurboPage'
import AgencyVolumeBridge from '@/components/AgencyVolumeBridge'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import SeedanceHeroActions from '@/components/SeedanceHeroActions'
import Kineo1RetiredNotice from '@/components/Kineo1RetiredNotice' // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
import StickyFreeShortCTA from '@/components/StickyFreeShortCTA'
import PaidEngineBudget from '@/components/PaidEngineBudget'
import { paidEngineBudget } from '@/lib/growth/paidEngineProof'
import ScriptToSeedanceBridge from '@/components/ScriptToSeedanceBridge' // KINEO-PONTE-ACIMA-DA-DOBRA-2026-09-23
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import {
  swapFreeTierCopy as ft,
  FREE_FILM_LABEL,
} from '@/lib/freeTierOffer'
import { dataDoPreco, dataPorExtenso, getFreeTierOffer, TRIAL_CREDITS_SHOWN, TRIAL_SEEDANCE15_FILMS, CARD_ENTRY_COPY } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import {
  buildEngineLandingDestination,
  buildEngineLandingSignupHref,
} from '@/lib/growth/engineLandingIntent'
import { ENGINES, ENGINE_SLUGS, engineOfferName, engineOfferPath, type Engine } from '@/lib/growth/enginePageCatalog'
import { EngineAnswerLead, EnginePriceCard, engineGeoFor, pausedAccessNote } from '@/components/EngineCitationAnswer' // KINEO-MOTORES-GEO-2026-10-06
import { EngineBuyerGuide } from '@/components/PaginasMotor1610' // KINEO-PAGINAS-MOTOR-1610
import { S25_PAGE_SLUG } from '@/lib/growth/s25EnginePage' // KINEO-S25-ABRE-2026-10-06 — rota própria do 2.5
import { enginePaused, H3_TURBO_PUBLIC } from '@/lib/engineLaunch'
import { alternatesDasLinguasIndexadas } from '@/lib/seo/linguasPublicas0311'
import { engineAlternates, LOCALIZED_ENGINE_SLUGS, type LocalizedEngineSlug } from '@/lib/seo/enginePageLangs' // KINEO-MOTORES-16-LINGUAS-2026-09-21
import { PaginaClaraCards, PaginaClaraTopo, PaginaClaraVitrine } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo, os 4 cards e a vitrine atual da home
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
import { ShowcaseStrip } from '@/app/claude-connector/ShowcaseGrid' // KINEO-VITRINE-PAGINAS-1011
import { VITRINE_PAGINAS, vitrineDaPagina, type VitrinePaginaKey } from '@/lib/seo/vitrinePaginas1011' // KINEO-VITRINE-PAGINAS-1011
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'
export const dynamicParams = false

function engineCostLabel(engine: Engine): string {
  return engine.tier === 'Free'
    ? `Free with watermark · ${engine.creditCost} credits for a clean 60-second export`
    : `${engine.creditCost} credits per 60-second video`
}

export function generateStaticParams() {
  // KINEO-S25-ABRE-2026-10-06 — o Seedance 2.5 tem rota própria (app/ai-video-generator/seedance-2-5/page.tsx: motor só de
  // plano pago, sem o "Start free"/"unlocked on every account" desta página). O segmento estático já vence no roteamento;
  // tirar daqui evita gerar a mesma URL duas vezes.
  return Array.from(new Set([...ENGINE_SLUGS, 'minimax-h3', 'minimax-h3-max'])).filter((engine) => engine !== S25_PAGE_SLUG).map((engine) => ({ engine }))
}

const BASE = 'https://www.usekineo.com'

function retiredMiniMax(slug: string) {
  return slug === 'minimax-h3' || slug === 'minimax-h3-max'
}

function MiniMaxArchive({ engine, slug }: { engine: Engine; slug: string }) {
  const campaign = `seo_engine_${slug}`
  const href = buildEngineLandingSignupHref({ engine: 'seedance', campaign })
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: engine.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  return (
    <main className={PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, '\\u003c') }} />
      <PaginaClaraTopo />
      <article style={{ margin: '0 auto', maxWidth: 840, padding: '44px 20px 72px', lineHeight: 1.6 }}>
        <strong style={{ color: '#0A5CFF' }}>Kineo · Engine archive</strong>
        <h1 style={{ margin: '20px 0 0', lineHeight: 1.18 }}>{engine.h1}</h1>
        <p style={{ margin: '20px 0 0', maxWidth: '60ch', fontSize: '1.125rem' }}>{engine.intro}</p>
        <p><OrganicCtaLink href={href} source={campaign} placement="hero">Start a Standard film →</OrganicCtaLink>{' · '}<Link href="/made-with-kineo">Watch examples</Link></p>
        <h2>About {engine.name} on Kineo</h2>
        {engine.faq.map(({ q, a }) => <details key={q} style={{ ...CARD, padding: 16, borderRadius: 12, marginBottom: 8 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{q}</summary><p>{a}</p>
        </details>)}
        <H3TurboDetails />
      </article>
      <Footer />
    </main>
  )
}

export function generateMetadata({ params }: { params: { engine: string } }): Metadata {
  const e = params.engine === 'seedance' && H3_TURBO_PUBLIC ? H3_TURBO_PAGE : ENGINES[params.engine]
  if (!e) return {}
  if (retiredMiniMax(params.engine)) {
    const url = `${BASE}/ai-video-generator/${params.engine}`
    const title = `${e.name} on Kineo — Engine archive and current alternatives`
    const description = `${e.name} is no longer available for new films. See past uses and current Standard film costs. Kineo uses ${STANDARD_FILM_ROUTE}.`
    return { title, description, alternates: { canonical: url }, openGraph: { title, description, url },
      twitter: { card: 'summary_large_image', title, description } }
  }
  const pause = enginePaused(e.param)
  const title = pause
    ? `${e.name} — Temporarily Paused | Kineo`
    : `${e.name} AI Video Generator for YouTube Shorts | Kineo`
  // The private customer gallery is deliberately empty. Search descriptions
  // describe the available workflow, never promise public customer renders.
  let description = pause // KINEO-PAGINAS-MOTOR-1610 — let: a página reescrita troca pela meta própria logo abaixo
    ? `${e.name} is temporarily paused for maintenance in Kineo. ${pause.alternative.label} is an available alternative; compare its credits and limits before creating.`
    // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — terminava em "not enough for this reference video" (a frase que o Google e o
    // ChatGPT citam terminava num "não"). Mesma honestidade, em positivo: o que o trial dá de fato e onde está o filme inteiro.
    : `${e.name} in Kineo: a complete narrated vertical Short with captions, ${engineCostLabel(e).toLowerCase()}. Free trial: ${TRIAL_CREDITS_SHOWN} credits, no card; ${TRIAL_CREDITS_SHOWN >= e.creditCost ? 'covers this reference video' : `${TRIAL_SEEDANCE15_FILMS >= 1 ? `start with a ${FREE_FILM_LABEL}; ` : ''}the full 60-second ${e.name} video comes with a paid plan`}.`
  if (!pause && e.metaDescription) description = e.metaDescription // KINEO-PAGINAS-MOTOR-1610 — meta própria (≤155) das páginas reescritas
  const url = `${BASE}/ai-video-generator/${params.engine}`
  return {
    metadataBase: new URL(BASE),
    title,
    description,
    // KINEO-MOTORES-16-LINGUAS-2026-09-21 — hreflang das 14 versões nas 3 páginas que têm tradução.
    alternates: { canonical: url, ...((LOCALIZED_ENGINE_SLUGS as readonly string[]).includes(params.engine) ? { languages: alternatesDasLinguasIndexadas(engineAlternates(BASE, params.engine as LocalizedEngineSlug)) } : {}) },
    openGraph: { title, description, url, siteName: 'Kineo (usekineo.com)', type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

const CARD = { background: '#FFFFFF', border: '1px solid #E4E4E0' }

export default async function EnginePage({ params }: { params: { engine: string } }) {
  const standardH3 = params.engine === 'seedance' && H3_TURBO_PUBLIC
  const e = standardH3 ? H3_TURBO_PAGE : ENGINES[params.engine]
  if (!e) notFound()
  if (retiredMiniMax(params.engine)) return <MiniMaxArchive engine={e} slug={params.engine} />
  const geo = standardH3 ? null : engineGeoFor(params.engine)

  // KINEO-PAGINAS-IA-CLARAS-2110 — a galeria velha (renders do banco + filmes da casa deste motor) saiu; a página mostra a vitrine atual da home.
  const paidBudget = paidEngineBudget(params.engine)
  // KINEO-PONTE-ACIMA-DA-DOBRA-2026-09-23 — a ponte para o Seedance subiu para logo abaixo do hero (ver bloco).
  const showSeedanceBridge = params.engine === 'kineo-1' && !enginePaused(ENGINES.seedance.param)

  const campaign = `seo_engine_${params.engine}`
  const studioUrl = buildEngineLandingDestination({ engine: e.param, campaign })
  const signupUrl = buildEngineLandingSignupHref({ engine: e.param, campaign })
  // The original gallery keeps its historical film labels.
  // Navigation and engine comparisons below list current choices only.
  const vitrineKey = standardH3 ? '/ai-video-generator/seedance' : params.engine === 'seedance' ? '/ai-video-generator/seedance#seedance-1-5' : `/ai-video-generator/${params.engine}`
  const vitrine = Object.prototype.hasOwnProperty.call(VITRINE_PAGINAS, vitrineKey) ? vitrineDaPagina(vitrineKey as VitrinePaginaKey) : null
  // EVIDÊNCIA DE PRODUÇÃO (29/08/2026): seo_engine_kineo-1 ativou 7 de 19
  // cadastros, enquanto as portas orgânicas que carregam uma ideia concreta
  // ativaram 64–76%. Kineo 1 é o único motor desta página que pode preservar
  // esse padrão e ainda cumprir exatamente o motor prometido: create_intent=fast
  // abre o Fast, não troca a escolha e não toca nos motores premium.
  const kineoOneStarterId = 'try-kineo-1'
  const primaryCtaHref = e.param === 'fast' ? `#${kineoOneStarterId}` : signupUrl

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: e.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kineo', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: 'AI video generator', item: `${BASE}/ai-video-generator/${params.engine}` },
      { '@type': 'ListItem', position: 3, name: e.name, item: `${BASE}/ai-video-generator/${params.engine}` },
    ],
  }

  const tierNote = standardH3 ? 'Paid plans provide clean downloads. Check trial eligibility, the selected model and the credit cost in Studio before generating.' : geo ? geo.accessNote : enginePaused(e.param) ? pausedAccessNote(e.name, enginePaused(e.param)!) : e.tier === 'Free'
    ? ft(OFFER, 'Free with a watermark · no card', OFFER.copy.chip)
    : `${e.name} is unlocked on every account. Its ${e.creditCost}-credit 60-second cost is covered by the ${e.tier} monthly grant; the ${TRIAL_CREDITS_SHOWN}-credit free trial ${TRIAL_CREDITS_SHOWN >= e.creditCost ? 'covers one' : 'does not cover one'}.`

  const heading = <h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', fontWeight: 650, lineHeight: 1.15, margin: '16px 0 0' }}>{e.h1}</h1>
  const paused = enginePaused(e.param)
  const fastIdeaForm = e.param === 'fast' && (
    <TopicGeneratorForm
            campaign={campaign}
            source={campaign}
            formId={kineoOneStarterId}
            creationIntent="fast"
            preserveHandoffForSignedIn
            examples={[
              'The island nobody is allowed to visit',
              'The money habit that quietly keeps people broke',
              'The strange signal scientists still cannot explain',
            ]}
            copy={{
              label: 'What should Kineo 1 make first?',
              placeholder: 'Type one topic, fact, story or hook',
              submit: 'Make this with Kineo 1 →',
              examplesLabel: 'One-click starter ideas',
              note: 'Your idea stays attached through signup and starts with Kineo 1. Your remaining trial balance stays available for the next test.',
            }}
          />
  )

  return (
    <main className={PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }} />
      <PaginaClaraTopo />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}

      <div style={{ maxWidth: 980, margin: '0 auto', padding: '28px 18px 64px' }}>
        <nav aria-label="Breadcrumb" style={{ color: '#5A5F67', fontSize: 13 }}>
          <Link href="/" style={{ color: '#0A5CFF', fontWeight: 800, textDecoration: 'none' }}>Kineo</Link>
          <span aria-hidden> / </span>
          <span>AI video generator</span>
          <span aria-hidden> / </span>
          <span style={{ color: '#2A2F37' }}>{e.name}</span>
        </nav>

        {/* Hero */}
        <section style={{ marginTop: 34, textAlign: 'center' }}>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0A5CFF', background: '#E8EFFF', borderRadius: 999, padding: '6px 14px' }}>
            {e.name} · {engineCostLabel(e)}
          </div>
          {paused ? heading : (
            <ArrivalFold heading={heading} form={fastIdeaForm || <ArrivalIdeaForm signupHref={signupUrl} campaign={campaign} />} plans={<Link href="/pricing">See plans &amp; credits</Link>} />
          )}
          {/* KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — quem chega pelo 301 do Kineo 1 (?from=kineo-1) lê o que mudou; no Seedance o
              botão principal do hero passou a ser a compra direta do Creator (SeedanceHeroActions buyPage). */}
          {params.engine === 'seedance' && !standardH3 && <Kineo1RetiredNotice />}

          {vitrine && <ShowcaseStrip titulo={vitrine.titulo} linha={vitrine.linha} clipes={vitrine.clipes} href={signupUrl} source={campaign} tone="light" hideEngineBadges />}{/* KINEO-VITRINE-PAGINAS-1011 — os filmes da casa DESTE motor logo abaixo da resposta direta */}
          <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}
          {!enginePaused(e.param) && <PaidEngineBudget slug={params.engine} />}
          {enginePaused(e.param) && (
            <div role="status" style={{ margin: '14px 0 0', padding: '12px 14px', borderRadius: 12, border: '1px solid #A35A00', background: '#FFF4E5', color: '#A35A00', fontSize: 14.5, lineHeight: 1.6 }}>
              <strong>Temporarily paused for maintenance.</strong> {enginePaused(e.param)!.message}{' '}
              <Link href={publicCreateCtaHref(`/studio?engine=${enginePaused(e.param)!.alternative.key}&intent_campaign=engine_paused`)} style={{ color: '#A35A00', fontWeight: 700 }}>Open {enginePaused(e.param)!.alternative.label} →</Link>
            </div>
          )}
          {paused && !standardH3 && <p style={{ fontSize: '1.02rem', color: '#5A5F67', lineHeight: 1.6, margin: '16px auto 0', maxWidth: 680 }}>{e.intro}</p>}
          {params.engine === 'seedance' || params.engine === 'veo' ? (
            <SeedanceHeroActions signupHref={signupUrl} campaign={campaign} buyPage={params.engine === 'seedance' ? 'seedance' : undefined} />
          ) : <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 22 }}>
            <OrganicCtaLink
              href={primaryCtaHref}
              source={campaign}
              placement="hero"
              style={{ display: 'inline-block', background: '#0A5CFF', color: '#fff', fontWeight: 750, padding: '15px 32px', borderRadius: 980, textDecoration: 'none', fontSize: '1.05rem' }}
            >
              {geo ? geo.ctaLabel : e.tier === 'Free' || TRIAL_CREDITS_SHOWN >= e.creditCost
                ? `Try ${e.name} free →`
                : CARD_ENTRY_COPY.ctaLong}
            </OrganicCtaLink>
            <Link
              href="/pricing"
              style={{ display: 'inline-block', border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 800, padding: '14px 24px', borderRadius: 980, textDecoration: 'none' }}
            >
              See plans &amp; credits
            </Link>
          </div>}
          {/* Honestidade explícita: nunca prometer grátis um motor de Studio. */}
          <p style={{ fontSize: '0.82rem', color: '#5A5F67', margin: '12px 0 0' }}>{tierNote}</p>
        </section>
        {geo && <EnginePriceCard geo={geo} ctaHref={signupUrl} campaign={campaign} semGaleriaVelha />}{/* KINEO-PAGINAS-IA-CLARAS-2110 — sem os filmes velhos do Seedance: a vitrine atual vem logo abaixo */}
        <EngineBuyerGuide slug={params.engine} ctaHref={signupUrl} campaign={campaign} />{/* KINEO-PAGINAS-MOTOR-1610 — resumo, preço por duração, limites, quando não usar */}

        {/* KINEO-PONTE-ACIMA-DA-DOBRA-2026-09-23 — medido 23/09: esta página recebe a maior fatia do ChatGPT (228 sessões,
            103 contas, 0 pagantes em 60 d) e a ponte de 22/09 vivia abaixo da dobra, sem evento. Agora ela vem logo
            depois do hero e antes do formulário, com impressão e clique medidos (components/ScriptToSeedanceBridge). */}
        {showSeedanceBridge && <ScriptToSeedanceBridge from="kineo1" />}



        {paused && fastIdeaForm}
        <PaginaClaraVitrine hideEngineBadges titulo={standardH3 ? 'Made with Kineo (usekineo.com)' : undefined} />{/* KINEO-PAGINAS-IA-CLARAS-2110 — a vitrine atual (a mesma da /claude-connector) no lugar das galerias velhas deste motor */}
          {standardH3 && <BuyerLead2011 kind="h3" />}
          {standardH3 ? <p style={{ fontSize: '1.02rem', color: '#5A5F67', lineHeight: 1.6, margin: '16px auto 0', maxWidth: 680 }}>{e.intro}</p> : params.engine === 'seedance' ? <CitationDirectAnswer page="seedance" /> : geo && <EngineAnswerLead geo={geo} />}
          {standardH3 && <BuyerDecision2011 kind="h3" />}
        {!paused && !standardH3 && <p style={{ fontSize: '1.02rem', color: '#5A5F67', lineHeight: 1.6, margin: '16px auto 0', maxWidth: 680 }}>{e.intro}</p>}
        {standardH3 ? <H3TurboDetails /> : params.engine === 'seedance' ? <CitationDetails page="seedance" /> : null}
        <p style={{ textAlign: 'center', margin: '16px 0 0', fontSize: '0.85rem' }}>
          <Link href="/made-with-kineo" style={{ color: '#0A5CFF', textDecoration: 'none', fontWeight: 700 }}>See the 20 best across every engine →</Link>
        </p>

        {/* Ficha técnica */}
        <section style={{ marginTop: 52 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>{e.name} inside Kineo</h2>
          <div style={{ ...CARD, borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <tbody>
                {[
                  ['Model called', e.model],
                  ['Cost per video', engineCostLabel(e)],
                  ['Smallest monthly grant that covers one', paidBudget?.label ?? (e.tier === 'Free' ? 'None — runs on a free account' : e.tier)],
                  ['Output', 'Vertical 9:16 MP4, script + AI voiceover + captions already assembled'],
                  ['Typical turnaround', standardH3 ? 'Varies by film and duration. Follow progress in Studio.' : geo ? geo.turnaround : e.param === 'h3max' ? 'New engine: the turnaround is measured from its first delivered films' : '3–7 minutes from idea to download'],
                  ['Best for', e.bestFor],
                  ['Trade-off', e.tradeoff],
                ].map(([k, v], i) => (
                  <tr key={k} style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(14,17,22,0.08)', background: i % 2 ? 'transparent' : 'rgba(14,17,22,0.025)' }}>
                    <td style={{ padding: '12px 14px', color: '#5A5F67', fontWeight: 700, whiteSpace: 'nowrap', verticalAlign: 'top' }}>{k}</td>
                    <td style={{ padding: '12px 14px', color: '#0E1116', lineHeight: 1.55 }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {params.engine === 'seedance' ? (
          <p style={{ fontSize: '0.9rem', color: '#5A5F67', lineHeight: 1.65, margin: '18px 0 0' }}>
            Compare credit use in the <Link href="/ai-video-generator/complete-60-second-shorts-cost" style={{ color: '#0A5CFF' }}>complete 60-second Short cost guide</Link>, then review the <Link href="/vs/invideo-alternatives-faceless-shorts" style={{ color: '#0A5CFF' }}>faceless video tool comparison</Link> to choose a workflow.
          </p>
        ) : null}

        {params.engine === 'kineo-1' ? (
          <AgencyVolumeBridge entry="kineo1_engine" />
        ) : null}

        {/* Como funciona */}
        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>How it works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {[
              { n: '1', t: 'Type one idea', d: 'A topic, a fact, a hook — one sentence. No prompt engineering, no scene list.' },
              { n: '2', t: `${e.name} renders the scenes`, d: 'Kineo writes the hook-first script, splits it into scenes and prompts the engine for each one, then adds the AI voiceover and captions.' },
              { n: '3', t: 'Download & post', d: standardH3 ? 'Review the narration, captions and scene continuity of the delivered vertical MP4 before posting. Completion time varies.' : geo ? geo.howStep3 : 'A vertical 9:16 MP4 in a few minutes, ready for YouTube Shorts, TikTok and Reels.' },
            ].map((s) => (
              <div key={s.n} style={{ ...CARD, borderRadius: 14, padding: 16 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: '#E8EFFF', color: '#0A5CFF', fontWeight: 750, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>{s.n}</div>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>{s.t}</div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#5A5F67', lineHeight: 1.5 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Escolha de motor — a tabela que responde "qual eu uso?" e faz o
            interlinking do cluster inteiro numa superfície só. */}
        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>Every engine, side by side</h2>
          <div style={{ ...CARD, borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: 'rgba(14,17,22,0.025)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 14px', fontWeight: 700, color: '#5A5F67' }}>Engine</th>
                  <th style={{ textAlign: 'left', padding: '12px 10px', fontWeight: 700, color: '#5A5F67' }}>Cost</th>
                  <th style={{ textAlign: 'left', padding: '12px 10px', fontWeight: 700, color: '#5A5F67' }}>Plan</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', fontWeight: 700, color: '#5A5F67' }}>Reach for it when</th>
                </tr>
              </thead>
              <tbody>
                {ENGINE_SLUGS.filter(slug => !retiredMiniMax(slug)).map((slug, i) => {
                  const o = slug === 'seedance' && H3_TURBO_PUBLIC ? H3_TURBO_PAGE : ENGINES[slug]
                  const here = slug === params.engine
                  return (
                    <tr key={slug} style={{ borderTop: '1px solid rgba(14,17,22,0.08)', background: here ? '#E8EFFF' : i % 2 ? 'transparent' : 'rgba(14,17,22,0.025)' }}>
                      <td style={{ padding: '11px 14px', fontWeight: 800 }}>
                        {here ? (
                          <span style={{ color: '#0A5CFF' }}>{o.name} <span style={{ fontWeight: 600, color: '#5A5F67' }}>· you are here</span></span>
                        ) : (
                          <Link href={engineOfferPath(slug)} style={{ color: '#0E1116', textDecoration: 'none' }}>{engineOfferName(slug)}</Link>
                        )}
                      </td>
                      <td style={{ padding: '11px 10px', color: '#2A2F37', whiteSpace: 'nowrap' }}>{o.tier === 'Free' ? 'Free' : `${o.creditCost} cr`}</td>
                      <td style={{ padding: '11px 10px', color: o.tier === 'Studio' ? '#5A5F67' : '#0A5CFF', fontWeight: 700 }}>{o.tier}</td>
                      <td style={{ padding: '11px 14px', color: '#5A5F67', lineHeight: 1.5 }}>{o.bestFor}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#5A5F67', textAlign: 'center', margin: '10px 0 0' }}>
            {standardH3 ? 'Credit costs read from Kineo’s current pricing source. Other creations share the same balance; review the selected engine and duration in Studio.' : geo ? geo.costsNote : `Credit costs read from Kineo’s single pricing source (${dataPorExtenso(dataDoPreco('2026-08-15')).replace(/ \d+,/, '')}). Engines and costs may change.`}
          </p>
        </section>

        {/* FAQ */}
        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>Questions, answered</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {e.faq.map((f) => (
              <div key={f.q} style={{ ...CARD, borderRadius: 12, padding: '16px 18px' }}>
                <div style={{ fontWeight: 800, marginBottom: 6, fontSize: '0.95rem' }}>{f.q}</div>
                <p style={{ margin: 0, color: '#5A5F67', lineHeight: 1.6, fontSize: '0.9rem' }}>{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section style={{ marginTop: 48, textAlign: 'center', ...CARD, borderRadius: 18, padding: '28px 20px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 650, margin: 0 }}>Put your own topic through {e.name}</h2>
          <p style={{ color: '#5A5F67', margin: '8px 0 18px', fontSize: '0.95rem' }}>
            {geo ? geo.finalLine : <>One idea in, a ready-to-post vertical Short out. No editing timeline. Free to start.</>}
          </p>
          <OrganicCtaLink
            href={primaryCtaHref}
            source={campaign}
            placement="final"
            style={{ display: 'inline-block', background: '#0A5CFF', color: '#fff', fontWeight: 750, padding: '14px 30px', borderRadius: 980, textDecoration: 'none', fontSize: '1.02rem' }}
          >
            {geo ? geo.ctaLabel : CARD_ENTRY_COPY.ctaLong}
          </OrganicCtaLink>
          <p style={{ margin: '14px 0 0', fontSize: '0.82rem', color: '#5A5F67' }}>
            Already have an account?{' '}
            <Link href={publicCreateCtaHref(studioUrl)} style={{ color: '#0A5CFF', textDecoration: 'none', fontWeight: 700 }}>
              Open the generator with {e.name} selected →
            </Link>
          </p>
        </section>

        {/* Interlinking do cluster */}
        <nav style={{ marginTop: 40, textAlign: 'center', fontSize: '0.85rem', color: '#5A5F67', lineHeight: 2 }}>
          <div>
            <span>Other engines: </span>
            {ENGINE_SLUGS.filter((s) => s !== params.engine && !retiredMiniMax(s)).map((s, i) => (
              <span key={s}>
                {i > 0 && ' · '}
                <Link href={engineOfferPath(s)} style={{ color: '#5A5F67', textDecoration: 'none' }}>{engineOfferName(s)}</Link>
              </span>
            ))}
          </div>
          <div>
            <Link href="/made-with-kineo" style={{ color: '#5A5F67', textDecoration: 'none' }}>Real examples</Link>
            {' · '}
            <Link href="/pricing" style={{ color: '#5A5F67', textDecoration: 'none' }}>Pricing</Link>
            {' · '}
            <Link href="/alternatives" style={{ color: '#5A5F67', textDecoration: 'none' }}>Tool alternatives</Link>
            {' · '}
            <Link href="/free-ai-shorts-generator" style={{ color: '#5A5F67', textDecoration: 'none' }}>Free AI Shorts generator</Link>
            {' · '}
            <Link href="/best-ai-shorts-generators" style={{ color: '#5A5F67', textDecoration: 'none' }}>Best AI Shorts generators</Link>
            {' · '}
            {/* KINEO-INDICE-VIDEO-IA-2026-10-06 — o índice mensal com tempo e custo medidos de cada motor (link discreto). */}
            <Link href="/ai-video-index" style={{ color: '#5A5F67', textDecoration: 'none' }}>Real cost and render time</Link>
          </div>
        </nav>
      </div>

      <StickyFreeShortCTA href={primaryCtaHref} />
      <Footer />
    </main>
  )
}
