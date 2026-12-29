// KINEO-CHECKOUT-TRIAGE-2026-07-25 — /vs/ reverse-order aliases.
//
// The canonical comparison slug puts the two tool slugs in alphabetical order,
// so there is exactly one indexable URL per pair. The reverse order is a real
// URL people type and link, and it used to resolve to a static pointer stub
// (app/vs/[pair]/page.tsx) carrying a zero-delay meta refresh + rel=canonical +
// noindex. That stub exists because redirect() is provably broken inside a
// prerendered App Router page on Next 14.2.5 (the export writes status 307 with
// no Location header). next.config.js has no such limitation: these are real
// 308s emitted at the edge, before any page is served.
//
// Kept in sync by hand with CANONICAL_SLUGS in lib/comparisons.ts. This file is
// CommonJS and cannot import that TypeScript module, so the list is duplicated
// here deliberately; reverseSlug below is the same transform as the exported
// one. If a pair is added to lib/comparisons.ts, add its slug here too — the
// page stub still catches anything missed, so a stale list degrades to the old
// behaviour rather than to a 404.
const VS_CANONICAL_SLUGS = [
  'heygen-vs-synthesia',
  'opus-clip-vs-submagic',
  'captions-vs-submagic',
  'descript-vs-opus-clip',
  'klap-vs-opus-clip',
  'opus-clip-vs-quso',
  'creatify-vs-heygen',
  'pictory-vs-submagic',
  'heygen-vs-kineo',
  'kineo-vs-opus-clip',
  'kineo-vs-pictory',
  'kineo-vs-submagic',
  // KINEO-AEO-PAIRS-2026-08-03 — the cluster went from 12 pairs to 46. Kept in
  // the same hand-maintained order as PAIRS in lib/comparisons.ts so the two
  // lists can be diffed by eye. Every entry here is alphabetical within the
  // pair, which is what makes reverseSlug() below a safe transform: an alias is
  // always the non-alphabetical order and therefore never shadows a real page.
  'captions-vs-heygen',
  'captions-vs-synthesia',
  'creatify-vs-synthesia',
  'heygen-vs-pictory',
  'heygen-vs-submagic',
  'heygen-vs-opus-clip',
  'heygen-vs-quso',
  'captions-vs-descript',
  'captions-vs-opus-clip',
  'captions-vs-quso',
  'captions-vs-pictory',
  'descript-vs-submagic',
  'descript-vs-quso',
  'descript-vs-pictory',
  'quso-vs-submagic',
  'captions-vs-creatify',
  'creatify-vs-descript',
  'creatify-vs-opus-clip',
  'creatify-vs-pictory',
  'creatify-vs-quso',
  'creatify-vs-submagic',
  'descript-vs-heygen',
  'descript-vs-synthesia',
  'opus-clip-vs-pictory',
  'opus-clip-vs-synthesia',
  'pictory-vs-quso',
  'pictory-vs-synthesia',
  'quso-vs-synthesia',
  'submagic-vs-synthesia',
  'captions-vs-kineo',
  'creatify-vs-kineo',
  'descript-vs-kineo',
  'kineo-vs-quso',
  'kineo-vs-synthesia',
]

function reverseSlug(slug) {
  const i = slug.indexOf('-vs-')
  if (i === -1) return slug
  return slug.slice(i + 4) + '-vs-' + slug.slice(0, i)
}

// alias -> canonical, skipping any palindrome and any alias that is itself a
// canonical slug (a redirect there would shadow a real article).
const VS_ALIAS_REDIRECTS = VS_CANONICAL_SLUGS.map((canonical) => ({
  alias: reverseSlug(canonical),
  canonical,
}))
  .filter(({ alias, canonical }) => alias !== canonical && !VS_CANONICAL_SLUGS.includes(alias))
  .map(({ alias, canonical }) => ({
    source: `/vs/${alias}`,
    destination: `/vs/${canonical}`,
    permanent: true,
  }))

// KINEO-VS-SHORT-REDIRECTS-0712 — short high-intent competitor URLs (/vs/invideo, /vs/capcut, etc.)
// that previously returned 404 (FLUXO-AUDITORIA-GEMINI-0312.md:105). Real 308 permanent redirects
// to the live canonical comparison page so crawlers and buyers never hit a dead end.
const VS_SHORT_BUYER_REDIRECTS = [
  { source: '/vs/invideo', destination: '/vs/kineo-vs-invideo-ai', permanent: true },
  { source: '/vs/invideo-ai', destination: '/vs/kineo-vs-invideo-ai', permanent: true },
  { source: '/vs/capcut', destination: '/vs/kineo-vs-capcut', permanent: true },
  { source: '/vs/revid', destination: '/vs/kineo-vs-revid', permanent: true },
  { source: '/vs/autoshorts', destination: '/vs/kineo-vs-autoshorts', permanent: true },
  { source: '/vs/pika', destination: '/vs/kineo-vs-pika', permanent: true },
  { source: '/vs/hailuo', destination: '/vs/kineo-vs-hailuo-ai', permanent: true },
  { source: '/vs/fliki', destination: '/vs/fliki-alternative', permanent: true },
  { source: '/vs/crayo', destination: '/vs/crayo-alternative', permanent: true },
  { source: '/vs/zebracat', destination: '/vs/zebracat-alternative', permanent: true },
  { source: '/vs/opusclip', destination: '/vs/kineo-vs-opus-clip', permanent: true },
  { source: '/vs/higgsfield', destination: '/kineo-vs-higgsfield', permanent: true },
]

// KINEO-CREDITO-POR-SEGUNDO-2612 — a hora em que esta versão do site foi montada, em milissegundos. Carimbada uma vez só: os processos que o `next build` abre leem este arquivo
// de novo e herdam a mesma. `env` grava o valor no código do servidor e no do navegador, então ele não muda em processo novo. É por ela que a conta de créditos nova entra no ar
// com a publicação feita depois da virada, inteira, e não pelo relógio de cada processo (regraDeQuemChega, em lib/credits/regraDoCredito2701.ts).
process.env.KINEO_MONTADA_EM_MS ??= String(Date.now())

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer, dev }) {
    // O layout, as telas de erro e as páginas compartilham a mesma fila e trava.
    // Sem este grupo o Next inclui uma cópia em cada entrada pequena.
    if (!dev && !isServer) {
      config.optimization.splitChunks.cacheGroups.cargaLocal = {
        test: /[\\/](?:lib[\\/]ui[\\/]cargaLocal\.ts|components[\\/]CargaLocal\.tsx)$/,
        name: 'carga-local', chunks: 'all', enforce: true, priority: 40,
      }
    }
    return config
  },
  env: { KINEO_MONTADA_EM_MS: process.env.KINEO_MONTADA_EM_MS },
  experimental: {
    // REDE-DE-JANEIRO-2512 — no Next 14 o instrumentation.ts só roda com esta chave. Ele existe desde 03/09 e, sem ela, nunca tinha rodado.
    instrumentationHook: true,
    outputFileTracingIncludes: {
      '/api/kids-cartoon/cora-portrait': ['./lib/kidsCartoon/cora.webp'],
      '/api/recreate': ['./lib/recreate/assets/*'],
      '/api/recreate/assets/*': ['./lib/recreate/assets/*'],
      // KINEO-RECREATE-TRAVA-1011 — quadros do vídeo-base da trava "não trocou": todo caminho que roda settleClip.
      '/api/recreate/status': ['./lib/recreate/assets/check/*'],
      '/api/clips/status': ['./lib/recreate/assets/check/*'],
      '/api/cron/rapido-ads-clipes': ['./lib/recreate/assets/check/*'],
      '/api/cron/refund-sweep': ['./lib/recreate/assets/check/*'],
    },
  },
  // Push #92 — Core Web Vitals: remotePatterns was an empty array, which
  // disables remote image optimization entirely (every remote <Image> falls
  // back to unoptimized). Added the external hosts actually referenced by
  // <img>/<Image> in the app: the TAAFT "Featured on" badge on the homepage
  // (app/KineoLanding.tsx) and Supabase Storage public URLs used for avatar
  // photos and render assets (lib/videoCache.ts, lib/renderAssets.ts,
  // app/api/generate-avatar, app/api/gesture-clip, app/api/avatar/scene).
  // formats adds AVIF/WebP negotiation for anything that does go through
  // next/image.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.theresanaiforthat.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Consume the screening key before rendering the home and its analytics.
  async rewrites() {
    return { beforeFiles: [{ source: '/dev/home-3d', has: [{ type: 'query', key: 'k' }], destination: '/dev/home-3d/enter' }] }
  },
  async headers() {
    return [{ // KINEO-HOME-RAPIDA-2512 — a pasta tem a versão no nome: guardada de vez, a letra não é conferida de novo a cada visita
      source: '/fonts/manrope-v23/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }, { source: '/dev/home-3d/:path*', headers: [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Cache-Control', value: 'private, no-store' },
    ] }, {
      source: '/v/:id/opengraph-image',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    }]
  },
  async redirects() {
    return [
      { source: '/images', destination: '/create/image', permanent: false },
      // KINEO-FILMS-DIRETO-1311 — exact index redirect; public /examples/<slug> detail routes remain.
      { source: '/examples', destination: '/made-with-kineo', permanent: true },
      // PUSH #34 — the strongest stale branded-search result still points to
      // /auth.html?mode=signup. The old catch-all sent that signup intent to
      // /login, adding a needless dead end for traffic we already earned.
      // Query values not consumed by the rule (prompt, plan, redirect, etc.)
      // are preserved by Next.js, so old campaign/bookmark links keep working.
      {
        source: '/auth.html',
        has: [{ type: 'query', key: 'mode', value: '(?<legacySignup>signup|register)' }],
        destination: '/signup?intent_campaign=push34_legacy_auth',
        permanent: true,
      },
      { source: '/auth.html', destination: '/login', permanent: true },
      // KINEO-GOOGLE-FAXINA-1011 — a página "em breve" (relíquia do portão NEXT_PUBLIC_COMING_SOON, removido em 18/06) foi
      // apagada: o produto já vende, e página "em construção" é motivo de reprovação no Google Ads. 308 para a home.
      { source: '/coming-soon', destination: '/', permanent: true },
      // KINEO-GOOGLE-FAXINA-1011 — /about dava 404. Quem opera a Kineo, contato e reembolso já estão no /trust.
      { source: '/about', destination: '/trust', permanent: true },
      // KINEO-LINKS-BIO-2910 — links curtos da bio (fundador 29/10: rastrear sem 'nome feio'). 302 para poder trocar o destino;
      // a home grava utm_source/utm_medium no cadastro (signup_utm_source), como já faz com o ChatGPT.
      { source: '/ig', destination: '/?utm_source=instagram&utm_medium=bio', permanent: false },
      { source: '/tt', destination: '/?utm_source=tiktok&utm_medium=bio', permanent: false },
      { source: '/yt', destination: '/?utm_source=youtube&utm_medium=bio', permanent: false },
      // Retire the remaining paths from the pre-Next static site. These are
      // exact compatibility redirects, not indexable duplicate pages.
      { source: '/signup.html', destination: '/signup?intent_campaign=push34_legacy_auth', permanent: true },
      { source: '/login.html', destination: '/login', permanent: true },
      { source: '/dashboard.html', destination: '/dashboard', permanent: true },
      { source: '/generate.html', destination: '/generate', permanent: true },
      { source: '/pricing.html', destination: '/pricing', permanent: true },
      { source: '/history.html', destination: '/history', permanent: true },
      // /history era a lista antiga dos mesmos filmes. O Next repassa os parâmetros (?v=, utm_*) e o navegador mantém o #v-<id>;
      // a Library abre o filme pedido. ?tools=1 fica na lista antiga: HD, 4K e o texto do YouTube só existem lá.
      // Temporário de propósito: apagar a linha devolve a lista antiga.
      { source: '/history', missing: [{ type: 'query', key: 'tools' }], destination: '/library', permanent: false },
      { source: '/index.html', destination: '/', permanent: true },
      // Addresses people type by hand. Each one opened the "not found" page.
      { source: '/help', destination: '/support', permanent: false },
      { source: '/faq', destination: '/support', permanent: false },
      { source: '/plans', destination: '/pricing', permanent: false },
      { source: '/upgrade', destination: '/pricing', permanent: false },
      { source: '/signin', destination: '/login', permanent: false },
      { source: '/sign-in', destination: '/login', permanent: false },
      { source: '/sign-up', destination: '/signup', permanent: false },
      { source: '/register', destination: '/signup', permanent: false },
      // Retire the stale public founding offer without touching legacy buyer
      // entitlements or private checkout handling.
      { source: '/founding', destination: '/pricing', permanent: true },
      // Push #116 — legacy short alias for the thumbnail tool. The
      // sidebar + footer + every internal link uses /thumbnail-generator,
      // but a few external pings still hit /thumbnail.
      { source: '/thumbnail', destination: '/thumbnail-generator', permanent: true },
      // Compatibility for the plural path observed in production. This was a
      // real 404, not an entitlement or credit failure.
      { source: '/thumbnails', destination: '/thumbnail-generator', permanent: true },
      // Vidyo.ai became Quso.ai. Keep the established Quso comparison as the
      // single canonical instead of creating duplicate legacy-name pages.
      { source: '/alternatives/vidyo', destination: '/alternatives/quso', permanent: true },
      { source: '/alternatives/vidyo-ai', destination: '/alternatives/quso', permanent: true },
      // KINEO-FILME-GRATIS-15S-2026-09-29 — o Kineo 1 saiu do catálogo público (KINEO1_PUBLIC=false, lib/engineLaunch.ts)
      // e o filme grátis de quem chega passou a ser o Seedance 1.5 de 15 s. A página do Kineo 1 era a que mais recebia
      // chegada do ChatGPT: o redirect permanente leva essas citações (e as 13 línguas) para a página do Seedance em vez
      // de um 404 (301 literal, pedido do fundador; os demais daqui são 308). Saiu também do sitemap (ENGINE_SLUGS/LOCALIZED_ENGINE_SLUGS). Decisão do fundador (29/09).
      // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o destino leva ?from=kineo-1: a página do Seedance mostra a faixa honesta
      // (components/Kineo1RetiredNotice) "Kineo 1 was retired — your free film is now 15 s on Seedance 1.5". Query de quem
      // chega (utm etc.) continua sendo repassada pelo Next junto com esta.
      { source: '/ai-video-generator/kineo-1', destination: '/ai-video-generator/seedance?from=kineo-1', statusCode: 301 },
      { source: '/ai-video-generator/kineo-1/:lang', destination: '/ai-video-generator/seedance/:lang?from=kineo-1', statusCode: 301 },
      // KINEO-OMNI-FORA-2026-10-12 — o Omni Flash saiu da oferta (fundador 12/10: "tira o Omni dos motores… deixa os
      // vídeos"; lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS). A página do motor vira 301 para a do Kling 3: é a
      // alternativa oficial que o próprio ENGINE_PAUSE indica, custa o mesmo (150 cr o filme de 60 s), roda na mesma
      // estrada (cenas ancoradas em imagem, voz própria) — quem chega procurando o filme carro-chefe acha o carro-chefe
      // que pode apertar. A comparação /omni-flash-vs-sora vira 301 para /sora-alternative (a mesma pergunta, só com
      // motores disponíveis). As duas saíram do sitemap (RETIRED_ENGINE_SLUGS e a lista estática de app/sitemap.ts).
      { source: '/ai-video-generator/gemini-omni-flash', destination: '/ai-video-generator/kling-3', statusCode: 301 },
      { source: '/ai-video-generator/gemini-omni-flash/:lang', destination: '/ai-video-generator/kling-3', statusCode: 301 },
      { source: '/omni-flash-vs-sora', destination: '/sora-alternative', statusCode: 301 },
      // KINEO-MOTORES-SAEM-0511 [TRAVA 8.2 — fundador 05/11 "3 sim"] — Kling 2.5 e Veo 3.1 saíram da oferta (lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS). As páginas
      // deles e as versões por língua viram 301 para a comparação de motores, que diz com data o que aconteceu e o que usar agora. Saíram do sitemap e do llms.txt.
      { source: '/ai-video-generator/veo', destination: '/seedance-vs-veo-vs-kling', statusCode: 301 },
      { source: '/ai-video-generator/veo/:lang', destination: '/seedance-vs-veo-vs-kling', statusCode: 301 },
      { source: '/ai-video-generator/kling', destination: '/seedance-vs-veo-vs-kling', statusCode: 301 },
      { source: '/ai-video-generator/kling/:lang', destination: '/seedance-vs-veo-vs-kling', statusCode: 301 },
      // 02/08 ordem C (AEO): a rota exact-match do spec aponta para a
      // ferramenta que JÁ existe e já está no sitemap (Regra Zero — não criar
      // página duplicada). 308 real captura a busca sem diluir crawl budget.
      { source: '/youtube-shorts-script-generator', destination: '/free-script-generator', permanent: true },
      // As estantes de roteiro que não estão publicadas (todas menos a de space; lib/scriptLibrary.ts). A página redireciona só no navegador:
      // aqui o desvio leva o destino no cabeçalho, para quem lê sem abrir a página. Sai quando CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED ligar.
      { source: '/scripts/:assunto(money|luxury|mystery|truecrime|history|geography|science|ai|psychology|motivation|health|animals|business|sports|movies|food|facts)', destination: '/free-script-generator', permanent: false },
      { source: '/youtube-short-script-generator', destination: '/free-script-generator', permanent: true },
      // Rascunhos de tela (home, planos e Recreate) que continuavam abertos para qualquer pessoa: o endereço leva à tela de verdade.
      { source: '/watch-preview', destination: '/', permanent: false },
      { source: '/pricing-preview', destination: '/pricing', permanent: false },
      { source: '/recreate-preview', destination: '/', permanent: false },
      { source: '/recreate-flow-preview/:resto*', destination: '/', permanent: false },
      // KINEO-AEO-PAIRS-2026-08-03 — /compare/* → /alternatives/*.
      // These two paths already existed as App Router pages calling redirect()
      // (app/compare/heygen-alternative, app/compare/invideo-alternative). They
      // are in no sitemap, nothing links to them, and redirect() inside a
      // prerendered page is the exact bug documented at the top of
      // app/vs/[pair]/page.tsx: on Next 14.2.5 the export writes status 307
      // with no Location header, so the visitor lands nowhere. Moving them here
      // makes them real 308s emitted at the edge, before any page is served.
      // The page files become unreachable dead code rather than a broken hop —
      // config redirects are matched first — so nothing breaks by leaving them.
      // Destinations are the two /alternatives pages that already exist and are
      // already in the sitemap: no duplicate content, no new URL to index.
      { source: '/compare/heygen-alternative', destination: '/alternatives/heygen', permanent: true },
      { source: '/compare/invideo-alternative', destination: '/alternatives/invideo', permanent: true },
      // KINEO-VS-SHORT-REDIRECTS-0712 — rescue dead 404 short /vs/<competitor> URLs.
      ...VS_SHORT_BUYER_REDIRECTS,
      // Reverse-order /vs/ aliases → the single canonical comparison URL, as
      // real 308s. See VS_ALIAS_REDIRECTS at the top of this file. Appended
      // last so nothing above changes behaviour.
      ...VS_ALIAS_REDIRECTS,
    ]
  },
}

module.exports = nextConfig
