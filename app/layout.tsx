import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Noto_Sans_Devanagari } from 'next/font/google'
import StructuredData from '@/components/StructuredData'
import { fonteCinema } from '@/components/siteNovo/fonteCinema' // KINEO-TOPO-CINEMA-0812 — a letra do título do topo da home (fica no layout: next/font só roda no build do Next)
import { AccountMenuScopeProvider } from '@/components/AccountMenuScope'
import ReturnFilm from '@/components/video/ReturnFilm2912'
import { ACCOUNT_MENU_MAY_RENDER } from '@/lib/ui/unifiedAccountMenu'
import SourceCapture from '@/components/SourceCapture'
import VisitPageSignal from '@/components/VisitPageSignal'
import VisitStaySignal from '@/components/VisitStaySignal' // KINEO-FICOU-NA-PAGINA-2512
// KINEO-FLUXO-NOVO-2026-09-25 — ouvinte único do nav_item_clicked (lê só data-nav-*; ver lib/navTelemetry.ts).
import NavClickTelemetry from '@/components/NavClickTelemetry'
import CheckoutResumeBanner from '@/components/CheckoutResumeBanner'
import PerguntaSaidaCheckout from '@/components/checkout/PerguntaSaidaCheckout' // KINEO-ATAQUE-CHECKOUT-3011 — a pergunta a quem volta da Stripe sem pagar (só com checkout aberto e não pago)
import AutopilotPilotResumeBanner from '@/components/AutopilotPilotResumeBanner'
// KINEO-CHECKOUT-REDIRECT-2026-08-08 — montado UMA vez, aqui, de propósito:
// existem 15 superfícies de checkout no repo e o fallback tem que valer para
// todas. Uma superfície esquecida seria exatamente a que perderia a venda.
import CheckoutStalledCta from '@/components/CheckoutStalledCta'
import { Analytics } from '@vercel/analytics/next'
import { InterfaceLanguageProvider } from '@/components/InterfaceLanguage'
import InstallAppBanner from '@/components/InstallAppBanner'
import { installColors, iphoneStartupImages } from '@/lib/ui/installAppearance'
import CreditBalanceNotice from '@/components/billing/CreditBalanceNotice'
import { APPEARANCE_BOOT, DEFAULT_APPEARANCE } from '@/lib/ui/appearance'
import { FreeTierOfferProvider } from '@/components/FreeTierOfferProvider'
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { MARCA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612' // KINEO-CREDITO-VITRINE-2612
import { LLMS_TXT_PATH } from '@/lib/gptHandoff'
// KINEO-CLARITY-WELCOME20-2026-10-12 — gravação de sessão (Microsoft Clarity) só com NEXT_PUBLIC_CLARITY_ID; travas em lib/clarityTag.ts.
import ClarityTag from '@/components/ClarityTag'
// KINEO-CONSENTIMENTO-1610 — Google Ads, TikTok e Clarity só montam pelo portão de consentimento (lib/consent.ts).
import ConsentManager from '@/components/ConsentManager'
import { withMicrosoftUet } from '@/components/MicrosoftUetTag' // KINEO-MS-UET-1111 — tag UET da Microsoft Ads, pelo mesmo portão de consentimento
import { KINEO_MS_UET_TAG_ID, msUetTagId } from '@/lib/growth/microsoftUet'
import { clarityProjectId, KINEO_CLARITY_PROJECT_ID } from '@/lib/clarityTag'
import './manrope.css'
import './globals.css'
import './appearance.css'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { SITE_NOVO_SPLIT_MODE } from '@/lib/siteNovoSplit0812'
import { SEM_AZUL_GLOBAL_CSS } from '@/components/siteNovo/semAzulGlobal'

// [KINEO-TRIAL-SWAP-2026-08-07] — a oferta do free tier (comportamento + copy)
// resolvida UMA vez no servidor. O provider abaixo leva o MESMO objeto para
// todos os client components; as metadata strings usam ft() (flag OFF = literal
// atual byte a byte). Na Vercel, virar a flag = setar env + REDEPLOY (o rebuild
// troca as páginas estáticas junto — ver lib/freeTierOffer.ts).
const OFFER = getFreeTierOffer()
// KINEO-CLARITY-WELCOME20-2026-10-12 — sem ID válido = null = o componente nem é montado (nenhum byte do Clarity sai).
// Variável NEXT_PUBLIC_: é embutida no build — pôr o ID na Vercel exige um novo deploy para valer.
// KINEO-CLARITY-ID-2026-10-12 — sem env, vale o projeto "Kineo" (ID público em lib/clarityTag.ts).
const CLARITY_ID = clarityProjectId(process.env.NEXT_PUBLIC_CLARITY_ID || KINEO_CLARITY_PROJECT_ID)
// KINEO-MS-UET-1111 — sem NEXT_PUBLIC_MS_UET_TAG_ID válido = null = o pacote de marketing é o MESMO de antes (lib/growth/microsoftUet.ts).
const MS_UET_TAG_ID = msUetTagId(process.env.NEXT_PUBLIC_MS_UET_TAG_ID || KINEO_MS_UET_TAG_ID) // KINEO-MS-UET-ID-1111 — sem a variável, a etiqueta da conta Kineo

// Script coverage for the explicitly selected Hindi UI. No font request to Google
// from visitors and no eager preload for English/Spanish visits.
const devanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  display: 'swap',
  preload: false,
  variable: '--font-devanagari',
})

// Push #117 — explicit viewport so iOS Safari renders pages at the
// device width (not 980px-zoomed-out) and the 16px input rule below
// can do its job. maximum-scale: 5 keeps pinch-to-zoom for
// accessibility — never lock it to 1.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  // Push #422 — PWA: paints the iOS/Android browser chrome in the brand
  // dark so the installed app feels native edge-to-edge.
  themeColor: installColors.dark,
}

// Push #297 — meta title + description rewritten for Google Ads Quality
// Score alignment. Matching keyword density between ad copy and landing
// page increases relevance score → better Ad Rank → higher CTR.
export const metadata: Metadata = {
  metadataBase: new URL('https://www.usekineo.com'),
  // KINEO-MARCA-2026-10-06 — <meta name="application-name">: a marca presa ao domínio
  // (lib/brandIdentity.ts BRAND_WITH_DOMAIN), herdada por toda página. Os títulos das
  // páginas que trazem tráfego do ChatGPT ficam intactos; a desambiguação vai aqui,
  // no og:site_name e no schema.
  applicationName: 'Kineo (usekineo.com)',
  // KINEO-BRAND-SERP-2026-07-29 — reescrito para INTENÇÃO DE MARCA.
  //
  // O QUE OS DADOS DIZEM (Search Console, 28 dias encerrando 27/07):
  //   231 impressões · 8 cliques · posição média 22,4. E as consultas com mais
  //   impressão são TODAS a própria marca:
  //     kineo 10 · cineo 10 (erro de digitação) · kineo ai 9 · compare kineo 7
  //     · creeo 3  →  ~39 impressões de marca, ZERO clique.
  //
  // Busca de marca converte a 30–60% de CTR em qualquer produto saudável.
  // A da Kineo é 0%. Quem digita o nome já decidiu procurar a empresa; se não
  // clica, é porque o resultado não parece ser a empresa que ele procura.
  //
  // Três defeitos no título antigo, todos no momento exato de verificação:
  //   1. Liderava com DESCONTO ("$4.90 First Month"). Lê como anúncio, não como
  //      site oficial.
  //   2. Preço como STRING LITERAL em metadata — o padrão que AGENTS.md §2.3
  //      proíbe, e que já produziu três vazamentos. Concretamente: a ficha do
  //      TAAFT foi corrigida para "$9.90/mo" em 29/07, então quem vinha de lá
  //      via $9,90 e depois $4,90, um contradizendo o outro.
  //   3. A descrição vendia mecânica do free tier ("3 watermarked Fast videos
  //      every 24h") em vez de responder "sim, é esta empresa e ela faz isto".
  //
  // O novo lidera com o nome (casa com a consulta), diz o que é em linguagem
  // simples, marca "Official Site" como âncora de confiança para busca de
  // marca, e não carrega preço nenhum — preço vive em lib/checkoutPricing.ts e
  // em /pricing, que é onde ele pode mudar sem mentir em quatro lugares.
  title: 'Kineo — AI YouTube Shorts Generator (Official Site)',
  description:
    `Kineo turns one topic into a finished faceless YouTube Short — script, AI voiceover, matched footage and burned-in captions, usually in 3–7 minutes. ${ft(OFFER, '3 free videos every 24h, no card.', OFFER.copy.headline)}`,
  // PUSH #92 — P0 canonical bug fix: a root-level `alternates.canonical` was
  // shallow-merged onto every page in the tree that doesn't declare its own,
  // which told Google every un-canonicalized page is a duplicate of `/`
  // (de-indexing them). Canonical now lives ONLY on pages that declare it
  // themselves (see app/page.tsx for the homepage's own `canonical: '/'`).
  keywords: [
    'YouTube Shorts generator',
    'AI YouTube Shorts creator',
    'AI short video generator',
    'make YouTube Shorts automatically',
    'YouTube Shorts maker AI',
    'AI video generator',
    'viral shorts creator',
    'YouTube automation tool',
    'short form video AI',
    'ai youtube shorts generator',
    'faceless youtube',
    'opus clip alternative',
    'text to video shorts',
    'make shorts without filming',
  ],
  openGraph: {
    // KINEO-BRAND-SERP-2026-07-29 — alinhado ao <title>. Ficaram divergentes
    // quando o title foi reescrito para intencao de marca: o Google mostrava
    // "Kineo — ... (Official Site)" e todo compartilhamento social mostrava outra
    // coisa. Para uma marca que ninguem ainda reconhece (e que 13 impressoes por
    // mes escrevem errado), dois nomes diferentes e um custo que nao da para pagar.
    title: 'Kineo — AI YouTube Shorts Generator (Official Site)',
    description:
      `Launch a repeatable AI Shorts show with the same face, voice and style. ${ft(OFFER, 'Try up to 3 watermarked Fast videos every 24h, no card; paid plans unlock clean MP4s.', OFFER.copy.headline)}`,
    url: 'https://www.usekineo.com',
    // KINEO-MARCA-2026-10-06 — og:site_name com o domínio (era 'Kineo'): o ChatGPT
    // confundia a Kineo com o kineo.studio. O og:title acima fica como estava.
    siteName: 'Kineo (usekineo.com)',
    images: [
      {
        url: 'https://www.usekineo.com/og-card.png?v=claro-1001b',
        width: 1200,
        height: 630,
        alt: 'Kineo AI YouTube Shorts Generator',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    // KINEO-BRAND-SERP-2026-07-29 — alinhado ao <title>. Ficaram divergentes
    // quando o title foi reescrito para intencao de marca: o Google mostrava
    // "Kineo — ... (Official Site)" e todo compartilhamento social mostrava outra
    // coisa. Para uma marca que ninguem ainda reconhece (e que 13 impressoes por
    // mes escrevem errado), dois nomes diferentes e um custo que nao da para pagar.
    title: 'Kineo — AI YouTube Shorts Generator (Official Site)',
    description:
      `Launch a repeatable AI Shorts show with the same face, voice and style. ${ft(OFFER, 'Up to 3 watermarked Fast videos every 24h, no card; paid plans unlock clean MP4s.', OFFER.copy.headline)}`,
    images: ['https://www.usekineo.com/og-card.png?v=claro-1001b'],
  },
  icons: {
    icon: '/favicon.svg?v=bolt-20261225',
    shortcut: '/favicon.svg?v=bolt-20261225',
    // Push #422 — real PNG for iOS home screen (Safari ignores SVG here
    // and would fall back to a screenshot-gray tile).
    apple: '/pwa/apple-touch.png',
  },
  // Push #422 — PWA: lets the installed web app run full-screen on iOS
  // ("Add to Home Screen") with a black-translucent status bar.
  appleWebApp: {
    capable: true,
    title: 'Kineo',
    statusBarStyle: 'default',
    startupImage: iphoneStartupImages,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // KINEO-CONSENTIMENTO-1610 — os pixels de marketing saíram do <head>: viajam como prop para o ConsentManager, que só
  // os monta com consentimento (região opt-in = depois do "Accept"; demais regiões = salvo GPC ou "Reject").
  // Rewardful fica no <head>: é atribuição de afiliado (cookie só para quem chega por link de parceiro) — ver lib/consent.ts.
  const marketingTags = (
    <>
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=AW-18156258081"
        strategy="afterInteractive"
      />
      <Script id="google-ads-tag" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'AW-18156258081');
        `}
      </Script>
      {/* #375 — TikTok Pixel base code (Pixel ID D8EJ1S3C77U8POE02SBG).
          Fires PageView automatically via ttq.page(). CompleteRegistration
          is tracked on signup, Purchase on checkout success.
          Push #92 — Core Web Vitals: this isn't attribution-critical the
          way gtag is, so it's deferred to lazyOnload to keep it off the
          main thread during the LCP window. */}
      <Script id="tiktok-pixel" strategy="lazyOnload">
        {`
          !function (w, d, t) {
            w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};

            ttq.load('D8EJ1S3C77U8POE02SBG');
            ttq.page();
          }(window, document, 'ttq');
        `}
      </Script>
    </>
  )
  return (
    <html lang="en" data-theme={DEFAULT_APPEARANCE} suppressHydrationWarning className={devanagari.variable + ' ' + fonteCinema.variable} {...MARCA_DA_VITRINE}>
      <head>
        {/* KINEO-HOME-RAPIDA-2512 — sem pedir a letra adiantada: no Chrome, o pedido adiantado segura a tela VAZIA até a letra chegar (0,7 s num celular
            comum, medido 4 vezes com 7 aberturas). Sem ele a página aparece logo, na letra reserva, e troca quando a Manrope chega; nada pula de lugar. */}
        <script id="kineo-appearance-boot" dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT }} />
        {/* KINEO-SITE-NOVO-SEM-AZUL-GLOBAL-0812 — só com o site novo para todos; 'off'/'internal' = 0 bytes */}
        {(SITE_NOVO_SALVIA_0712 || SITE_NOVO_SPLIT_MODE === 'all') && <style id="kineo-sem-azul" dangerouslySetInnerHTML={{ __html: SEM_AZUL_GLOBAL_CSS }} />}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Kineo Shorts Idea of the Day"
          href="/shorts-ideas.xml"
        />
        {/* KINEO-ASSISTANT-DISCOVERY-2026-09-06 — /llms.txt está no ar desde
            26/07 e nenhum assistente agiu a partir dele: o arquivo só era
            achado por quem já sabia o nome. Este <link> é o ponteiro padrão
            (o mesmo mecanismo do RSS acima) para o leitor que chega pela home.
            `type` espelha o Content-Type que app/llms.txt/route.ts devolve. */}
        <link rel="alternate" type="text/plain" href={LLMS_TXT_PATH} title="llms.txt" />
        {/* #481 — Rewardful affiliate tracking. The queue snippet defines
            window.rewardful; rw.js (async) captures the ?via=CODE referral and
            sets a 60-day first-party cookie. The 'ready' callback mirrors the
            referral id into a server-readable cookie so /api/stripe/checkout can
            pass it to Stripe as client_reference_id. API key 55bff9 is public.
            Push #92 — Core Web Vitals: deferred to lazyOnload — referral
            attribution only needs to be captured before checkout, not before
            the page is interactive. */}
        <Script id="rewardful-queue" strategy="lazyOnload">
          {`(function(w,r){w._rwq=r;w[r]=w[r]||function(){(w[r].q=w[r].q||[]).push(arguments)}})(window,'rewardful');`}
        </Script>
        <Script async src="https://r.wdfl.co/rw.js" data-rewardful="55bff9" strategy="lazyOnload" />
        <Script id="rewardful-cookie" strategy="lazyOnload">
          {`
            window.rewardful && window.rewardful('ready', function(){
              try {
                if (window.Rewardful && window.Rewardful.referral) {
                  document.cookie = 'rewardful_referral=' + window.Rewardful.referral + ';path=/;max-age=5184000;samesite=lax;secure';
                }
              } catch (e) {}
            });
          `}
        </Script>
      </head>
      {/* PUSH #98 — Web Analytics estava LIGADO no painel da Vercel desde
          sempre, mas o <Analytics/> nunca existiu no app e o pacote
          @vercel/analytics nem estava no package.json. Por isso o painel
          mostrava a tela "Get Started" e zero pageview: nao havia nada
          enviando dado. Sem isso nao existe numero nenhum de trafego pra
          medir se as mudancas de SEO funcionaram. */}
      {/* [KINEO-TRIAL-SWAP-2026-08-07] — FreeTierOfferProvider envolve TODO o
          conteúdo: é o único caminho pelo qual client components leem a oferta
          do free tier (a env da flag não existe no browser). */}
      <body><StructuredData /><InterfaceLanguageProvider><FreeTierOfferProvider offer={OFFER}><VisitPageSignal /><VisitStaySignal /><SourceCapture /><NavClickTelemetry /><CheckoutResumeBanner /><AutopilotPilotResumeBanner /><CheckoutStalledCta /><PerguntaSaidaCheckout origem="retorno" /><InstallAppBanner />{ACCOUNT_MENU_MAY_RENDER ? <AccountMenuScopeProvider>{children}<ReturnFilm /></AccountMenuScopeProvider> : children}<CreditBalanceNotice /></FreeTierOfferProvider><ConsentManager marketing={withMicrosoftUet(marketingTags, MS_UET_TAG_ID)} clarity={CLARITY_ID ? <ClarityTag projectId={CLARITY_ID} /> : null} /></InterfaceLanguageProvider><Analytics /></body>
    </html>
  )
}
