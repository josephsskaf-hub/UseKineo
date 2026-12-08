import { WATCH_HOME_ENABLED } from '@/lib/home/watchRelease'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import HomeProjection from '@/components/home/HomeProjection'
import KineoLanding from './KineoLanding'
import AnnualWelcomeBar from '@/components/AnnualWelcomeBar' // KINEO-OFERTA-3H-0411
import { readAnnualWelcomeBar } from '@/lib/billing/annualWelcomeBarServer' // KINEO-OFERTA-3H-0411
import { extractShortTitle } from '@/lib/resumeStrip'
import type { ResumeStripData } from '@/lib/resumeStrip'
import { getEngineHero, getTrending } from '@/lib/engineWall'
// KINEO-GOOGLE-FAXINA-1011 — a home não lê mais o país do IP (x-vercel-ip-country): a caixa de presente mostra a mesma
// linha "free in supported countries" a todo visitante (lib/ui/caixaPresente0511.ts).
import { homeReferralBridgeSource } from '@/lib/growth/homeReferralBridge'
import { BRAND_ALIASES, BRAND_NAME, BRAND_URL } from '@/lib/brandIdentity'
import { BRAND_DISAMBIGUATION } from '@/lib/brandIdentity' // KINEO-VISIBILIDADE-CHATGPT-2026-10-06
import { BRAND_SAME_AS } from '@/lib/brandIdentity' // KINEO-MARCA-2026-10-06 — só schema (invisível); a home não muda na tela
// KINEO-SEO-FAQ-SO-ONDE-VISIVEL-2026-09-07 — o FAQPage de 13 perguntas só é
// servido aqui, a única página onde as 13 são texto visível (KineoLanding
// #faq). Antes saía do layout em 187 páginas; ver components/StructuredData.tsx.
import { FaqStructuredData } from '@/components/StructuredData'
// KINEO-HOME-CLIPS-FIRST-2026-10-05 — A/B da home clips-first (lib/growth/homeClipsFirst.ts; nasce 'off').
import HomeVariantExposure from '@/components/home/HomeVariantExposure'
import { resolveHomeVariant } from '@/lib/growth/homeClipsFirstServer'
import { HOME_PREVIEW_PARAM } from '@/lib/growth/homeClipsFirst'
import { HOME_DESCRIPTION_1510, HOME_TITLE_1510 } from '@/lib/seo/bingSeo1510' // KINEO-BING-SEO-1510
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'

export const metadata: Metadata = {
  // UX10 #10 (15/08) — o title/description agora vendem o que a pagina VIROU:
  // a vitrine de motores. Antes vendiam o composer, que saiu da home.
  // KINEO-BING-SEO-1510 — o Bing Webmaster acusou título > 60 (eram 81) e description > 160 (eram 178). O texto mora em
  // lib/seo/bingSeo1510.ts (o guardião scripts/test-bing-seo-1510.mjs mede o renderizado). Mesma promessa, mesmos motores;
  // saiu só a cauda "Real renders on every card." e o título passou a abrir com a marca + "AI" (consultas "kineo ai").
  // KINEO-KINEO1-FORA-2026-09-29 — sem "or Kineo 1": o motor saiu da vitrine pública (lib/engineLaunch.ts KINEO1_PUBLIC).
  title: HOME_TITLE_1510,
  description: HOME_DESCRIPTION_1510,
  alternates: { canonical: 'https://www.usekineo.com/' },
}

// Push #066 — homepage auth hydration fix.
//
// The landing page lives outside the (dashboard) route group, so it does
// not inherit the dashboard layout's server-side auth check. Before this
// change the page was a "use client" component that only learned about
// the user via supabase.auth.getUser() on mount — meaning the Sidebar
// rendered with isLoggedIn=false on first paint and would stick on
// "Guest User — Not signed in" whenever the browser-client call didn't
// resolve cleanly (cold cache after middleware refresh, etc.), even
// though /generate would show the same user as signed in.
//
// This wrapper reads the session from cookies via the server Supabase
// client and forwards the resolved user/email/is_pro into the client
// component as initial state, mirroring app/(dashboard)/layout.tsx.

// KINEO-TYPO-BRAND-2026-07-31 — "cineo" is the single biggest brand query in
// Search Console (14 impressions/7d, more than "kineo ai") and today those
// searches surface nothing we control. alternateName is schema.org's official
// slot for "other names people use for this thing" — common misspellings
// included. This is the free version of buying cineo.com (which stays in the
// queue as a paid gate). Homepage-only; server-rendered, zero client cost.
const BRAND_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${BRAND_URL}/#org`,
      name: BRAND_NAME,
      alternateName: BRAND_ALIASES,
      disambiguatingDescription: BRAND_DISAMBIGUATION,
      url: BRAND_URL,
      logo: 'https://www.usekineo.com/apple-touch-icon.png',
      sameAs: BRAND_SAME_AS, // KINEO-MARCA-2026-10-06 — mesma lista do Organization global
    },
    {
      '@type': 'WebSite',
      '@id': `${BRAND_URL}/#website`,
      name: 'Kineo — AI YouTube Shorts Generator',
      alternateName: BRAND_ALIASES,
      url: BRAND_URL,
      publisher: { '@id': `${BRAND_URL}/#org` },
    },
  ],
}

function firstSearchParam(
  searchParams: Record<string, string | string[] | undefined> | undefined,
  key: string,
): string | null {
  const value = searchParams?.[key]
  return typeof value === 'string'
    ? value
    : Array.isArray(value) && typeof value[0] === 'string'
      ? value[0]
      : null
}

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>
}) {
  const supabase = createClient()
  // Recommendation engines do not consistently append UTMs. The request
  // referrer lets a normal ChatGPT/TAAFT click receive the same value-first
  // bridge while the canonical acquisition policy keeps self-referrals out.
  const initialAcquisitionSource = homeReferralBridgeSource(
    searchParams,
    headers().get('referer'),
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let email = ''
  let isPro = false
  // KINEO-FAIXA-CONTINUAR-2026-09-01 — quem ja fez um Short e volta ao site cai HOJE nesta
  // mesma pagina de VENDAS. Medido em 01/09: 29 das 66 pessoas com 1 video
  // voltaram, 8 acharam o Studio sozinhas, 0 comecaram um segundo video.
  let resume: ResumeStripData | null = null
  if (user) {
    email = user.email ?? ''
    const { data } = await supabase
      .from('profiles')
      .select('is_pro')
      .eq('id', user.id)
      .single()
    isPro = data?.is_pro ?? false

    // Duas leituras baratas, SO para logado. Qualquer falha => faixa some
    // e a home fica exatamente como era (falha invisivel de proposito).
    try {
      const { data: ultimos } = await supabase
        .from('videos')
        .select('id, topic')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
      const linhas = (ultimos ?? []) as unknown as Array<{ id: string; topic: string | null }>
      const ultimo = linhas[0]
      const titulo = extractShortTitle(ultimo?.topic ?? null)
      if (ultimo && titulo) {
        const { count } = await supabase
          .from('videos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('status', 'completed')
        resume = { title: titulo, episode: (count ?? 1) + 1, videoId: ultimo.id }
      }
    } catch {
      resume = null
    }
  }

  // KINEO-HOME-CLIPS-FIRST-2026-10-05 — o ÚNICO ponto de troca da home. Com HOME_CLIPS_FIRST='off' a escolha é sempre
  // 'control', nenhum sinal é montado e o resto desta função segue byte a byte. Robô vê sempre 'control' (a página que o
  // Google indexa continua esta); a variante não leva o FAQPage porque lá as 13 perguntas não são texto visível.
  const homeChoice = resolveHomeVariant({
    userId: user?.id ?? null,
    email,
    previewParam: firstSearchParam(searchParams, HOME_PREVIEW_PARAM),
  })
  const homeExposure = homeChoice.expose ? (
    <HomeVariantExposure
      variant={homeChoice.variant}
      signedIn={Boolean(user)}
      surface={user && (firstSearchParam(searchParams, 'welcome') === '1' || firstSearchParam(searchParams, 'signup') === '1') ? 'post_signup' : 'home'}
    />
  ) : null
  // KINEO-HOME-CLIPES-EM-CIMA-2026-10-05 — fundador: o braço clips_first passa a ser a MESMA home (KineoLanding, menu
  // completo) com Clipes no topo e os filmes narrados logo embaixo; a página separada (ClipsFirstHome) saiu do ar.
  const clipsFirst = homeChoice.variant === 'clips_first'

  const [engineWall, trending] = await Promise.all([getEngineHero(), getTrending()])
  // The founder-approved post-signup destination is the engine showroom. Keep
  // its four hero videos untouched, then expose the existing creator/business/
  // agency router only to authenticated signup handoffs. Email uses
  // `?welcome=1`; OAuth and modal signup can arrive with `?signup=1`.
  const showWelcomeGoalRouter = Boolean(
    user && (
      firstSearchParam(searchParams, 'welcome') === '1' ||
      firstSearchParam(searchParams, 'signup') === '1'
    )
  )

  const annualWelcomeBar = await readAnnualWelcomeBar(supabase, user) // KINEO-OFERTA-3H-0411 — no HTML, para a tela não pular
  const siteNovoActive = isSiteNovoExposedForEmail(user?.email)
  return (
    <SiteNovoProvider active={siteNovoActive}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BRAND_JSON_LD) }}
      />
      <FaqStructuredData />
      {(!WATCH_HOME_ENABLED || Boolean(user)) && <AnnualWelcomeBar initial={annualWelcomeBar} placement="home" />}
      <KineoLanding
        initialUser={user ? { id: user.id } : null}
        engineWall={engineWall}
        trending={trending}
        initialEmail={email}
        initialIsPro={isPro}
        resume={resume}
        initialAcquisitionSource={initialAcquisitionSource}
        showWelcomeGoalRouter={showWelcomeGoalRouter}
        clipsFirst={clipsFirst}
        watchVisitor={WATCH_HOME_ENABLED && !user}
        showFilmCartoonShowcase
        siteNovoActive={siteNovoActive}
      />
      <HomeProjection placement="b" publicHome />
      {homeExposure}
    </SiteNovoProvider>
  )
}
